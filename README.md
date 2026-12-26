# HealthChain website (React + Ethers.js)

## Run
1. Start Ganache in one terminal:  `npx ganache --deterministic`
2. Deploy HealthChain.sol from Remix with the Admin account (MetaMask = Ganache Local).
3. Open `src/contract.js` and paste the deployed contract address.
4. In this folder:
   ```
   npm install
   npm run dev
   ```
5. Open the link shown (usually http://localhost:5173) in the same Chrome that has MetaMask.

## Roles (detected automatically from the MetaMask account)
- Admin   = the account that deployed the contract: verifies doctors
- Doctor  = a verified doctor: asks access, views history, writes records
- Patient = anyone else: registers, shares Health Code, approves or revokes access

Switch account in MetaMask and the page reloads by itself.
