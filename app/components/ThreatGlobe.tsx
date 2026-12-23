"use client";
import { useEffect, useRef, useState } from "react";
import { THREATS, latLngToVec, type Threat } from "./threatData";

export default function ThreatGlobe({ size=500, onSelect }: { size?: number; onSelect?: (t:Threat)=>void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<Threat | null>(null);
  const hoverRef = useRef<Threat|null>(null);
  const rotRef = useRef({ y:0, x:0.2, targetY:0, targetX:0.2 });

  useEffect(()=>{
    const canvas = ref.current; if(!canvas) return;
    const ctx = canvas.getContext("2d",{alpha:true})!; if(!ctx) return;
    const dpr = Math.min(window.devicePixelRatio||1,2);
    canvas.width=size*dpr; canvas.height=size*dpr; canvas.style.width=size+"px"; canvas.style.height=size+"px";
    ctx.scale(dpr,dpr);
    const cx=size/2, cy=size/2, R=size*0.38;
    let dragging=false, lastX=0, lastY=0, vel=0.0035, auto=true, raf=0;
    const threatVecs = THREATS.map(t=>({ ...t, vec: latLngToVec(t.lat, t.lng) }));

    const project = (v:{x:number,y:number,z:number}, ry:number, rx:number)=>{
      const cosY=Math.cos(ry), sinY=Math.sin(ry);
      const x1=v.x*cosY - v.z*sinY; const z1=v.x*sinY+v.z*cosY;
      const cosX=Math.cos(rx), sinX=Math.sin(rx);
      const y1=v.y*cosX - z1*sinX; const z2=v.y*sinX+z1*cosX;
      return {x:x1,y:y1,z:z2};
    };

    const onDown=(e:PointerEvent)=>{ dragging=true; auto=false; lastX=e.clientX; lastY=e.clientY; (e.target as Element).setPointerCapture?.(e.pointerId); canvas.style.cursor="grabbing"; };
    const onMove=(e:PointerEvent)=>{
      if(dragging){ const dx=e.clientX-lastX, dy=e.clientY-lastY; rotRef.current.targetY+=dx*0.006; rotRef.current.targetX=Math.max(-0.7, Math.min(0.7, rotRef.current.targetX+dy*0.004)); vel=dx*0.0005; lastX=e.clientX; lastY=e.clientY; return; }
      const rect=canvas.getBoundingClientRect(); const mx=(e.clientX-rect.left - cx)/R; const my=(e.clientY-rect.top - cy)/R;
      let best: Threat|null=null, bestD=0.09;
      threatVecs.forEach(t=>{
        const pr=project(t.vec, rotRef.current.y, rotRef.current.x);
        if(pr.z < -0.1) return;
        const d=Math.hypot(mx-pr.x, my-pr.y);
        if(d<bestD){ bestD=d; best=t; }
      });
      hoverRef.current=best; setHover(best);
      canvas.style.cursor = best ? "pointer" : "grab";
    };
    const onUp=()=>{ dragging=false; canvas.style.cursor="grab"; setTimeout(()=>{ auto=true; }, 1500)};
    const onClick=()=>{ if(hoverRef.current && onSelect) onSelect(hoverRef.current); };
    const onLeave=()=>{ hoverRef.current=null; setHover(null); dragging=false; };

    canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp); canvas.addEventListener("pointerleave", onLeave); canvas.addEventListener("click", onClick);

    const colorFor=(t:Threat)=>{
      // neutral pro palette - no red
      if(t.severity==="critical") return "255,255,255";
      if(t.severity==="high") return "180,200,255";
      return "140,160,180";
    };

    const draw=()=>{
      if(auto){ rotRef.current.targetY+=vel; vel*=0.999; }
      rotRef.current.y += (rotRef.current.targetY - rotRef.current.y)*0.08;
      rotRef.current.x += (rotRef.current.targetX - rotRef.current.x)*0.08;

      ctx.clearRect(0,0,size,size);

      // globe base - give it body so it's not pitch black
      const sphereGrad = ctx.createRadialGradient(cx - R*0.3, cy - R*0.3, R*0.2, cx, cy, R);
      sphereGrad.addColorStop(0, "rgba(38,48,78,0.95)");
      sphereGrad.addColorStop(0.5, "rgba(18,22,38,0.95)");
      sphereGrad.addColorStop(1, "rgba(6,8,16,0.95)");
      ctx.fillStyle = sphereGrad;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI*2); ctx.fill();
      // soft rim light
      ctx.strokeStyle="rgba(255,255,255,0.14)"; ctx.lineWidth=1;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI*2); ctx.stroke();

      // grid
      ctx.strokeStyle="rgba(160,175,210,0.18)"; ctx.lineWidth=1;
      for(let lat=-60; lat<=60; lat+=30){
        ctx.beginPath(); let first=true;
        for(let lon=0; lon<=360; lon+=3){
          const v=latLngToVec(lat, lon); const pr=project(v, rotRef.current.y, rotRef.current.x);
          if(pr.z<-0.2){ first=true; continue; }
          const px=cx+pr.x*R, py=cy+pr.y*R; if(first){ ctx.moveTo(px,py); first=false;} else ctx.lineTo(px,py);
        } ctx.stroke();
      }
      for(let lon=0; lon<360; lon+=45){
        ctx.beginPath(); let first=true;
        for(let lat=-90; lat<=90; lat+=3){
          const v=latLngToVec(lat, lon); const pr=project(v, rotRef.current.y, rotRef.current.x);
          if(pr.z<-0.3){ first=true; continue; }
          const px=cx+pr.x*R, py=cy+pr.y*R; if(first){ ctx.moveTo(px,py); first=false;} else ctx.lineTo(px,py);
        } ctx.stroke();
      }

      // subtle arcs - monochrome
      ctx.strokeStyle="rgba(180,200,255,0.18)"; ctx.lineWidth=1;
      for(let i=0;i<threatVecs.length-1;i+=4){
        const a=threatVecs[i], b=threatVecs[(i+4)%threatVecs.length];
        const pa=project(a.vec, rotRef.current.y, rotRef.current.x), pb=project(b.vec, rotRef.current.y, rotRef.current.x);
        if(pa.z<0.05 || pb.z<0.05) continue;
        const mx=(pa.x+pb.x)/2, my=(pa.y+pb.y)/2;
        const h=0.13;
        ctx.beginPath();
        const cpx=cx+mx*R, cpy=cy+my*R - h*R;
        ctx.moveTo(cx+pa.x*R, cy+pa.y*R); ctx.quadraticCurveTo(cpx,cpy, cx+pb.x*R, cy+pb.y*R); ctx.stroke();
        const t=(Date.now()*0.0005 + i*0.3)%1, inv=1-t;
        const tx=inv*inv*(cx+pa.x*R)+2*inv*t*cpx+t*t*(cx+pb.x*R);
        const ty=inv*inv*(cy+pa.y*R)+2*inv*t*cpy+t*t*(cy+pb.y*R);
        ctx.fillStyle="rgba(200,210,255,0.7)"; ctx.beginPath(); ctx.arc(tx,ty,1.3,0,Math.PI*2); ctx.fill();
      }

      // threat points - no white outline
      const projected = threatVecs.map(t=>({ t, pr: project(t.vec, rotRef.current.y, rotRef.current.x)})).filter(x=>x.pr.z>-0.2).sort((a,b)=>a.pr.z-b.pr.z);
      for(const {t, pr} of projected){
        const zA=(pr.z+1)/2; const px=cx+pr.x*R, py=cy+pr.y*R;
        const isHover = hoverRef.current?.id===t.id;
        const baseR = t.severity==="critical" ? 3.2 : t.severity==="high" ? 2.4 : 1.9;
        const r = baseR * (0.75 + zA*0.45);
        const col=colorFor(t);
        ctx.fillStyle=`rgba(${col},1)`;
        ctx.beginPath(); ctx.arc(px,py,r,0,Math.PI*2); ctx.fill();
      }
      raf=requestAnimationFrame(draw);
    };
    draw();
    return ()=>{ cancelAnimationFrame(raf); canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerup", onUp); canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("click", onClick); };
  },[size, onSelect]);

  return (
    <div style={{ position:"relative", display:"inline-block" }}>
      <canvas ref={ref} width={size} height={size} style={{ display:"block", cursor:"grab" }} />
      {hover && (
        <div style={{ position:"absolute", left:"50%", top:12, transform:"translateX(-50%)", background:"rgba(14,14,16,0.92)", border:"1px solid rgba(255,255,255,0.12)", borderRadius:12, padding:"10px 14px", backdropFilter:"blur(12px)", minWidth:220, textAlign:"left", pointerEvents:"none" }}>
          <div style={{ fontSize:11, fontWeight:700, letterSpacing:"0.06em", textTransform:"uppercase", color: hover.severity==="critical" ? "#fff" : "#a8c5ff" }}>{hover.type} • {hover.severity}</div>
          <div style={{ fontSize:13, fontWeight:650, color:"#fff", marginTop:2 }}>{hover.name}</div>
          <div style={{ fontSize:11, color:"#8a8f98", marginTop:2 }}>{hover.city} • {hover.count.toLocaleString()} records</div>
        </div>
      )}
      <div style={{ position:"absolute", bottom:-14, left:"50%", transform:"translateX(-50%)", fontSize:10, letterSpacing:"0.08em", textTransform:"uppercase", color:"rgba(255,255,255,0.32)", whiteSpace:"nowrap" }}>Drag • Hover threats • Click to lookup</div>
    </div>
  );
}
