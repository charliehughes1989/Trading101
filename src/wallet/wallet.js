import{ethers}from'ethers';
import{CONFIG}from'../config.js';
export async function connectWallet(){
  if(!window.ethereum)throw new Error('MetaMask not found');
  const accounts=await window.ethereum.request({method:'eth_requestAccounts'});
  const provider=new ethers.BrowserProvider(window.ethereum);
  const network=await provider.getNetwork();
  const balance=await provider.getBalance(accounts[0]);
  return{address:accounts[0],chainId:Number(network.chainId),balanceEth:ethers.formatEther(balance)};
}
export async function switchNetwork(chainId){
  const net=CONFIG.NETWORKS[chainId];if(!net)throw new Error('Unsupported chain');
  await window.ethereum.request({method:'wallet_switchEthereumChain',params:[{chainId:net.hex}]});
}
export async function refreshBalance(address){
  const provider=new ethers.BrowserProvider(window.ethereum);
  return ethers.formatEther(await provider.getBalance(address));
}
