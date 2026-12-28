import { useCallback, useEffect, useRef, useState, type PointerEvent, type ChangeEvent, type CSSProperties } from "react";
import { playSound } from "../../lib/game-audio";
import { useResultSound } from "../../hooks/use-game-sound";
import {
  evaluatePoolShot, initialBalls, initialPoolState, isStripe,
  physicsStep, placeCueBall, poolGuide, POCKETS, TABLE, validTargets,
  type Ball, type PoolState,
} from "./rules";
import type { Mode } from "../types";

const BALL_COLORS: Record<number, string> = {
  1:"#f5d52b",2:"#2464c8",3:"#d93632",4:"#7045a6",5:"#ed8b22",6:"#269c61",7:"#8c2636",
  8:"#17191d",9:"#f5d52b",10:"#2464c8",11:"#d93632",12:"#7045a6",13:"#ed8b22",14:"#269c61",15:"#8c2636",
};

export function BilliardsGame({ mode }: { mode: Mode }) {
  const canvas = useRef<HTMLCanvasElement>(null), balls = useRef<Ball[]>(initialBalls());
  const stateRef = useRef<PoolState>(initialPoolState()), anim = useRef(0), running = useRef(false);
  const pointer = useRef<number | null>(null), placingCue = useRef(false), aimRef = useRef({x:470,y:200}), firstHitRef = useRef<number|null>(null);
  const pocketedRef = useRef<number[]>([]), soundAt = useRef(0), cueFollow = useRef(0);
  const [turn,setTurn] = useState<0|1>(0), [power,setPower] = useState(55), [aim,setAim] = useState({x:470,y:200});
  const [moving,setMoving] = useState(false), [game,setGame] = useState<PoolState>(initialPoolState());
  const [message,setMessage] = useState("اكسر المثلث وابدأ اللعب. وجّه العصا ثم اضغط ضربة.");
  const over = game.winner !== null;
  useResultSound(over, mode === "computer" && game.winner === 1);
  const publish = useCallback((next:PoolState) => { stateRef.current=next; setGame(next); setTurn(next.turn); },[]);

  const draw = useCallback(() => {
    const el=canvas.current,ctx=el?.getContext("2d"); if(!el||!ctx)return;
    const c=ctx; c.clearRect(0,0,700,400);
    // Layered walnut cabinet with a softly lit bevel.
    const cabinet=c.createLinearGradient(0,0,700,400);
    cabinet.addColorStop(0,"#f0c58b");cabinet.addColorStop(.12,"#8a4d2b");
    cabinet.addColorStop(.48,"#bd8047");cabinet.addColorStop(.82,"#6d3923");cabinet.addColorStop(1,"#321b15");
    c.fillStyle=cabinet;c.fillRect(0,0,700,400);
    c.save();c.shadowColor="#160b08aa";c.shadowBlur=16;c.shadowOffsetY=7;
    c.fillStyle="#291712";c.beginPath();c.roundRect(8,8,684,384,17);c.fill();c.restore();
    const rail=c.createLinearGradient(0,10,0,390);
    rail.addColorStop(0,"#d9a66c");rail.addColorStop(.18,"#754126");rail.addColorStop(.5,"#4a281c");rail.addColorStop(.82,"#754126");rail.addColorStop(1,"#d29b5d");
    c.fillStyle=rail;c.beginPath();c.roundRect(17,17,666,366,13);c.fill();
    c.fillStyle="#173f32";c.fillRect(25,25,650,350);
    const felt=c.createLinearGradient(28,25,660,375);
    felt.addColorStop(0,getComputedStyle(document.documentElement).getPropertyValue("--pool-felt").trim()||"#247b5b");
    felt.addColorStop(.48,"#17694d");felt.addColorStop(1,"#0b3f31");
    c.fillStyle=felt;c.fillRect(31,31,638,338);
    c.save();c.beginPath();c.rect(31,31,638,338);c.clip();
    // Fine cloth grain, subtle enough not to interfere with aiming.
    for(let i=0;i<2600;i++){const x=(i*97)%638+31,y=(i*193)%338+31;c.fillStyle=i%2?"#ffffff09":"#00180e0d";c.fillRect(x,y,1,1);}
    const clothGlow=c.createRadialGradient(350,175,30,350,200,390);
    clothGlow.addColorStop(0,"#ffffff12");clothGlow.addColorStop(1,"#00150e72");
    c.fillStyle=clothGlow;c.fillRect(31,31,638,338);
    c.restore();
    // Raised cushion edge and clean playing-field inlay.
    c.strokeStyle="#e8c58e";c.lineWidth=3;c.strokeRect(29,29,642,342);
    c.strokeStyle="#422417";c.lineWidth=2;c.strokeRect(34,34,632,332);
    c.strokeStyle="#ffffff35";c.lineWidth=1;c.strokeRect(37,37,626,326);
    c.strokeStyle="#ffffff72";c.lineWidth=1.3;c.setLineDash([5,5]);c.beginPath();c.moveTo(TABLE.headString,38);c.lineTo(TABLE.headString,362);c.stroke();c.setLineDash([]);
    c.fillStyle="#f3e1b7";for(const [x,y] of [[150,200],[TABLE.footSpot,200]] as const){c.beginPath();c.arc(x,y,2.3,0,Math.PI*2);c.fill();}
    // Six deep leather-lined pockets with brass-like rims.
    POCKETS.forEach((p)=>{
      c.save();c.shadowColor="#000000b8";c.shadowBlur=13;c.shadowOffsetY=4;
      c.beginPath();c.arc(p.x,p.y,p.radius+5,0,Math.PI*2);
      const rim=c.createRadialGradient(p.x-5,p.y-6,2,p.x,p.y,p.radius+5);
      rim.addColorStop(0,"#d9b77f");rim.addColorStop(.55,"#7d512e");rim.addColorStop(1,"#2a1711");
      c.fillStyle=rim;c.fill();c.restore();
      c.beginPath();c.arc(p.x,p.y,p.radius,0,Math.PI*2);
      const pg=c.createRadialGradient(p.x-5,p.y-6,1,p.x,p.y,p.radius);
      pg.addColorStop(0,"#101513");pg.addColorStop(.7,"#030605");pg.addColorStop(1,"#000");
      c.fillStyle=pg;c.fill();c.strokeStyle="#d5ad70";c.lineWidth=1.5;c.stroke();
      c.beginPath();c.arc(p.x-2,p.y-3,p.radius*.72,Math.PI*1.05,Math.PI*1.8);
      c.strokeStyle="#ffffff20";c.lineWidth=1.2;c.stroke();
    });
    // Rail sights
    for(let i=0;i<7;i++){const x=90+i*86;c.fillStyle="#e7c48c";c.beginPath();c.moveTo(x,23);c.lineTo(x+4,27);c.lineTo(x,31);c.lineTo(x-4,27);c.fill();c.beginPath();c.moveTo(x,369);c.lineTo(x+4,373);c.lineTo(x,377);c.lineTo(x-4,373);c.fill();}
    const cue=balls.current.find(b=>b.id===0&&b.active);
    if(cue&&!over&&!game.ballInHand&&(!running.current||cueFollow.current>0)){
      const guide=!running.current?poolGuide(balls.current,aimRef.current):null;
      if(guide){c.save();c.setLineDash([7,6]);c.strokeStyle="#f8f2dcdd";c.lineWidth=1.5;c.beginPath();c.moveTo(cue.x,cue.y);c.lineTo(guide.end.x,guide.end.y);c.stroke();c.setLineDash([]);
        if(guide.hit){const legal=validTargets(stateRef.current,turn,balls.current).some(b=>b.id===guide.hit!.id);c.beginPath();c.arc(guide.ghost?.x??guide.end.x,guide.ghost?.y??guide.end.y,10,0,Math.PI*2);c.strokeStyle=legal?"#fff4c8":"#ff4d4d";c.lineWidth=1.5;c.stroke();
          c.beginPath();c.moveTo(guide.hit.x,guide.hit.y);c.lineTo(guide.objectEnd!.x,guide.objectEnd!.y);c.strokeStyle="#ffd35b";c.lineWidth=2;c.stroke();
          if(guide.deflection){c.setLineDash([3,5]);c.strokeStyle="#b9e8ff99";c.beginPath();c.moveTo(cue.x,cue.y);c.lineTo(guide.deflection.x,guide.deflection.y);c.stroke();c.setLineDash([]);}
          if(!legal){c.fillStyle="#ff5555";c.font="bold 11px sans-serif";c.fillText("هدف غير قانوني",guide.hit.x+12,guide.hit.y-13);}
        }
        c.restore();
      }
      c.save();
      const dx=aimRef.current.x-cue.x,dy=aimRef.current.y-cue.y,d=Math.hypot(dx,dy)||1,pull=running.current?-Math.max(0,8-cueFollow.current)*5:power*.36;
      const sx=cue.x-dx/d*(25+pull),sy=cue.y-dy/d*(25+pull),ex=cue.x-dx/d*(115+pull),ey=cue.y-dy/d*(115+pull);
        c.lineCap="round";c.strokeStyle="#2a160d";c.lineWidth=8;c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.stroke();const cg=c.createLinearGradient(sx,sy,ex,ey);cg.addColorStop(0,"#f1d4a0");cg.addColorStop(.55,"#a76a36");cg.addColorStop(1,"#4a2919");c.strokeStyle=cg;c.lineWidth=5;c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.stroke();c.strokeStyle="#ded8ca";c.lineWidth=4;c.beginPath();c.moveTo(ex+dx/d*23,ey+dy/d*23);c.lineTo(ex+dx/d*35,ey+dy/d*35);c.stroke();c.strokeStyle="#f3eee3";c.lineWidth=2;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx-dx/d*5,sy-dy/d*5);c.stroke();c.restore();
    }
    // Glossy billiard balls: grounded shadow, rich sphere shading and crisp number discs.
    balls.current.forEach(b=>{
      if(!b.active)return;
      const r=TABLE.radius;
      c.save();c.shadowColor="#00150fbb";c.shadowBlur=7;c.shadowOffsetX=2.5;c.shadowOffsetY=4;
      c.beginPath();c.arc(b.x,b.y,r,0,Math.PI*2);c.fillStyle="#050b08";c.fill();c.restore();
      c.save();c.beginPath();c.arc(b.x,b.y,r,0,Math.PI*2);c.clip();
      const base=b.id===0?"#fff":BALL_COLORS[b.id]||"#fff";
      const striped=isStripe(b.id);
      const sphereBase=striped?"#fffdf5":base;
      const grad=c.createRadialGradient(b.x-r*.42,b.y-r*.48,1,b.x+r*.2,b.y+r*.28,r*1.3);
      grad.addColorStop(0,"#ffffff");grad.addColorStop(.14,sphereBase);
      grad.addColorStop(.72,sphereBase);grad.addColorStop(1,"#111715");
      c.fillStyle=grad;c.fillRect(b.x-r,b.y-r,r*2,r*2);
      if(striped){
        const band=c.createLinearGradient(0,b.y-r*.34,0,b.y+r*.34);
        band.addColorStop(0,"#6b6255");band.addColorStop(.2,base);
        band.addColorStop(.5,base);band.addColorStop(.82,base);band.addColorStop(1,"#554b42");
        c.fillStyle=band;c.fillRect(b.x-r,b.y-r*.32,r*2,r*.64);
      }
      const edge=c.createRadialGradient(b.x-r*.32,b.y-r*.38,r*.18,b.x,b.y,r*1.08);
      edge.addColorStop(0,"#ffffff00");edge.addColorStop(.72,"#00000000");edge.addColorStop(1,"#00000080");
      c.fillStyle=edge;c.fillRect(b.x-r,b.y-r,r*2,r*2);
      const shine=c.createRadialGradient(b.x-r*.42,b.y-r*.48,.2,b.x-r*.25,b.y-r*.28,r*.68);
      shine.addColorStop(0,"#ffffffd8");shine.addColorStop(.35,"#ffffff4a");shine.addColorStop(1,"#ffffff00");
      c.fillStyle=shine;c.fillRect(b.x-r,b.y-r,r*2,r*2);
      c.restore();
      if(b.id>0){
        c.beginPath();c.arc(b.x,b.y,r*.36,0,Math.PI*2);c.fillStyle="#fffdf4";c.fill();
        c.strokeStyle="#17171770";c.lineWidth=.7;c.stroke();
        c.fillStyle="#171717";c.font="bold "+Math.max(7,r*.72)+"px Arial";c.textAlign="center";c.textBaseline="middle";
        c.fillText(String(b.id),b.x,b.y+.3);
      }
      c.beginPath();c.arc(b.x-r*.36,b.y-r*.4,2.1,0,Math.PI*2);
      c.fillStyle="#ffffffd9";c.fill();
    });
    if(game.ballInHand){c.save();c.fillStyle="#fff";c.font="bold 13px sans-serif";c.textAlign="center";c.fillText("اختر مكان الكرة البيضاء",350,18);c.restore();}
  },[power,turn,over,game.ballInHand]);
  useEffect(()=>{draw();},[draw,aim,moving,game]);
  useEffect(()=>()=>cancelAnimationFrame(anim.current),[]);

  const shoot = useCallback((target=aimRef.current, shotPower=power) => {
    const current=stateRef.current;if(running.current||current.winner!==null||current.ballInHand)return;
    const cue=balls.current.find(b=>b.id===0&&b.active);if(!cue)return;
    const dx=target.x-cue.x,dy=target.y-cue.y,d=Math.hypot(dx,dy);if(d<1)return;
    playSound("hit");aimRef.current=target;cueFollow.current=8;cue.vx=dx/d*(shotPower/11+2.4);cue.vy=dy/d*(shotPower/11+2.4);
    const ray=poolGuide(balls.current,{x:cue.x+cue.vx*10,y:cue.y+cue.vy*10});firstHitRef.current=ray?.hit?.id??null;
    pocketedRef.current=[];running.current=true;setMoving(true);setMessage("الكرات تتحرك...");let frames=0;
    const step=()=>{cueFollow.current=Math.max(0,cueFollow.current-1);const before=balls.current.map(b=>({id:b.id,active:b.active,vx:b.vx,vy:b.vy}));physicsStep(balls.current,8,pocketed=>{if(pocketed.id>0){pocketedRef.current.push(pocketed.id);playSound("pocket");}});
      const now=performance.now();if(now-soundAt.current>110&&balls.current.some((b,i)=>{const old=before[i];return old?.active&&b.active&&Math.hypot(b.vx-old.vx*.987,b.vy-old.vy*.987)>.8;})){playSound("hit");soundAt.current=now;}
      draw();frames++;
      if(balls.current.some(b=>b.active&&Math.hypot(b.vx,b.vy)>.045)&&frames<2400){anim.current=requestAnimationFrame(step);return;}
      const cueBall=balls.current.find(b=>b.id===0)!;const scratch=!cueBall.active;
      const previous=stateRef.current;
      const next=evaluatePoolShot(previous,{firstHit:firstHitRef.current,pocketed:pocketedRef.current,scratch});
      if(scratch){cueBall.active=false;cueBall.vx=cueBall.vy=0;}
      publish(next);running.current=false;setMoving(false);
      if(next.winner!==null){setMessage(next.winReason??"انتهت اللعبة");playSound(next.winner===turn?"win":"lose");}
      else if(next.foul){setMessage(`${next.foul}. للخصم كرة في اليد؛ اختر مكان البيضاء.`);playSound("error");}
      else if(previous.groups[turn]===null&&next.groups[turn]!==null)setMessage(`تم تحديد مجموعتك: ${next.groups[turn]==="solids"?"سادة":"مخططة"}. ${turn===0?"اللاعب الأول":mode==="computer"?"الكمبيوتر":"اللاعب الثاني"} يكمل اللعب.`);
      else if(next.groups[0]===null&&next.groups[1]===null)setMessage(`الطاولة مفتوحة؛ ${next.turn===0?"اللاعب الأول":mode==="computer"?"الكمبيوتر":"اللاعب الثاني"} عليه إدخال كرة لتحديد المجموعة.`);
      else setMessage(next.turn===turn?"أحسنت! دورك مستمر.":`انتهت الضربة؛ الآن دور ${next.turn===0?"اللاعب الأول":mode==="computer"?"الكمبيوتر":"اللاعب الثاني"}.`);
      draw();
    };
    anim.current=requestAnimationFrame(step);
  },[draw,power,publish,turn,mode]);

  useEffect(()=>{
    if(mode!=="computer"||turn!==1||moving||over)return;
    const timer=window.setTimeout(()=>{
      if(stateRef.current.ballInHand){
        let placed=false;
        for(let x=95;x<=205&&!placed;x+=18)for(let y=65;y<=335&&!placed;y+=18)placed=placeCueBall(balls.current,x,y,stateRef.current.ballInHandBehindHeadString);
        if(placed){publish({...stateRef.current,ballInHand:false,ballInHandBehindHeadString:false});setMessage("وضع الكمبيوتر الكرة البيضاء ويستعد للضربة.");}
        return;
      }
      const targets=validTargets(stateRef.current,1,balls.current);const cue=balls.current.find(b=>b.id===0&&b.active);if(!cue||!targets.length)return;
      // Prefer an unobstructed object-to-pocket path and a clean cue-to-ghost-ball path.
      const options=targets.flatMap(target=>POCKETS.map(pocket=>{const pd=Math.hypot(pocket.x-target.x,pocket.y-target.y)||1,nx=(target.x-pocket.x)/pd,ny=(target.y-pocket.y)/pd;const ghost={x:target.x+nx*20,y:target.y+ny*20};
        const blocked=balls.current.some(b=>b.active&&b.id!==target.id&&b.id!==0&&(()=>{const vx=pocket.x-target.x,vy=pocket.y-target.y,l=vx*vx+vy*vy,t=Math.max(0,Math.min(1,((b.x-target.x)*vx+(b.y-target.y)*vy)/l));return Math.hypot(b.x-(target.x+vx*t),b.y-(target.y+vy*t))<19;})());
        const cueBlocked=balls.current.some(b=>b.active&&b.id!==0&&b.id!==target.id&&(()=>{const vx=ghost.x-cue.x,vy=ghost.y-cue.y,l=vx*vx+vy*vy,t=l?Math.max(0,Math.min(1,((b.x-cue.x)*vx+(b.y-cue.y)*vy)/l)):0;return t<.94&&Math.hypot(b.x-(cue.x+vx*t),b.y-(cue.y+vy*t))<19;})());
        return{target,ghost,cost:Math.hypot(ghost.x-cue.x)+pd+(blocked?1000:0)+(cueBlocked?600:0)};
      }));
      options.sort((a,b)=>a.cost-b.cost);const choice=options[0];if(choice){const distance=Math.hypot(choice.ghost.x-cue.x,choice.ghost.y-cue.y);const aiPower=Math.max(25,Math.min(88,35+distance*.07));shoot(choice.ghost,aiPower);}
    },850);return()=>clearTimeout(timer);
  },[mode,turn,moving,over,game.ballInHand,shoot,publish]);

  const reset=()=>{cancelAnimationFrame(anim.current);balls.current=initialBalls();publish(initialPoolState());running.current=false;setMoving(false);setPower(55);setAim({x:470,y:200});aimRef.current={x:470,y:200};setMessage("اكسر المثلث وابدأ اللعب. وجّه العصا ثم اضغط ضربة.");};
  const pointerPosition=(e:PointerEvent<HTMLCanvasElement>)=>{const r=e.currentTarget.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*700,y:(e.clientY-r.top)/r.height*400};};
  const placeFromPointer=(p:{x:number;y:number})=>{if(placeCueBall(balls.current,p.x,p.y,game.ballInHandBehindHeadString)){const next={...stateRef.current,ballInHand:false,ballInHandBehindHeadString:false};publish(next);setMessage("تم وضع الكرة البيضاء. أكمل ضربتك.");draw();}};
  const playerName=(p:number)=>p===0?"اللاعب الأول":mode==="computer"?"الكمبيوتر":"اللاعب الثاني";
  const groupName=(g:PoolState["groups"][number])=>g==="solids"?"سادة":g==="stripes"?"مخططة":"مفتوحة";
  const playerPanel=(p:0|1)=><div className={`pool-player ${turn===p?"is-turn":""}`} key={p}><div className="pool-player-top"><b>{playerName(p)}</b><span>{groupName(game.groups[p])}</span></div>{game.groups[p]===null?<div className="pool-pending">بانتظار تحديد المجموعة</div>:<div className="pool-mini-balls">{Array.from({length:7},(_,i)=>game.groups[p]==="stripes"?i+9:i+1).map(id=><span key={id} className={`pool-mini-ball ${game.pocketed.includes(id)?"is-pocketed":""}`} style={{"--ball-color":BALL_COLORS[id]} as CSSProperties}>{id}</span>)}</div>}</div>;
  return <section className="pool-game" dir="rtl">
    <div className="pool-heading"><div><span className="pool-kicker">ثماني كرات · 8 BALL</span><h3>طاولة البلياردو</h3></div><button className="pool-new-game" onClick={reset}>لعبة جديدة ↻</button></div>
    <div className="pool-score-row">{playerPanel(0)}{playerPanel(1)}</div>
    <canvas className="pool-canvas" ref={canvas} width={700} height={400} tabIndex={0} role="application" aria-label="طاولة بلياردو. استخدم الأسهم للتصويب والمسافة أو Enter للضرب." onKeyDown={(e)=>{if(running.current||over||(mode==="computer"&&turn===1))return;if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();const step=14;const next={x:Math.max(12,Math.min(688,aimRef.current.x+(e.key==="ArrowLeft"?-step:e.key==="ArrowRight"?step:0))),y:Math.max(12,Math.min(388,aimRef.current.y+(e.key==="ArrowUp"?-step:e.key==="ArrowDown"?step:0)))};aimRef.current=next;setAim(next);}else if(e.key===" "||e.key==="Enter"){e.preventDefault();if(game.ballInHand)placeFromPointer(aimRef.current);else shoot(aimRef.current);}}} onPointerDown={(e:PointerEvent<HTMLCanvasElement>)=>{if(running.current||over||(mode==="computer"&&turn===1))return;const p=pointerPosition(e);pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);if(game.ballInHand){placingCue.current=true;return;}aimRef.current=p;setAim(p);}} onPointerMove={(e:PointerEvent<HTMLCanvasElement>)=>{if(pointer.current!==e.pointerId||running.current||over)return;const p=pointerPosition(e);if(placingCue.current){placeCueBall(balls.current,p.x,p.y,game.ballInHandBehindHeadString);draw();return;}if(game.ballInHand)return;aimRef.current=p;setAim(p);}} onPointerUp={(e:PointerEvent<HTMLCanvasElement>)=>{if(placingCue.current){placeFromPointer(pointerPosition(e));placingCue.current=false;}pointer.current=null;}} onPointerCancel={()=>{placingCue.current=false;pointer.current=null;}} />
    <div className={`pool-status ${game.foul?"has-foul":""} ${over?"is-over":""}`} role="status">{over?`🏆 ${playerName(game.winner!)} يفوز — ${game.winReason}`:game.ballInHand?"🎯 كرة في اليد: اضغط على مكان صالح لوضع الكرة البيضاء.":message}</div>
    <div className="game-actions pool-controls"><label className="slider-label">قوة الضربة {power}%<input type="range" min="10" max="100" value={power} disabled={moving||over||game.ballInHand||(mode==="computer"&&turn===1)} onChange={(e:ChangeEvent<HTMLInputElement>)=>setPower(Number(e.target.value))}/></label><button className="primary-button" disabled={moving||over||game.ballInHand||(mode==="computer"&&turn===1)} onClick={()=>shoot()}>اضرب الكرة 🎱</button></div>
    <p className="rules-note pool-rules">أسقط كرات مجموعتك (السادة أو المخططة) أولاً، ثم أدخل الكرة السوداء رقم ٨ للفوز.<br/>الخطأ يمنح الخصم الكرة البيضاء في اليد؛ وإدخال السوداء مبكراً يعني خسارة المباراة.</p>
  </section>;
}
