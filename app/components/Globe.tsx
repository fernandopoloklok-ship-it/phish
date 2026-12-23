"use client";
import { useEffect, useRef } from "react";

export default function Globe({ size = 480 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const canvas = ref.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + "px";
    canvas.style.height = size + "px";
    ctx.scale(dpr, dpr);

    const cx = size / 2, cy = size / 2, R = size * 0.38;
    const N = 280;
    const pts: { x: number; y: number; z: number, origX: number, origZ: number }[] = [];
    const phi = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = phi * i;
      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;
      pts.push({ x, y, z, origX: x, origZ: z });
    }
    
    // extra arc points for connections
    const arcs = [
      { a: 0, b: 45, phase: 0 },
      { a: 22, b: 110, phase: 1.2 },
      { a: 80, b: 160, phase: 2.5 },
      { a: 130, b: 220, phase: 0.7 },
    ];

    let rotY = 0;
    let rotX = 0.15;
    let targetRotY = 0;
    let targetRotX = 0.15;
    let dragging = false;
    let lastX = 0, lastY = 0;
    let velY = 0.004;
    let autoRotate = true;
    let hover = false;
    let hoverIdx: number | null = null;
    let raf = 0;
    let pointerInside = false;

    const onDown = (e: PointerEvent) => {
      dragging = true; autoRotate = false;
      lastX = e.clientX; lastY = e.clientY;
      (e.target as Element).setPointerCapture?.(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        targetRotY += dx * 0.006;
        targetRotX = Math.max(-0.6, Math.min(0.6, targetRotX + dy * 0.004));
        velY = dx * 0.0006;
        lastX = e.clientX; lastY = e.clientY;
      } else {
        // hover detection
        const rect = canvas.getBoundingClientRect();
        const mx = (e.clientX - rect.left - cx) / R;
        const my = (e.clientY - rect.top - cy) / R;
        // find closest projected point
        let best = null, bestD = 0.08;
        hoverIdx = null;
        pts.forEach((p, idx) => {
          const proj = project(p, rotY, rotX);
          if (proj.z < 0.2) return;
          const px = (proj.x), py = (proj.y);
          const d = Math.hypot(mx - px, my - py/0.85);
          if (d < bestD) { bestD = d; best = idx; }
        });
        hoverIdx = best;
      }
    };
    const onUp = () => { dragging = false; setTimeout(()=>{ if(!pointerInside) autoRotate = true; }, 2000); };
    const onEnter = () => { pointerInside = true; hover = true; autoRotate = false; };
    const onLeave = () => { pointerInside = false; hover = false; hoverIdx = null; dragging = false; };

    function project(p: typeof pts[0], ry: number, rx: number) {
      const cosY = Math.cos(ry), sinY = Math.sin(ry);
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      const cosX = Math.cos(rx), sinX = Math.sin(rx);
      const y1 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;
      return { x: x1, y: y1, z: z2 };
    }

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointerenter", onEnter);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.style.cursor = "grab";

    const draw = () => {
      if (dragging) canvas.style.cursor = "grabbing";
      else canvas.style.cursor = hoverIdx !== null ? "pointer" : "grab";
      
      if (autoRotate) {
        targetRotY += velY * 0.7;
        velY *= 0.998;
        if (Math.abs(velY) < 0.001) velY = 0.004;
      } else if (!dragging) {
        velY *= 0.985;
      }
      rotY += (targetRotY - rotY) * 0.08;
      rotX += (targetRotX - rotX) * 0.08;

      ctx.clearRect(0,0,size,size);
      
      // atmosphere glow
      const glow = ctx.createRadialGradient(cx, cy, R*0.7, cx, cy, R*1.6);
      glow.addColorStop(0, "rgba(120,130,255,0.10)");
      glow.addColorStop(0.4, "rgba(255,255,255,0.06)");
      glow.addColorStop(1, "transparent");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(cx,cy,R*1.5,0,Math.PI*2); ctx.fill();

      // latitude lines
      ctx.strokeStyle = hover ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        const latR = Math.cos(lat*Math.PI/180);
        const latY = Math.sin(lat*Math.PI/180);
        let first = true;
        for (let lon=0; lon<=360; lon+=2) {
          const lonR = lon*Math.PI/180;
          const x = Math.cos(lonR)*latR;
          const z = Math.sin(lonR)*latR;
          const tmp: any = { x, y: latY, z };
          const pr = project(tmp, rotY, rotX);
          if (pr.z < -0.2) { first = true; continue; }
          const px = cx + pr.x * R;
          const py = cy + pr.y * R;
          if (first) { ctx.moveTo(px, py); first=false; }
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      // longitude lines
      for (let lon=0; lon<360; lon+=45) {
        ctx.beginPath();
        let first = true;
        for (let lat=-90; lat<=90; lat+=2) {
          const latR = Math.cos(lat*Math.PI/180);
          const latY = Math.sin(lat*Math.PI/180);
          const lonR = lon*Math.PI/180;
          const x = Math.cos(lonR)*latR;
          const z = Math.sin(lonR)*latR;
          const tmp: any = { x, y: latY, z };
          const pr = project(tmp, rotY, rotX);
          if (pr.z < -0.3) { first=true; continue; }
          const px = cx + pr.x * R;
          const py = cy + pr.y * R;
          if (first) { ctx.moveTo(px, py); first=false; } else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // arcs between points
      ctx.strokeStyle = "rgba(140,160,255,0.18)";
      ctx.lineWidth = 1.1;
      arcs.forEach(({ a, b }) => {
        const pa = pts[a % N], pb = pts[b % N];
        const pra = project(pa, rotY, rotX), prb = project(pb, rotY, rotX);
        if (pra.z < 0.1 || prb.z < 0.1) return;
        const mx = (pra.x + prb.x)/2, my = (pra.y + prb.y)/2, mz = (pra.z + prb.z)/2;
        const dist = Math.hypot(pra.x-prb.x, pra.y-prb.y);
        const h = Math.max(0.08, 0.18 - dist*0.1) + (hover?0.06:0);
        // quadratic bezier lifted
        ctx.beginPath();
        const cpx = cx + mx * R;
        const cpy = cy + my * R - h * R * 1.3;
        ctx.moveTo(cx + pra.x * R, cy + pra.y * R);
        ctx.quadraticCurveTo(cpx, cpy, cx + prb.x * R, cy + prb.y * R);
        ctx.stroke();
        // dot traveling
        const t = ((Date.now()*0.0005) % 1);
        const inv = 1-t;
        const tx = inv*inv*(cx+pra.x*R) + 2*inv*t*cpx + t*t*(cx+prb.x*R);
        const ty = inv*inv*(cy+pra.y*R) + 2*inv*t*cpy + t*t*(cy+prb.y*R);
        ctx.fillStyle = "rgba(180,200,255,0.9)";
        ctx.beginPath(); ctx.arc(tx, ty, 1.6, 0, Math.PI*2); ctx.fill();
      });

      // points
      const projected = pts.map((p, idx) => ({ ...project(p, rotY, rotX), idx })).sort((a,b)=>a.z-b.z);
      for (const p of projected) {
        const zAlpha = (p.z + 1)/2;
        if (zAlpha < 0.12) continue;
        const px = cx + p.x * R;
        const py = cy + p.y * R;
        const isHover = hoverIdx === p.idx;
        const r = isHover ? 3.8 : 1.1 + zAlpha * 1.8;
        const a = isHover ? 1 : 0.22 + zAlpha * 0.62;
        // halo for hover
        if (isHover) {
          ctx.fillStyle = "rgba(160,180,255,0.35)";
          ctx.beginPath(); ctx.arc(px, py, r+6, 0, Math.PI*2); ctx.fill();
        }
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.shadowColor = isHover ? "rgba(140,160,255,0.9)" : "transparent";
        ctx.shadowBlur = isHover ? 12 : 0;
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
      }

      // outer rim
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, R, R * (0.92 + Math.abs(Math.sin(rotX))*0.08), 0, 0, Math.PI*2);
      ctx.stroke();
      // inner highlight
      ctx.strokeStyle = "rgba(180,200,255,0.09)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx - R*0.08, cy - R*0.06, R*0.95, R*0.82, -0.15, 0, Math.PI*2);
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerenter", onEnter);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [size]);
  
  return (
    <div ref={wrapRef} style={{ position:"relative", display:"inline-block" }}>
      <canvas ref={ref} width={size} height={size} style={{ display:"block", filter:"drop-shadow(0 24px 56px rgba(80,100,255,0.14)) drop-shadow(0 4px 16px rgba(255,255,255,0.06))" }} />
      <div style={{ position:"absolute", bottom:-10, left:"50%", transform:"translateX(-50%)", fontSize:10, letterSpacing:"0.08em", textTransform:"uppercase", color:"rgba(255,255,255,0.35)", whiteSpace:"nowrap", pointerEvents:"none" }}>Drag to rotate • Hover points</div>
    </div>
  );
}
