import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#60a5fa";

const ABI = [
  { name: "openLine", type: "function", stateMutability: "payable", inputs: [{ name: "borrower", type: "address" }, { name: "creditLimit", type: "uint256" }, { name: "interestBps", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "draw", type: "function", stateMutability: "nonpayable", inputs: [{ name: "lineId", type: "uint256" }, { name: "amount", type: "uint256" }], outputs: [] },
  { name: "repay", type: "function", stateMutability: "payable", inputs: [{ name: "lineId", type: "uint256" }], outputs: [] },
  { name: "close", type: "function", stateMutability: "nonpayable", inputs: [{ name: "lineId", type: "uint256" }], outputs: [] },
  { name: "getLine", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "lender", type: "address" }, { name: "borrower", type: "address" }, { name: "creditLimit", type: "uint256" }, { name: "drawn", type: "uint256" }, { name: "repaid", type: "uint256" }, { name: "interestBps", type: "uint256" }, { name: "active", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyLines", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getMyLent", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalLines", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type CreditLine = { lender: string; borrower: string; creditLimit: bigint; drawn: bigint; repaid: bigint; interestBps: bigint; active: boolean; createdAt: bigint };

function LineCard({ id, isBorrower }: { id: bigint; isBorrower?: boolean }) {
  const [drawAmt, setDrawAmt] = useState("0.01");
  const [repayAmt, setRepayAmt] = useState("0.01");
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getLine", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const l = data as CreditLine;
  const available = l.creditLimit - l.drawn + l.repaid;
  const utilization = Number(l.creditLimit) > 0 ? Math.round(Number(l.drawn - l.repaid) * 100 / Number(l.creditLimit)) : 0;
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontWeight: 700 }}>Credit Line #{id.toString()}</span>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: l.active ? "#15803d22" : "#1e2533", color: l.active ? "#4ade80" : "#64748b" }}>{l.active ? "Active" : "Closed"}</span>
      </div>
      <div style={{ display: "flex", gap: 16, marginBottom: 8 }}>
        <div><div style={{ fontSize: 12, color: "#64748b" }}>Credit Limit</div><div style={{ fontWeight: 700, color: ACCENT }}>{formatEther(l.creditLimit)} ETH</div></div>
        <div><div style={{ fontSize: 12, color: "#64748b" }}>Available</div><div style={{ fontWeight: 700, color: "#4ade80" }}>{formatEther(available > 0n ? available : 0n)} ETH</div></div>
        <div><div style={{ fontSize: 12, color: "#64748b" }}>Interest</div><div style={{ fontWeight: 700 }}>{Number(l.interestBps) / 100}%</div></div>
      </div>
      <div style={{ height: 6, borderRadius: 3, background: "#1e2533", overflow: "hidden", marginBottom: 12 }}>
        <div style={{ height: "100%", width: `${Math.min(utilization, 100)}%`, background: utilization > 80 ? "#f87171" : ACCENT }} />
      </div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>
        {isBorrower ? `Lender: ${l.lender.slice(0, 14)}...` : `Borrower: ${l.borrower.slice(0, 14)}...`}
        {" • "}{utilization}% utilized
      </div>
      {l.active && isBorrower && (
        <div style={{ display: "flex", gap: 12 }}>
          <div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 4 }}>Draw (ETH)</div>
            <div style={{ display: "flex", gap: 6 }}>
              <input type="number" style={{ ...s.input, marginBottom: 0, width: 100 }} value={drawAmt} onChange={e => setDrawAmt(e.target.value)} step="0.01" />
              <button style={{ ...s.btn, fontSize: 12, padding: "8px 14px", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "draw", args: [id, parseEther(drawAmt || "0")] })} disabled={isPending || isLoading}>Draw</button>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 4 }}>Repay (ETH)</div>
            <div style={{ display: "flex", gap: 6 }}>
              <input type="number" style={{ ...s.input, marginBottom: 0, width: 100 }} value={repayAmt} onChange={e => setRepayAmt(e.target.value)} step="0.01" />
              <button style={{ ...s.btn, background: "#374151", color: "#e2e8f0", fontSize: 12, padding: "8px 14px", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "repay", args: [id], value: parseEther(repayAmt || "0") })} disabled={isPending || isLoading}>Repay</button>
            </div>
          </div>
        </div>
      )}
      {l.active && !isBorrower && (
        <button style={{ ...s.btn, background: "#374151", color: "#94a3b8", fontSize: 12, padding: "6px 14px", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "close", args: [id] })} disabled={isPending || isLoading}>
          Close Line
        </button>
      )}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"borrowing" | "lending" | "open">("borrowing");
  const [form, setForm] = useState({ borrower: "", limit: "0.1", interestBps: "500" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myLines } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyLines" });
  const { data: myLent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyLent" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalLines" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>💳 ArcCredit</div><div style={{ fontSize: 13, color: "#64748b" }}>P2P credit lines on-chain • {total?.toString() ?? 0} lines</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to manage credit</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "borrowing")} onClick={() => setTab("borrowing")}>Borrowing</button>
            <button style={s.tab(tab === "lending")} onClick={() => setTab("lending")}>Lending</button>
            <button style={s.tab(tab === "open")} onClick={() => setTab("open")}>Open Line</button>
          </div>
          {tab === "borrowing" && <div>{(myLines as bigint[])?.length ? (myLines as bigint[]).map(id => <LineCard key={id.toString()} id={id} isBorrower />) : <div style={{ color: "#64748b", padding: 20 }}>No credit lines available</div>}</div>}
          {tab === "lending" && <div>{(myLent as bigint[])?.length ? (myLent as bigint[]).map(id => <LineCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>You haven't opened any credit lines</div>}</div>}
          {tab === "open" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Open a Credit Line</div>
              <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 16 }}>Fund a credit line for a borrower. They can draw up to the limit, and you earn interest on repayments.</div>
              <label style={s.label}>Borrower Address</label>
              <input style={s.input} value={form.borrower} onChange={e => setForm({ ...form, borrower: e.target.value })} placeholder="0x..." />
              <label style={s.label}>Credit Limit (ETH)</label>
              <input type="number" style={s.input} value={form.limit} onChange={e => setForm({ ...form, limit: e.target.value })} step="0.01" />
              <label style={s.label}>Interest Rate (basis points, 100 = 1%)</label>
              <input type="number" style={s.input} value={form.interestBps} onChange={e => setForm({ ...form, interestBps: e.target.value })} />
              <div style={{ fontSize: 13, color: ACCENT, marginBottom: 14 }}>You must deposit {form.limit} ETH to fund this line</div>
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "openLine", args: [form.borrower as `0x${string}`, parseEther(form.limit || "0"), BigInt(form.interestBps)], value: parseEther(form.limit || "0") })} disabled={isPending || confirming}>
                {isPending || confirming ? "Opening..." : "Open Credit Line 💳"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
