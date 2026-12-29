# AIBOT Full Code

- index.html: dashboard for Trading101, MetaMask, bots, scanner, backtest, news, server panel
- server/bot.js: 24/7 bot server, arbitrage scanner, Trend + Mean bots, paper trading, proposals, auto executor
- contracts/FlashArbitrage.sol: flash-loan arbitrage contract, UNAUDITED, Sepolia first

## MetaMask truth
MetaMask needs you to approve every transaction. It cannot trade unattended.
MODE=metamask: server finds trades 24/7, you approve in MetaMask.
MODE=auto: dedicated small-balance bot wallet on server executes. Never your main wallet.
MODE=paper: simulated, default.

## Host server
cd server; cp .env.example .env; npm install; npm start
Docker: docker build -t aibot server && docker run --env-file server/.env -p 8787:8787 aibot
Paste server URL into dashboard 24/7 Bot Server panel.

## Before real money
Paper P&L proven over days, contract deployed and tested on Sepolia, contract reviewed,
then MODE + LIVE_TRADING=true + CONTRACT_ADDRESS set. Capital cap 0.05 ETH,
min net 0.001 ETH and daily loss limit enforced in code and contract.
No bot guarantees profit.
