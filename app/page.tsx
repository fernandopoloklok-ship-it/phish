"use client";

import { useEffect, useRef, useState } from "react";

type ModuleId =
  | "email"
  | "username"
  | "password"
  | "ip"
  | "domain"
  | "phone"
  | "name"
  | "footprint"
  | "telegram"
  | "discord"
  | "roblox"
  | "minecraft";

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

const ICONS: Record<ModuleId, string> = {
  email: "M4 6h16v12H4z M4 7l8 6 8-6",
  username: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-3.3 3.6-5 8-5s8 1.7 8 5",
  password: "M14 10a4 4 0 1 0-3.9 4.6L4 20.7V24h3.3l1.7-1.7v-2.6h2.6l1.7-1.7A4 4 0 0 0 14 10z M16 8l2.5 2.5 M19 5l2 2",
  ip: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z",
  domain: "M10 14a5 5 0 0 0 7.1 0l2.4-2.4a5 5 0 0 0-7.1-7.1L11 5.9 M14 10a5 5 0 0 0-7.1 0L4.5 12.4a5 5 0 0 0 7.1 7.1L13 18.1",
  phone: "M5 3h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 12l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z",
  name: "M4 5h16v14H4z M8 10h8 M8 14h5",
  footprint: "M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 21c.6-3.4 3-5 6-5s5.4 1.6 6 5",
  telegram: "M21 3L10 14 M21 3l-7 18-4-7-7-4 18-7z",
  discord: "M20 11c0 4-4 7-8 7-1 0-2 0-3-.3L5 20l1-3.5A7 7 0 0 1 5 11c0-4 4-7 8-7s7 3 7 7z M9 13a1 1 0 1 0 2 0 1 1 0 0 0-2 0z M13 13a1 1 0 1 0 2 0 1 1 0 0 0-2 0z",
  roblox: "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z M12 12l8-4.5 M12 12v9 M12 12L4 7.5",
  minecraft: "M4 8l8-4 8 4v8l-8 4-8-4V8z M4 8l8 4 8-4 M12 12v8",
};

const ALERT_ICON = "M12 8v5 M12 16.5v.5 M10.3 3.9L2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z";
const PIN_ICON = "M12 17v5 M9 3h6v6l3 4H6l3-4V3z";
const HOME_ICON = "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z";

const MODULES: { id: ModuleId; label: string; placeholder: string }[] = [
  { id: "email", label: "Email", placeholder: "search@example.com" },
  { id: "username", label: "Username", placeholder: "john_doe" },
  { id: "password", label: "Password", placeholder: "examplePass" },
  { id: "ip", label: "IP address", placeholder: "8.8.8.8" },
  { id: "domain", label: "Domain", placeholder: "example.com" },
  { id: "phone", label: "Phone", placeholder: "393663247848" },
  { id: "name", label: "Name", placeholder: "John Doe" },
  { id: "footprint", label: "Footprint", placeholder: "john_doe or user@example.com" },
  { id: "telegram", label: "Telegram", placeholder: "durov" },
  { id: "discord", label: "Discord", placeholder: "username or 123456789012345678" },
  { id: "roblox", label: "Roblox", placeholder: "Builderman" },
  { id: "minecraft", label: "Minecraft", placeholder: "Steve" },
];

type ApiResponse = {
  ok?: boolean;
  module?: string;
  query?: string;
  found?: boolean;
  count?: number;
  records?: Record<string, unknown>[];
  profile?: Record<string, unknown>;
  phone?: Record<string, unknown>;
  ip?: Record<string, unknown>;
  usage?: { plan?: string; limit?: number; used?: number; remaining?: number; day?: string };
  error?: string;
};
type Quota = { configured?: boolean; usage?: ApiResponse["usage"]; plan?: string; remaining?: number; limit?: number; };

const TITLE_KEYS = ["source","breach","database","site","service","platform","name","title","origin","dataset"];
function recordTitle(record: Record<string, unknown>, index: number): string {
  for (const key of TITLE_KEYS) { const v = record[key]; if (typeof v === "string" && v.trim()) return v; }
  return `Record ${index + 1}`;
}
function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try { return JSON.stringify(value); } catch { return String(value); }
}
function ValueCell({ value }: { value: unknown }) {
  const text = formatValue(value);
  const isUrl = /^https?:\/\//i.test(text);
  return <span className="mono">{isUrl ? <a href={text} target="_blank" rel="noreferrer noopener">{text}</a> : text}</span>;
}
import ThreatGlobe from "./components/ThreatGlobe";
import MapView from "./components/MapView";
import IdentityDetector from "./components/IdentityDetector";
import type { Threat } from "./components/threatData";

