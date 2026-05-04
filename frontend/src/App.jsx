import { useState } from "react";

// ── Configuration ───────────────────────────────────────────────────────────
const API_BASE = "http://localhost:8000"; // Update for production
const MODEL_VERSION = "OpenRouter / Free Fallback";
const APP_VERSION = "1.1.0";

// ── Sample texts ───────────────────────────────────────────────────────────
const SAMPLES = {
  summarize: `Artificial intelligence is transforming industries at an unprecedented pace. 
In healthcare, AI algorithms can now detect cancers in medical imaging with accuracy 
that rivals experienced radiologists. In finance, machine learning models process 
millions of transactions per second to identify fraud patterns invisible to human analysts. 
The transportation sector is being disrupted by autonomous vehicles that use a combination 
of computer vision, LIDAR sensors, and deep reinforcement learning to navigate complex 
urban environments. Meanwhile, in agriculture, AI-powered drones monitor crop health and 
optimize irrigation schedules, reducing water usage by up to 30% while increasing yields. 
Despite these remarkable advances, experts warn of significant challenges including job 
displacement, algorithmic bias, and the concentration of AI capabilities among a handful 
of large technology companies. Policymakers worldwide are scrambling to develop regulatory 
frameworks that can keep pace with the technology's rapid evolution while still encouraging 
innovation and investment.`,

  classify: `I've been a loyal customer for three years, but after this experience I'm 
seriously reconsidering. My last order arrived two weeks late with no communication from 
your team, and when it finally showed up, two items were damaged. I've sent four emails 
and tried calling three times with no response. At this point, I'm requesting a full 
refund and I'll be sharing my experience on social media. I expected so much better.`,

  extract: `Please send the invoice of KES 45,000 to John Kamau at john@example.com by 30 June 2025. 
The project was managed by TechFlow Solutions based in Nairobi, Kenya.`,

  ticket: `SUBJECT: Critical Issue with Database Connectivity
Hi Team,
Since 08:00 AM this morning, the production database has been intermittently dropping connections. This is causing timeouts for users trying to process payments. We've checked the local network and it seems stable. Our logs show 'Connection Pool Exhausted' errors. This is affecting all customers in the EMEA region. We need an immediate investigation as this is a high-priority incident.
Best,
Sarah Tech - Lead Systems Engineer`,
};

const LENGTHS = ["concise", "standard", "detailed"];
const ENTITY_OPTIONS = ["names", "dates", "prices", "organizations", "locations", "emails"];

const SENTIMENT_COLORS = {
  positive: "#4ade80",
  neutral: "#94a3b8",
  negative: "#f87171",
  mixed: "#fb923c",
};

const SENTIMENT_ICONS = {
  positive: "▲",
  neutral: "●",
  negative: "▼",
  mixed: "◈",
};

