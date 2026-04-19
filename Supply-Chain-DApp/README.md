# Supply Chain Management DApp
### Muhammad Faizan Shabir · Polygon Amoy Testnet · Hardhat

---

## Prerequisites

| Tool | Install |
|------|---------|
| Node.js (≥ 18) | https://nodejs.org |
| MetaMask browser extension | https://metamask.io |

---

## Step 1 — Add Polygon Amoy to MetaMask

Go to **https://chainlist.org**, search **"Amoy"**, click **Add to MetaMask**.

Or add manually in MetaMask → Networks → Add Network:

| Field | Value |
|-------|-------|
| Network Name | Polygon Amoy Testnet |
| RPC URL | https://rpc-amoy.polygon.technology |
| Chain ID | 80002 |
| Symbol | MATIC |
| Explorer | https://amoy.polygonscan.com |

---

## Step 2 — Get Test MATIC

1. Switch MetaMask to **Polygon Amoy Testnet**
2. Copy your wallet address
3. Go to **https://faucet.polygon.technology** → paste address → request MATIC
4. Wait 1–2 minutes (you need at least 0.1 MATIC)

---

## Step 3 — Export Your Private Key

MetaMask → Click account → Three dots → **Account Details** → **Show Private Key**

> ⚠️ Never share or commit your private key.

---

## Step 4 — Install & Compile

```bash
cd supply-chain-dapp
npm install
npx hardhat compile
```

---

## Step 5 — Set Root .env

Copy the example and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```env
PRIVATE_KEY=your_private_key_without_0x
POLYGON_AMOY_RPC_URL=https://polygon-amoy.blockpi.network/v1/rpc/public
```

---

## Step 6 — Deploy to Polygon Amoy

```bash
npm run deploy:amoy
```

You will see:
```
✅ Contract deployed at: 0xAbCd1234...
Explorer: https://amoy.polygonscan.com/address/0xAbCd1234...
```

**Copy the contract address.**

---

## Step 7 — Set Frontend .env

Inside the `frontend/` folder, create a `.env` file:

```bash
cd frontend
cp .env.example .env
```

Edit `frontend/.env`:

```env
VITE_CONTRACT_ADDRESS=0xYourDeployedContractAddress
VITE_RPC_URL=https://polygon-amoy.blockpi.network/v1/rpc/public
```

---

## Step 8 — Start the Frontend

```bash
# Inside the frontend/ folder
npm install
npm run dev
```

Open **http://localhost:3000**

---

## Step 9 — Using the DApp

1. MetaMask auto-connects if already authorized, otherwise click **Connect MetaMask**
2. Make sure MetaMask is on **Polygon Amoy Testnet** — the app shows a warning if not
3. **Register yourself** — pick role + name → click Register → approve MetaMask transaction
4. **Manufacturer** → go to "Register Product" tab → fill in details → Register Product
5. **Transfer** → find a product you own → click ↗ Transfer → enter recipient address → confirm
6. **History** → click 📋 on any product to see the full immutable audit trail
7. **Customer** → click ✅ Mark Delivered to finalize the supply chain

---

## Role Permissions

| Role | Can Do |
|------|--------|
| Manufacturer | Register products, transfer to distributor |
| Distributor | Transfer products to retailer |
| Retailer | Transfer products to customer |
| Customer | Confirm delivery (Mark Delivered) |

> The deployer wallet is automatically the **Manufacturer** and **contract owner**.
> Only the contract owner can register other participants directly (others can self-register).

---

## Supply Chain Flow

```
Manufacturer → Distributor → Retailer → Customer
(registers)    (receives)    (receives)  (confirms delivery)
```

Each step is recorded permanently on the Polygon blockchain.

---

## RPC Fallback Options

If you get rate limit errors, try switching the RPC in both `.env` files:

```env
# Option 1 (default)
POLYGON_AMOY_RPC_URL=https://polygon-amoy.blockpi.network/v1/rpc/public

# Option 2
POLYGON_AMOY_RPC_URL=https://polygon-amoy-rpc.publicnode.com

# Option 3 (official, higher rate limits)
POLYGON_AMOY_RPC_URL=https://rpc-amoy.polygon.technology
```

No redeployment needed — just restart `npm run dev`.

---

## Running Tests (Optional)

```bash
# From the root supply-chain-dapp/ folder
npm test
```

---

## Troubleshooting

| Error | Fix |
|-------|-----|
| Gas price too low | Already fixed — hardhat.config.js uses 30 gwei |
| RPC rate limit | Change RPC URL in `.env` files (see above) |
| Wrong network warning | Switch MetaMask to Polygon Amoy (Chain ID 80002) |
| Not registered error | Self-register in the app before any action |
| MetaMask won't auto-connect | Click Connect MetaMask button manually |

---

*Muhammad Faizan Shabir · Supply Chain DApp · Polygon Amoy · Hardhat · React · Ethers.js*
