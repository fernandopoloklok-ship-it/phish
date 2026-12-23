"use client";
import { useMemo } from "react";

type Props = {
  records: Record<string, unknown>[];
  searchedQuery: string;
  onPivot: (value: string, label: string) => void;
};

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_RE = /\+?\d{7,15}/g;
const IP_RE = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
const DISCORD_ID_RE = /\b\d{17,22}\b/g;
const USERNAME_KEYS = ["username","user","discord","telegram","handle","login","nick","name","display_name","account"];
const EMAIL_KEYS = ["email","mail","e_mail"];
const PHONE_KEYS = ["phone","mobile","tel","number"];
const IP_KEYS = ["ip","ip_address","last_ip"];

function uniq<T>(a: T[]): T[] { return Array.from(new Set(a)); }

function extract(records: Record<string, unknown>[]) {
  const emails: string[] = [];
  const usernames: string[] = [];
  const phones: string[] = [];
  const ips: string[] = [];
  const discordIds: string[] = [];
  const names: string[] = [];

  const flat = (v: unknown): string => {
    if (typeof v === "string") return v;
    if (v == null) return "";
    try { return JSON.stringify(v); } catch { return String(v); }
  };

  for (const r of records) {
    for (const [k, v] of Object.entries(r)) {
      const lk = k.toLowerCase();
      const sv = String(v);
      // emails
      if (EMAIL_KEYS.includes(lk) || EMAIL_RE.test(sv)) {
        const m = sv.match(EMAIL_RE);
        if (m) emails.push(...m);
        if (EMAIL_KEYS.includes(lk) && sv.includes("@")) emails.push(sv.trim());
      }
      // phones
      if (PHONE_KEYS.includes(lk) || /^\+?\d{7,15}$/.test(sv.trim())) {
        const m = sv.match(PHONE_RE);
        if (m) phones.push(...m);
      }
      // ips
      if (IP_KEYS.includes(lk) || IP_RE.test(sv)) {
        const m = sv.match(IP_RE);
        if (m) ips.push(...m.filter(ip => ip.split(".").every(o => parseInt(o) <= 255)));
      }
      // discord ids
      if (lk.includes("discord") || /^\d{17,22}$/.test(sv.trim())) {
        const m = sv.match(DISCORD_ID_RE);
        if (m) discordIds.push(...m.filter(x => x.length >= 17));
      }
      // usernames
      if (USERNAME_KEYS.includes(lk) && typeof v === "string" && v.trim().length >= 2 && v.trim().length <= 32) {
        if (!v.includes("@") && !v.includes(" ") && !/^\d+$/.test(v))
          usernames.push(v.trim());
      }
      // names
      if ((lk === "name" || lk === "full_name" || lk === "real_name") && typeof v === "string") {
        if (v.trim().split(/\s+/).length >= 2) names.push(v.trim());
      }
      // also scan any string for @handles
      if (typeof v === "string" && v.startsWith("@") && v.length > 3) {
        usernames.push(v.slice(1));
      }
      // reset regex lastIndex
      EMAIL_RE.lastIndex = 0; PHONE_RE.lastIndex = 0; IP_RE.lastIndex = 0; DISCORD_ID_RE.lastIndex = 0;
    }
  }

  return {
    emails: uniq(emails.map(s=>s.toLowerCase()).filter(Boolean)).slice(0,6),
    usernames: uniq(usernames.filter(Boolean)).slice(0,6),
    phones: uniq(phones).slice(0,4),
    ips: uniq(ips).slice(0,4),
    discordIds: uniq(discordIds).slice(0,4),
    names: uniq(names).slice(0,4),
  };
}

function Confidence({ score }: { score: number }) {
  const label = score >= 80 ? "High" : score >= 50 ? "Medium" : "Low";
  const color = score >= 80 ? "#6cf" : score >= 50 ? "#ffb84a" : "#8a8f98";
  return <span style={{ fontSize:10, fontWeight:700, letterSpacing:"0.06em", textTransform:"uppercase", color, border:`1px solid ${color}33`, background:`${color}14`, padding:"2px 6px", borderRadius:6 }}>{label} • {score}%</span>;
}