// ── Main Component ─────────────────────────────────────────────────────────
export default function TextLens() {
  const [tab, setTab] = useState("summarize");
  const [text, setText] = useState("");
  const [length, setLength] = useState("standard");
  const [entityTypes, setEntityTypes] = useState(ENTITY_OPTIONS);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [reqTime, setReqTime] = useState(null);

  const loadSample = () => {
    setText(SAMPLES[tab]);
    setResult(null);
    setError(null);
  };

  const clear = () => {
    setText("");
    setResult(null);
    setError(null);
    setReqTime(null);
  };

  const toggleEntity = (type) => {
    setEntityTypes(prev => 
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const run = async () => {
    if (!text.trim() || loading) return;
    setLoading(true);
    setResult(null);
    setError(null);
    const t0 = performance.now();

    let body = { text };
    if (tab === "summarize") body.length = length;
    if (tab === "extract") body.entity_types = entityTypes;

    try {
      const res = await fetch(`${API_BASE}/${tab}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      const ms = Math.round(performance.now() - t0);
      setReqTime(ms);

      if (!res.ok) {
        throw new Error(data.detail || `Server error: ${res.status}`);
      }

      setResult({ type: tab, ...data });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.root}>
      <style>{css}</style>

      {/* Scanline overlay */}
      <div style={s.scanlines} />

      {/* Top bar */}
      <div style={s.topbar}>
        <div style={s.topbarLeft}>
          <span style={s.statusDot} />
          <span style={s.topbarTitle}>TEXTLENS</span>
          <span style={s.topbarSub}>/ AI NLP API</span>
        </div>
        <div style={s.topbarRight}>
          <span style={s.topbarChip}>v{APP_VERSION}</span>
          <span style={s.topbarChip}>{MODEL_VERSION}</span>
          {reqTime && <span style={{ ...s.topbarChip, color: "#4ade80" }}>{reqTime}ms</span>}
        </div>
      </div>

      {/* Notice Banner */}
      <div style={s.noticeBanner}>
        <span style={s.noticeIcon}>⚠</span>
        <span>
          <strong style={{ color: "#fff" }}>SERVICE NOTE:</strong> This system uses free, community-shared AI models. 
          Responses may be slow or fail during high traffic. Thank you for your patience.
        </span>
      </div>

      <div style={s.body}>
        {/* Left: Input panel */}
        <div style={s.leftPanel}>
          {/* Tab switcher */}
          <div style={s.tabs}>
            {["summarize", "classify", "extract", "ticket"].map((t) => (
              <button
                key={t}
                style={{ ...s.tabBtn, ...(tab === t ? s.tabActive : {}) }}
                className="tab-btn"
                onClick={() => { setTab(t); setResult(null); setError(null); }}
              >
                <span style={s.tabIcon}>
                  {t === "summarize" ? "Σ" : t === "classify" ? "◈" : t === "extract" ? "⌕" : "🎫"}
                </span>
                POST /{t}
              </button>
            ))}
          </div>

          {/* Request schema */}
          <div style={s.schemaBar}>
            <span style={s.schemaLabel}>REQUEST BODY</span>
            <div style={s.schemaActions}>
              <button style={s.ghostBtn} className="ghost-btn" onClick={loadSample}>
                load sample
              </button>
              <button style={s.ghostBtn} className="ghost-btn" onClick={clear}>
                clear
              </button>
            </div>
          </div>

          <div style={s.inputWrap}>
            {/* text field */}
            <div style={s.fieldRow}>
              <span style={s.fieldKey}>"text"</span>
              <span style={s.colon}>:</span>
            </div>
            <textarea
              style={s.textarea}
              className="tx-area"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`// Paste your text here\n// Min 10 chars · Max 50,000 chars`}
              rows={10}
            />

            {/* length selector — summarize only */}
            {tab === "summarize" && (
              <div style={s.fieldGroup}>
                <div style={s.fieldRow}>
                  <span style={s.fieldKey}>"length"</span>
                  <span style={s.colon}>:</span>
                  <div style={s.lengthBtns}>
                    {LENGTHS.map((l) => (
                      <button
                        key={l}
                        style={{ ...s.lengthBtn, ...(length === l ? s.lengthActive : {}) }}
                        className="len-btn"
                        onClick={() => setLength(l)}
                      >
                        "{l}"
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* entity selector — extract only */}
            {tab === "extract" && (
              <div style={s.fieldGroup}>
                <div style={s.fieldRow}>
                  <span style={s.fieldKey}>"entity_types"</span>
                  <span style={s.colon}>:</span>
                </div>
                <div style={s.tagWrap}>
                  {ENTITY_OPTIONS.map((et) => (
                    <button
                      key={et}
                      style={{ 
                        ...s.tag, 
                        cursor: "pointer", 
                        borderColor: entityTypes.includes(et) ? C.cyan : C.border,
                        color: entityTypes.includes(et) ? C.cyan : C.muted,
                        background: entityTypes.includes(et) ? `${C.cyan}11` : "#0a1a2a"
                      }}
                      onClick={() => toggleEntity(et)}
                    >
                      {et}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={s.wordCount}>
              {text.trim().split(/\s+/).filter(Boolean).length} words · {text.length} chars
            </div>
          </div>

          {/* Send button */}
          <button
            style={{
              ...s.runBtn,
              opacity: !text.trim() || loading ? 0.45 : 1,
              cursor: !text.trim() || loading ? "not-allowed" : "pointer",
            }}
            className={text.trim() && !loading ? "run-btn" : ""}
            onClick={run}
            disabled={!text.trim() || loading}
          >
            {loading ? (
              <span style={s.btnRow}><span className="dot-loader" />Processing…</span>
            ) : (
              <span style={s.btnRow}>▶ Send Request</span>
            )}
          </button>
        </div>

        {/* Right: Output panel */}
        <div style={s.rightPanel}>
          <div style={s.schemaBar}>
            <span style={s.schemaLabel}>RESPONSE</span>
            {result && (
              <span style={{ ...s.topbarChip, color: "#4ade80", marginLeft: "auto" }}>
                200 OK
              </span>
            )}
            {error && (
              <span style={{ ...s.topbarChip, color: "#f87171", marginLeft: "auto" }}>
                ERROR
              </span>
            )}
          </div>

          {/* Empty state */}
          {!result && !loading && !error && (
            <div style={s.emptyState}>
              <div style={s.emptyIcon}>{"{ }"}</div>
              <div style={s.emptyTitle}>Awaiting request</div>
              <div style={s.emptyHint}>
                Add text · hit Send Request<br />Response renders here
              </div>
              <div style={s.endpointDocs}>
                <div style={s.docRow}>
                  <span style={s.docMethod}>POST</span>
                  <span style={s.docPath}>/summarize</span>
                  <span style={s.docDesc}>Compress any text</span>
                </div>
                <div style={s.docRow}>
                  <span style={s.docMethod}>POST</span>
                  <span style={s.docPath}>/classify</span>
                  <span style={s.docDesc}>Sentiment · category · tags</span>
                </div>
                <div style={s.docRow}>
                  <span style={s.docMethod}>POST</span>
                  <span style={s.docPath}>/extract</span>
                  <span style={s.docDesc}>Entities · names · dates</span>
                </div>
                <div style={s.docRow}>
                  <span style={s.docMethod}>POST</span>
                  <span style={s.docPath}>/ticket</span>
                  <span style={s.docDesc}>IT Support Analysis</span>
                </div>
              </div>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div style={s.loadState}>
              <div className="loading-ring" style={s.ring} />
              <div style={s.loadText}>Processing via API…</div>
              <div style={s.loadHint}>Model: {MODEL_VERSION}</div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div style={s.errorBox}>
              <span style={s.errIcon}>✕</span>
              <span style={s.errMsg}>{error}</span>
            </div>
          )}

          {/* Summarize result */}
          {result?.type === "summarize" && (
            <div style={s.resultWrap} className="result-in">
              {/* Stats row */}
              <div style={s.statsRow}>
                {[
                  ["original", result.original_word_count + " words"],
                  ["summary", result.summary_word_count + " words"],
                  ["ratio", result.compression_ratio],
                  ["mode", result.length_mode],
                ].map(([k, v]) => (
                  <div key={k} style={s.statCard}>
                    <div style={s.statKey}>{k}</div>
                    <div style={s.statVal}>{v}</div>
                  </div>
                ))}
              </div>

              {/* Category */}
              {result.category && (
                <div style={s.outField}>
                  <div style={s.outKey}>"category"</div>
                  <div style={{...s.categoryBadge, borderColor: C.cyan, color: C.cyan, background: `${C.cyan}11` }}>
                    {result.category}
                  </div>
                </div>
              )}

              {/* Summary output */}
              <div style={s.outField}>
                <div style={s.outKey}>"summary"</div>
                <div style={s.summaryBox}>{result.summary}</div>
              </div>

              <div style={s.outField}>
                <div style={s.outKey}>"model"</div>
                <div style={s.modelTag}>{result.model}</div>
              </div>

              <button style={s.copyBtn} className="ghost-btn" onClick={() => navigator.clipboard.writeText(result.summary)}>
                ⎘ Copy summary
              </button>
            </div>
          )}

          {/* Ticket result */}
          {result?.type === "ticket" && (
            <div style={s.resultWrap} className="result-in">
              <div style={s.statsRow}>
                {[
                  ["original", result.original_word_count + " words"],
                  ["summary", result.summary_word_count + " words"],
                  ["model", result.model.split(":")[0]],
                ].map(([k, v]) => (
                  <div key={k} style={s.statCard}>
                    <div style={s.statKey}>{k}</div>
                    <div style={s.statVal}>{v}</div>
                  </div>
                ))}
              </div>

              <div style={s.outField}>
                <div style={s.outKey}>"priority_category"</div>
                <div style={{
                  ...s.categoryBadge,
                  borderColor: result.category === "critical" ? "#f87171" : result.category === "urgent" ? "#fb923c" : C.lime,
                  color: result.category === "critical" ? "#f87171" : result.category === "urgent" ? "#fb923c" : C.lime,
                  background: result.category === "critical" ? "#7f1d1d22" : result.category === "urgent" ? "#fb923c22" : `${C.lime}11`,
                }}>
                  {result.category.toUpperCase()}
                </div>
              </div>

              <div style={s.outField}>
                <div style={s.outKey}>"issue_summary"</div>
                <div style={s.summaryBox}>{result.summary}</div>
              </div>

              <button style={s.copyBtn} className="ghost-btn" onClick={() => navigator.clipboard.writeText(result.summary)}>
                ⎘ Copy summary
              </button>
            </div>
          )}

          {/* Classify result */}
          {result?.type === "classify" && (
            <div style={s.resultWrap} className="result-in">
              {/* Category */}
              <div style={s.outField}>
                <div style={s.outKey}>"category"</div>
                <div style={s.categoryBadge}>{result.category}</div>
                <div style={s.subcat}>{result.subcategory}</div>
              </div>

              {/* Sentiment */}
              <div style={s.outField}>
                <div style={s.outKey}>"sentiment"</div>
                <div style={s.sentimentRow}>
                  <span style={{ ...s.sentimentBadge, background: SENTIMENT_COLORS[result.sentiment] + "22", color: SENTIMENT_COLORS[result.sentiment], border: `1px solid ${SENTIMENT_COLORS[result.sentiment]}44` }}>
                    {SENTIMENT_ICONS[result.sentiment]} {result.sentiment}
                  </span>
                  <div style={s.scoreTrack}>
                    <div style={s.scoreBar}>
                      <div style={{
                        ...s.scoreFill,
                        width: `${((result.sentiment_score + 1) / 2) * 100}%`,
                        background: SENTIMENT_COLORS[result.sentiment],
                      }} />
                    </div>
                    <span style={{ ...s.scoreNum, color: SENTIMENT_COLORS[result.sentiment] }}>
                      {result.sentiment_score > 0 ? "+" : ""}{result.sentiment_score}
                    </span>
                  </div>
                </div>
              </div>

              {/* Confidence */}
              <div style={s.outField}>
                <div style={s.outKey}>"confidence"</div>
                <div style={s.confRow}>
                  <div style={s.confTrack}>
                    <div style={{ ...s.confFill, width: `${result.confidence * 100}%` }} />
                  </div>
                  <span style={s.confNum}>{Math.round(result.confidence * 100)}%</span>
                </div>
              </div>

              {/* Tags */}
              <div style={s.outField}>
                <div style={s.outKey}>"tags"</div>
                <div style={s.tagWrap}>
                  {result.tags?.map((tag, i) => (
                    <span key={i} style={s.tag}>{tag}</span>
                  ))}
                </div>
              </div>

              {/* Meta row */}
              <div style={s.metaRow}>
                {[
                  ["language", result.language],
                  ["formality", result.formality],
                  ["intent", result.intent],
                ].map(([k, v]) => (
                  <div key={k} style={s.metaCell}>
                    <div style={s.metaKey}>{k}</div>
                    <div style={s.metaVal}>{v}</div>
                  </div>
                ))}
              </div>

              <div style={s.outField}>
                <div style={s.outKey}>"model"</div>
                <div style={s.modelTag}>{result.model}</div>
              </div>
            </div>
          )}

          {/* Extract result */}
          {result?.type === "extract" && (
            <div style={s.resultWrap} className="result-in">
              <div style={s.statsRow}>
                <div style={s.statCard}>
                  <div style={s.statKey}>Total Entities</div>
                  <div style={s.statVal}>{result.entity_count}</div>
                </div>
              </div>

              {Object.entries(result.entities).map(([key, vals]) => (
                <div key={key} style={s.outField}>
                  <div style={s.outKey}>"{key}"</div>
                  <div style={s.tagWrap}>
                    {vals.length > 0 ? (
                      vals.map((v, i) => <span key={i} style={{...s.tag, borderColor: C.lime, color: C.lime}}>{v}</span>)
                    ) : (
                      <span style={{...s.tag, color: C.dimmed, borderStyle: "dashed"}}>None found</span>
                    )}
                  </div>
                </div>
              ))}

              <div style={s.outField}>
                <div style={s.outKey}>"model"</div>
                <div style={s.modelTag}>{result.model}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div style={s.footer}>
        TEXTLENS AI · FastAPI + Claude · Portfolio Project · 2025
      </div>
    </div>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────
const C = {
  bg: "#080d14",
  panel: "#0d1520",
  border: "#1a2535",
  cyan: "#00e0ff",
  lime: "#a3e635",
  text: "#c8d8e8",
  muted: "#4a6070",
  dimmed: "#2a3a50",
  notice: "#1e1b4b",
  noticeBorder: "#312e81",
  warning: "#fbbf24",
};

const s = {
  root: {
    minHeight: "100vh",
    background: C.bg,
    color: C.text,
    fontFamily: "'JetBrains Mono', 'Fira Code', 'Courier New', monospace",
    display: "flex",
    flexDirection: "column",
    position: "relative",
  },
  noticeBanner: {
    background: C.notice,
    borderBottom: `1px solid ${C.noticeBorder}`,
    padding: "10px 24px",
    display: "flex",
    alignItems: "center",
    gap: 12,
    fontSize: 11,
    color: "#a5b4fc",
    position: "relative",
    zIndex: 5,
  },
  noticeIcon: { color: C.warning, fontSize: 14 },
  scanlines: {
    position: "fixed",
    inset: 0,
    backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,224,255,0.015) 2px, rgba(0,224,255,0.015) 4px)",
    pointerEvents: "none",
    zIndex: 0,
  },
  topbar: {
    position: "relative",
    zIndex: 10,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "12px 24px",
    borderBottom: `1px solid ${C.border}`,
    background: C.panel,
  },
  topbarLeft: { display: "flex", alignItems: "center", gap: 10 },
  statusDot: {
    width: 8, height: 8, borderRadius: "50%",
    background: C.cyan,
    boxShadow: `0 0 8px ${C.cyan}`,
    display: "inline-block",
  },
  topbarTitle: { fontSize: 14, fontWeight: 700, color: C.cyan, letterSpacing: 3 },
  topbarSub: { fontSize: 11, color: C.muted, letterSpacing: 1 },
  topbarRight: { display: "flex", gap: 8, alignItems: "center" },
  topbarChip: {
    background: C.dimmed, color: C.muted,
    padding: "3px 10px", borderRadius: 4, fontSize: 10, letterSpacing: 1,
  },
  body: {
    flex: 1,
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 0,
    position: "relative",
    zIndex: 1,
    minHeight: 0,
  },
  leftPanel: {
    borderRight: `1px solid ${C.border}`,
    padding: "24px 20px",
    display: "flex",
    flexDirection: "column",
    gap: 0,
    overflowY: "auto",
  },
  rightPanel: {
    padding: "24px 20px",
    display: "flex",
    flexDirection: "column",
    gap: 0,
    overflowY: "auto",
  },
  tabs: { display: "flex", gap: 0, marginBottom: 20, borderBottom: `1px solid ${C.border}` },
  tabBtn: {
    background: "transparent",
    border: "none",
    borderBottom: "2px solid transparent",
    color: C.muted,
    padding: "10px 16px",
    fontSize: 11,
    cursor: "pointer",
    fontFamily: "inherit",
    letterSpacing: 1,
    display: "flex",
    alignItems: "center",
    gap: 7,
    transition: "all 0.15s",
    marginBottom: -1,
  },
  tabActive: { color: C.cyan, borderBottomColor: C.cyan },
  tabIcon: { fontSize: 14, fontWeight: 700 },
  schemaBar: {
    display: "flex",
    alignItems: "center",
    marginBottom: 12,
    gap: 10,
  },
  schemaLabel: { fontSize: 10, color: C.muted, letterSpacing: 2, flexShrink: 0 },
  schemaActions: { display: "flex", gap: 8, marginLeft: "auto" },
  ghostBtn: {
    background: "transparent",
    border: `1px solid ${C.dimmed}`,
    color: C.muted,
    borderRadius: 4,
    padding: "4px 10px",
    fontSize: 10,
    cursor: "pointer",
    fontFamily: "inherit",
    letterSpacing: 0.5,
    transition: "all 0.15s",
  },
  inputWrap: {
    background: "#0a1220",
    border: `1px solid ${C.border}`,
    borderRadius: 8,
    padding: "14px",
    marginBottom: 14,
  },
  fieldRow: { display: "flex", alignItems: "center", gap: 8, marginBottom: 6 },
  fieldKey: { color: C.cyan, fontSize: 12, fontWeight: 600 },
  colon: { color: C.muted },
  textarea: {
    width: "100%",
    background: "transparent",
    border: "none",
    color: C.text,
    fontSize: 12,
    fontFamily: "inherit",
    resize: "vertical",
    outline: "none",
    lineHeight: 1.7,
    marginBottom: 12,
    boxSizing: "border-box",
  },
  fieldGroup: { borderTop: `1px solid ${C.border}`, paddingTop: 12, marginBottom: 12 },
  lengthBtns: { display: "flex", gap: 6 },
  lengthBtn: {
    background: "transparent",
    border: `1px solid ${C.dimmed}`,
    color: C.muted,
    padding: "3px 10px",
    borderRadius: 4,
    fontSize: 11,
    cursor: "pointer",
    fontFamily: "inherit",
    transition: "all 0.15s",
  },
  lengthActive: { borderColor: C.cyan, color: C.cyan, background: `${C.cyan}11` },
  wordCount: { fontSize: 10, color: C.muted, textAlign: "right", marginTop: 4 },
  runBtn: {
    width: "100%",
    padding: "13px",
    background: `${C.cyan}18`,
    border: `1px solid ${C.cyan}`,
    color: C.cyan,
    borderRadius: 8,
    fontSize: 13,
    fontWeight: 700,
    fontFamily: "inherit",
    letterSpacing: 2,
    transition: "all 0.2s",
    boxShadow: `0 0 20px ${C.cyan}22`,
  },
  btnRow: { display: "flex", alignItems: "center", justifyContent: "center", gap: 10 },
  emptyState: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    gap: 10,
    padding: 32,
  },
  emptyIcon: { fontSize: 36, color: C.dimmed, fontFamily: "monospace" },
  emptyTitle: { fontSize: 14, color: C.muted, letterSpacing: 1 },
  emptyHint: { fontSize: 11, color: C.dimmed, lineHeight: 1.8 },
  endpointDocs: {
    marginTop: 20,
    width: "100%",
    maxWidth: 280,
    display: "flex",
    flexDirection: "column",
    gap: 8,
    borderTop: `1px solid ${C.border}`,
    paddingTop: 16,
  },
  docRow: { display: "flex", alignItems: "center", gap: 10, fontSize: 11 },
  docMethod: { color: C.lime, fontWeight: 700, width: 36 },
  docPath: { color: C.cyan },
  docDesc: { color: C.muted, fontSize: 10 },
  loadState: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  ring: {
    width: 48, height: 48,
    borderRadius: "50%",
    border: `2px solid ${C.dimmed}`,
    borderTopColor: C.cyan,
  },
  loadText: { fontSize: 13, color: C.text, letterSpacing: 1 },
  loadHint: { fontSize: 10, color: C.muted, letterSpacing: 0.5 },
  errorBox: {
    margin: 20,
    background: "#2a0a0a",
    border: "1px solid #7f1d1d",
    borderRadius: 8,
    padding: "14px 18px",
    display: "flex",
    gap: 10,
    alignItems: "center",
  },
  errIcon: { color: "#f87171", fontSize: 16, fontWeight: 700 },
  errMsg: { color: "#fca5a5", fontSize: 13 },
  resultWrap: { display: "flex", flexDirection: "column", gap: 16 },
  statsRow: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8 },
  statCard: {
    background: "#0a1220",
    border: `1px solid ${C.border}`,
    borderRadius: 6,
    padding: "10px 12px",
  },
  statKey: { fontSize: 9, color: C.muted, letterSpacing: 1, marginBottom: 4, textTransform: "uppercase" },
  statVal: { fontSize: 13, color: C.cyan, fontWeight: 700 },
  outField: { display: "flex", flexDirection: "column", gap: 6 },
  outKey: { fontSize: 11, color: C.cyan, fontWeight: 600 },
  summaryBox: {
    background: "#0a1220",
    border: `1px solid ${C.border}`,
    borderRadius: 8,
    padding: "14px",
    fontSize: 13,
    lineHeight: 1.75,
    color: C.text,
    whiteSpace: "pre-wrap",
  },
  modelTag: {
    display: "inline-block",
    background: C.dimmed,
    color: C.muted,
    fontSize: 10,
    padding: "3px 10px",
    borderRadius: 4,
    letterSpacing: 0.5,
  },
  copyBtn: {
    alignSelf: "flex-start",
    background: "transparent",
    border: `1px solid ${C.dimmed}`,
    color: C.muted,
    borderRadius: 4,
    padding: "6px 14px",
    fontSize: 11,
    cursor: "pointer",
    fontFamily: "inherit",
    letterSpacing: 0.5,
    transition: "all 0.15s",
  },
  categoryBadge: {
    display: "inline-block",
    background: `${C.lime}18`,
    border: `1px solid ${C.lime}44`,
    color: C.lime,
    padding: "4px 12px",
    borderRadius: 4,
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1,
  },
  subcat: { fontSize: 11, color: C.muted, marginTop: 4 },
  sentimentRow: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" },
  sentimentBadge: {
    padding: "4px 12px",
    borderRadius: 4,
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 0.5,
    flexShrink: 0,
  },
  scoreTrack: { display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 120 },
  scoreBar: {
    flex: 1,
    height: 6,
    background: C.dimmed,
    borderRadius: 3,
    overflow: "hidden",
  },
  scoreFill: { height: "100%", borderRadius: 3, transition: "width 0.6s ease" },
  scoreNum: { fontSize: 12, fontWeight: 700, flexShrink: 0 },
  confRow: { display: "flex", alignItems: "center", gap: 10 },
  confTrack: {
    flex: 1,
    height: 6,
    background: C.dimmed,
    borderRadius: 3,
    overflow: "hidden",
  },
  confFill: {
    height: "100%",
    background: `linear-gradient(90deg, ${C.cyan}, ${C.lime})`,
    borderRadius: 3,
    transition: "width 0.6s ease",
  },
  confNum: { fontSize: 13, color: C.cyan, fontWeight: 700, width: 36 },
  tagWrap: { display: "flex", flexWrap: "wrap", gap: 6 },
  tag: {
    background: "#0a1a2a",
    border: `1px solid ${C.border}`,
    color: C.text,
    padding: "3px 10px",
    borderRadius: 3,
    fontSize: 11,
    letterSpacing: 0.3,
    transition: "all 0.15s",
  },
  metaRow: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 },
  metaCell: {
    background: "#0a1220",
    border: `1px solid ${C.border}`,
    borderRadius: 6,
    padding: "8px 10px",
  },
  metaKey: { fontSize: 9, color: C.muted, letterSpacing: 1, marginBottom: 4, textTransform: "uppercase" },
  metaVal: { fontSize: 12, color: C.text, fontWeight: 600, textTransform: "capitalize" },
  footer: {
    position: "relative",
    zIndex: 1,
    textAlign: "center",
    padding: "14px",
    borderTop: `1px solid ${C.border}`,
    fontSize: 10,
    color: C.muted,
    letterSpacing: 1.5,
    background: C.panel,
  },
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }

  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes result-in {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }

  .loading-ring { animation: spin 0.8s linear infinite; }
  .result-in    { animation: result-in 0.35s ease; }

  .dot-loader {
    width: 8px; height: 8px; border-radius: 50%;
    background: #00e0ff;
    display: inline-block;
    animation: blink 1s ease-in-out infinite;
  }

  .run-btn:hover { background: rgba(0,224,255,0.12) !important; box-shadow: 0 0 30px rgba(0,224,255,0.3) !important; }
  .tab-btn:hover { color: #a8c8d8 !important; }
  .ghost-btn:hover { border-color: #4a6070 !important; color: #8aa0b0 !important; }
  .len-btn:hover { border-color: #4a6070 !important; color: #8aa0b0 !important; }
  .tx-area::placeholder { color: #2a3a50; }

  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #1a2535; border-radius: 4px; }
`;