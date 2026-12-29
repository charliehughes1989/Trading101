import express from 'express';import cors from 'cors';
import{backtest,optimise}from'./backtest.js';
import{checkTrade}from'./risk.js';
const app=express();app.use(cors());app.use(express.json());
let stopped=false;
app.get('/health',(req,res)=>res.json({ok:true,service:'AIBOT backend',mainnetTradingEnabled:false,stopped}));
app.post('/api/risk/check',(req,res)=>res.json(checkTrade({stopped,...req.body})));
app.post('/api/stop',(req,res)=>{stopped=true;res.json({stopped});});
app.post('/api/resume',(req,res)=>{stopped=false;res.json({stopped});});
app.post('/api/backtest',(req,res)=>{
  const{closes,...opts}=req.body||{};
  if(!Array.isArray(closes)||closes.length<50)return res.status(400).json({error:'closes array, min 50'});
  res.json({base:backtest(closes,opts),best:optimise(closes,opts)});});
app.get('/api/opportunities',(req,res)=>res.json({
  note:'Scanning is read-only in frontend. Backend execution requires a separate signer service and security review; not enabled.',
  opportunities:[]}));
app.listen(process.env.PORT||8787,()=>console.log('AIBOT backend listening'));