export default function IdentityDetector({ records, searchedQuery, onPivot }: Props) {
  const id = useMemo(() => extract(records), [records]);
  const hasAny = id.emails.length || id.usernames.length || id.phones.length || id.ips.length || id.discordIds.length || id.names.length;
  if (!hasAny) return null;

  // heuristic confidence based on how many signals
  const signalCount = id.emails.length + id.usernames.length + id.phones.length + id.ips.length + id.discordIds.length;
  const confidence = Math.min(92, 35 + signalCount * 12 + (id.names.length ? 15 : 0));

  const Section = ({ title, items, label, icon }: { title: string; items: string[]; label: string; icon: string }) => {
    if (!items.length) return null;
    return (
      <div style={{ minWidth:0 }}>
        <div style={{ fontSize:10, letterSpacing:"0.07em", textTransform:"uppercase", color:"#8a8f98", fontWeight:700, marginBottom:8, display:"flex", alignItems:"center", gap:6 }}>
          <span style={{ fontSize:12 }}>{icon}</span> {title} <span style={{ fontWeight:400, color:"#5a5f68" }}>• {items.length}</span>
        </div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
          {items.map(v => (
            <button key={v} onClick={()=>onPivot(v, label)} title={`Deep trace ${label}: ${v}`}
              style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"6px 10px", borderRadius:20, border:"1px solid #2a2a30", background:"#111114", color:"#e8e8ea", fontSize:12, fontWeight:500, cursor:"pointer", maxWidth:"100%", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
              <span className="mono" style={{ maxWidth:160, overflow:"hidden", textOverflow:"ellipsis" }}>{v}</span>
              <span style={{ width:18, height:18, borderRadius:9, background:"#fff", color:"#000", display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:10, fontWeight:700 }}>↗</span>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div style={{ marginTop:18, border:"1px solid #1e1e22", borderRadius:16, background:"linear-gradient(180deg,#0f0f12 0%,#0a0a0c 100%)", overflow:"hidden" }}>
      {/* header */}
      <div style={{ padding:"14px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, borderBottom:"1px solid #1e1e22", flexWrap:"wrap" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:28, height:28, borderRadius:8, background:"#fff", color:"#000", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, fontSize:13 }}>◉</div>
          <div>
            <div style={{ fontSize:13, fontWeight:700, color:"#fff", letterSpacing:"-0.02em" }}>Identity Detector</div>
            <div style={{ fontSize:11, color:"#8a8f98" }}>Possible linked identities for <span className="mono" style={{ color:"#fff" }}>{searchedQuery}</span></div>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <Confidence score={confidence} />
          <button onClick={()=>onPivot(searchedQuery, "footprint")} style={{ padding:"6px 12px", borderRadius:8, border:"1px solid #2a2a30", background:"#18181c", color:"#fff", fontSize:11, fontWeight:600, cursor:"pointer" }}>Deep trace ↗</button>
        </div>
      </div>

      {/* signals grid */}
      <div style={{ padding:16, display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(220px, 1fr))", gap:16 }}>
        <Section title="Emails" items={id.emails} label="email" icon="✉" />
        <Section title="Usernames" items={id.usernames} label="username" icon="@" />
        <Section title="Display names" items={id.names} label="name" icon="◐" />
        <Section title="Discord IDs" items={id.discordIds} label="discord" icon="◈" />
        <Section title="Phones" items={id.phones} label="phone" icon="☎" />
        <Section title="IP addresses" items={id.ips} label="ip" icon="◎" />
      </div>

      <div style={{ padding:"10px 16px", borderTop:"1px solid #1e1e22", display:"flex", alignItems:"center", justifyContent:"space-between", gap:8, flexWrap:"wrap", background:"#0a0a0c" }}>
        <span style={{ fontSize:11, color:"#6b6f78" }}>Click any chip to pivot — runs a new lookup. Deep trace runs a footprint scan across all identifiers.</span>
        <span style={{ fontSize:10, letterSpacing:"0.06em", textTransform:"uppercase", color:"#5a5f68", fontWeight:600 }}>{signalCount} signals • {records.length} records</span>
      </div>
    </div>
  );
}
