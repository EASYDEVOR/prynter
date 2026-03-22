# 🖨️ Prynter — Token Minter on Robinhood Chain Testnet

Deploy ERC-20 tokens and ERC-721 NFTs on Robinhood Chain Testnet. Mint to any address. Burn tokens. All from a slick Robinhood-inspired UI.

**Live on:** Robinhood Chain Testnet (Chain ID: 46630)

---

## 🗂️ Project Structure

```
prynter/
├── contracts/
│   ├── PrynterERC20Factory.sol
│   └── PrynterERC721Factory.sol
├── scripts/
│   └── deploy.js
├── hardhat.config.js
├── package.json
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── page.tsx
    │   │   ├── layout.tsx
    │   │   └── globals.css
    │   ├── abis/index.ts
    │   └── utils/
    │       ├── wagmiConfig.ts
    │       └── contractAddresses.json
    ├── package.json
    ├── next.config.js
    └── vercel.json
```

---

## 🚀 Step 1: Deploy Smart Contracts

```bash
cd prynter
npm install
```

Create `.env`:
```env
PRIVATE_KEY=your_private_key_here
```

```bash
npm run compile
npm run deploy:testnet
```

Addresses auto-saved to `frontend/src/utils/contractAddresses.json`

---

## 🌐 Step 2: Deploy Frontend to Vercel

```bash
cd frontend
npm install
```

Create `.env.local`:
```env
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
```

**Local dev:**
```bash
npm run dev
```

**Deploy to Vercel:**
```bash
npx vercel --prod
```
Or import the `frontend/` folder on vercel.com.

---

## 🔗 Network Details

| Parameter | Value |
|-----------|-------|
| Chain ID | 46630 |
| RPC URL | https://rpc.testnet.chain.robinhood.com |
| Explorer | https://explorer.testnet.chain.robinhood.com |

---

## 🛠️ Tech Stack

Solidity + Hardhat + OpenZeppelin · Next.js 14 · Wagmi v2 + Viem · RainbowKit · Vercel
