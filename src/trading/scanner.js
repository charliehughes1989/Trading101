import{ethers}from'ethers';
import{CONFIG}from'../config.js';
import{netProfitEth,checkTrade}from'../risk/risk.js';
import{opportunityScore}from'../strategies/strategy.js';
// Read-only mainnet quote discovery. Sends no transactions.
export async function scanPair(symbol,capitalEth=0.05,settings={}){
  const token=CONFIG.TOKENS[symbol];const weth=CONFIG.TOKENS.WETH;
  const rpc=new ethers.JsonRpcProvider(CONFIG.READ_RPC);
  const quoter=new ethers.Contract(CONFIG.UNISWAP_QUOTER,
    ['function quoteExactInputSingle(address,address,uint24,uint256,uint160) view returns(uint256)'],rpc);
  const sushi=new ethers.Contract(CONFIG.SUSHISWAP_ROUTER,
    ['function getAmountsOut(uint256,address[]) view returns(uint256[])'],rpc);
  const capital=Math.min(capitalEth,settings.maxCapitalEth??CONFIG.MAX_CAPITAL_ETH);
  const amount=ethers.parseEther(String(capital));
  const [uniOut,sushiArr,feeData]=await Promise.all([
    quoter.quoteExactInputSingle(weth.address,token.address,token.uniFee,amount,0),
    sushi.getAmountsOut(amount,[weth.address,token.address]),
    rpc.getFeeData()]);
  const sushiOut=sushiArr[1];
  const [backA,backB]=await Promise.all([
    sushi.getAmountsOut(uniOut,[token.address,weth.address]),
    quoter.quoteExactInputSingle(token.address,weth.address,token.uniFee,sushiOut,0)]);
  const gasPriceGwei=Number(ethers.formatUnits(feeData.gasPrice||0n,'gwei'));
  const gasEth=350000*gasPriceGwei/1e9;
  const routes=[
    {pair:'WETH/'+symbol,route:'Uniswap -> SushiSwap',grossOutEth:Number(ethers.formatEther(backA[1]))},
    {pair:'WETH/'+symbol,route:'SushiSwap -> Uniswap',grossOutEth:Number(ethers.formatEther(backB))}];
  return routes.map(r=>{
    const net=netProfitEth({grossOutEth:r.grossOutEth,capitalEth:capital,gasEth,
      slippageBps:settings.maxSlippageBps??CONFIG.MAX_SLIPPAGE_BPS,
      premiumBps:CONFIG.AAVE_PREMIUM_BPS,failedTxAllowanceEth:CONFIG.FAILED_TX_ALLOWANCE_ETH});
    const gate=checkTrade({netProfit:net,capitalEth:capital,chainId:1,
      mainnetEnabled:CONFIG.MAINNET_TRADING_ENABLED,gasEth,settings});
    const ai=opportunityScore({netProfitEth:net,gasEth});
    return{...r,capitalEth:capital,gasEth,netProfitEth:net,allowed:gate.ok,reason:gate.reason,ai};
  });
}
export async function scanAll(capitalEth,settings={}){
  const symbols=['USDC','USDT','WBTC','LINK'];const out=[];
  for(const s of symbols){
    try{out.push(...await scanPair(s,capitalEth,settings));}
    catch(e){out.push({pair:'WETH/'+s,route:'scan error',netProfitEth:0,gasEth:0,allowed:false,reason:(e.shortMessage||e.message||'quote failed'),ai:{score:0,reasons:['quote failed']}});}
  }
  return out.sort((a,b)=>b.netProfitEth-a.netProfitEth);
}
