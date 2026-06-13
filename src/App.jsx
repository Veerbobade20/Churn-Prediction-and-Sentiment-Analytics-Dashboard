import { useState, useEffect, useRef, useCallback } from "react";
import { LineChart, Line, BarChart, Bar, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";

// ─── Shared Rich Tooltip Style ─────────────────────────────────────────────
const TT_STYLE = {
  contentStyle: {
    background: "rgba(10,14,28,0.97)",
    border: "1.5px solid rgba(255,209,102,0.6)",
    borderRadius: 12,
    color: "#fff",
    fontSize: 13,
    padding: "11px 15px",
    boxShadow: "0 8px 32px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,209,102,0.08), inset 0 1px 0 rgba(255,255,255,0.06)",
    backdropFilter: "blur(12px)",
    minWidth: 140,
  },
  labelStyle: { color: "#ffd166", fontWeight: 800, marginBottom: 7, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.8px", borderBottom: "1px solid rgba(255,209,102,0.18)", paddingBottom: 5 },
  itemStyle: { color: "#e8e8ff", fontSize: 13, fontWeight: 600, padding: "1px 0" },
  cursor: { fill: "rgba(255,209,102,0.05)", stroke: "rgba(255,209,102,0.3)", strokeWidth: 1.5 },
  wrapperStyle: { zIndex: 99999, outline: "none", pointerEvents: "none", filter: "drop-shadow(0 4px 16px rgba(0,0,0,0.6))" },
};

// ─── Synthetic Dataset ─────────────────────────────────────────────────────
const generateCustomers = () => {
  const names = ["Arjun Sharma","Priya Patel","Ravi Kumar","Sneha Iyer","Vikram Singh","Ananya Rao","Deepak Nair","Kavya Reddy","Manish Gupta","Pooja Mehta","Rohit Joshi","Sunita Verma","Amit Das","Lakshmi Pillai","Nikhil Shah","Divya Agarwal","Kiran Bose","Neha Mishra","Suresh Nambiar","Anjali Kapoor","Harish Pandey","Meena Subramaniam","Vinod Tiwari","Swati Choudhary","Rajesh Sinha","Alok Tripathi","Smita Desai","Prasad Hegde","Geeta Yadav","Tarun Malhotra","Farhan Akhtar","Shreya Ghosh","Naveen Krishnan","Rekha Bhatt","Ashok Chauhan","Nandita Mitra","Sanjay Dubey","Usha Shetty","Mohan Patil","Sumitra Narayanan"];
  const plans = ["Basic","Standard","Premium","Enterprise"];
  const regions = ["North","South","East","West","Central"];
  const sources = ["Organic","Referral","Paid Ad","Social Media","Partnership"];
  const sentiments = [
    "The platform keeps crashing and support takes forever to respond. Very frustrated.",
    "Great features but pricing feels too high for what we get.",
    "Love the product! Intuitive and saves so much time every day.",
    "Billing issues for 3 months now. Seriously considering switching.",
    "Onboarding was rough but now it's indispensable to our workflow.",
    "Performance degraded significantly in the last update.",
    "Customer support team is amazing and very responsive!",
    "Missing key features our team needs. Competitors have them.",
    "Excellent value for money, would highly recommend.",
    "Too many bugs. Not reliable enough for production use.",
  ];
  return Array.from({ length: 40 }, (_, i) => {
    const tenure = Math.floor(Math.random() * 36) + 1;
    const loginFreq = Math.floor(Math.random() * 30) + 1;
    const supportTickets = Math.floor(Math.random() * 8);
    const planIdx = Math.floor(Math.random() * 4);
    const npsScore = Math.floor(Math.random() * 10) + 1;
    const paymentDelays = Math.floor(Math.random() * 4);
    const featureUsage = Math.floor(Math.random() * 100) + 1;
    let logit = -2.5 + (30 - loginFreq) * 0.08 + supportTickets * 0.35 + (10 - npsScore) * 0.2
      + paymentDelays * 0.45 + (planIdx === 0 ? 0.6 : planIdx === 1 ? 0.2 : -0.3)
      + (tenure < 6 ? 0.8 : tenure > 24 ? -0.6 : 0) + (100 - featureUsage) * 0.015;
    const churnScore = Math.round(Math.min(0.97, Math.max(0.03, 1 / (1 + Math.exp(-logit)))) * 100);
    const monthlyRevenue = [29, 79, 149, 499][planIdx];
    return {
      id: i + 1, name: names[i], plan: plans[planIdx], planIdx, tenure, loginFreq,
      supportTickets, npsScore, paymentDelays, featureUsage, discount: 0, churnScore,
      churnProb: churnScore / 100, region: regions[Math.floor(Math.random() * 5)],
      source: sources[Math.floor(Math.random() * 5)], monthlyRevenue, ltv: monthlyRevenue * tenure,
      joinDate: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toLocaleDateString("en-IN"),
      feedback: sentiments[Math.floor(Math.random() * sentiments.length)],
      status: churnScore >= 70 ? "High Risk" : churnScore >= 40 ? "Medium Risk" : "Stable",
    };
  });
};

const DEFAULT_CUSTOMERS = generateCustomers();
const DEFAULT_TREND = [
  { month: "Jan", churnRate: 8.2, revenue: 48200, newUsers: 120, activeUsers: 580 },
  { month: "Feb", churnRate: 9.1, revenue: 45800, newUsers: 95, activeUsers: 561 },
  { month: "Mar", churnRate: 7.4, revenue: 51200, newUsers: 140, activeUsers: 572 },
  { month: "Apr", churnRate: 10.2, revenue: 43100, newUsers: 88, activeUsers: 540 },
  { month: "May", churnRate: 11.5, revenue: 39800, newUsers: 72, activeUsers: 510 },
  { month: "Jun", churnRate: 9.8, revenue: 44200, newUsers: 105, activeUsers: 520 },
];

// ─── Helpers ───────────────────────────────────────────────────────────────
const getRiskColor = s => s >= 70 ? "#ff4d6d" : s >= 40 ? "#f9a825" : "#00e5a0";
const getRiskBg = s => s >= 70 ? "rgba(255,77,109,0.12)" : s >= 40 ? "rgba(249,168,37,0.12)" : "rgba(0,229,160,0.12)";

// ─── CSV Parser ────────────────────────────────────────────────────────────
const parseCSV = (text) => {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return null;
  const headers = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, ""));
  const rows = lines.slice(1).map((line, i) => {
    const vals = line.split(",").map(v => v.trim().replace(/^"|"$/g, ""));
    const obj = {};
    headers.forEach((h, j) => { obj[h] = vals[j] ?? ""; });
    const planMap = { basic: 0, standard: 1, premium: 2, enterprise: 3 };
    const planRaw = (obj.plan || obj.subscription_plan || obj.tier || "basic").toLowerCase();
    const planIdx = planMap[planRaw] ?? 0;
    const plans = ["Basic", "Standard", "Premium", "Enterprise"];
    const g = (keys, fallback) => {
      for (const k of keys) { const v = parseFloat(obj[k]); if (!isNaN(v)) return v; }
      return fallback;
    };
    const tenure = g(["tenure", "tenure_months", "months_active"], Math.floor(Math.random() * 36) + 1);
    const loginFreq = g(["login_freq", "login_frequency", "logins_per_month"], Math.floor(Math.random() * 30) + 1);
    const supportTickets = g(["support_tickets", "open_tickets", "tickets"], Math.floor(Math.random() * 8));
    const npsScore = g(["nps", "nps_score", "net_promoter_score"], Math.floor(Math.random() * 10) + 1);
    const paymentDelays = g(["payment_delays", "late_payments"], Math.floor(Math.random() * 4));
    const featureUsage = g(["feature_usage", "feature_usage_pct", "usage_pct"], Math.floor(Math.random() * 100) + 1);
    let churnScore = g(["churn_score", "churn_risk", "churn_probability", "churn_pct"], -1);
    if (churnScore < 0 || churnScore > 100) {
      let logit = -2.5 + (30 - loginFreq) * 0.08 + supportTickets * 0.35 + (10 - npsScore) * 0.2
        + paymentDelays * 0.45 + (planIdx === 0 ? 0.6 : planIdx === 1 ? 0.2 : -0.3)
        + (tenure < 6 ? 0.8 : tenure > 24 ? -0.6 : 0) + (100 - featureUsage) * 0.015;
      churnScore = Math.round(Math.min(0.97, Math.max(0.03, 1 / (1 + Math.exp(-logit)))) * 100);
    } else {
      churnScore = Math.round(churnScore > 1 ? churnScore : churnScore * 100);
    }
    const monthlyRevenue = g(["monthly_revenue", "revenue", "mrr"], [29, 79, 149, 499][planIdx]);
    const name = obj.name || obj.customer_name || obj.full_name || `Customer ${i + 1}`;
    const regions = ["North", "South", "East", "West", "Central"];
    const sources = ["Organic", "Referral", "Paid Ad", "Social Media", "Partnership"];
    return {
      id: i + 1, name, plan: plans[planIdx], planIdx, tenure, loginFreq, supportTickets,
      npsScore, paymentDelays, featureUsage, discount: 0, churnScore, churnProb: churnScore / 100,
      region: obj.region || regions[i % 5], source: obj.source || sources[i % 5],
      monthlyRevenue, ltv: monthlyRevenue * tenure,
      joinDate: obj.join_date || new Date(2024, i % 12, (i % 28) + 1).toLocaleDateString("en-IN"),
      feedback: obj.feedback || obj.review || obj.comment || obj.notes || "",
      status: churnScore >= 70 ? "High Risk" : churnScore >= 40 ? "Medium Risk" : "Stable",
    };
  });
  return rows.filter(r => r.name);
};

