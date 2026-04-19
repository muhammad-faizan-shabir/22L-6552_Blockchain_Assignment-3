import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import {
  getProviderAndSigner, getContract, CONTRACT_ADDRESS, GAS_OVERRIDES,
  ROLES, STATUSES, STATUS_BADGE, ROLE_BADGE, STATUS_ICON, ROLE_ICON,
  shortAddr, formatTimestamp, formatError,
} from "./utils/contract.js";

// ─── Small reusable components ────────────────────────────────────────────────

function Spinner({ size = 16 }) {
  return <div className="spinner" style={{ width: size, height: size }} />;
}

function Alert({ type = "info", children, onClose }) {
  const icons = { success: "✓", error: "✕", info: "ℹ", warn: "⚠" };
  return (
    <div className={`alert alert-${type} fade-in`} style={{ marginBottom: 12 }}>
      <span style={{ fontWeight: 700, flexShrink: 0 }}>{icons[type]}</span>
      <span style={{ flex: 1 }}>{children}</span>
      {onClose && (
        <button onClick={onClose} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontSize: 16, lineHeight: 1 }}>×</button>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  return <span className={`badge ${STATUS_BADGE[status] || ""}`}>{STATUS_ICON[status]} {STATUSES[status]}</span>;
}

function RoleBadge({ role }) {
  if (!role || role === 0) return <span style={{ color: "var(--text-muted)" }}>—</span>;
  return <span className={`badge ${ROLE_BADGE[role] || ""}`}>{ROLE_ICON[role]} {ROLES[role]}</span>;
}

// ─── Product Card ─────────────────────────────────────────────────────────────

function ProductCard({ product, onViewHistory, onTransfer, onConfirmReceipt, userRole, userAddress }) {
  const isOwner    = product.currentOwner?.toLowerCase() === userAddress?.toLowerCase();
  const isCustomer = userRole === 4;
  // Can transfer only if owner, not customer, and status is not InTransit(1) or Delivered(4)
  const canTransfer = isOwner && !isCustomer && product.status !== 1 && product.status !== 4;
  // Can confirm receipt if owner and product is InTransit(1) and not manufacturer
  const canConfirm = isOwner && product.status === 1 && userRole !== 1;

  return (
    <div className="card fade-in" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4, letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Product #{product.id.toString()}
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700 }}>{product.name}</div>
        </div>
        <StatusBadge status={Number(product.status)} />
      </div>

      <p style={{ color: "var(--text-secondary)", fontSize: 13, lineHeight: 1.5 }}>{product.description}</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <div style={{ background: "var(--bg-panel)", borderRadius: 4, padding: "8px 10px", border: "1px solid var(--border)" }}>
          <div style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3 }}>Owner</div>
          <div style={{ fontSize: 12, color: isOwner ? "var(--accent)" : "var(--text-secondary)" }}>
            {isOwner ? "You" : shortAddr(product.currentOwner)}
          </div>
        </div>
        <div style={{ background: "var(--bg-panel)", borderRadius: 4, padding: "8px 10px", border: "1px solid var(--border)" }}>
          <div style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3 }}>Created</div>
          <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{formatTimestamp(product.createdAt)}</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn btn-secondary btn-sm" onClick={() => onViewHistory(product.id)}>📋 History</button>
        {canTransfer && (
          <button className="btn btn-primary btn-sm" onClick={() => onTransfer(product)}>↗ Transfer</button>
        )}
        {canConfirm && (
          <button className="btn btn-sm" style={{ borderColor: "var(--green-dim)", color: "var(--green)", background: "transparent" }} onClick={() => onConfirmReceipt(product.id)}>
            ✅ Confirm Receipt
          </button>
        )}
      </div>
    </div>
  );
}

// ─── History Modal ────────────────────────────────────────────────────────────

