// Verified Ethereum mainnet addresses (read-only price discovery).
// Sepolia is the default wallet network. Mainnet trading is disabled by default.
export const CONFIG={
  MAINNET_TRADING_ENABLED:false,
  DEFAULT_CHAIN_ID:11155111,
  MAX_CAPITAL_ETH:0.05,
  MIN_NET_PROFIT_ETH:0.001,
  DAILY_LOSS_LIMIT_ETH:0.005,
  MAX_SLIPPAGE_BPS:30,
  MAX_GAS_ETH:0.002,
  MAX_CONCURRENT_TRADES:1,
  AAVE_PREMIUM_BPS:5,
  FAILED_TX_ALLOWANCE_ETH:0.0002,
  READ_RPC:'https://ethereum-rpc.publicnode.com',
  NETWORKS:{
    11155111:{name:'Ethereum Sepolia',hex:'0xaa36a7',trading:'testnet-only'},
    1:{name:'Ethereum Mainnet',hex:'0x1',trading:'disabled-by-default'}
  },
  // Uniswap V3 Quoter and SushiSwap V2 Router, Ethereum mainnet
  UNISWAP_QUOTER:'0xb27308f9F90D607463bb33eA1BeBb41C27CE5AB6',
  SUSHISWAP_ROUTER:'0xd9e1cE17f2641f24aE83637ab66a2cca9C378B9F',
  TOKENS:{
    WETH:{address:'0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',decimals:18,uniFee:500},
    USDC:{address:'0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',decimals:6,uniFee:500},
    USDT:{address:'0xdAC17F958D2ee523a2206206994597C13D831ec7',decimals:6,uniFee:500},
    WBTC:{address:'0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',decimals:8,uniFee:3000},
    LINK:{address:'0x514910771AF9Ca656af840dff83E8264EcF986CA',decimals:18,uniFee:3000}
  }
};
export function isValidAddress(a){return/^0x[a-fA-F0-9]{40}$/.test(a||'');}