const buildTrendFromCustomers = (customers) => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const totalRev = customers.reduce((s, c) => s + c.monthlyRevenue, 0);
  return months.slice(0, 6).map((month, i) => ({
    month,
    churnRate: parseFloat((8 + Math.sin(i) * 2 + (customers.filter(c => c.churnScore >= 70).length / customers.length) * 5).toFixed(1)),
    revenue: Math.round(totalRev * (0.9 + Math.random() * 0.2)),
    newUsers: Math.round(customers.length * (0.1 + Math.random() * 0.1)),
    activeUsers: Math.round(customers.length * (0.8 + Math.random() * 0.15)),
  }));
};

// ─── Sub-components ────────────────────────────────────────────────────────
const ChurnBar = ({ score }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
    <div style={{ flex: 1, height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 3, overflow: "hidden" }}>
      <div style={{ width: `${score}%`, height: "100%", background: getRiskColor(score), borderRadius: 3, transition: "width 0.6s ease" }} />
    </div>
    <span style={{ fontSize: 12, fontWeight: 700, color: getRiskColor(score), minWidth: 32 }}>{score}%</span>
  </div>
);

const MetricCard = ({ label, value, sub, color, icon }) => (
  <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, padding: "20px 24px", position: "relative", overflow: "hidden" }}>
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: color }} />
    <div style={{ fontSize: 26, marginBottom: 4 }}>{icon}</div>
    <div style={{ fontSize: 28, fontWeight: 800, color: "#fff", fontFamily: "'Space Mono',monospace" }}>{value}</div>
    <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", marginTop: 2 }}>{label}</div>
    {sub && <div style={{ fontSize: 11, color, marginTop: 4, fontWeight: 600 }}>{sub}</div>}
  </div>
);

const SectionHeader = ({ title, subtitle }) => (
  <div style={{ marginBottom: 20 }}>
    <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#fff", letterSpacing: "-0.5px" }}>{title}</h2>
    {subtitle && <p style={{ margin: "4px 0 0", fontSize: 13, color: "rgba(255,255,255,0.45)" }}>{subtitle}</p>}
  </div>
);

// ─── CSV Upload Panel ──────────────────────────────────────────────────────
const CSVUploader = ({ onLoad, onClear, onDemo, hasData, fileName }) => {
  const [dragging, setDragging] = useState(false);
  const [parseError, setParseError] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef();

  const handleFile = (file) => {
    setParseError(null);
    if (!file) return;
    if (!file.name.endsWith(".csv")) { setParseError("Please upload a .csv file only."); return; }
    setLoading(true);
    const reader = new FileReader();
    reader.onload = e => {
      const parsed = parseCSV(e.target.result);
      setLoading(false);
      if (!parsed || parsed.length === 0) { setParseError("Could not parse CSV. Check format and try again."); return; }
      onLoad(parsed, file.name);
    };
    reader.readAsText(file);
  };

  // Active bar shown at top when CSV is loaded
  if (hasData) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 20px", background: "rgba(0,229,160,0.07)", border: "1px solid rgba(0,229,160,0.28)", borderRadius: 12, marginBottom: 24 }}>
        <span style={{ fontSize: 20 }}>✅</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 13 }}>CSV Loaded: <span style={{ color: "#00e5a0" }}>{fileName}</span></div>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 1 }}>All charts, metrics & AI analysis reflect your uploaded data</div>
        </div>
        <button onClick={() => fileRef.current.click()} style={{ padding: "6px 14px", background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.13)", borderRadius: 8, color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>🔄 Replace</button>
        <button onClick={onClear} style={{ padding: "6px 14px", background: "rgba(255,77,109,0.12)", border: "1px solid rgba(255,77,109,0.28)", borderRadius: 8, color: "#ff4d6d", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>✕ Reset to Demo</button>
        <input ref={fileRef} type="file" accept=".csv" style={{ display: "none" }} onChange={e => handleFile(e.target.files[0])} />
      </div>
    );
  }

  // Full gateway upload screen shown before any data
  return (
    <div style={{ marginBottom: 28 }}>
      {/* Main drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
        onClick={() => fileRef.current.click()}
        style={{
          border: `2px dashed ${dragging ? "#ffd166" : "rgba(255,209,102,0.45)"}`,
          borderRadius: 18,
          padding: "36px 32px",
          cursor: "pointer",
          background: dragging ? "rgba(255,209,102,0.07)" : "rgba(255,209,102,0.025)",
          transition: "all 0.22s",
          display: "flex",
          alignItems: "center",
          gap: 32,
          position: "relative",
          overflow: "hidden",
        }}>
        {/* Subtle glow behind icon */}
        <div style={{ position: "absolute", top: "50%", left: 60, transform: "translateY(-50%)", width: 80, height: 80, borderRadius: "50%", background: "rgba(255,209,102,0.08)", filter: "blur(20px)", pointerEvents: "none" }} />
        <div style={{ fontSize: 52, flexShrink: 0, position: "relative" }}>{loading ? "⏳" : dragging ? "📥" : "📂"}</div>
        <div style={{ flex: 1, position: "relative" }}>
          <div style={{ fontSize: 19, fontWeight: 800, color: "#fff", marginBottom: 5 }}>
            Upload Your Customer CSV
            <span style={{ fontSize: 13, fontWeight: 600, color: "#ffd166", marginLeft: 10 }}>→ Dashboard updates instantly</span>
          </div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.45)", marginBottom: 14 }}>
            Drag & drop a .csv file here, or click to browse · Missing columns are auto-calculated by the ML model
          </div>
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
            {["name", "plan", "tenure", "login_freq", "nps_score", "churn_score", "monthly_revenue", "feedback", "region", "support_tickets"].map(col => (
              <span key={col} style={{ fontSize: 11, padding: "2px 9px", background: "rgba(255,209,102,0.1)", border: "1px solid rgba(255,209,102,0.22)", borderRadius: 4, color: "#ffd166", fontFamily: "monospace" }}>{col}</span>
            ))}
          </div>
        </div>
        <div style={{ textAlign: "center", flexShrink: 0, position: "relative" }}>
          <div style={{ padding: "10px 24px", background: "linear-gradient(135deg,#ffd166,#f4a261)", borderRadius: 10, color: "#000", fontWeight: 800, fontSize: 13, marginBottom: 6, whiteSpace: "nowrap" }}>
            {loading ? "Parsing..." : "Browse Files"}
          </div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.28)" }}>or drag & drop · .csv only</div>
        </div>
        <input ref={fileRef} type="file" accept=".csv" style={{ display: "none" }} onChange={e => handleFile(e.target.files[0])} />
      </div>

      {/* Error */}
      {parseError && (
        <div style={{ marginTop: 8, padding: "8px 14px", background: "rgba(255,77,109,0.1)", border: "1px solid rgba(255,77,109,0.28)", borderRadius: 8, color: "#ff4d6d", fontSize: 13 }}>
          ⚠️ {parseError}
        </div>
      )}

      {/* Demo data option */}
      <div style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>
        <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.06)" }} />
        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", flexShrink: 0 }}>or</span>
        <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.06)" }} />
      </div>
      <div style={{ marginTop: 10, textAlign: "center" }}>
        <button
          onClick={onDemo}
          style={{ padding: "8px 24px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s" }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.09)"; e.currentTarget.style.color = "#fff"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "rgba(255,255,255,0.6)"; }}
        >
          🎭 Continue with Demo Data (40 synthetic customers)
        </button>
      </div>
    </div>
  );
};