function HistoryModal({ productId, history, onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(5,10,14,0.92)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20, backdropFilter: "blur(4px)" }}>
      <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-bright)", borderRadius: "var(--radius-lg)", padding: 28, maxWidth: 600, width: "100%", maxHeight: "80vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: 20 }}>Audit Trail</h2>
            <p style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 3 }}>Product #{productId?.toString()}</p>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "1px solid var(--border)", color: "var(--text-muted)", width: 32, height: 32, borderRadius: 4, cursor: "pointer", fontSize: 16 }}>×</button>
        </div>

        {history.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>No history available.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {history.map((entry, i) => (
              <div key={i} style={{ display: "flex", gap: 16, paddingBottom: 20 }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--bg-raised)", border: `2px solid ${i === 0 ? "var(--accent)" : "var(--border-bright)"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0 }}>
                    {STATUS_ICON[Number(entry.displayStatus ?? entry.status)]}
                  </div>
                  {i < history.length - 1 && <div style={{ width: 2, flex: 1, background: "var(--border)", marginTop: 4 }} />}
                </div>
                <div style={{ flex: 1, paddingTop: 4 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <StatusBadge status={Number(entry.displayStatus ?? entry.status)} />
                    <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{formatTimestamp(entry.timestamp)}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 4 }}>
                    {entry.from === ethers.ZeroAddress
                      ? <span style={{ color: "var(--accent)" }}>Origin</span>
                      : <><span style={{ color: "var(--text-muted)" }}>From:</span> {entry.from}</>}
                    {entry.from !== entry.to && <> → {entry.to}</>}
                  </div>
                  {entry.note && (
                    <div style={{ fontSize: 12, color: "var(--text-muted)", fontStyle: "italic", background: "var(--bg-panel)", padding: "5px 10px", borderRadius: 4, borderLeft: "2px solid var(--border-bright)" }}>
                      "{entry.note}"
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Transfer Modal ───────────────────────────────────────────────────────────

function TransferModal({ product, onClose, onTransfer, loading }) {
  const [toAddr, setToAddr] = useState("");
  const [note, setNote]     = useState("");

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(5,10,14,0.92)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20, backdropFilter: "blur(4px)" }}>
      <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-bright)", borderRadius: "var(--radius-lg)", padding: 28, maxWidth: 480, width: "100%" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: 20 }}>Transfer Product</h2>
            <p style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 3 }}>{product?.name} (#{product?.id?.toString()})</p>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "1px solid var(--border)", color: "var(--text-muted)", width: 32, height: 32, borderRadius: 4, cursor: "pointer", fontSize: 16 }}>×</button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Recipient Wallet Address</label>
            <input className="input" placeholder="0x..." value={toAddr} onChange={e => setToAddr(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Transfer Note (optional)</label>
            <input className="input" placeholder="e.g. Shipped via courier, tracking #123" value={note} onChange={e => setNote(e.target.value)} />
          </div>
          <button className="btn btn-primary" disabled={!toAddr || loading} onClick={() => onTransfer(product.id, toAddr, note)}>
            {loading ? <><Spinner /> Processing...</> : "↗ Confirm Transfer"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Participant Lookup ───────────────────────────────────────────────────────

function ParticipantLookup({ contract }) {
  const [addr, setAddr]     = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState(null);

  async function lookup() {
    if (!ethers.isAddress(addr)) { setError("Invalid address"); return; }
    setLoading(true); setError(null); setResult(null);
    try {
      const [role, name, registered] = await contract.getParticipant(addr);
      setResult({ role: Number(role), name, registered });
    } catch (err) { setError(formatError(err)); }
    setLoading(false);
  }

  return (
    <div style={{ maxWidth: 480 }}>
      <div className="card">
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <input className="input" placeholder="0x..." value={addr} onChange={e => setAddr(e.target.value)} style={{ flex: 1 }} onKeyDown={e => e.key === "Enter" && lookup()} />
          <button className="btn btn-secondary" onClick={lookup} disabled={loading}>{loading ? <Spinner /> : "Lookup"}</button>
        </div>
        {error && <Alert type="error">{error}</Alert>}
        {result && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Status</span>
              <span style={{ color: result.registered ? "var(--green)" : "var(--red)", fontSize: 13 }}>
                {result.registered ? "✓ Registered" : "✕ Not Registered"}
              </span>
            </div>
            {result.registered && <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Role</span>
                <RoleBadge role={result.role} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Name</span>
                <span style={{ fontSize: 13 }}>{result.name}</span>
              </div>
            </>}
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ fontFamily: "var(--font-display)", fontSize: 16, marginBottom: 14 }}>📋 Role Descriptions</h3>
        {[
          { role: 1, desc: "Creates and registers new products on the blockchain" },
          { role: 2, desc: "Receives from manufacturer, ships to retailers" },
          { role: 3, desc: "Receives from distributor, sells to customers" },
          { role: 4, desc: "Final recipient — confirms product delivery" },
        ].map(({ role, desc }) => (
          <div key={role} style={{ display: "flex", gap: 12, marginBottom: 12, alignItems: "flex-start" }}>
            <RoleBadge role={role} />
            <span style={{ fontSize: 12, color: "var(--text-muted)", flex: 1 }}>{desc}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [account, setAccount]     = useState(null);
  const [network, setNetwork]     = useState(null);
  const [contract, setContract]   = useState(null);
  const [myRole, setMyRole]       = useState(0);
  const [myName, setMyName]       = useState("");
  const [products, setProducts]   = useState([]);
  const [loading, setLoading]     = useState(false);
  const [globalMsg, setGlobalMsg] = useState(null);
  const [tab, setTab]             = useState("products");

  const [historyModal, setHistoryModal]   = useState(null);
  const [transferModal, setTransferModal] = useState(null);

  // Register product form
  const [regName, setRegName] = useState("");
  const [regDesc, setRegDesc] = useState("");

  // Self-register form
  const [selfRole, setSelfRole] = useState("4");
  const [selfName, setSelfName] = useState("");

  // ─── Connect Wallet ────────────────────────────────────────────────────────

  const connectWallet = useCallback(async () => {
    try {
      const { provider, signer } = await getProviderAndSigner();
      const addr = await signer.getAddress();
      const net  = await provider.getNetwork();
      setAccount(addr);
      setNetwork({ name: net.name, chainId: net.chainId.toString() });

      if (CONTRACT_ADDRESS) {
        setContract(getContract(signer, CONTRACT_ADDRESS));
      }
    } catch (err) {
      setGlobalMsg({ type: "error", text: formatError(err) });
    }
  }, []);

  // ─── Auto-connect on page load ─────────────────────────────────────────────

  useEffect(() => {
    if (!window.ethereum) return;
    // Auto-connect if MetaMask already has a connected account
    window.ethereum.request({ method: "eth_accounts" }).then(accounts => {
      if (accounts.length > 0) connectWallet();
    });
  }, [connectWallet]);

  // ─── Listen for account / network changes ──────────────────────────────────

  useEffect(() => {
    if (!window.ethereum) return;
    const handleChange = () => window.location.reload();
    window.ethereum.on("accountsChanged", handleChange);
    window.ethereum.on("chainChanged", handleChange);
    return () => {
      window.ethereum.removeListener("accountsChanged", handleChange);
      window.ethereum.removeListener("chainChanged", handleChange);
    };
  }, []);

  // ─── Load on-chain data ────────────────────────────────────────────────────

  const loadMyRole = useCallback(async () => {
    if (!contract || !account) return;
    try {
      const [role, name] = await contract.getMyRole();
      setMyRole(Number(role));
      setMyName(name);
    } catch { setMyRole(0); setMyName(""); }
  }, [contract, account]);

  const loadProducts = useCallback(async () => {
    if (!contract) return;
    try {
      const ids = await contract.getAllProductIds();
      const fetched = await Promise.all(
        ids.map(async (id) => {
          const [pid, name, description, currentOwner, status, createdAt] = await contract.getProduct(id);
          return { id: pid, name, description, currentOwner, status: Number(status), createdAt };
        })
      );
      setProducts([...fetched].reverse());
    } catch (err) { console.error("loadProducts:", err); }
  }, [contract]);

  useEffect(() => {
    if (contract && account) { loadMyRole(); loadProducts(); }
  }, [contract, account, loadMyRole, loadProducts]);

  // ─── Actions ───────────────────────────────────────────────────────────────

  async function handleRegisterProduct(e) {
    e.preventDefault();
    if (!regName.trim()) return;
    setLoading(true);
    try {
      const tx = await contract.registerProduct(regName.trim(), regDesc.trim(), GAS_OVERRIDES);
      setGlobalMsg({ type: "info", text: "Transaction submitted. Waiting for confirmation..." });
      await tx.wait();
      setGlobalMsg({ type: "success", text: `✅ Product "${regName}" registered on Polygon!` });
      setRegName(""); setRegDesc("");
      await loadProducts();
    } catch (err) { setGlobalMsg({ type: "error", text: formatError(err) }); }
    setLoading(false);
  }

  async function handleSelfRegister(e) {
    e.preventDefault();
    if (!selfName.trim()) return;
    setLoading(true);
    try {
      const tx = await contract.selfRegister(parseInt(selfRole), selfName.trim(), GAS_OVERRIDES);
      setGlobalMsg({ type: "info", text: "Transaction submitted. Waiting for confirmation..." });
      await tx.wait();
      setGlobalMsg({ type: "success", text: `✅ You are now registered as ${ROLES[selfRole]}!` });
      setSelfName("");
      await loadMyRole();
    } catch (err) { setGlobalMsg({ type: "error", text: formatError(err) }); }
    setLoading(false);
  }

  async function handleViewHistory(productId) {
    try {
      const hist = await contract.getProductHistory(productId);
      const enriched = await Promise.all(hist.map(async (entry) => ({
        from: entry.from,
        to: entry.to,
        status: entry.status,
        timestamp: entry.timestamp,
        note: entry.note,
        displayStatus: Number(entry.status),
      })));
      setHistoryModal({ productId, history: enriched });
    } catch (err) { setGlobalMsg({ type: "error", text: formatError(err) }); }
  }

  async function handleTransfer(productId, toAddr, note) {
    setLoading(true);
    try {
      const tx = await contract.transferProduct(productId, toAddr, note || "No note", GAS_OVERRIDES);
      setGlobalMsg({ type: "info", text: "Transaction submitted. Waiting for confirmation..." });
      await tx.wait();
      setGlobalMsg({ type: "success", text: "✅ Product transferred — now In Transit!" });
      setTransferModal(null);
      await loadProducts();
    } catch (err) { setGlobalMsg({ type: "error", text: formatError(err) }); }
    setLoading(false);
  }

  async function handleConfirmReceipt(productId) {
    setLoading(true);
    try {
      const tx = await contract.confirmReceipt(productId, GAS_OVERRIDES);
      setGlobalMsg({ type: "info", text: "Transaction submitted. Waiting for confirmation..." });
      await tx.wait();
      setGlobalMsg({ type: "success", text: "✅ Receipt confirmed!" });
      await loadProducts();
    } catch (err) { setGlobalMsg({ type: "error", text: formatError(err) }); }
    setLoading(false);
  }

  const isAmoy = network?.chainId === "80002";

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>

      {/* HEADER */}
      <header style={{ borderBottom: "1px solid var(--border)", background: "var(--bg-panel)", padding: "0 24px", position: "sticky", top: 0, zIndex: 100, backdropFilter: "blur(8px)" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 8, height: 8, background: "var(--accent)", borderRadius: "50%", animation: "pulse-glow 2s ease-in-out infinite" }} />
              <span style={{ fontWeight: 800, fontSize: 20, letterSpacing: "-0.02em" }}>
                Muhammad Faizan Shabir | <span style={{ color: "var(--accent)" }}>22L-6552</span>
              </span>
            </div>
            <div style={{ fontSize: 10, color: "var(--text-muted)", letterSpacing: "0.12em", marginTop: 1, textTransform: "uppercase" }}>
               Supply-Chain-DApp | Polygon Amoy Network
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {account && myRole > 0 && (
              <div style={{ textAlign: "right" }}>
                <RoleBadge role={myRole} />
                <div style={{ fontSize: 18, color: "var(--text-muted)", marginTop: 3 }}>{myName}</div>
              </div>
            )}
            {!account ? (
              <button className="btn btn-primary" onClick={connectWallet}>⬡ Connect MetaMask</button>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {!isAmoy && (
                  <div style={{ fontSize: 11, color: "var(--amber)", border: "1px solid var(--amber-dim)", padding: "4px 10px", borderRadius: 4 }}>
                    ⚠️ Switch to Polygon Amoy
                  </div>
                )}
                <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 12px", background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 4 }}>
                  <div style={{ width: 6, height: 6, background: isAmoy ? "var(--green)" : "var(--amber)", borderRadius: "50%" }} />
                  <span style={{ fontSize: 15, color: isAmoy ? "var(--green)" : "var(--amber)" }}>
                    {account}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* CONTRACT ADDRESS BAR */}
      <div style={{ background: "var(--bg-deep)", borderBottom: "1px solid var(--border)", padding: "5px 24px" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 15, color: "var(--text-muted)" }}>
            Contract: <code style={{ color: "var(--accent)" }}>{CONTRACT_ADDRESS ? CONTRACT_ADDRESS : "Not set — add VITE_CONTRACT_ADDRESS to frontend/.env"}</code>
          </span>
          <span style={{ fontSize: 15, color: "var(--text-muted)" }}>
            <code style={{ color: "var(--text-secondary)" }}>muhammad_faizan_shabir.sol</code>
          </span>
        </div>
      </div>

      {/* MAIN */}
      <main style={{ flex: 1, padding: "24px", maxWidth: 1200, width: "100%", margin: "0 auto" }}>

        {globalMsg && <Alert type={globalMsg.type} onClose={() => setGlobalMsg(null)}>{globalMsg.text}</Alert>}

        {/* NOT CONNECTED */}
        {!account && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 420, gap: 24, textAlign: "center" }}>
            <div style={{ fontSize: 64 }}>⬡</div>
            <div>
              <h1 style={{ fontFamily: "var(--font-display)", fontSize: 32, marginBottom: 10 }}>
                Supply Chain <span style={{ color: "var(--accent)" }}>DApp</span>
              </h1>
              <p style={{ color: "var(--text-secondary)", marginBottom: 6 }}>Transparent · Traceable · Tamper-proof</p>
              <p style={{ color: "var(--text-muted)", fontSize: 12 }}>Muhammad Faizan Shabir · Polygon Amoy · Hardhat</p>
            </div>
            <button className="btn btn-primary" style={{ fontSize: 14, padding: "14px 32px" }} onClick={connectWallet}>
              ⬡ Connect MetaMask
            </button>
          </div>
        )}

        {/* CONNECTED */}
        {account && (
          <>
            {/* Wrong network warning */}
            {!isAmoy && (
              <Alert type="warn">
                You are not on Polygon Amoy Testnet (Chain ID 80002). Please switch networks in MetaMask.
              </Alert>
            )}

            {/* Not registered — show self-register form */}
            {myRole === 0 && (
              <div className="card" style={{ border: "1px solid var(--amber-dim)", marginBottom: 24 }}>
                <h3 style={{ fontFamily: "var(--font-display)", marginBottom: 8 }}>⚠️ You are not registered</h3>
                <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 16 }}>
                  Register yourself to interact with the supply chain.
                </p>
                <form onSubmit={handleSelfRegister} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
                  <div className="form-group" style={{ flex: 2, minWidth: 160 }}>
                    <label className="form-label">Your Name</label>
                    <input className="input" placeholder="e.g. John Doe" value={selfName} onChange={e => setSelfName(e.target.value)} required />
                  </div>
                  <div className="form-group" style={{ flex: 1, minWidth: 140 }}>
                    <label className="form-label">Role</label>
                    <select className="input" value={selfRole} onChange={e => setSelfRole(e.target.value)}>
                      <option value="1">Manufacturer</option>
                      <option value="2">Distributor</option>
                      <option value="3">Retailer</option>
                      <option value="4">Customer</option>
                    </select>
                  </div>
                  <button className="btn btn-primary" type="submit" disabled={loading || !selfName.trim()}>
                    {loading ? <><Spinner size={14} /> Registering...</> : "Register"}
                  </button>
                </form>
              </div>
            )}

            {/* Tabs */}
            <div style={{ marginBottom: 24 }}>
              <div className="tab-nav">
                {[
                  { id: "products",  label: "📦 Products" },
                  { id: "register",  label: "⚙️ Register Product", hidden: myRole !== 1 },
                  { id: "participants", label: "👥 Participants" },
                ].filter(t => !t.hidden).map(t => (
                  <button key={t.id} className={`tab-btn ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* PRODUCTS TAB */}
            {tab === "products" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <h2 style={{ fontFamily: "var(--font-display)", fontSize: 22 }}>
                    Supply Chain <span style={{ color: "var(--accent)" }}>Products</span>
                  </h2>
                  <button className="btn btn-secondary btn-sm" onClick={loadProducts}>↻ Refresh</button>
                </div>
                {products.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>📦</div>
                    <p>No products registered yet.</p>
                    {myRole === 1 && <p style={{ fontSize: 13, marginTop: 6 }}>Go to "Register Product" tab to add one.</p>}
                  </div>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
                    {products.map(p => (
                      <ProductCard
                        key={p.id.toString()}
                        product={p}
                        onViewHistory={handleViewHistory}
                        onTransfer={setTransferModal}
                        onConfirmReceipt={handleConfirmReceipt}
                        userRole={myRole}
                        userAddress={account}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* REGISTER PRODUCT TAB (Manufacturer only) */}
            {tab === "register" && myRole === 1 && (
              <div style={{ maxWidth: 560 }}>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: 22, marginBottom: 20 }}>
                  Register <span style={{ color: "var(--accent)" }}>New Product</span>
                </h2>

                <div className="card" style={{ marginBottom: 20 }}>
                  <h3 style={{ fontFamily: "var(--font-display)", marginBottom: 16, fontSize: 16 }}>Product Details</h3>
                  <form onSubmit={handleRegisterProduct} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <div className="form-group">
                      <label className="form-label">Product Name</label>
                      <input className="input" placeholder="e.g. Laptop Pro X1" value={regName} onChange={e => setRegName(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <input className="input" placeholder="e.g. High-performance laptop for professionals" value={regDesc} onChange={e => setRegDesc(e.target.value)} />
                    </div>
                    <button className="btn btn-primary" type="submit" disabled={loading || !regName.trim()}>
                      {loading ? <><Spinner size={14} /> Registering on Blockchain...</> : "⚙️ Register Product"}
                    </button>
                  </form>
                </div>

                
              </div>
            )}

            {/* PARTICIPANTS TAB */}
            {tab === "participants" && <ParticipantLookup contract={contract} />}
          </>
        )}
      </main>

      {/* FOOTER */}
      <footer style={{ borderTop: "1px solid var(--border)", padding: "14px 24px", textAlign: "center" }}>
        <p style={{ fontSize: 11, color: "var(--text-muted)" }}>
          Supply Chain DApp · <strong style={{ color: "var(--text-secondary)" }}>Muhammad Faizan Shabir</strong> · Polygon Amoy Testnet · Hardhat + Ethers.js + React
        </p>
      </footer>

      {/* MODALS */}
      {historyModal && (
        <HistoryModal productId={historyModal.productId} history={historyModal.history} onClose={() => setHistoryModal(null)} />
      )}
      {transferModal && (
        <TransferModal product={transferModal} onClose={() => setTransferModal(null)} onTransfer={handleTransfer} loading={loading} />
      )}
    </div>
  );
}
