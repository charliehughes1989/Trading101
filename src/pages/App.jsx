import React,{useEffect,useMemo,useState}from'react';
import{CONFIG}from'../config.js';
import{connectWallet,switchNetwork,refreshBalance}from'../wallet/wallet.js';
import{scanAll}from'../trading/scanner.js';
import{backtest,optimise}from'../strategies/backtest.js';
import{classifyMarket,signalAt}from'../strategies/strategy.js';
import PriceChart from'../charts/PriceChart.jsx';
import Card from'../components/Card.jsx';

const defaultSettings={maxCapitalEth:0.05,minNetProfitEth:0.001,maxSlippageBps:30,
  maxGasEth:0.002,dailyLossLimitEth:0.005,maxConcurrentTrades:1};
export default function App(){
  const[wallet,setWallet]=useState(null);const[opps,setOpps]=useState([]);
  const[candles,setCandles]=useState([]);const[log,setLog]=useState([]);
  const[mode,setMode]=useState('paper');const[stopped,setStopped]=useState(false);
  const[settings,setSettings]=useState(()=>{try{return{...defaultSettings,...JSON.parse(localStorage.getItem('aibot_settings')||'{}')}}catch{return defaultSettings}});
  const[bt,setBt]=useState(null);const[btPair,setBtPair]=useState('ETHUSDT');
  const[btTf,setBtTf]=useState('5m');const[btCapital,setBtCapital]=useState(1000);
  const[btFee,setBtFee]=useState(0.1);const[news,setNews]=useState([]);
  const addLog=m=>setLog(l=>['['+new Date().toLocaleTimeString()+'] '+m,...l].slice(0,100));
  const closes=useMemo(()=>candles.map(c=>c.c),[candles]);
  const market=closes.length>30?classifyMarket(closes):null;
  const signal=closes.length>30?signalAt(closes,closes.length-1):'FLAT';
  const best=opps[0];

  async function connect(){try{const w=await connectWallet();setWallet(w);addLog('Connected '+w.address+' chain '+w.chainId);
    if(w.chainId!==CONFIG.DEFAULT_CHAIN_ID)addLog('Sepolia is default. Use Switch to Sepolia for testing.');}
    catch(e){addLog('Connect failed: '+e.message);}}
  function disconnect(){setWallet(null);addLog('Disconnected locally. Fully revoke in MetaMask site permissions if wanted.');}
  async function scan(){try{addLog('Scanning Uniswap vs SushiSwap (read-only)...');
    const o=await scanAll(settings.maxCapitalEth,settings);setOpps(o);addLog('Scan complete: '+o.length+' routes checked.');}
    catch(e){addLog('Scan error: '+(e.shortMessage||e.message));}}
  async function loadChart(){try{
    const r=await fetch('https://api.binance.com/api/v3/klines?symbol=ETHUSDT&interval=5m&limit=160');
    const k=await r.json();setCandles(k.map(c=>({o:+c[1],h:+c[2],l:+c[3],c:+c[4]})));}
    catch(e){addLog('Chart feed error');}}
  async function runBacktest(){try{
    const r=await fetch('https://api.binance.com/api/v3/klines?symbol='+btPair+'&interval='+btTf+'&limit=1000');
    const k=await r.json();const cs=k.map(c=>+c[4]);
    const opts={startingCapital:Number(btCapital),feePct:Number(btFee)/100};
    setBt({base:backtest(cs,opts),best:optimise(cs,opts)});addLog('Backtest complete '+btPair+' '+btTf);}
    catch(e){addLog('Backtest failed');}}
  async function loadNews(){try{
    const d=await(await fetch('https://min-api.cryptocompare.com/data/v2/news/?lang=EN')).json();
    setNews((d.Data||[]).slice(0,8));}catch(e){setNews([]);}}
  useEffect(()=>{scan();loadChart();runBacktest();loadNews();
    const t=setInterval(()=>{scan();loadChart();},30000);return()=>clearInterval(t);},[]);
  useEffect(()=>{localStorage.setItem('aibot_settings',JSON.stringify(settings));},[settings]);
  useEffect(()=>{
    if(!window.ethereum)return;
    const onAccounts=a=>{if(!a.length)disconnect();else{setWallet(w=>w?{...w,address:a[0]}:w);addLog('Account changed: '+a[0]);}};
    const onChain=c=>{setWallet(w=>w?{...w,chainId:parseInt(c,16)}:w);addLog('Network changed: '+parseInt(c,16));};
    window.ethereum.on('accountsChanged',onAccounts);
    window.ethereum.on('chainChanged',onChain);
    return()=>{window.ethereum.removeListener('accountsChanged',onAccounts);window.ethereum.removeListener('chainChanged',onChain);};
  },[]);
  const netName=wallet?(CONFIG.NETWORKS[wallet.chainId]?.name||'Unknown '+wallet.chainId):'Not connected';
  const setNum=(k,v)=>setSettings(s=>({...s,[k]:Number(v)}));
  return(<div className="wrap">
    <header><div><h1>AIBOT</h1><p className="small">AI-assisted DEX trading platform</p></div>
      <div><span className="badge green">● Scanner live</span><span className="badge red">Mainnet trading disabled</span>
      <span className="badge">Sepolia default</span></div></header>
    <nav><a href="#dashboard">Dashboard</a><a href="#opportunities">Opportunities</a><a href="#backtest">Backtesting</a><a href="#risk">Risk</a><a href="#news">News</a></nav>

    <div className="grid" id="dashboard">
      <Card title="Wallet">{wallet?<><p className="mono">{wallet.address}</p><p className="big">{Number(wallet.balanceEth).toFixed(6)} ETH</p>
        <p>{netName}</p><button onClick={async()=>{await switchNetwork(11155111);}}>Switch to Sepolia</button>
        <button className="grey" onClick={async()=>{const b=await refreshBalance(wallet.address);setWallet({...wallet,balanceEth:b});}}>Refresh balance</button>
        <button className="grey" onClick={disconnect}>Disconnect</button></>
        :<><p>Not connected</p><button onClick={connect}>Connect MetaMask</button></>}
        <p className="small">Never enter a recovery phrase or private key. All signing via MetaMask.</p></Card>
      <Card title="Trading capital"><p className="big">{settings.maxCapitalEth} ETH max</p>
        <p>Min net profit: {settings.minNetProfitEth} ETH</p><p>Mode:
        <select value={mode} onChange={e=>setMode(e.target.value)}>
          <option value="simulation">Simulation</option><option value="paper">Paper trading</option>
          <option value="manual">Manual approval</option><option value="auto" disabled>Automated (disabled)</option>
        </select></p><p className="small">Automated execution is disabled by default and cannot run unattended from GitHub Pages.</p></Card>
      <Card title="Market intelligence">{market?<><p className="big">{signal}</p><p>{market.condition}</p>
        <p>RSI {market.rsi.toFixed(1)} | Volatility {(market.volatility*100).toFixed(3)}%</p></>:<p>Loading...</p>}
        <p className="small">Technical indicators + heuristic scoring. Not a trained ML model.</p></Card>
      <Card title="Best opportunity">{best?<><p className="big">{best.pair}</p><p>{best.route}</p>
        <p className={best.netProfitEth>0?'green':'red'}>Est. net {best.netProfitEth.toFixed(6)} ETH</p>
        <p className="small">{best.reason} | AI score {best.ai?.score}/100: {best.ai?.reasons?.join(', ')}</p></>:<p>Scanning...</p>}</Card>
      <Card title="P&L"><p>Daily: 0.000000 ETH</p><p>Weekly: 0.000000 ETH</p><p>Monthly: 0.000000 ETH</p>
        <p>Gas spent: 0.000000 ETH</p><p className="small">No live trades have been executed by this dashboard, so P&L is genuinely zero, not placeholder profit.</p></Card>
      <Card title="Active strategies"><p>EMA/RSI trend: active (paper)</p><p>DEX arbitrage scanner: active (read-only)</p>
        <p>ML model: framework only, not trained</p></Card>
    </div>

    <Card title="Live ETH chart"><PriceChart candles={candles}/><p className="small">5m candles, EMA9 green, EMA21 yellow. Reference price feed; DEX quotes are scanned separately.</p></Card>

    <Card title="DEX arbitrage opportunities"><div id="opportunities"></div>
      <button onClick={scan}>Scan now</button>
      <div className="tableWrap"><table><thead><tr><th>Pair</th><th>Route</th><th>Capital</th><th>Gas est.</th><th>Net profit</th><th>AI score</th><th>Status</th></tr></thead>
      <tbody>{opps.map((o,i)=><tr key={i}><td>{o.pair}</td><td>{o.route}</td><td>{o.capitalEth} ETH</td>
        <td>{o.gasEth?.toFixed(6)} ETH</td><td className={o.netProfitEth>0?'green':'red'}>{o.netProfitEth?.toFixed(6)} ETH</td>
        <td>{o.ai?.score}/100</td><td>{o.allowed?'Allowed':'Rejected: '+o.reason}</td></tr>)}</tbody></table></div>
      <p className="small">Net includes DEX fees in quotes, slippage, price impact in quotes, Aave premium allowance, gas and failed-tx allowance. Gross spread is never treated as net profit.</p></Card>

    <Card title="Backtesting"><div id="backtest"></div>
      <label>Pair <select value={btPair} onChange={e=>setBtPair(e.target.value)}>
        <option>ETHUSDT</option><option>BTCUSDT</option><option>LINKUSDT</option></select></label>
      <label> Period <select value={btTf} onChange={e=>setBtTf(e.target.value)}>
        <option value="5m">5m x1000</option><option value="15m">15m x1000</option><option value="1h">1h x1000</option></select></label>
      <label> Capital <input type="number" value={btCapital} onChange={e=>setBtCapital(e.target.value)}/></label>
      <label> Fee % <input type="number" step="0.01" value={btFee} onChange={e=>setBtFee(e.target.value)}/></label>
      <button onClick={runBacktest}>Run backtest</button>
      {bt&&<div className="grid">
        <p>Total return<br/><b className={bt.base.totalReturnPct>=0?'green':'red'}>{bt.base.totalReturnPct.toFixed(2)}%</b></p>
        <p>Net profit<br/><b>{bt.base.netProfit.toFixed(2)}</b></p>
        <p>Max drawdown<br/><b>{bt.base.maxDrawdownPct.toFixed(2)}%</b></p>
        <p>Win rate<br/><b>{(bt.base.winRate*100).toFixed(0)}%</b></p>
        <p>Trades<br/><b>{bt.base.trades}</b></p>
        <p>Profit factor<br/><b>{bt.base.profitFactor===Infinity?'∞':bt.base.profitFactor.toFixed(2)}</b></p>
        <p>Avg duration<br/><b>{bt.base.avgDurationCandles.toFixed(1)} candles</b></p>
        <p>Optimised<br/><b>TP {bt.best.tp*100}% SL {bt.best.sl*100}% → {bt.best.endBalance.toFixed(2)}</b></p>
      </div>}<p className="small">Calculated from real historical candles. Past performance does not guarantee future results.</p></Card>

    <Card title="Risk management"><div id="risk"></div><div className="grid">
      {[['maxCapitalEth','Max capital ETH'],['minNetProfitEth','Min net profit ETH'],['maxSlippageBps','Max slippage bps'],
        ['maxGasEth','Max gas ETH'],['dailyLossLimitEth','Max daily loss ETH'],['maxConcurrentTrades','Max concurrent trades']]
        .map(([k,label])=><label key={k}>{label}<input type="number" step="any" value={settings[k]} onChange={e=>setNum(k,e.target.value)}/></label>)}
      </div>
      <button className={stopped?'greenb':'danger'} onClick={()=>{setStopped(!stopped);addLog(stopped?'Trading re-enabled (paper/manual only)':'EMERGENCY STOP: new execution jobs blocked');}}>
        {stopped?'RESUME (paper/manual)':'STOP TRADING'}</button>
      <p className="small">Stop blocks new execution jobs in this app/backend. Already-submitted blockchain transactions cannot be reliably cancelled.</p></Card>

    <Card title="Transaction history"><p className="small">No transactions submitted from this dashboard. When manual Sepolia execution is used, hashes will be logged here. Wallet history is available in MetaMask/Etherscan.</p></Card>
    <Card title="Latest crypto news"><div id="news"></div>
      {news.length?news.map((n,i)=><p key={i}><a href={n.url} target="_blank" rel="noreferrer">{n.title}</a><br/>
      <span className="small">{n.source_info?.name} | {new Date(n.published_on*1000).toLocaleString()}</span></p>)
      :<p className="small">News feed unavailable. <a href="https://www.coindesk.com" target="_blank" rel="noreferrer">CoinDesk</a></p>}</Card>
    <Card title="System log"><pre>{log.join('\n')}</pre></Card>
  </div>);
}
