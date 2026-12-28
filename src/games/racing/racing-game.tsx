import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Trophy, Gauge, Heart, Zap, Volume2, VolumeX } from "lucide-react";
import "./styles.css";

type Obstacle = { lane: number; y: number; kind: "car" | "cone"; color: string; passed?: boolean };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number };
const W = 480, H = 760;
const BEST_KEY = "lamma-racing-best-v2";
const CAR_COLORS = ["#ff4d6d", "#ffc857", "#8b7cff", "#29d9c2", "#f28c45"];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function RacingGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const gameRef = useRef({ lane: 1, obstacles: [] as Obstacle[], particles: [] as Particle[], score: 0, speed: 330, lives: 3, frame: 0, spawn: 0, nitro: 100, nitroOn: false, shake: 0, flash: 0, road: 0, lastHit: 0 });
  const [status, setStatus] = useState<"ready" | "playing" | "paused" | "over">("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [nitro, setNitro] = useState(100);
  const [muted, setMuted] = useState(true);
  const statusRef = useRef(status);
  statusRef.current = status;

  useEffect(() => {
    try { setBest(Number(localStorage.getItem(BEST_KEY) || 0)); } catch {}
  }, []);

  const start = useCallback(() => {
    const g = gameRef.current;
    Object.assign(g, { lane: 1, obstacles: [], particles: [], score: 0, speed: 330, lives: 3, frame: 0, spawn: 0, nitro: 100, nitroOn: false, shake: 0, flash: 0, road: 0, lastHit: 0 });
    setScore(0); setLives(3); setLevel(1); setNitro(100); setStatus("playing");
  }, []);

  const move = useCallback((direction: -1 | 1) => {
    if (statusRef.current !== "playing") return;
    gameRef.current.lane = clamp(gameRef.current.lane + direction, 0, 2);
  }, []);

  const toggleNitro = useCallback((on: boolean) => {
    gameRef.current.nitroOn = on && statusRef.current === "playing" && gameRef.current.nitro > 2;
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", " ", "Shift"].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") move(-1);
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") move(1);
      if (e.key === "Shift") toggleNitro(true);
      if (e.key === " " && statusRef.current === "paused") setStatus("playing");
    };
    const up = (e: KeyboardEvent) => { if (e.key === "Shift") toggleNitro(false); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [move, toggleNitro]);

  useEffect(() => {
    const canvas = canvasRef.current, ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0, last = 0, spawnClock = 0, scoreClock = 0, nitroUiClock = 0;
    const laneX = [130, 240, 350];
    const round = (x:number,y:number,w:number,h:number,r:number) => { ctx.beginPath(); ctx.roundRect(x,y,w,h,r); };
    const glow = (x:number,y:number,r:number,color:string,blur:number) => { ctx.save(); ctx.shadowColor=color; ctx.shadowBlur=blur; ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); ctx.restore(); };
    const car = (x:number,y:number,color:string,player=false) => {
      ctx.save(); ctx.translate(x,y);
      // contact shadow
      ctx.fillStyle="rgba(0,0,0,.42)"; ctx.beginPath(); ctx.ellipse(3,13,29,48,0,0,Math.PI*2); ctx.fill();
      // wheels
      ctx.fillStyle="#090f18";
      for (const wx of [-23,18]) for (const wy of [-28,22]) { round(wx,wy,8,19,3); ctx.fill(); }
      // body shell
      const grad=ctx.createLinearGradient(-24,-40,24,38); grad.addColorStop(0, player?"#b9fff3": "#ffffff"); grad.addColorStop(.18,color); grad.addColorStop(.72,color); grad.addColorStop(1,"#171d2a");
      ctx.fillStyle=grad; round(-20,-43,40,86,13); ctx.fill();
      // hood + roof glass
      ctx.fillStyle="rgba(5,20,35,.86)"; round(-14,-29,28,24,8); ctx.fill();
      ctx.fillStyle="rgba(145,224,255,.42)"; round(-12,-26,24,8,4); ctx.fill();
      ctx.fillStyle="rgba(7,18,29,.8)"; round(-14,7,28,19,6); ctx.fill();
      // center stripe
      ctx.fillStyle=player?"rgba(220,255,250,.8)":"rgba(255,255,255,.22)"; round(-2,-39,4,72,2); ctx.fill();
      // lamps
      glow(-11,-39,3,player?"#b9fff4":"#fff1b8",12); glow(11,-39,3,player?"#b9fff4":"#fff1b8",12);
      ctx.fillStyle="#ff315b"; round(-13,35,8,4,2); ctx.fill(); round(5,35,8,4,2); ctx.fill();
      if(player){ ctx.globalAlpha=.28; ctx.fillStyle="#4fffe1"; round(-15,42,30,16,8); ctx.fill(); }
      ctx.restore();
    };
    const particle = (x:number,y:number,color:string,n=8) => {
      const g=gameRef.current;
      for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2, s=35+Math.random()*170; g.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.35+Math.random()*.5,max:.85,color,size:2+Math.random()*4}); }
    };
    const render = (time:number) => {
      const g=gameRef.current, dt=Math.min(.034,(time-(last||time))/1000); last=time;
      const active=statusRef.current==="playing";
      if(active){
        g.frame++; g.road += (g.speed*(g.nitroOn?1.55:1))*dt;
        g.speed=Math.min(620,330+g.score*1.5);
        if(g.nitroOn && g.nitro>0){g.nitro=Math.max(0,g.nitro-35*dt);} else {g.nitro=Math.min(100,g.nitro+9*dt);}
        if (g.nitro <= 0) g.nitroOn = false;
        if (time - nitroUiClock >= 120) { nitroUiClock = time; setNitro(Math.round(g.nitro)); }
        spawnClock+=dt; scoreClock+=dt;
        if(spawnClock>Math.max(.48,1.12-g.score/1800)){spawnClock=0; const lane=Math.floor(Math.random()*3); g.obstacles.push({lane,y:-110,kind:Math.random()>.2?"car":"cone",color:CAR_COLORS[Math.floor(Math.random()*CAR_COLORS.length)] ?? "#ff4d6d"});}
        g.obstacles.forEach(o=>o.y+=(g.speed*(g.nitroOn?1.35:1))*dt);
        g.obstacles=g.obstacles.filter(o=>o.y<H+100);
        for(const o of g.obstacles){
          if(!o.passed && o.y>H-175){o.passed=true;if(o.lane===g.lane && time-g.lastHit>850){g.lastHit=time;g.lives--;g.shake=15;g.flash=.28;particle((laneX[g.lane] ?? 240),H-135,"#ff466d",18);setLives(g.lives);if(g.lives<=0){setStatus("over");const final=Math.floor(g.score);setScore(final);setBest(old=>{const next=Math.max(old,final);try{localStorage.setItem(BEST_KEY,String(next));}catch{}return next;});}}}
        }
        if(scoreClock>.12){scoreClock=0;g.score+=1+(g.nitroOn?1:0);setScore(g.score);const lv=Math.floor(g.score/120)+1;setLevel(lv);}
        if(g.flash>0)g.flash=Math.max(0,g.flash-dt); if(g.shake>0)g.shake=Math.max(0,g.shake-40*dt);
      }
      // atmospheric backdrop
      const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,"#071426");sky.addColorStop(.48,"#142a3d");sky.addColorStop(1,"#07111e");ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
      // distant city
      for(let i=0;i<18;i++){const x=i*30-8, bh=65+(i*37%95);ctx.fillStyle=i%2?"#10263a":"#0c2033";ctx.fillRect(x,170-bh,23,bh+80);for(let wy=180-bh;wy<245;wy+=17){ctx.fillStyle=(i+wy)%3?"rgba(63,222,235,.2)":"rgba(255,190,90,.28)";ctx.fillRect(x+5,wy,3,5);ctx.fillRect(x+14,wy,3,5);}}
      // roadside neon rails
      ctx.fillStyle="#0a1724";ctx.fillRect(0,0,48,H);ctx.fillRect(W-48,0,48,H);
      for(let y=-80+(g.road%120);y<H;y+=120){glow(24,y,3,"#28d9f2",12);glow(W-24,y+60,3,"#ff4d91",12);}
      // road with perspective shoulders
      ctx.save();const shakeX=(Math.random()-.5)*g.shake;ctx.translate(shakeX,0);
      ctx.fillStyle="#202b3a";ctx.beginPath();ctx.moveTo(82,0);ctx.lineTo(398,0);ctx.lineTo(450,H);ctx.lineTo(30,H);ctx.closePath();ctx.fill();
      const roadGrad=ctx.createLinearGradient(0,0,0,H);roadGrad.addColorStop(0,"#263445");roadGrad.addColorStop(1,"#111c2b");ctx.fillStyle=roadGrad;ctx.beginPath();ctx.moveTo(94,0);ctx.lineTo(386,0);ctx.lineTo(432,H);ctx.lineTo(48,H);ctx.closePath();ctx.fill();
      // road edge stripes
      ctx.strokeStyle="#22d8ed";ctx.lineWidth=3;ctx.shadowColor="#22d8ed";ctx.shadowBlur=12;ctx.beginPath();ctx.moveTo(94,0);ctx.lineTo(48,H);ctx.moveTo(386,0);ctx.lineTo(432,H);ctx.stroke();ctx.shadowBlur=0;
      // lane markers
      ctx.strokeStyle="rgba(223,244,255,.52)";ctx.lineWidth=3;ctx.setLineDash([42,42]);ctx.lineDashOffset=-(g.road%84);ctx.beginPath();ctx.moveTo(191,0);ctx.lineTo(166,H);ctx.moveTo(289,0);ctx.lineTo(314,H);ctx.stroke();ctx.setLineDash([]);
      // subtle road sheen
      const sheen=ctx.createLinearGradient(100,0,380,0);sheen.addColorStop(0,"rgba(255,255,255,0)");sheen.addColorStop(.5,"rgba(255,255,255,.035)");sheen.addColorStop(1,"rgba(255,255,255,0)");ctx.fillStyle=sheen;ctx.fillRect(100,0,280,H);
      // obstacles
      for(const o of g.obstacles){const x=laneX[o.lane] ?? 240;if(o.kind==="car")car(x,o.y,o.color);else{ctx.save();ctx.translate(x,o.y);ctx.shadowColor="#ff9b42";ctx.shadowBlur=18;ctx.fillStyle="#ff8b35";ctx.beginPath();ctx.moveTo(0,-29);ctx.lineTo(-21,25);ctx.lineTo(21,25);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#fff0c9";ctx.fillRect(-10,4,20,5);ctx.restore();}}
      // player glow + vehicle
      if(active && g.nitroOn){glow((laneX[g.lane] ?? 240),H-88,23,"rgba(35,226,255,.4)",26);ctx.fillStyle="rgba(42,226,255,.45)";ctx.beginPath();ctx.moveTo((laneX[g.lane] ?? 240)-10,H-78);ctx.lineTo((laneX[g.lane] ?? 240)-5,H-22-Math.random()*30);ctx.lineTo((laneX[g.lane] ?? 240)+5,H-22-Math.random()*30);ctx.lineTo((laneX[g.lane] ?? 240)+10,H-78);ctx.fill();}
      car((laneX[g.lane] ?? 240),H-135,"#20d9bd",true);
      ctx.restore();
      // particles
      for(const p of g.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;g.particles=g.particles.filter(p=>p.life>0);
      // vignette and speed streaks
      const vignette=ctx.createRadialGradient(W/2,H/2,180,W/2,H/2,490);vignette.addColorStop(0,"rgba(0,0,0,0)");vignette.addColorStop(1,"rgba(0,0,0,.55)");ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
      if(g.nitroOn && active){for(let i=0;i<14;i++){const x=(i*43+g.frame*17)%W;ctx.strokeStyle="rgba(88,235,255,.35)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,Math.random()*H);ctx.lineTo(x,Math.random()*H+65);ctx.stroke();}}
      if(g.flash>0){ctx.fillStyle=`rgba(255,35,82,${g.flash})`;ctx.fillRect(0,0,W,H);}
      if (active || g.particles.length > 0) raf = requestAnimationFrame(render);
    };
    raf=requestAnimationFrame(render);return()=>cancelAnimationFrame(raf);
  }, [status]);

  const shownLives = "♥".repeat(Math.max(0,lives));
  return <section className="racing-game racing-premium" dir="rtl">
    <div className="racing-topline"><div><span className="racing-live-dot"/> NIGHT RUN <small>• المدينة لا تنام</small></div><div className="racing-level">LEVEL {level.toString().padStart(2,"0")}</div></div>
    <div className="racing-hud">
      <div className="racing-stat"><span>النقاط</span><b>{score.toLocaleString("ar")}</b></div>
      <div className="racing-stat"><span>أفضل نتيجة</span><b>{best.toLocaleString("ar")}</b><Trophy size={15}/></div>
      <div className="racing-stat"><span>الطاقة</span><b className="racing-hearts">{shownLives || "—"}</b><Heart size={15}/></div>
    </div>
    <div className="racing-stage racing-stage-premium">
      <canvas ref={canvasRef} width={W} height={H} aria-label="لعبة سباق سيارات ليلية" onPointerDown={(e) => { swipeStart.current = { x: e.clientX, y: e.clientY }; }} onPointerUp={(e) => { const start = swipeStart.current; swipeStart.current = null; if (!start || statusRef.current !== "playing") return; const dx = e.clientX - start.x; const dy = e.clientY - start.y; if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy) * 1.15) move(dx > 0 ? 1 : -1); }} onPointerCancel={() => { swipeStart.current = null; }}/>
      {status==="ready"&&<div className="racing-overlay racing-overlay-premium"><div className="racing-kicker">LMMH ARCADE • ORIGINAL GAME</div><div className="racing-emblem">🏎️</div><h3>ليلة السرعة</h3><p>انطلق في شوارع المدينة. تفادَ المنافسين، فعّل النيترو، واكتب رقمك القياسي.</p><button onClick={start}><Play size={17} fill="currentColor"/> ابدأ السباق</button><small>← → للتحكم · SHIFT للنيترو</small></div>}
      {status==="paused"&&<div className="racing-overlay racing-overlay-premium"><div className="racing-emblem">Ⅱ</div><h3>توقف مؤقت</h3><p>سيارتك بانتظارك.</p><button onClick={()=>setStatus("playing")}><Play size={17}/> متابعة السباق</button></div>}
      {status==="over"&&<div className="racing-overlay racing-overlay-premium"><div className="racing-emblem">🏆</div><h3>انتهى السباق</h3><p>حققت {score.toLocaleString("ar")} نقطة</p><button onClick={start}><RotateCcw size={17}/> جولة جديدة</button></div>}
    </div>
    <div className="racing-nitro"><div><Zap size={16}/><span>نيترو</span><b>{Math.round(nitro)}%</b></div><div className="racing-nitro-track"><i style={{width:`${nitro}%`}}/></div><button className={status==="playing"?"":"is-disabled"} onPointerDown={()=>toggleNitro(true)} onPointerUp={()=>toggleNitro(false)} onPointerLeave={()=>toggleNitro(false)} onPointerCancel={()=>toggleNitro(false)} disabled={status!=="playing"}>اضغط للتيربو <Zap size={15}/></button></div>
    <div className="racing-controls racing-controls-premium"><button aria-label="يسار" onPointerDown={()=>move(-1)}>‹</button><span>اسحب يميناً ويساراً أو استخدم الأسهم</span><button aria-label="يمين" onPointerDown={()=>move(1)}>›</button></div>
    <div className="racing-actions racing-actions-premium"><span>🏁 تحدّث مع كل جولة</span><button disabled={status==="ready"||status==="over"} onClick={()=>setStatus(status==="paused"?"playing":"paused")}>{status==="paused"?<Play size={15}/>:<Pause size={15}/>} {status==="paused"?"متابعة":"إيقاف"}</button><button onClick={start}><RotateCcw size={15}/> إعادة</button></div>
  </section>;
}
