# AIBOT — AI Cryptocurrency Trading Platform

Professional Freqtrade-inspired dashboard with MetaMask + DEX integration.
Repository: https://github.com/charliehughes1989/AIBOT
Site after deployment: https://charliehughes1989.github.io/AIBOT/

## Implemented
- React/Vite static frontend, GitHub Pages workflow, Vite base `/AIBOT/`
- MetaMask connect/disconnect, address, balance, network, account/chain change detection, balance refresh
- Sepolia default, Ethereum Mainnet detected but trading disabled by default
- Read-only Uniswap V3 vs SushiSwap V2 scanner for WETH/USDC, USDT, WBTC, LINK using verified mainnet addresses
- Net profit after DEX fees (in quotes), price impact (in quotes), slippage, gas, Aave premium and failed-tx allowance
- Risk settings + emergency STOP, enforced in risk module/backend/contract
- EMA/RSI strategy, market classification, volatility, heuristic opportunity scoring with reasons/confidence
- Backtester + optimiser on real historical candles with return, drawdown, win rate, profit factor, avg duration
- Live chart, news, dashboard cards, P&L (genuinely zero until live trades exist)
- Separate Express backend, Solidity contract, automated tests

## Limitations (not faked)
- AI is a heuristic framework, NOT a trained ML model. No profitability is claimed.
- GitHub Pages cannot run Python, train models, store secrets, or trade unattended.
- Automated execution mode is disabled. Manual mode requires MetaMask approval per transaction.
- Backend cannot sign transactions and holds no keys.
- Contract is unaudited. Sepolia testing only until independent security review.
- Sepolia DEX liquidity is unreliable; scanner uses read-only mainnet quotes for price discovery.

## Upload to GitHub
1. Unzip AIBOT.zip.
2. Open https://github.com/charliehughes1989/AIBOT (create it if needed, public).
3. Add file -> Upload files. Drag EVERYTHING inside the unzipped AIBOT folder, including `.github`, `src`, `backend`, `contracts`, `tests`, `public`.
4. Commit to `main`.
5. Settings -> Pages -> Build and deployment -> Source: GitHub Actions.
6. Actions tab: wait for green tick. Open https://charliehughes1989.github.io/AIBOT/

## Local development
```bash
npm install
npm run dev
npm test
npm run build
```

## Backend
```bash
cd backend
npm install
npm start
```
Port 8787. Endpoints: /health, /api/risk/check, /api/backtest, /api/stop, /api/resume, /api/opportunities.

## MetaMask / Sepolia
Install MetaMask, use a dedicated test wallet, get Sepolia ETH from a faucet, click Connect MetaMask, then Switch to Sepolia. Never enter your recovery phrase anywhere.

## Enabling Mainnet (only after security review)
Mainnet trading is disabled in `src/config.js` (`MAINNET_TRADING_ENABLED:false`) and blocked by risk checks. Do not enable it until: contract audited, Sepolia end-to-end tested, backend signer architecture reviewed, and capital limits re-verified. This project intentionally does not provide a one-click mainnet enable.
