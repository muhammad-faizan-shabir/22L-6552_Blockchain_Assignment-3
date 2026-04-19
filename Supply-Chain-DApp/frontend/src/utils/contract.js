import { ethers } from "ethers";

export const CONTRACT_ABI = [
  "event ParticipantRegistered(address indexed participant, uint8 role, string name)",
  "event ProductRegistered(uint256 indexed productId, string name, address indexed manufacturer)",
  "event ProductTransferred(uint256 indexed productId, address indexed from, address indexed to, uint8 newStatus)",
  "event ProductReceiptConfirmed(uint256 indexed productId, address indexed by, uint8 newStatus)",

  "function productCounter() view returns (uint256)",
  "function getProduct(uint256 _productId) view returns (uint256 id, string name, string description, address currentOwner, uint8 status, uint256 createdAt)",
  "function getProductHistory(uint256 _productId) view returns (tuple(address from, address to, uint8 status, uint256 timestamp, string note)[])",
  "function getAllProductIds() view returns (uint256[])",
  "function getMyRole() view returns (uint8, string)",
  "function getParticipant(address _addr) view returns (uint8 role, string name, bool registered)",
  "function getProductCount() view returns (uint256)",

  "function selfRegister(uint8 _role, string _name)",
  "function registerProduct(string _name, string _description) returns (uint256)",
  "function transferProduct(uint256 _productId, address _to, string _note)",
  "function confirmReceipt(uint256 _productId)",
];

export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || "";

// Gas overrides for Polygon Amoy — minimum tip is 25 gwei
export const GAS_OVERRIDES = {
  maxPriorityFeePerGas: ethers.parseUnits("30", "gwei"),
  maxFeePerGas: ethers.parseUnits("35", "gwei"),
};

export const ROLES = { 0: "None", 1: "Manufacturer", 2: "Distributor", 3: "Retailer", 4: "Customer" };

export const STATUSES = {
  0: "Manufactured",
  1: "In Transit",
  2: "At Distributor",
  3: "At Retailer",
  4: "Delivered",
};

export const STATUS_BADGE = {
  0: "badge-manufactured",
  1: "badge-transit",
  2: "badge-distributor",
  3: "badge-retailer",
  4: "badge-delivered",
};

export const ROLE_BADGE = {
  1: "badge-role-mfr",
  2: "badge-role-dist",
  3: "badge-role-retail",
  4: "badge-role-cust",
};

export const STATUS_ICON = { 0: "⚙️", 1: "🚚", 2: "🏭", 3: "🏪", 4: "✅" };
export const ROLE_ICON   = { 0: "❓", 1: "🏭", 2: "🚚", 3: "🏪", 4: "👤" };

export async function getProviderAndSigner() {
  if (!window.ethereum) throw new Error("MetaMask not found. Please install MetaMask.");
  await window.ethereum.request({ method: "eth_requestAccounts" });
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  return { provider, signer };
}

export function getContract(signerOrProvider, address) {
  return new ethers.Contract(address, CONTRACT_ABI, signerOrProvider);
}

export function shortAddr(addr) {
  if (!addr || addr === ethers.ZeroAddress) return "—";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function formatTimestamp(ts) {
  return new Date(Number(ts) * 1000).toLocaleString();
}

export function formatError(err) {
  if (err?.reason) return err.reason;
  if (err?.message) {
    const m1 = err.message.match(/reason="([^"]+)"/);
    if (m1) return m1[1];
    const m2 = err.message.match(/reverted with reason string '([^']+)'/);
    if (m2) return m2[1];
    if (err.message.includes("too many errors") || err.message.includes("coalesce")) {
      return "RPC rate limit hit. Please wait a moment and try again.";
    }
    return err.message.split("\n")[0].slice(0, 150);
  }
  return "Transaction failed";
}
