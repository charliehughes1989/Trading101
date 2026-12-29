export function emaSeries(d,p){const k=2/(p+1);let o=[],prev=d[0];d.forEach((v,i)=>{prev=i?v*k+prev*(1-k):v;o.push(prev);});return o;}
export function rsiAt(d,end,p=14){if(end<p)return 50;let g=0,l=0;for(let i=end-p+1;i<=end;i++){const x=d[i]-d[i-1];x>0?g+=x:l-=x;}return l===0?100:100-100/(1+g/l);}
export function volatility(closes,period=20){
  const slice=closes.slice(-period);const rets=[];
  for(let i=1;i<slice.length;i++)rets.push(Math.log(slice[i]/slice[i-1]));
  const mean=rets.reduce((a,b)=>a+b,0)/rets.length;
  return Math.sqrt(rets.reduce((a,b)=>a+(b-mean)**2,0)/rets.length);
}
export function classifyMarket(closes){
  const i=closes.length-1,f=emaSeries(closes,9),s=emaSeries(closes,21),v=volatility(closes);
  const trend=f[i]>s[i]?'uptrend':'downtrend';
  const vol=v>0.004?'high volatility':v>0.0015?'normal volatility':'low volatility';
  return{condition:trend+', '+vol,trend,volatility:v,rsi:rsiAt(closes,i)};
}
export function signalAt(closes,i,fast=9,slow=21){
  const f=emaSeries(closes,fast),s=emaSeries(closes,slow),r=rsiAt(closes,i);
  if(i<1)return'FLAT';
  if(f[i-1]<=s[i-1]&&f[i]>s[i]&&r<70)return'LONG';
  if(f[i-1]>=s[i-1]&&f[i]<s[i]&&r>30)return'SHORT';
  return'FLAT';
}
// AI framework: heuristic scoring + explainability. This is NOT a trained ML model.
export function opportunityScore({netProfitEth,gasEth,vol}){
  let score=50;const reasons=[];
  if(netProfitEth>0.001){score+=25;reasons.push('net profit above target');}else{score-=25;reasons.push('net profit below target');}
  if(gasEth<0.0005){score+=10;reasons.push('gas is low');}else{score-=10;reasons.push('gas is elevated');}
  if(vol!==undefined){if(vol>0.004){score-=10;reasons.push('high volatility increases slippage risk');}else{score+=5;reasons.push('volatility acceptable');}}
  score=Math.max(0,Math.min(100,score));
  return{score,confidence:score/100,reasons,model:'heuristic-v1 (not trained ML)'};
}
export function extractFeatures(closes,i){
  return{rsi:rsiAt(closes,i),emaSpread:(emaSeries(closes,9)[i]-emaSeries(closes,21)[i])/closes[i],
    momentum5:(closes[i]-closes[i-5])/closes[i-5],volatility:volatility(closes.slice(0,i+1))};
}
