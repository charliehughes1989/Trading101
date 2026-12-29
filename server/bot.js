import express from 'express';import cors from 'cors';import{ethers}from'ethers';
const C={port:process.env.PORT||8787,mode:process.env.MODE||'paper',
 live:process.env.LIVE_TRADING==='true',
 maxCap:Number(process.env.MAX_CAPITAL_ETH||0.05),
 minNet:Number(process.env.MIN_NET_PROFIT_ETH||0.001),
 dailyLimit:Number(process.env.DAILY_LOSS_LIMIT_ETH||0.005),
 scanSec:Number(process.env.SCAN_SECONDS||30),
 key:process.env.BOT_PRIVATE_KEY||'',contract:process.env.CONTRACT_ADDRESS||'',
 rpc:process.env.RPC_URL||'https://ethereum-rpc.publicnode.com',
 quoter:'0xb27308f9F90D607463bb33eA1BeBb41C27CE5AB6',
 sushi:'0xd9e1cE17f2641f24aE83637ab66a2cca9C378B9F',
 weth:'0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
 tokens:{USDC:['0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',500],
  USDT:['0xdAC17F958D2ee523a2206206994597C13D831ec7',500],
  WBTC:['0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',3000],
  LINK:['0x514910771AF9Ca656af840dff83E8264EcF986CA',3000]}};
const state={running:true,mode:C.mode,liveTrading:C.live,scans:0,bestArbNetEth:0,
 proposals:[],log:[],paper:{balance:2000,pnl:0,trades:0,positions:{}},
 dailyLossEth:0,stopped:false};
function log(m){const l='['+new Date().toISOString()+'] '+m;console.log(l);
 state.log.unshift(l);state.log=state.log.slice(0,200);}
function ema(d,p){const k=2/(p+1);let o=[],v=d[0];d.forEach((x,i)=>{v=i?x*k+v*(1-k):x;o.push(v);});return o;}
function rsi(d,e,p=14){let g=0,l=0;for(let i=e-p+1;i<=e;i++){const x=d[i]-d[i-1];x>0?g+=x:l-=x;}
 return l===0?100:100-100/(1+g/l);}
function paperTrade(name,signal,price){const p=state.paper;let pos=p.positions[name];
 if(pos){const mv=(price-pos.entry)/pos.entry*(pos.side==='LONG'?1:-1);
  if(mv>=0.008||mv<=-0.004){const pr=pos.size*mv-pos.size*0.0025;
   p.balance+=pr;p.pnl+=pr;p.trades++;delete p.positions[name];
   log(name+' paper close '+pos.side+' $'+pr.toFixed(2));return;}}
 if(!pos&&signal!=='FLAT'&&!state.stopped){
  p.positions[name]={side:signal,entry:price,size:p.balance*0.125};
  log(name+' paper '+signal+' @ $'+price.toFixed(2));}}
async function scanArb(){
 const rpc=new ethers.JsonRpcProvider(C.rpc);
 const q=new ethers.Contract(C.quoter,['function quoteExactInputSingle(address,address,uint24,uint256,uint160) view returns(uint256)'],rpc);
 const s=new ethers.Contract(C.sushi,['function getAmountsOut(uint256,address[]) view returns(uint256[])'],rpc);
 const amt=ethers.parseEther(String(C.maxCap)),out=[];
 for(const[sym,[addr,fee]]of Object.entries(C.tokens)){try{
  const[uni,sArr,fd]=await Promise.all([q.quoteExactInputSingle(C.weth,addr,fee,amt,0),
   s.getAmountsOut(amt,[C.weth,addr]),rpc.getFeeData()]);
  const[bA,bB]=await Promise.all([s.getAmountsOut(uni,[addr,C.weth]),
   q.quoteExactInputSingle(addr,C.weth,fee,sArr[1],0)]);
  const gas=350000*Number(ethers.formatUnits(fd.gasPrice||0n,'gwei'))/1e9;
  [[true,'Uniswap -> SushiSwap',bA[1]],[false,'SushiSwap -> Uniswap',bB]].forEach(([uniFirst,route,back])=>{
   const net=Number(ethers.formatEther(back))-C.maxCap-gas-C.maxCap*0.003-C.maxCap*0.0005-0.0002;
   out.push({pair:'WETH/'+sym,route,uniFirst,fee,asset:C.weth,tokenOut:addr,
    capitalEth:C.maxCap,gasEth:gas,netProfitEth:net,
    contractAddress:C.contract||null,allowed:net>=C.minNet});});
 }catch(e){log('scan '+sym+' '+(e.shortMessage||e.message));}}
 return out.sort((a,b)=>b.netProfitEth-a.netProfitEth);}
async function execute(p){
 if(C.mode!=='auto')return{executed:false,reason:'mode='+C.mode};
 if(!C.live)return{executed:false,reason:'LIVE_TRADING=false'};
 if(!C.key)return{executed:false,reason:'no BOT_PRIVATE_KEY'};
 if(!C.contract)return{executed:false,reason:'no CONTRACT_ADDRESS'};
 if(p.capitalEth>C.maxCap||p.netProfitEth<C.minNet)return{executed:false,reason:'risk check failed'};
 const wallet=new ethers.Wallet(C.key,new ethers.JsonRpcProvider(C.rpc));
 const c=new ethers.Contract(C.contract,['function startArbitrage(address,uint256,address,uint24,bool,uint256)'],wallet);
 const tx=await c.startArbitrage(p.asset,ethers.parseEther(String(p.capitalEth)),
  p.tokenOut,p.fee,p.uniFirst,ethers.parseEther(String(C.minNet)));
 const r=await tx.wait();return{executed:true,hash:tx.hash,status:r.status};}
async function tick(){if(state.stopped)return;try{
 state.scans++;
 const k=await(await fetch('https://api.binance.com/api/v3/klines?symbol=ETHUSDT&interval=1m&limit=80')).json();
 const cs=k.map(c=>+c[4]),price=cs[cs.length-1],i=cs.length-1;
 const e9=ema(cs,9),e21=ema(cs,21),r=rsi(cs,i);
 paperTrade('TrendBot',e9[i]>e21[i]&&r<68?'LONG':e9[i]<e21[i]&&r>32?'SHORT':'FLAT',price);
 paperTrade('MeanBot',r<30?'LONG':r>70?'SHORT':'FLAT',price);
 const opps=await scanArb();
 state.bestArbNetEth=opps[0]?.netProfitEth??0;
 state.proposals=opps.filter(o=>o.allowed);
 for(const p of state.proposals){
  log('Opportunity '+p.pair+' net '+p.netProfitEth.toFixed(6)+' ETH');
  if(state.dailyLossEth>=C.dailyLimit){log('Daily loss limit, skipping');continue;}
  log('Execution '+JSON.stringify(await execute(p)));}
}catch(e){log('Tick error '+(e.shortMessage||e.message));}}
const app=express();app.use(cors());app.use(express.json());
app.get('/api/status',(q,s)=>s.json(state));
app.get('/api/proposals',(q,s)=>s.json({proposals:state.proposals}));
app.post('/api/stop',(q,s)=>{state.stopped=true;log('EMERGENCY STOP');s.json({stopped:true});});
app.post('/api/resume',(q,s)=>{state.stopped=false;s.json({stopped:false});});
app.listen(C.port,()=>log('AIBOT server port '+C.port+' mode='+C.mode+' live='+C.live));
tick();setInterval(tick,C.scanSec*1000);
