# Security
- Never enter/store recovery phrases or private keys. AIBOT never asks for them.
- MetaMask signs every wallet transaction with explicit approval.
- No unlimited approvals: contract uses exact amounts.
- Capital/profit limits enforced in frontend risk module, backend risk endpoint, and contract constants.
- Re-entrancy guard and owner-only execution in contract. Contract is UNAUDITED.
- Sepolia first. Do not deploy unverified contracts to mainnet.
- GitHub Pages is static hosting: it cannot run Python, train ML models, hold secrets, or trade unattended.
- Backend holds no keys and cannot sign transactions.