// ─── Main Dashboard ────────────────────────────────────────────────────────
export default function ChurnDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [customers, setCustomers] = useState(null); // null = no data yet
  const [monthlyTrend, setMonthlyTrend] = useState(DEFAULT_TREND);
  const [csvFileName, setCsvFileName] = useState(null);
  const [demoActive, setDemoActive] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [sortBy, setSortBy] = useState("churnScore");
  const [filterRisk, setFilterRisk] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [whatIfParams, setWhatIfParams] = useState({ discount: 0, loginBoost: 0, supportImprove: 0, npsTarget: 0, featureRollout: 0 });
  const [aiAnalysis, setAiAnalysis] = useState({});
  const [loadingAnalysis, setLoadingAnalysis] = useState({});
  const [batchSentiment, setBatchSentiment] = useState(null);
  const [loadingBatch, setLoadingBatch] = useState(false);
  const [whatIfResult, setWhatIfResult] = useState(null);
  const [simulatingWhatIf, setSimulatingWhatIf] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  const handleCSVLoad = (parsed, name) => {
    setCustomers(parsed);
    setMonthlyTrend(buildTrendFromCustomers(parsed));
    setCsvFileName(name);
    setDemoActive(true);
    setAiAnalysis({});
    setBatchSentiment(null);
    setWhatIfResult(null);
    setSelectedCustomer(null);
  };

  const handleDemo = () => {
    setCustomers(DEFAULT_CUSTOMERS);
    setMonthlyTrend(DEFAULT_TREND);
    setCsvFileName(null);
    setDemoActive(true);
    setAiAnalysis({});
    setBatchSentiment(null);
    setWhatIfResult(null);
    setSelectedCustomer(null);
  };

  const handleCSVClear = () => {
    setCustomers(null);
    setMonthlyTrend(DEFAULT_TREND);
    setCsvFileName(null);
    setDemoActive(false);
    setAiAnalysis({});
    setBatchSentiment(null);
    setWhatIfResult(null);
    setSelectedCustomer(null);
  };

  const safeCustomers = customers || [];
  const highRisk = safeCustomers.filter(c => c.churnScore >= 70).length;
  const medRisk = safeCustomers.filter(c => c.churnScore >= 40 && c.churnScore < 70).length;
  const lowRisk = safeCustomers.filter(c => c.churnScore < 40).length;
  const avgChurn = safeCustomers.length ? Math.round(safeCustomers.reduce((s, c) => s + c.churnScore, 0) / safeCustomers.length) : 0;
  const totalRevAtRisk = safeCustomers.filter(c => c.churnScore >= 70).reduce((s, c) => s + c.monthlyRevenue, 0);

  const filteredCustomers = safeCustomers
    .filter(c => {
      if (filterRisk === "high") return c.churnScore >= 70;
      if (filterRisk === "medium") return c.churnScore >= 40 && c.churnScore < 70;
      if (filterRisk === "low") return c.churnScore < 40;
      return true;
    })
    .filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.plan.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => b[sortBy] - a[sortBy]);

  const runWhatIf = useCallback(() => {
    setSimulatingWhatIf(true);
    setTimeout(() => {
      const simulated = safeCustomers.map(c => {
        let logit = -2.5
          + (30 - Math.min(30, c.loginFreq + whatIfParams.loginBoost)) * 0.08
          + Math.max(0, c.supportTickets - whatIfParams.supportImprove) * 0.35
          + (10 - Math.min(10, c.npsScore + whatIfParams.npsTarget)) * 0.2
          + c.paymentDelays * 0.45
          + (c.planIdx === 0 ? 0.6 : c.planIdx === 1 ? 0.2 : -0.3)
          + (c.tenure < 6 ? 0.8 : c.tenure > 24 ? -0.6 : 0)
          + (100 - Math.min(100, c.featureUsage + whatIfParams.featureRollout)) * 0.015
          - whatIfParams.discount * 0.03;
        return Math.round(Math.min(0.97, Math.max(0.03, 1 / (1 + Math.exp(-logit)))) * 100);
      });
      const newAvg = Math.round(simulated.reduce((s, v) => s + v, 0) / simulated.length);
      const newHigh = simulated.filter(v => v >= 70).length;
      setWhatIfResult({ newAvg, newHigh, originalAvg: avgChurn, originalHigh: highRisk, revenueRetained: (highRisk - newHigh) * 149, simulated });
      setSimulatingWhatIf(false);
    }, 800);
  }, [whatIfParams, avgChurn, highRisk, safeCustomers]);

  const analyzeCustomer = async (customer) => {
    if (aiAnalysis[customer.id]) return;
    setLoadingAnalysis(p => ({ ...p, [customer.id]: true }));
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514", max_tokens: 1000,
          messages: [{ role: "user", content: `You are a customer success AI analyst. Analyze this customer's profile and feedback for a subscription SaaS platform.\n\nCustomer Profile:\n- Name: ${customer.name}\n- Plan: ${customer.plan} ($${customer.monthlyRevenue}/mo)\n- Tenure: ${customer.tenure} months\n- Login Frequency: ${customer.loginFreq} days/month\n- Support Tickets: ${customer.supportTickets} open\n- NPS Score: ${customer.npsScore}/10\n- Payment Delays: ${customer.paymentDelays}\n- Feature Usage: ${customer.featureUsage}%\n- Churn Risk Score: ${customer.churnScore}%\n- Feedback: "${customer.feedback}"\n\nProvide a JSON response ONLY (no markdown, no backticks) with exactly these keys:\n{"sentiment":"Positive"|"Neutral"|"Negative","sentimentScore":number between -1 and 1,"primaryReason":"one sentence main churn driver","keyThemes":["theme1","theme2","theme3"],"urgency":"Low"|"Medium"|"High"|"Critical","recommendation":"one specific actionable retention strategy","retentionProbability":number 0-100}` }]
        })
      });
      const data = await res.json();
      const text = data.content?.find(b => b.type === "text")?.text || "{}";
      setAiAnalysis(p => ({ ...p, [customer.id]: JSON.parse(text.replace(/```json|```/g, "").trim()) }));
    } catch {
      setAiAnalysis(p => ({ ...p, [customer.id]: { sentiment: "Error", primaryReason: "Analysis failed.", keyThemes: [], urgency: "Unknown", recommendation: "Retry analysis.", retentionProbability: 50 } }));
    }
    setLoadingAnalysis(p => ({ ...p, [customer.id]: false }));
  };

  const runBatchSentiment = async () => {
    setLoadingBatch(true);
    const hr = safeCustomers.filter(c => c.churnScore >= 70).slice(0, 8);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514", max_tokens: 1000,
          messages: [{ role: "user", content: `You are a business intelligence analyst. Analyze these customer feedbacks from high-risk churn customers of a SaaS subscription platform.\n\nFeedbacks:\n${hr.map((c, i) => `${i + 1}. [${c.plan} plan, ${c.churnScore}% risk]: "${c.feedback || "No feedback provided"}"`).join("\n")}\n\nReturn a JSON ONLY (no markdown, no backticks) with:\n{"overallSentiment":"Positive"|"Mixed"|"Negative","topIssues":[{"issue":"string","frequency":number,"severity":"Low"|"Medium"|"High"}],"commonThemes":["theme1","theme2","theme3","theme4"],"businessImpact":"2-3 sentence summary","priorityActions":["action1","action2","action3"],"retentionOpportunity":"percentage like 35%","executiveSummary":"3-4 sentence insight"}` }]
        })
      });
      const data = await res.json();
      const text = data.content?.find(b => b.type === "text")?.text || "{}";
      setBatchSentiment(JSON.parse(text.replace(/```json|```/g, "").trim()));
    } catch { setBatchSentiment({ error: true }); }
    setLoadingBatch(false);
  };

  const sendChat = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = { role: "user", content: chatInput };
    const history = [...chatMessages, userMsg];
    setChatMessages(history); setChatInput(""); setChatLoading(true);
    const ctx = `You are a churn analytics AI assistant for a SaaS subscription business. Current metrics: ${highRisk} high-risk customers, avg churn score ${avgChurn}%, $${totalRevAtRisk}/mo revenue at risk. Dataset: ${safeCustomers.length} customers. Be concise, data-driven, actionable. Answer in 2-4 sentences max.`;
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, system: ctx, messages: history.map(m => ({ role: m.role, content: m.content })) })
      });
      const data = await res.json();
      setChatMessages(p => [...p, { role: "assistant", content: data.content?.find(b => b.type === "text")?.text || "Sorry, try again." }]);
    } catch { setChatMessages(p => [...p, { role: "assistant", content: "Connection error." }]); }
    setChatLoading(false);
  };

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chatMessages]);

  const riskDistData = [{ name: "High Risk", value: highRisk, color: "#ff4d6d" }, { name: "Medium Risk", value: medRisk, color: "#f9a825" }, { name: "Stable", value: lowRisk, color: "#00e5a0" }];
  const uniquePlans = [...new Set(safeCustomers.map(c => c.plan))];
  const planChurnData = uniquePlans.map(plan => ({
    plan,
    avgChurn: Math.round(safeCustomers.filter(c => c.plan === plan).reduce((s, c) => s + c.churnScore, 0) / (safeCustomers.filter(c => c.plan === plan).length || 1)),
    count: safeCustomers.filter(c => c.plan === plan).length,
  }));
  const scatterData = safeCustomers.map(c => ({ x: c.loginFreq, y: c.churnScore, z: c.monthlyRevenue, name: c.name, plan: c.plan }));

  const S = {
    app: { minHeight: "100vh", background: "#080c14", fontFamily: "'DM Sans','Segoe UI',sans-serif", color: "#fff" },
    header: { background: "rgba(8,12,20,0.97)", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "0 32px", position: "sticky", top: 0, zIndex: 100, backdropFilter: "blur(20px)" },
    headerInner: { display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 },
    logo: { display: "flex", alignItems: "center", gap: 10 },
    logoIcon: { width: 32, height: 32, background: "linear-gradient(135deg,#ff4d6d,#9b59b6)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 },
    logoText: { fontSize: 18, fontWeight: 800, color: "#fff", letterSpacing: "-0.5px" },
    nav: { display: "flex", gap: 4 },
    navBtn: (active) => ({ padding: "6px 16px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit", background: active ? "rgba(255,77,109,0.15)" : "transparent", color: active ? "#ff4d6d" : "rgba(255,255,255,0.5)", transition: "all 0.2s" }),
    main: { padding: "28px 32px", maxWidth: 1400, margin: "0 auto" },
    grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 },
    grid4: { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 24 },
    grid3: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20, marginBottom: 24 },
    card: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, padding: 24 },
    table: { width: "100%", borderCollapse: "collapse" },
    th: { padding: "10px 14px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: "0.8px", borderBottom: "1px solid rgba(255,255,255,0.06)" },
    td: { padding: "12px 14px", fontSize: 13, borderBottom: "1px solid rgba(255,255,255,0.04)" },
    badge: (score) => ({ padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: getRiskBg(score), color: getRiskColor(score) }),
    input: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "8px 14px", color: "#fff", fontSize: 13, fontFamily: "inherit", outline: "none", width: "100%" },
    btn: (v = "primary") => ({ padding: "9px 20px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "inherit", background: v === "primary" ? "linear-gradient(135deg,#ff4d6d,#c0392b)" : v === "success" ? "linear-gradient(135deg,#00e5a0,#00b88a)" : "rgba(255,255,255,0.08)", color: "#fff", transition: "all 0.2s" }),
    slider: { width: "100%", accentColor: "#ffd166" },
  };

  const tabs = [
    { id: "overview", label: "📊 Overview" },
    { id: "customers", label: "👥 Customers" },
    { id: "sentiment", label: "🧠 Sentiment AI" },
    { id: "whatif", label: "🔮 What-If" },
    { id: "chat", label: "💬 AI Analyst" },
  ];

  // Scatter custom tooltip
  const ScatterTip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    return (
      <div style={{ ...TT_STYLE.contentStyle }}>
        <div style={{ fontWeight: 800, color: "#ffd166", marginBottom: 6, fontSize: 14 }}>{d?.name}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>Plan: <span style={{ color: "#e0e0ff", fontWeight: 600 }}>{d?.plan}</span></div>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>Login Frequency: <span style={{ color: "#00e5a0", fontWeight: 700 }}>{d?.x} days/mo</span></div>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>Churn Risk: <span style={{ color: getRiskColor(d?.y), fontWeight: 700 }}>{d?.y}%</span></div>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>Revenue: <span style={{ color: "#ffd166", fontWeight: 700 }}>${d?.z}/mo</span></div>
        </div>
      </div>
    );
  };

  return (
    <div style={S.app}>
      <style>{`
        @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
        @keyframes tipFadeIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:2px}
        input[type=range]::-webkit-slider-thumb{cursor:pointer}
        input::placeholder{color:rgba(255,255,255,0.25)}
        select option{background:#0f1624}
        .recharts-tooltip-wrapper{
          z-index:99999!important;
          pointer-events:none!important;
          animation:tipFadeIn 0.15s ease!important;
        }
        .recharts-default-tooltip{
          background:rgba(10,14,28,0.97)!important;
          border:1.5px solid rgba(255,209,102,0.6)!important;
          border-radius:12px!important;
          box-shadow:0 8px 32px rgba(0,0,0,0.8)!important;
          color:#fff!important;
          font-family:'DM Sans','Segoe UI',sans-serif!important;
          padding:11px 15px!important;
          backdrop-filter:blur(12px)!important;
        }
        .recharts-tooltip-label{
          color:#ffd166!important;
          font-weight:800!important;
          font-size:11px!important;
          text-transform:uppercase!important;
          letter-spacing:0.8px!important;
          border-bottom:1px solid rgba(255,209,102,0.18)!important;
          padding-bottom:5px!important;
          margin-bottom:7px!important;
        }
        .recharts-tooltip-item{color:#e8e8ff!important;font-weight:600!important;font-size:13px!important;padding:1px 0!important}
        .recharts-tooltip-item-name{color:rgba(220,220,255,0.65)!important}
        .recharts-tooltip-item-value{color:#ffd166!important;font-weight:700!important}
        .recharts-tooltip-item-separator{color:rgba(255,209,102,0.4)!important;margin:0 4px!important}
        .recharts-active-dot circle{stroke:#ffd166!important;stroke-width:2.5px!important}
        .recharts-dot{transition:r 0.15s ease}
      `}</style>

      <header style={S.header}>
        <div style={S.headerInner}>
          <div style={S.logo}>
            <div style={S.logoIcon}>📉</div>
            <span style={S.logoText}>ChurnIQ</span>
            <span style={{ fontSize: 11, padding: "2px 8px", background: "rgba(255,77,109,0.15)", color: "#ff4d6d", borderRadius: 4, fontWeight: 700, marginLeft: 6 }}>ML POWERED</span>
            {csvFileName && <span style={{ fontSize: 11, padding: "2px 8px", background: "rgba(0,229,160,0.12)", color: "#00e5a0", borderRadius: 4, fontWeight: 700, marginLeft: 4 }}>📂 {csvFileName}</span>}
          </div>
          <nav style={S.nav}>
            {tabs.map(t => <button key={t.id} style={S.navBtn(activeTab === t.id)} onClick={() => setActiveTab(t.id)}>{t.label}</button>)}
          </nav>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>Last updated: {new Date().toLocaleDateString("en-IN")}</div>
        </div>
      </header>

      <main style={S.main}>
        {/* CSV Uploader — shown as gateway when no data, as status bar when data loaded */}
        {!demoActive ? (
          <>
            <div style={{ marginBottom: 28 }}>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 900, letterSpacing: "-1px" }}>Churn Intelligence Dashboard</h1>
              <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.4)", fontSize: 14 }}>ML-powered churn prediction · Sentiment analysis · Real-time retention insights</p>
            </div>
            <CSVUploader onLoad={handleCSVLoad} onClear={handleCSVClear} onDemo={handleDemo} hasData={false} fileName={null} />
          </>
        ) : (
          <>
            <CSVUploader onLoad={handleCSVLoad} onClear={handleCSVClear} onDemo={handleDemo} hasData={!!csvFileName || demoActive} fileName={csvFileName || "demo-data.csv"} />

        {/* ══ OVERVIEW ══ */}
        {activeTab === "overview" && (
          <>
            <div style={{ marginBottom: 28 }}>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 900, letterSpacing: "-1px" }}>Churn Intelligence Dashboard</h1>
              <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.4)", fontSize: 14 }}>
                ML-powered churn prediction · Sentiment analysis · Real-time retention insights
                {csvFileName && <span style={{ color: "#00e5a0", marginLeft: 8 }}>· Showing data from <strong>{csvFileName}</strong></span>}
              </p>
            </div>

            <div style={S.grid4}>
              <MetricCard icon="🔴" label="High Risk Customers" value={highRisk} sub={`${safeCustomers.length ? Math.round(highRisk / safeCustomers.length * 100) : 0}% of base`} color="#ff4d6d" />
              <MetricCard icon="⚠️" label="Avg Churn Score" value={`${avgChurn}%`} sub="Logistic Regression model" color="#f9a825" />
              <MetricCard icon="💸" label="Revenue at Risk" value={`₹${(totalRevAtRisk * 83).toLocaleString()}`} sub="Monthly MRR threatened" color="#ff4d6d" />
              <MetricCard icon="✅" label="Stable Customers" value={lowRisk} sub="Low churn probability" color="#00e5a0" />
            </div>

            <div style={S.grid2}>
              <div style={S.card}>
                <SectionHeader title="Monthly Churn Rate Trend" subtitle="6-month historical view · Hover for details" />
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={monthlyTrend}>
                    <defs>
                      <linearGradient id="churnGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ff4d6d" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#ff4d6d" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="month" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={TT_STYLE.contentStyle}
                      labelStyle={TT_STYLE.labelStyle}
                      itemStyle={TT_STYLE.itemStyle}
                      cursor={TT_STYLE.cursor}
                      wrapperStyle={TT_STYLE.wrapperStyle}
                      formatter={(v) => [`${v}%`, "Churn Rate"]}
                    />
                    <Area type="monotone" dataKey="churnRate" stroke="#ff4d6d" strokeWidth={2.5} fill="url(#churnGrad)" name="Churn %" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div style={S.card}>
                <SectionHeader title="Risk Distribution" subtitle="Customer segmentation by risk level · Hover slices" />
                <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
                  <ResponsiveContainer width="55%" height={220}>
                    <PieChart>
                      <Pie data={riskDistData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value">
                        {riskDistData.map((d, i) => <Cell key={i} fill={d.color} />)}
                      </Pie>
                      <Tooltip
                        contentStyle={TT_STYLE.contentStyle}
                        labelStyle={TT_STYLE.labelStyle}
                        itemStyle={TT_STYLE.itemStyle}
                        wrapperStyle={TT_STYLE.wrapperStyle}
                        formatter={(v, n) => [`${v} customers`, n]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ flex: 1 }}>
                    {riskDistData.map(d => (
                      <div key={d.name} style={{ marginBottom: 14 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                          <span style={{ fontSize: 13, color: "rgba(255,255,255,0.7)", display: "flex", alignItems: "center", gap: 6 }}>
                            <span style={{ width: 8, height: 8, borderRadius: "50%", background: d.color, display: "inline-block" }} />{d.name}
                          </span>
                          <span style={{ fontSize: 13, fontWeight: 700, color: d.color }}>{d.value}</span>
                        </div>
                        <div style={{ height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2, overflow: "hidden" }}>
                          <div style={{ width: `${customers.length ? d.value / safeCustomers.length * 100 : 0}%`, height: "100%", background: d.color, borderRadius: 2 }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div style={S.grid2}>
              <div style={S.card}>
                <SectionHeader title="Avg Churn Score by Plan" subtitle="Hover bars to see details" />
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={planChurnData} barSize={36}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="plan" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={TT_STYLE.contentStyle}
                      labelStyle={TT_STYLE.labelStyle}
                      itemStyle={TT_STYLE.itemStyle}
                      cursor={TT_STYLE.cursor}
                      wrapperStyle={TT_STYLE.wrapperStyle}
                      formatter={(v, n, p) => [`${v}% avg · ${p.payload.count} customers`, "Churn Score"]}
                    />
                    <Bar dataKey="avgChurn" name="Avg Churn %" radius={[6, 6, 0, 0]}>
                      {planChurnData.map((d, i) => <Cell key={i} fill={getRiskColor(d.avgChurn)} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div style={S.card}>
                <SectionHeader title="MRR vs New Users" subtitle="Revenue health · Hover for values" />
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="month" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="rev" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="usr" orientation="right" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={TT_STYLE.contentStyle}
                      labelStyle={TT_STYLE.labelStyle}
                      itemStyle={TT_STYLE.itemStyle}
                      cursor={TT_STYLE.cursor}
                      wrapperStyle={TT_STYLE.wrapperStyle}
                      formatter={(v, n) => [n === "MRR ($)" ? `$${v.toLocaleString()}` : v, n]}
                    />
                    <Line yAxisId="rev" type="monotone" dataKey="revenue" stroke="#00e5a0" strokeWidth={2.5} dot={{ fill: "#00e5a0", r: 4, strokeWidth: 0 }} activeDot={{ r: 6, fill: "#ffd166", stroke: "#fff", strokeWidth: 2 }} name="MRR ($)" />
                    <Line yAxisId="usr" type="monotone" dataKey="newUsers" stroke="#9b59b6" strokeWidth={2.5} dot={{ fill: "#9b59b6", r: 4, strokeWidth: 0 }} activeDot={{ r: 6, fill: "#ffd166", stroke: "#fff", strokeWidth: 2 }} name="New Users" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={S.card}>
              <SectionHeader title="Login Frequency vs Churn Risk (ML Feature Correlation)" subtitle="Each point = one customer · Color = risk level · Hover any dot for full details" />
              <ResponsiveContainer width="100%" height={260}>
                <ScatterChart margin={{ top: 10, right: 30, bottom: 10, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="x" name="Login Days/Mo" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }} label={{ value: "Login Days / Month", position: "insideBottomRight", fill: "rgba(255,255,255,0.3)", fontSize: 11, offset: -4 }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="y" name="Churn Score" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }} label={{ value: "Churn Score %", angle: -90, position: "insideLeft", fill: "rgba(255,255,255,0.3)", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: "rgba(255,209,102,0.05)", stroke: "rgba(255,209,102,0.3)", strokeWidth: 1.5 }}
                    wrapperStyle={TT_STYLE.wrapperStyle}
                    content={<ScatterTip />}
                  />
                  <Scatter data={scatterData} fill="#ff4d6d">
                    {scatterData.map((d, i) => <Cell key={i} fill={getRiskColor(d.y)} fillOpacity={0.78} />)}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </>
        )}

        {/* ══ CUSTOMERS ══ */}
        {activeTab === "customers" && (
          <>
            <SectionHeader title="Customer Risk Registry" subtitle={`${filteredCustomers.length} customers · ML Churn Scores via Logistic Regression${csvFileName ? ` · from ${csvFileName}` : ""}`} />
            <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
              <input style={{ ...S.input, maxWidth: 240 }} placeholder="🔍  Search name or plan..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              {["all", "high", "medium", "low"].map(f => (
                <button key={f} style={{ ...S.btn(filterRisk === f ? "primary" : "ghost"), padding: "7px 16px" }} onClick={() => setFilterRisk(f)}>
                  {f === "all" ? "All" : f === "high" ? "🔴 High" : f === "medium" ? "🟡 Medium" : "🟢 Stable"}
                </button>
              ))}
              <select style={{ ...S.input, maxWidth: 160 }} value={sortBy} onChange={e => setSortBy(e.target.value)}>
                <option value="churnScore">Sort: Churn Score</option>
                <option value="monthlyRevenue">Sort: Revenue</option>
                <option value="tenure">Sort: Tenure</option>
                <option value="npsScore">Sort: NPS</option>
              </select>
            </div>
            <div style={S.card}>
              <table style={S.table}>
                <thead>
                  <tr>{["Customer", "Plan", "Churn Score", "Tenure", "Logins/Mo", "NPS", "Revenue", "Status", "Action"].map(h => <th key={h} style={S.th}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {filteredCustomers.map(c => (
                    <>
                      <tr key={c.id} style={{ cursor: "pointer", transition: "background 0.2s" }}
                        onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.02)"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                        <td style={S.td}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>{c.region} · {c.source}</div></td>
                        <td style={S.td}><span style={{ padding: "2px 8px", background: "rgba(255,255,255,0.07)", borderRadius: 4, fontSize: 12 }}>{c.plan}</span></td>
                        <td style={{ ...S.td, width: 160 }}><ChurnBar score={c.churnScore} /></td>
                        <td style={S.td}>{c.tenure}mo</td>
                        <td style={S.td}>{c.loginFreq}</td>
                        <td style={S.td}><span style={{ color: c.npsScore >= 7 ? "#00e5a0" : c.npsScore >= 5 ? "#f9a825" : "#ff4d6d", fontWeight: 700 }}>{c.npsScore}</span></td>
                        <td style={S.td}>${c.monthlyRevenue}/mo</td>
                        <td style={S.td}><span style={S.badge(c.churnScore)}>{c.status}</span></td>
                        <td style={S.td}>
                          <button style={{ ...S.btn("ghost"), padding: "4px 12px", fontSize: 12 }} onClick={() => setSelectedCustomer(selectedCustomer?.id === c.id ? null : c)}>
                            {selectedCustomer?.id === c.id ? "▲ Close" : "🔍 Analyze"}
                          </button>
                        </td>
                      </tr>
                      {selectedCustomer?.id === c.id && (
                        <tr key={`exp-${c.id}`}>
                          <td colSpan={9} style={{ padding: "0 14px 16px" }}>
                            <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: 20 }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                                <div>
                                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Customer Deep Dive: {c.name}</h3>
                                  <p style={{ margin: "4px 0 0", fontSize: 12, color: "rgba(255,255,255,0.4)" }}>Feedback: <em>"{c.feedback || "No feedback available"}"</em></p>
                                </div>
                                {!aiAnalysis[c.id] && <button style={S.btn("primary")} onClick={() => analyzeCustomer(c)} disabled={loadingAnalysis[c.id]}>{loadingAnalysis[c.id] ? "⏳ Analyzing..." : "🧠 Run AI Analysis"}</button>}
                              </div>
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12, marginBottom: aiAnalysis[c.id] ? 16 : 0 }}>
                                {[{ label: "Login Freq", val: `${c.loginFreq} days`, risk: c.loginFreq < 10 }, { label: "Support Tickets", val: c.supportTickets, risk: c.supportTickets > 3 }, { label: "Payment Delays", val: c.paymentDelays, risk: c.paymentDelays > 1 }, { label: "Feature Usage", val: `${c.featureUsage}%`, risk: c.featureUsage < 40 }, { label: "NPS Score", val: `${c.npsScore}/10`, risk: c.npsScore < 6 }].map(f => (
                                  <div key={f.label} style={{ background: f.risk ? "rgba(255,77,109,0.08)" : "rgba(0,229,160,0.05)", border: `1px solid ${f.risk ? "rgba(255,77,109,0.2)" : "rgba(0,229,160,0.1)"}`, borderRadius: 8, padding: "10px 12px" }}>
                                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginBottom: 2 }}>{f.label}</div>
                                    <div style={{ fontSize: 16, fontWeight: 700, color: f.risk ? "#ff4d6d" : "#00e5a0" }}>{f.val}</div>
                                  </div>
                                ))}
                              </div>
                              {aiAnalysis[c.id] && (
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginTop: 16, padding: 16, background: "rgba(155,89,182,0.05)", border: "1px solid rgba(155,89,182,0.15)", borderRadius: 10 }}>
                                  <div>
                                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.6px" }}>AI Sentiment</div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                                      <span style={{ fontSize: 20 }}>{aiAnalysis[c.id].sentiment === "Positive" ? "😊" : aiAnalysis[c.id].sentiment === "Negative" ? "😠" : "😐"}</span>
                                      <span style={{ fontWeight: 700, color: aiAnalysis[c.id].sentiment === "Positive" ? "#00e5a0" : aiAnalysis[c.id].sentiment === "Negative" ? "#ff4d6d" : "#f9a825" }}>{aiAnalysis[c.id].sentiment}</span>
                                      <span style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>Score: {aiAnalysis[c.id].sentimentScore?.toFixed(2)}</span>
                                    </div>
                                    <div style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>{aiAnalysis[c.id].primaryReason}</div>
                                    {aiAnalysis[c.id].keyThemes && <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 8 }}>{aiAnalysis[c.id].keyThemes.map(t => <span key={t} style={{ fontSize: 11, padding: "2px 8px", background: "rgba(155,89,182,0.2)", borderRadius: 4, color: "#c39bd3" }}>{t}</span>)}</div>}
                                  </div>
                                  <div>
                                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.6px" }}>Urgency & Retention</div>
                                    <div style={{ marginBottom: 8 }}><span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 12, background: aiAnalysis[c.id].urgency === "Critical" ? "rgba(255,77,109,0.2)" : "rgba(249,168,37,0.2)", color: aiAnalysis[c.id].urgency === "Critical" ? "#ff4d6d" : "#f9a825", fontWeight: 700 }}>{aiAnalysis[c.id].urgency} Urgency</span></div>
                                    <div style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", marginBottom: 8 }}>Retention if actioned:</div>
                                    <div style={{ height: 8, background: "rgba(255,255,255,0.08)", borderRadius: 4, overflow: "hidden" }}><div style={{ width: `${aiAnalysis[c.id].retentionProbability}%`, height: "100%", background: "linear-gradient(90deg,#00e5a0,#00b88a)", borderRadius: 4 }} /></div>
                                    <div style={{ fontSize: 12, color: "#00e5a0", marginTop: 4, fontWeight: 700 }}>{aiAnalysis[c.id].retentionProbability}% chance of retention</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.6px" }}>AI Recommendation</div>
                                    <div style={{ fontSize: 13, color: "rgba(255,255,255,0.85)", lineHeight: 1.5, padding: "10px 12px", background: "rgba(0,229,160,0.06)", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8 }}>💡 {aiAnalysis[c.id].recommendation}</div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ══ SENTIMENT AI ══ */}
        {activeTab === "sentiment" && (
          <>
            <SectionHeader title="AI Sentiment Analysis Engine" subtitle="Claude AI analyzes customer feedback to uncover why users are leaving" />
            <div style={{ ...S.card, marginBottom: 24, background: "linear-gradient(135deg,rgba(155,89,182,0.08),rgba(255,77,109,0.06))", border: "1px solid rgba(155,89,182,0.15)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>🔍 Batch Sentiment Scan</h3>
                  <p style={{ margin: "4px 0 0", fontSize: 13, color: "rgba(255,255,255,0.45)" }}>Analyze all high-risk customer feedbacks · Identify patterns · Get executive summary</p>
                </div>
                <button style={S.btn("primary")} onClick={runBatchSentiment} disabled={loadingBatch}>{loadingBatch ? "⏳ Analyzing..." : "🚀 Run Batch Analysis"}</button>
              </div>
            </div>

            {batchSentiment && !batchSentiment.error && (
              <>
                <div style={{ ...S.card, marginBottom: 20, border: "1px solid rgba(0,229,160,0.2)", background: "rgba(0,229,160,0.04)" }}>
                  <h3 style={{ margin: "0 0 10px", fontSize: 15, fontWeight: 700, color: "#00e5a0" }}>📋 Executive Summary</h3>
                  <p style={{ margin: 0, color: "rgba(255,255,255,0.8)", lineHeight: 1.6, fontSize: 14 }}>{batchSentiment.executiveSummary}</p>
                  <div style={{ marginTop: 12, display: "flex", gap: 16 }}>
                    <div style={{ padding: "8px 16px", background: "rgba(0,229,160,0.1)", borderRadius: 8, fontSize: 13 }}><span style={{ color: "rgba(255,255,255,0.5)" }}>Retention Opportunity: </span><span style={{ color: "#00e5a0", fontWeight: 700 }}>{batchSentiment.retentionOpportunity}</span></div>
                    <div style={{ padding: "8px 16px", background: "rgba(255,77,109,0.1)", borderRadius: 8, fontSize: 13 }}><span style={{ color: "rgba(255,255,255,0.5)" }}>Overall Sentiment: </span><span style={{ color: "#ff4d6d", fontWeight: 700 }}>{batchSentiment.overallSentiment}</span></div>
                  </div>
                </div>
                <div style={S.grid3}>
                  <div style={{ ...S.card, gridColumn: "span 2" }}>
                    <SectionHeader title="Top Issues Driving Churn" />
                    {batchSentiment.topIssues?.map((issue, i) => (
                      <div key={i} style={{ marginBottom: 14, padding: "12px 14px", background: "rgba(255,255,255,0.02)", borderRadius: 8, border: "1px solid rgba(255,255,255,0.05)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                          <span style={{ fontWeight: 600, fontSize: 14 }}>{issue.issue}</span>
                          <div style={{ display: "flex", gap: 8 }}>
                            <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: issue.severity === "High" ? "rgba(255,77,109,0.15)" : "rgba(249,168,37,0.15)", color: issue.severity === "High" ? "#ff4d6d" : "#f9a825" }}>{issue.severity}</span>
                            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>{issue.frequency} mentions</span>
                          </div>
                        </div>
                        <div style={{ height: 5, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}><div style={{ width: `${issue.frequency * 12}%`, height: "100%", background: issue.severity === "High" ? "#ff4d6d" : "#f9a825", borderRadius: 3 }} /></div>
                      </div>
                    ))}
                  </div>
                  <div style={S.card}>
                    <SectionHeader title="Priority Actions" />
                    {batchSentiment.priorityActions?.map((action, i) => (
                      <div key={i} style={{ padding: "10px 14px", marginBottom: 10, background: "rgba(0,229,160,0.05)", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 8, fontSize: 13, lineHeight: 1.5, color: "rgba(255,255,255,0.8)" }}>
                        <span style={{ color: "#00e5a0", fontWeight: 700, marginRight: 6 }}>#{i + 1}</span>{action}
                      </div>
                    ))}
                    <div style={{ marginTop: 16 }}>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginBottom: 8 }}>Common Themes</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{batchSentiment.commonThemes?.map(t => <span key={t} style={{ padding: "3px 10px", background: "rgba(155,89,182,0.15)", borderRadius: 20, fontSize: 12, color: "#c39bd3" }}>{t}</span>)}</div>
                    </div>
                  </div>
                </div>
                <div style={{ ...S.card, border: "1px solid rgba(249,168,37,0.2)", background: "rgba(249,168,37,0.04)" }}>
                  <h3 style={{ margin: "0 0 8px", fontSize: 15, fontWeight: 700, color: "#f9a825" }}>💰 Business Impact Assessment</h3>
                  <p style={{ margin: 0, color: "rgba(255,255,255,0.75)", fontSize: 14, lineHeight: 1.6 }}>{batchSentiment.businessImpact}</p>
                </div>
              </>
            )}

            <div style={{ marginTop: 28 }}>
              <SectionHeader title="High-Risk Customer Feedback" subtitle="Click 'Analyze' to get AI sentiment breakdown per customer" />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                {safeCustomers.filter(c => c.churnScore >= 60).slice(0, 8).map(c => (
                  <div key={c.id} style={{ ...S.card, border: `1px solid ${getRiskBg(c.churnScore)}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                      <div><span style={{ fontWeight: 700 }}>{c.name}</span><span style={{ fontSize: 11, marginLeft: 8, padding: "1px 6px", background: "rgba(255,255,255,0.07)", borderRadius: 4 }}>{c.plan}</span></div>
                      <span style={S.badge(c.churnScore)}>{c.churnScore}% risk</span>
                    </div>
                    <p style={{ margin: "0 0 12px", fontSize: 13, color: "rgba(255,255,255,0.65)", fontStyle: "italic", lineHeight: 1.5 }}>"{c.feedback || "No feedback provided"}"</p>
                    {!aiAnalysis[c.id] ? (
                      <button style={{ ...S.btn(), fontSize: 12, padding: "6px 14px" }} onClick={() => analyzeCustomer(c)} disabled={loadingAnalysis[c.id]}>{loadingAnalysis[c.id] ? "⏳ Analyzing..." : "🧠 AI Analyze"}</button>
                    ) : (
                      <div style={{ padding: "10px 12px", background: "rgba(155,89,182,0.08)", border: "1px solid rgba(155,89,182,0.15)", borderRadius: 8 }}>
                        <div style={{ display: "flex", gap: 12, marginBottom: 6 }}>
                          <span style={{ fontSize: 13, fontWeight: 700, color: aiAnalysis[c.id].sentiment === "Positive" ? "#00e5a0" : aiAnalysis[c.id].sentiment === "Negative" ? "#ff4d6d" : "#f9a825" }}>
                            {aiAnalysis[c.id].sentiment === "Positive" ? "😊" : aiAnalysis[c.id].sentiment === "Negative" ? "😠" : "😐"} {aiAnalysis[c.id].sentiment}
                          </span>
                          <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)" }}>{aiAnalysis[c.id].urgency} Urgency</span>
                        </div>
                        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", marginBottom: 4 }}>{aiAnalysis[c.id].primaryReason}</div>
                        <div style={{ fontSize: 12, color: "#00e5a0" }}>💡 {aiAnalysis[c.id].recommendation}</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ══ WHAT-IF ══ */}
        {activeTab === "whatif" && (
          <>
            <SectionHeader title="What-If Scenario Simulator" subtitle="Adjust intervention parameters · Logistic Regression re-runs with new values · All metrics update" />
            <div style={S.grid2}>
              <div style={S.card}>
                <h3 style={{ margin: "0 0 20px", fontSize: 16, fontWeight: 700 }}>🎛️ Adjust Parameters</h3>
                {[
                  { key: "discount", label: "💰 Discount Offer", unit: "%", min: 0, max: 30, desc: "Offer discount to at-risk customers" },
                  { key: "loginBoost", label: "📱 Login Engagement Boost", unit: " days", min: 0, max: 15, desc: "Extra logins/month via re-engagement campaigns" },
                  { key: "supportImprove", label: "🎧 Support Ticket Reduction", unit: " tickets", min: 0, max: 5, desc: "Resolve open tickets proactively" },
                  { key: "npsTarget", label: "⭐ NPS Improvement", unit: " pts", min: 0, max: 4, desc: "Improve NPS via satisfaction initiatives" },
                  { key: "featureRollout", label: "🚀 Feature Adoption Increase", unit: "%", min: 0, max: 40, desc: "New features or onboarding improvements" },
                ].map(p => (
                  <div key={p.key} style={{ marginBottom: 22 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <span style={{ fontSize: 14, fontWeight: 600 }}>{p.label}</span>
                      <span style={{ fontSize: 14, fontWeight: 800, color: "#ffd166", fontFamily: "'Space Mono',monospace" }}>+{whatIfParams[p.key]}{p.unit}</span>
                    </div>
                    <input type="range" style={S.slider} min={p.min} max={p.max} value={whatIfParams[p.key]} onChange={e => setWhatIfParams(prev => ({ ...prev, [p.key]: +e.target.value }))} />
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>{p.desc}</div>
                  </div>
                ))}
                <button style={{ ...S.btn("success"), width: "100%", padding: "12px", fontSize: 15 }} onClick={runWhatIf} disabled={simulatingWhatIf}>{simulatingWhatIf ? "⏳ Running ML Simulation..." : "▶  Run Simulation"}</button>
              </div>

              <div>
                {!whatIfResult ? (
                  <div style={{ ...S.card, textAlign: "center", padding: 60 }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>🔮</div>
                    <h3 style={{ margin: "0 0 8px", color: "rgba(255,255,255,0.6)" }}>Set Parameters & Run</h3>
                    <p style={{ margin: 0, color: "rgba(255,255,255,0.3)", fontSize: 14 }}>Adjust the sliders and click "Run Simulation"</p>
                  </div>
                ) : (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 16 }}>
                      <div style={{ ...S.card, textAlign: "center" }}>
                        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: 8 }}>Avg Churn Score</div>
                        <div style={{ display: "flex", justifyContent: "center", alignItems: "baseline", gap: 10 }}>
                          <span style={{ fontSize: 32, fontWeight: 900, color: "#ff4d6d", fontFamily: "'Space Mono',monospace" }}>{whatIfResult.originalAvg}%</span>
                          <span style={{ fontSize: 20, color: "rgba(255,255,255,0.3)" }}>→</span>
                          <span style={{ fontSize: 32, fontWeight: 900, color: "#00e5a0", fontFamily: "'Space Mono',monospace" }}>{whatIfResult.newAvg}%</span>
                        </div>
                        <div style={{ fontSize: 12, color: "#00e5a0", marginTop: 6, fontWeight: 700 }}>▼ {whatIfResult.originalAvg - whatIfResult.newAvg} pts reduction</div>
                      </div>
                      <div style={{ ...S.card, textAlign: "center" }}>
                        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: 8 }}>High Risk Customers</div>
                        <div style={{ display: "flex", justifyContent: "center", alignItems: "baseline", gap: 10 }}>
                          <span style={{ fontSize: 32, fontWeight: 900, color: "#ff4d6d", fontFamily: "'Space Mono',monospace" }}>{whatIfResult.originalHigh}</span>
                          <span style={{ fontSize: 20, color: "rgba(255,255,255,0.3)" }}>→</span>
                          <span style={{ fontSize: 32, fontWeight: 900, color: "#00e5a0", fontFamily: "'Space Mono',monospace" }}>{whatIfResult.newHigh}</span>
                        </div>
                        <div style={{ fontSize: 12, color: "#00e5a0", marginTop: 6, fontWeight: 700 }}>{whatIfResult.originalHigh - whatIfResult.newHigh} customers rescued</div>
                      </div>
                    </div>
                    <div style={{ ...S.card, border: "1px solid rgba(0,229,160,0.2)", background: "rgba(0,229,160,0.04)", marginBottom: 16, textAlign: "center" }}>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginBottom: 4 }}>Estimated Monthly Revenue Retained</div>
                      <div style={{ fontSize: 36, fontWeight: 900, color: "#00e5a0", fontFamily: "'Space Mono',monospace" }}>${whatIfResult.revenueRetained.toLocaleString()}</div>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 4 }}>per month · {whatIfResult.originalHigh - whatIfResult.newHigh} customers saved × avg plan value</div>
                    </div>
                    <div style={S.card}>
                      <SectionHeader title="Before vs After Distribution" />
                      <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={[{ label: "High Risk", before: whatIfResult.originalHigh, after: whatIfResult.newHigh }, { label: "Avg Score", before: whatIfResult.originalAvg, after: whatIfResult.newAvg }]} barSize={28}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                          <XAxis dataKey="label" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }} axisLine={false} tickLine={false} />
                          <Tooltip
                            contentStyle={TT_STYLE.contentStyle}
                            labelStyle={TT_STYLE.labelStyle}
                            itemStyle={TT_STYLE.itemStyle}
                            cursor={TT_STYLE.cursor}
                            wrapperStyle={TT_STYLE.wrapperStyle}
                            formatter={(v, n) => [v, n === "before" ? "Before Intervention" : "After Intervention"]}
                          />
                          <Bar dataKey="before" name="before" fill="#ff4d6d" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="after" name="after" fill="#00e5a0" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                )}
              </div>
            </div>
            <div style={{ ...S.card, marginTop: 8 }}>
              <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700 }}>📋 Selected Interventions Summary</h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {Object.entries(whatIfParams).filter(([, v]) => v > 0).map(([k, v]) => (
                  <div key={k} style={{ padding: "6px 14px", background: "rgba(255,209,102,0.08)", border: "1px solid rgba(255,209,102,0.25)", borderRadius: 20, fontSize: 13, color: "#ffd166" }}>
                    {k === "discount" && `💰 ${v}% Discount`}{k === "loginBoost" && `📱 +${v} Login Days/Mo`}{k === "supportImprove" && `🎧 Resolve ${v} Tickets`}{k === "npsTarget" && `⭐ +${v} NPS Points`}{k === "featureRollout" && `🚀 +${v}% Feature Adoption`}
                  </div>
                ))}
                {Object.values(whatIfParams).every(v => v === 0) && <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 13 }}>No interventions selected. Adjust sliders above.</span>}
              </div>
            </div>
          </>
        )}

        {/* ══ AI CHAT ══ */}
        {activeTab === "chat" && (
          <>
            <SectionHeader title="AI Business Analyst" subtitle="Ask anything about your churn data · Powered by Claude AI" />
            <div style={{ ...S.card, display: "flex", flexDirection: "column", height: 560 }}>
              <div style={{ flex: 1, overflowY: "auto", padding: 8, display: "flex", flexDirection: "column", gap: 12 }}>
                {chatMessages.length === 0 && (
                  <div style={{ textAlign: "center", padding: 40, color: "rgba(255,255,255,0.3)" }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>💬</div>
                    <h3 style={{ margin: "0 0 8px", color: "rgba(255,255,255,0.5)" }}>Ask the AI Analyst</h3>
                    <p style={{ margin: "0 0 20px", fontSize: 13 }}>Get instant insights about your churn data</p>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, maxWidth: 480, margin: "0 auto" }}>
                      {["Which plan has highest churn?", "What's causing revenue loss?", "How can we reduce high-risk count?", "Which region needs attention?"].map(q => (
                        <button key={q} style={{ ...S.btn("ghost"), fontSize: 12, padding: "8px 12px", textAlign: "left" }} onClick={() => setChatInput(q)}>{q}</button>
                      ))}
                    </div>
                  </div>
                )}
                {chatMessages.map((msg, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}>
                    <div style={{ maxWidth: "72%", padding: "10px 14px", borderRadius: msg.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px", background: msg.role === "user" ? "linear-gradient(135deg,#ff4d6d,#c0392b)" : "rgba(255,255,255,0.06)", border: msg.role === "assistant" ? "1px solid rgba(255,255,255,0.08)" : "none", fontSize: 14, lineHeight: 1.55 }}>
                      {msg.role === "assistant" && <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginBottom: 4, display: "block" }}>🤖 AI Analyst</span>}
                      {msg.content}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div style={{ display: "flex", gap: 4, padding: "10px 14px", background: "rgba(255,255,255,0.06)", borderRadius: 14, width: "fit-content" }}>
                    {[0, 1, 2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: "#ff4d6d", animation: `bounce 0.8s ease ${i * 0.15}s infinite` }} />)}
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", padding: "16px 0 0", display: "flex", gap: 10 }}>
                <input style={{ ...S.input, flex: 1 }} placeholder="Ask about churn, revenue, customer risk..." value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendChat()} />
                <button style={{ ...S.btn("primary"), padding: "9px 20px" }} onClick={sendChat} disabled={chatLoading || !chatInput.trim()}>Send ↑</button>
              </div>
            </div>
          </>
        )}

          </>
        )}

      </main>
    </div>
  );
}
