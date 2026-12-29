import React,{useEffect,useRef}from'react';
import{emaSeries}from'../strategies/strategy.js';
export default function PriceChart({candles}){
  const ref=useRef(null);
  useEffect(()=>{
    const cv=ref.current;if(!cv||candles.length<2)return;
    const ctx=cv.getContext('2d');ctx.clearRect(0,0,cv.width,cv.height);
    const data=candles.slice(-80),closes=candles.map(c=>c.c),off=candles.length-data.length;
    const e9=emaSeries(closes,9),e21=emaSeries(closes,21);
    let min=Math.min(...data.map(c=>c.l)),max=Math.max(...data.map(c=>c.h));
    const pad=(max-min)*0.08||1;min-=pad;max+=pad;
    const bw=cv.width/data.length,Y=v=>cv.height-((v-min)/(max-min))*cv.height;
    data.forEach((c,i)=>{const x=i*bw+bw/2;ctx.strokeStyle=c.c>=c.o?'#22c55e':'#ef4444';ctx.fillStyle=ctx.strokeStyle;
      ctx.beginPath();ctx.moveTo(x,Y(c.h));ctx.lineTo(x,Y(c.l));ctx.stroke();
      ctx.fillRect(x-bw*0.32,Y(Math.max(c.o,c.c)),bw*0.64,Math.max(1,Y(Math.min(c.o,c.c))-Y(Math.max(c.o,c.c))));});
    const line=(s,col)=>{ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();
      data.forEach((c,i)=>{const x=i*bw+bw/2,y=Y(s[off+i]);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();};
    line(e9,'#22c55e');line(e21,'#facc15');
  },[candles]);
  return<canvas ref={ref} width="1040" height="340" className="chart"/>;
}
