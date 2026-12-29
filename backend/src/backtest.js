import{signalAt}from'./strategy.js';
export function backtest(closes,{startingCapital=1000,tp=0.01,sl=0.005,feePct=0.001,slippagePct=0.0005,sizePct=0.2}={}){
  let bal=startingCapital,pos=null,trades=0,wins=0,grossWin=0,grossLoss=0,peak=bal,maxDD=0,durations=[];
  const equity=[bal];
  for(let i=30;i<closes.length;i++){const price=closes[i];
    if(pos){const mv=(price-pos.entry)/pos.entry*(pos.side==='LONG'?1:-1);
      if(mv>=tp||mv<=-sl){const pr=pos.size*mv-pos.size*(feePct*2+slippagePct);
        bal+=pr;trades++;durations.push(i-pos.startIndex);
        if(pr>0){wins++;grossWin+=pr;}else grossLoss+=Math.abs(pr);
        pos=null;equity.push(bal);}}
    if(!pos){const s=signalAt(closes,i);if(s!=='FLAT')pos={side:s,entry:price,size:bal*sizePct,startIndex:i};}
    peak=Math.max(peak,bal);maxDD=Math.max(maxDD,(peak-bal)/peak*100);}
  return{startingCapital,endBalance:bal,netProfit:bal-startingCapital,
    totalReturnPct:(bal-startingCapital)/startingCapital*100,trades,
    winRate:trades?wins/trades:0,maxDrawdownPct:maxDD,
    profitFactor:grossLoss?grossWin/grossLoss:(grossWin?Infinity:0),
    avgDurationCandles:durations.length?durations.reduce((a,b)=>a+b,0)/durations.length:0,equity};
}
export function optimise(closes,opts={}){
  let best=null;
  for(const tp of[0.005,0.01,0.02])for(const sl of[0.003,0.005,0.01]){
    const r=backtest(closes,{...opts,tp,sl});
    if(!best||r.endBalance>best.endBalance)best={tp,sl,...r};}
  return best;
}