export default function Home() {
  const [module, setModule] = useState<ModuleId>("email");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [searchedQuery, setSearchedQuery] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [showLandingSearch, setShowLandingSearch] = useState(false);
  const [typedDemo, setTypedDemo] = useState("");
  const [demoIdx, setDemoIdx] = useState(0);
  const [mousePos, setMousePos] = useState({x:50, y:50});
  const [pinned, setPinned] = useState(false);
  const [authUser, setAuthUser] = useState<{email:string}|null>(null);
  const [authMode, setAuthMode] = useState<"login"|"signup"|null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPass, setAuthPass] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string|null>(null);
  const [selectedThreat, setSelectedThreat] = useState<Threat | null>(null);
  const [hoverOpen, setHoverOpen] = useState(false);
  const closeTimer = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const open = pinned || hoverOpen;

  function cancelClose() { if (closeTimer.current !== null) { window.clearTimeout(closeTimer.current); closeTimer.current = null; } }
  function scheduleClose() { cancelClose(); closeTimer.current = window.setTimeout(() => setHoverOpen(false), 140); }
  function openSidebar() { cancelClose(); setHoverOpen(true); }
  useEffect(() => { function onKey(e: KeyboardEvent){ if(e.key==="Escape") setHoverOpen(false);} window.addEventListener("keydown",onKey); return()=>window.removeEventListener("keydown",onKey); }, []);
  const active = MODULES.find((m) => m.id === module) ?? MODULES[0];
  useEffect(() => { fetch("/api/me").then(r=>r.json()).then(d=>setQuota(d)).catch(()=>setQuota(null)); fetch("/api/auth/me").then(r=>r.json()).then(d=>{ if(d.ok) setAuthUser(d.user); }).catch(()=>{}); }, []);
  // Interactive: typing demo cycling through placeholders
  useEffect(() => {
    if (showLandingSearch || hasSearched) return;
    const target = MODULES[demoIdx % MODULES.length].placeholder;
    let i = 0;
    setTypedDemo("");
    const type = setInterval(() => {
      i++;
      setTypedDemo(target.slice(0, i));
      if (i >= target.length) {
        clearInterval(type);
        setTimeout(() => setDemoIdx(v=>v+1), 1600);
      }
    }, 55);
    return () => clearInterval(type);
  }, [demoIdx, showLandingSearch, hasSearched]);
  // Interactive: mouse glow + keyboard shortcut
  useEffect(() => {
    const onMove = (e: MouseEvent) => setMousePos({x: (e.clientX/window.innerWidth)*100, y: (e.clientY/window.innerHeight)*100});
    const onKey = (e: KeyboardEvent) => { if ((e.key === "/" || (e.key==="k" && (e.metaKey||e.ctrlKey))) && !showLandingSearch && !hasSearched) { e.preventDefault(); setShowLandingSearch(true); setTimeout(()=>inputRef.current?.focus(),80);} };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("keydown", onKey);
    return ()=>{window.removeEventListener("mousemove", onMove); window.removeEventListener("keydown", onKey);};
  }, [showLandingSearch, hasSearched]);

  async function runSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q || loading) return;
    try { const h = JSON.parse(localStorage.getItem("ag_recent")||"[]"); const n = [q, ...h.filter((x:string)=>x!==q)].slice(0,5); localStorage.setItem("ag_recent", JSON.stringify(n)); } catch {}
    setLoading(true); setError(null); setResult(null); setSearchedQuery(q); setHasSearched(true);
    try {
      const res = await fetch(`/api/search?module=${encodeURIComponent(module)}&q=${encodeURIComponent(q)}`);
      const data: ApiResponse = await res.json();
      if (!res.ok || data.ok === false) { setError(data.error ?? "Lookup failed."); if(data.usage) setQuota(p=>({ ...p, usage:data.usage })); }
      else { setResult(data); if(data.usage) setQuota(p=>({ ...p, usage:data.usage })); }
    } catch { setError("Could not reach the lookup service."); }
    finally { setLoading(false); }
  }
  function switchModule(id: ModuleId){ setModule(id); setResult(null); setError(null); setSearchedQuery(""); if(window.matchMedia("(max-width:860px)").matches){ setPinned(false); setHoverOpen(false);} }
  function goHome(e?: React.MouseEvent){ e?.preventDefault(); setHasSearched(false); setShowLandingSearch(false); setResult(null); setError(null); setSearchedQuery(""); setQuery(""); }

  const rawResult = result as any;
  const records: Record<string, unknown>[] = rawResult?.records ?? rawResult?.results ?? (rawResult?.data ? (Array.isArray(rawResult.data) ? rawResult.data : [rawResult.data]) : null) ?? (rawResult?.user ? [rawResult.user] : null) ?? (rawResult?.discord ? [rawResult.discord] : null) ?? (rawResult?.profile ? [rawResult.profile] : null) ?? (rawResult?.phone ? [rawResult.phone] : null) ?? (rawResult?.ip ? [rawResult.ip] : null) ?? (Array.isArray(rawResult) ? rawResult : []) ?? [];
  const usage = result?.usage ?? quota?.usage;
  const remaining = usage?.remaining ?? quota?.remaining;
  const limit = usage?.limit ?? quota?.limit;
  const quotaClass = remaining===undefined?"":remaining<=0?"empty":remaining<(limit??0)*0.1?"low":"";

  function copy(val: string, key: string){ navigator.clipboard.writeText(val); setCopied(key); setTimeout(()=>setCopied(null), 1200); }
  async function submitAuth(e: React.FormEvent){
    e.preventDefault();
    if (!authMode) return;
    setAuthLoading(true); setAuthError(null);
    try {
      const res = await fetch(`/api/auth/${authMode}`, { method:"POST", headers:{ "Content-Type":"application/json"}, body: JSON.stringify({ email: authEmail.trim(), password: authPass })});
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed");
      setAuthUser(data.user); setAuthMode(null); setAuthEmail(""); setAuthPass("");
    } catch (err:any){ setAuthError(err.message || "Error"); }
    finally { setAuthLoading(false); }
  }
  async function logout(){ await fetch("/api/auth/logout", {method:"POST"}); setAuthUser(null); }

  // LANDING — no sidebar, clean full-width
  if (!hasSearched) {
    return (
      <div className="app zorela-app">
        <div className="zorela" style={{"--mx": `${mousePos.x}%`, "--my": `${mousePos.y}%`} as React.CSSProperties}>
          <header className="swatted-header">
            <a className="swatted-brand" href="/" onClick={goHome}><span className="swatted-dot" /> ArchiveGet</a>
            <nav className="swatted-nav"><a href="#features">Features</a><a href="#coverage">Coverage</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a></nav>
            <div className="swatted-actions">
              {authUser ? (
                <>
                  <span className="auth-pill">{authUser.email}</span>
                  <button className="nav-login" onClick={logout}>Log out</button>
                </>
              ) : (
                <>
                  <button className="nav-login" onClick={()=>setAuthMode("login")}>Log in</button>
                  <button className="nav-signup" onClick={()=>setAuthMode("signup")}>Sign up</button>
                </>
              )}
            </div>
          </header>
          <div className="swatted-lights" aria-hidden><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /></div>
          <main className="swatted-main">
            <div className="swatted-left">
              <h1 className="swatted-title">ArchiveGet</h1>
              <p className="swatted-sub">
                Yours truly
              </p>

          <div className="swatted-cta-row">
            <button className="swatted-cta" onClick={() => { if(!showLandingSearch){ setShowLandingSearch(true); setTimeout(()=>inputRef.current?.focus(),80);} else { const v=query.trim(); if(v) runSearch({preventDefault:()=>{}} as any); } }}>{showLandingSearch ? "Search" : "Get started"}</button>
            {!showLandingSearch && <button className="swatted-ghost" onClick={()=>{ setShowLandingSearch(true); setTimeout(()=>inputRef.current?.focus(),80);}}>Open workspace</button>}
          </div>
          {showLandingSearch && (
            <div className="search-card swatted-search">
              <form onSubmit={runSearch}>
                <div className="search-row">
                  <input ref={inputRef} className="search-input" type="text" value={query} onChange={(e)=>setQuery(e.target.value)} placeholder={active.placeholder} disabled={loading} autoComplete="off" spellCheck={false} />
                  <button className="search-btn" type="submit" disabled={loading || !query.trim()}>{loading ? <><span className="spinner"/> Searching</> : "Search"}</button>
                </div>
                {module==="discord" && query && (
                  <div className="discord-hint">
                    { (()=>{ const c=query.trim().replace(/^<@!?/,"").replace(/^@/,"").replace(/>$/,"").replace(/<@!?(\d{17,22})>/,"$1"); return /^\d{17,22}$/.test(c); })() ? <span className="hint-id">◉ ID lookup — {query.trim().replace(/^<@!?/,"").replace(/^@/,"").replace(/>$/,"").length} digits</span> : <span className="hint-user">◉ Username lookup — id or @user or &lt;@id&gt;</span> }
                  </div>
                )}
              </form>
              <div className="chips" style={{justifyContent:"center"}}>
                {MODULES.map((m)=>(
                  <button key={m.id} type="button" className={`chip${m.id===module ? " active" : ""}`} onClick={()=>setModule(m.id)}>
                    <Icon d={ICONS[m.id]} /> {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}
            </div>
            <div className="swatted-right">
              <div className="globe-wrap">
                <ThreatGlobe size={520} onSelect={setSelectedThreat} />
                <div className="globe-shadow" />
              </div>
            </div>
        </main>
        </div>
        {/* Threat Map modal */}
        {selectedThreat && (
          <div className="auth-overlay" onClick={()=>setSelectedThreat(null)}>
            <div className="map-card" onClick={e=>e.stopPropagation()}>
              <div className="map-card-head">
                <div>
                  <div style={{ fontSize:11, letterSpacing:"0.06em", textTransform:"uppercase", fontWeight:700, color: selectedThreat.type==="breach" ? "#ff6b6b" : selectedThreat.type==="infostealer" ? "#ffb84a" : "#7aa6ff"}}>{selectedThreat.type} • {selectedThreat.severity}</div>
                  <h3 style={{ margin:"4px 0 2px"}}>{selectedThreat.name}</h3>
                  <div style={{ fontSize:12, color:"#8a8f98"}}>{selectedThreat.city} • {selectedThreat.count.toLocaleString()} records</div>
                </div>
                <button onClick={()=>setSelectedThreat(null)} className="map-close">✕</button>
              </div>
              <MapView threat={selectedThreat} />
              <div className="map-actions">
                <button className="swatted-cta" onClick={()=>{ setQuery(selectedThreat.name); setModule("email"); setSelectedThreat(null); setShowLandingSearch(true); setTimeout(()=>inputRef.current?.focus(),80); }}>Lookup this breach</button>
                <button className="swatted-ghost" onClick={()=>setSelectedThreat(null)}>Close</button>
              </div>
            </div>
          </div>
        )}
        {/* Auth modal */}
        {authMode && (
          <div className="auth-overlay" onClick={()=>setAuthMode(null)}>
            <div className="auth-card" onClick={e=>e.stopPropagation()}>
              <h3>{authMode==="login" ? "Log in" : "Create account"}</h3>
              <p className="auth-sub">{authMode==="login" ? "Welcome back to ArchiveGet" : "Join ArchiveGet — 60 lookups/day"}</p>
              <form onSubmit={submitAuth}>
                <input className="auth-input" type="email" placeholder="you@example.com" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} required />
                <input className="auth-input" type="password" placeholder="Password (min 6)" value={authPass} onChange={e=>setAuthPass(e.target.value)} required minLength={6} />
                {authError && <div className="auth-error">{authError}</div>}
                <button className="auth-submit" type="submit" disabled={authLoading}>{authLoading ? "Please wait..." : (authMode==="login" ? "Log in" : "Sign up")}</button>
              </form>
              <button className="auth-switch" type="button" onClick={()=>{ setAuthMode(authMode==="login" ? "signup" : "login"); setAuthError(null); }}>
                {authMode==="login" ? "Need an account? Sign up" : "Have an account? Log in"}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // WORKSPACE (app) - preserved functionality
  return (
    <div className={`app${pinned ? " pinned" : ""}`}>
      {!pinned && (
        <button type="button" className="hover-strip" aria-label="Open menu" onMouseEnter={openSidebar} onMouseLeave={scheduleClose} onFocus={openSidebar} onBlur={scheduleClose} onClick={()=>setPinned(true)}>
          <span className="strip-handle" />
        </button>
      )}
      <aside className={`sidebar${open ? " open" : ""}`} onMouseEnter={cancelClose} onMouseLeave={scheduleClose}>
        <div className="sidebar-top">
          <span className="sidebar-menu-label">Menu</span>
          <button type="button" className={`pin-btn${pinned ? " pinned" : ""}`} onClick={()=>setPinned(p=>!p)} aria-pressed={pinned} title={pinned?"Unpin":"Pin"}>
            <Icon d={PIN_ICON} />
          </button>
        </div>
        <div>
          <nav className="nav" aria-label="Lookup type">
            <button type="button" className="nav-item" onClick={()=>goHome()}><Icon d={HOME_ICON} /> Home</button>
            {MODULES.map((m)=>(
              <button key={m.id} type="button" className={`nav-item${m.id===module ? " active" : ""}`} onClick={()=>switchModule(m.id)}>
                <Icon d={ICONS[m.id]} /> {m.label}
              </button>
            ))}
          </nav>
        </div>
        <div className="sidebar-bottom">
          {quota?.configured && remaining!==undefined && limit!==undefined && (
            <span className="quota-pill"><span className={`quota-dot ${quotaClass}`} /> {remaining.toLocaleString()} / {limit.toLocaleString()} left today</span>
          )}
        </div>
      </aside>

      <main className="content">
        <header className="page-head">
          <a className="brand" href="/" onClick={goHome}><span className="brand-mark"><EyeIcon /></span> ArchiveGet</a>
        </header>
        <div className="content-inner">
          <section className="search-card" style={{marginBottom: 20}}>
            <form onSubmit={runSearch}>
              <div className="search-row">
                <input ref={inputRef} className="search-input" type="text" value={query} onChange={(e)=>setQuery(e.target.value)} placeholder={active.placeholder} disabled={loading} autoComplete="off" spellCheck={false} />
                <button className="search-btn" type="submit" disabled={loading || !query.trim()}>{loading ? <><span className="spinner"/> Searching</> : "Search"}</button>
              </div>
            </form>
            <div className="chips" style={{justifyContent:"flex-start"}}>
              {MODULES.map((m)=>(
                <button key={m.id} type="button" className={`chip${m.id===module ? " active" : ""}`} onClick={()=>setModule(m.id)}>
                  <Icon d={ICONS[m.id]} /> {m.label}
                </button>
              ))}
            </div>
          </section>

          {error && (
            <div className="status">
              <div className="status-card error">
                <p className="status-title"><Icon d={ALERT_ICON} /> Lookup failed</p>
                <p className="status-body">{error}</p>
              </div>
            </div>
          )}

          {result && !error && (
            <>
              {result.found === false || records.length === 0 ? (
                <div className="status">
                  <div className="status-card empty">
                    <p className="status-title">No records found</p>
                    <p className="status-body"><span className="mono">{searchedQuery}</span> did not appear in the indexes searched.</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="results-head">
                    <h2>Results <span className="count-badge">{result.count ?? records.length}</span></h2>
                    <span className="query-label">for <span className="mono">{searchedQuery}</span></span>
                  </div>
                  <div className="records">
                    {records.map((record, i)=>(
                      <article className="record" key={i} style={{ animationDelay: `${Math.min(i,10)*60}ms` }}>
                        <div className="record-head">
                          <span className="record-title"><span className="mono">{recordTitle(record,i)}</span></span>
                          <span className="record-index">{String(i+1).padStart(2,"0")}</span>
                        </div>
                        <div className="record-fields">
                          {Object.entries(record).map(([key, value])=> {
                            const txt = formatValue(value);
                            return (
                              <div className="field" key={key}>
                                <span className="field-key">{key}</span>
                                <span className="field-value">
                                  <ValueCell value={value} />
                                  <button className="copy-btn" onClick={()=>copy(txt, `${i}-${key}`)} title="Copy">
                                    {copied===`${i}-${key}` ? <Icon d="M5 13l4 4L19 7" /> : <Icon d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1 M8 5a2 2 0 002 2h6a2 2 0 002-2 M8 5a2 2 0 012-2h2a2 2 0 012 2" />}
                                  </button>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </article>
                    ))}
                  </div>
                  <IdentityDetector records={records} searchedQuery={searchedQuery} onPivot={(val, mod)=>{
                    const m = (mod as ModuleId);
                    setModule(MODULES.find(x=>x.id===m) ? m : "footprint");
                    setQuery(val);
                    setTimeout(()=>{ const el=inputRef.current; if(el) el.focus(); }, 30);
                    // optional auto deep-trace: immediately search if user clicked Deep trace
                    if (mod==="footprint") {
                      setModule("footprint"); setQuery(val);
                    }
                  }} />
                  {usage && <p className="usage-line"><span>Plan: <span className="mono">{usage.plan ?? "—"}</span></span><span>·</span><span>Used: <span className="mono">{usage.used ?? 0}/{usage.limit ?? "—"}</span></span><span>·</span><span>Resets 00:00 UTC</span></p>}
                </>
              )}
            </>
          )}

          <footer className="footer">
            <span>© {new Date().getFullYear()} ArchiveGet — exposure lookup. Use only for your own accounts or authorized research.</span>
            <div className="footer-links">
              <a href="#" onClick={(e)=>e.preventDefault()}>API docs</a>
              <a href="#" onClick={(e)=>e.preventDefault()}>Acceptable use</a>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}
