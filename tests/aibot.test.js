import test from 'node:test';import assert from 'node:assert';
import{netProfitEth,checkTrade}from'../src/risk/risk.js';
import{backtest,optimise}from'../src/strategies/backtest.js';
import{signalAt,classifyMarket,opportunityScore}from'../src/strategies/strategy.js';
const closes=Array.from({length:300},(_,i)=>100+Math.sin(i/9)*6+i*0.03);
test('net profit deducts all costs',()=>{
  const n=netProfitEth({grossOutEth:0.052,capitalEth:0.05,gasEth:0.0002});
  assert.ok(n<0.0018);});
test('rejects below min net profit',()=>{
  assert.equal(checkTrade({netProfit:0.0009,capitalEth:0.05,chainId:11155111}).ok,false);});
test('rejects over capital',()=>{
  assert.equal(checkTrade({netProfit:0.01,capitalEth:0.051,chainId:11155111}).ok,false);});
test('rejects mainnet disabled',()=>{
  assert.equal(checkTrade({netProfit:0.01,capitalEth:0.05,chainId:1,mainnetEnabled:false}).ok,false);});
test('emergency stop blocks',()=>{
  assert.equal(checkTrade({netProfit:0.01,capitalEth:0.05,chainId:11155111,stopped:true}).ok,false);});
test('backtest metrics',()=>{const r=backtest(closes);assert.ok(r.endBalance>0);assert.ok('profitFactor'in r);});
test('optimiser returns params',()=>{const r=optimise(closes);assert.ok(r.tp>0&&r.sl>0);});
test('signal valid',()=>assert.ok(['LONG','SHORT','FLAT'].includes(signalAt(closes,299))));
test('market classification',()=>assert.ok(classifyMarket(closes).condition.length>0));
test('opportunity score explainable',()=>{const s=opportunityScore({netProfitEth:0.002,gasEth:0.0001});assert.ok(s.reasons.length>0);});
