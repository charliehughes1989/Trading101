// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
/// @title AIBOT FlashArbitrage (UNAUDITED - Sepolia testing only, do not deploy to mainnet unverified)
interface IERC20{function approve(address,uint256)external returns(bool);function balanceOf(address)external view returns(uint256);function transfer(address,uint256)external returns(bool);}
interface IProvider{function getPool()external view returns(address);}
interface IPool{function flashLoanSimple(address,address,uint256,bytes calldata,uint16)external;}
interface IUni{struct P{address tokenIn;address tokenOut;uint24 fee;address recipient;uint256 deadline;uint256 amountIn;uint256 amountOutMinimum;uint160 sqrtPriceLimitX96;}function exactInputSingle(P calldata)external payable returns(uint256);}
interface ISushi{function swapExactTokensForTokens(uint256,uint256,address[] calldata,address,uint256)external returns(uint256[] memory);}
contract FlashArbitrage{
 address public owner;address public pool;address public uni;address public sushi;
 bool public stopped;uint256 private _lock;
 uint256 public constant MAX_CAPITAL=0.05 ether;
 uint256 public constant MIN_NET_PROFIT=0.001 ether;
 event TradeExecuted(address asset,uint256 amount,uint256 profit);
 event Stopped(bool stopped);
 constructor(address provider,address _uni,address _sushi){
  require(provider!=address(0)&&_uni!=address(0)&&_sushi!=address(0),"zero address");
  owner=msg.sender;pool=IProvider(provider).getPool();uni=_uni;sushi=_sushi;}
 modifier onlyOwner(){require(msg.sender==owner,"Not owner");_;}
 modifier nonReentrant(){require(_lock==0,"reentrancy");_lock=1;_;_lock=0;}
 function setStopped(bool s)external onlyOwner{stopped=s;emit Stopped(s);}
 function startArbitrage(address asset,uint256 amount,address tokenOut,uint24 fee,bool uniFirst,uint256 minProfit)
  external onlyOwner nonReentrant{
  require(!stopped,"stopped");
  require(amount<=MAX_CAPITAL,"over max capital");
  require(minProfit>=MIN_NET_PROFIT,"min profit below target");
  IPool(pool).flashLoanSimple(address(this),asset,amount,abi.encode(tokenOut,fee,uniFirst,minProfit),0);
 }
 function executeOperation(address asset,uint256 amount,uint256 premium,address initiator,bytes calldata params)
  external returns(bool){
  require(msg.sender==pool,"only Aave");require(initiator==address(this),"only self");
  (address tokenOut,uint24 fee,bool uniFirst,uint256 minProfit)=abi.decode(params,(address,uint24,bool,uint256));
  uint256 mid;
  if(uniFirst){mid=_uni(asset,tokenOut,amount,fee);_sushi(tokenOut,asset,mid);}
  else{mid=_sushi(asset,tokenOut,amount);_uni(tokenOut,asset,mid,fee);}
  uint256 repay=amount+premium;uint256 bal=IERC20(asset).balanceOf(address(this));
  require(bal>=repay+minProfit,"not profitable");
  uint256 profit=bal-repay;
  if(profit>0)require(IERC20(asset).transfer(owner,profit),"profit transfer");
  require(IERC20(asset).approve(pool,repay),"exact approve");
  emit TradeExecuted(asset,amount,profit);
  return true;
 }
 function _uni(address a,address b,uint256 amt,uint24 fee)internal returns(uint256){
  require(IERC20(a).approve(uni,amt),"exact approve");
  return IUni(uni).exactInputSingle(IUni.P(a,b,fee,address(this),block.timestamp+300,amt,0,0));}
 function _sushi(address a,address b,uint256 amt)internal returns(uint256){
  require(IERC20(a).approve(sushi,amt),"exact approve");
  address[] memory path=new address[](2);path[0]=a;path[1]=b;
  return ISushi(sushi).swapExactTokensForTokens(amt,0,path,address(this),block.timestamp+300)[1];}
 receive()external payable{}
}
