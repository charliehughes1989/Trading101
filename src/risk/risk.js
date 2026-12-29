export function netProfitEth({grossOutEth,capitalEth,gasEth,slippageBps=30,premiumBps=5,failedTxAllowanceEth=0.0002}){
  return grossOutEth-capitalEth-gasEth-(capitalEth*slippageBps/10000)-(capitalEth*premiumBps/10000)-failedTxAllowanceEth;
}
export function checkTrade({netProfit,capitalEth,chainId,mainnetEnabled=false,dailyLossEth=0,gasEth=0,stopped=false,openTrades=0,settings={}}){
  const maxCap=settings.maxCapitalEth??0.05, minProfit=settings.minNetProfitEth??0.001;
  const dailyLimit=settings.dailyLossLimitEth??0.005, maxGas=settings.maxGasEth??0.002;
  const maxConcurrent=settings.maxConcurrentTrades??1;
  if(stopped)return{ok:false,reason:'Emergency stop active'};
  if(capitalEth>maxCap)return{ok:false,reason:'Capital exceeds max '+maxCap+' ETH'};
  if(netProfit<minProfit)return{ok:false,reason:'Net profit below '+minProfit+' ETH target'};
  if(gasEth>maxGas)return{ok:false,reason:'Gas exceeds max '+maxGas+' ETH'};
  if(dailyLossEth>=dailyLimit)return{ok:false,reason:'Daily loss limit reached'};
  if(openTrades>=maxConcurrent)return{ok:false,reason:'Max concurrent trades reached'};
  if(chainId===1&&!mainnetEnabled)return{ok:false,reason:'Mainnet trading disabled'};
  if(chainId!==1&&chainId!==11155111)return{ok:false,reason:'Unsupported chain '+chainId};
  return{ok:true,reason:'All safety checks passed'};
}
