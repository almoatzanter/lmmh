import { useCallback, useEffect, useRef, useState } from "react";
import { useResultSound } from "../../hooks/use-game-sound";
import { playSound } from "../../lib/game-audio";
import type { Mode } from "../types";

type Direction = "up" | "down" | "left" | "right";
type Tank = { x:number;y:number;dir:Direction;speed:number;cooldown:number;player:number;color:string;alive:boolean;ai?:boolean };
type Bullet = {x:number;y:number;vx:number;vy:number;owner:number;life:number};
type GameState = {map:number[][];tanks:Tank[];bullets:Bullet[];score:number;lives:number[];remaining:number;over:boolean;won:boolean;tick:number;kills:number};
const SIZE=32,COLS=13,ROWS=13,W=SIZE*COLS,H=SIZE*ROWS;
const DIRS:Record<Direction,[number,number]>={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
function makeMap(stage:number){
 const m=Array.from({length:ROWS},()=>Array(COLS).fill(0));
 for(let x=0;x<COLS;x++){m[0][x]=2;m[ROWS-1][x]=2;}
 for(let y=0;y<ROWS;y++){m[y][0]=2;m[y][COLS-1]=2;}
 const layouts=[
 [[3,2,1],[4,2,1],[8,2,1],[9,2,1],[2,4,1],[3,4,1],[9,4,1],[10,4,1],[5,6,2],[6,6,2],[7,6,2],[2,8,1],[3,8,1],[9,8,1],[10,8,1],[4,10,1],[8,10,1]],
 [[2,2,1],[3,2,1],[9,2,1],[10,2,1],[5,3,2],[7,3,2],[2,5,1],[10,5,1],[4,6,1],[5,6,1],[7,6,1],[8,6,1],[2,8,1],[10,8,1],[5,9,2],[7,9,2]],
 [[3,2,2],[4,2,2],[8,2,2],[9,2,2],[2,4,1],[5,4,1],[7,4,1],[10,4,1],[3,6,1],[4,6,1],[8,6,1],[9,6,1],[2,8,2],[5,8,1],[7,8,1],[10,8,2],[5,10,1],[7,10,1]]
 ];
 for(const [x,y,t] of layouts[(stage-1)%3])m[y][x]=t;
 m[11][5]=1;m[11][7]=1;m[12][5]=1;m[12][7]=1;m[11][6]=0;m[12][6]=0;return m;
}
function newGame(stage:number,players:number):GameState{
 return {map:makeMap(stage),tanks:[{x:6*SIZE+4,y:10*SIZE+4,dir:"up",speed:2.35,cooldown:0,player:0,color:"#65e6a2",alive:true},...(players===2?[{x:8*SIZE+4,y:10*SIZE+4,dir:"up" as Direction,speed:2.35,cooldown:0,player:1,color:"#63b9ff",alive:true}]:[])],bullets:[],score:0,lives:players===2?[3,3]:[3],remaining:stage===1?10:stage===2?13:16,over:false,won:false,tick:0,kills:0};
}
function blocked(map:number[][],x:number,y:number){
 return [[x+5,y+5],[x+22,y+5],[x+5,y+22],[x+22,y+22]].some(([px,py])=>{const c=Math.floor(px/SIZE),r=Math.floor(py/SIZE);return r<0||c<0||r>=ROWS||c>=COLS||map[r][c]===1||map[r][c]===2;});
}
function fire(s:GameState,t:Tank){if(t.cooldown>0||!t.alive)return;playSound("fire");const [dx,dy]=DIRS[t.dir];s.bullets.push({x:t.x+12+dx*17,y:t.y+12+dy*17,vx:dx*5.8,vy:dy*5.8,owner:t.player,life:90});t.cooldown=24;}
function drawTank(ctx:CanvasRenderingContext2D,t:Tank){
 if(!t.alive)return;ctx.save();ctx.translate(t.x+16,t.y+16);ctx.rotate(({up:0,right:Math.PI/2,down:Math.PI,left:-Math.PI/2})[t.dir]);
 ctx.fillStyle="#101820";ctx.fillRect(-14,-13,28,26);ctx.fillStyle=t.color;ctx.fillRect(-10,-11,20,22);ctx.fillStyle="#263c3a";ctx.fillRect(-5,-7,10,14);ctx.fillStyle=t.color;ctx.fillRect(-3,-17,6,17);ctx.fillStyle="#d8ffe9";ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();ctx.restore();
}
function paint(ctx:CanvasRenderingContext2D,s:GameState){
 ctx.fillStyle="#111c24";ctx.fillRect(0,0,W,H);
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){const t=s.map[y][x],px=x*SIZE,py=y*SIZE;
 if(t===1){ctx.fillStyle="#a75b37";ctx.fillRect(px,py,SIZE,SIZE);ctx.fillStyle="#d68a58";ctx.fillRect(px+2,py+2,13,12);ctx.fillRect(px+17,py+17,13,13);ctx.fillStyle="#6f392b";ctx.fillRect(px+16,py+2,14,12);ctx.fillRect(px+2,py+17,13,13);}
 if(t===2){ctx.fillStyle="#667786";ctx.fillRect(px,py,SIZE,SIZE);ctx.fillStyle="#aab8c2";ctx.fillRect(px+3,py+3,26,5);ctx.fillRect(px+3,py+15,26,5);ctx.fillStyle="#3a4a55";ctx.fillRect(px+3,py+26,26,3);}
 if(!t){ctx.strokeStyle="rgba(255,255,255,.025)";ctx.strokeRect(px,py,SIZE,SIZE);}
 }
 ctx.fillStyle="#e6bd5c";ctx.fillRect(6*SIZE+4,12*SIZE+4,24,24);ctx.fillStyle="#523d25";ctx.fillRect(6*SIZE+9,12*SIZE+9,14,14);ctx.fillStyle="#f9e7a8";ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.fillText("★",6*SIZE+16,12*SIZE+20);
 s.tanks.forEach(t=>drawTank(ctx,t));
 for(const b of s.bullets){ctx.fillStyle="#fff1aa";ctx.shadowColor="#ffb84d";ctx.shadowBlur=9;ctx.beginPath();ctx.arc(b.x,b.y,4,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
}
export function TankGame({mode}:{mode:Mode}){
 const canvas=useRef<HTMLCanvasElement>(null),state=useRef<GameState>(newGame(1,mode==="local"?2:1)),keys=useRef(new Set<string>()),raf=useRef(0);
 const [stage,setStage]=useState(1),[hud,setHud]=useState({score:0,lives:[3],remaining:10,over:false,won:false,kills:0}),[paused,setPaused]=useState(false);
 const [hint]=useState("احمِ القاعدة ودمّر دبابات العدو!");
 const players=mode==="local"?2:1;
 const finish=useCallback((s:GameState,won=false)=>{if(s.over)return;s.over=true;s.won=won;setHud({score:s.score,lives:[...s.lives],remaining:s.remaining,over:true,won:s.won,kills:s.kills});},[]);
 useResultSound(hud.over,!hud.won);
 const restart=useCallback((next=stage)=>{state.current=newGame(next,players);setStage(next);setHud({score:0,lives:players===2?[3,3]:[3],remaining:next===1?10:next===2?13:16,over:false,won:false,kills:0});setPaused(false);},[players,stage]);
 useEffect(()=>{restart(1);},[mode]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{
 const c=canvas.current;if(!c)return;const ctx=c.getContext("2d");if(!ctx)return;
 const loop=()=>{const s=state.current;
 if(!paused&&!s.over){s.tick++;for(const t of s.tanks)if(t.cooldown>0)t.cooldown--;
 s.tanks.filter(t=>!t.ai&&t.alive).forEach(t=>{
 const p=t.player,up=p===0?["ArrowUp","KeyW"]:["KeyI"],down=p===0?["ArrowDown","KeyS"]:["KeyK"],left=p===0?["ArrowLeft","KeyA"]:["KeyJ"],right=p===0?["ArrowRight","KeyD"]:["KeyL"],shoot=p===0?["Space","Enter"]:["KeyU"];
 let d:Direction|null=null;if(up.some(k=>keys.current.has(k)))d="up";else if(down.some(k=>keys.current.has(k)))d="down";else if(left.some(k=>keys.current.has(k)))d="left";else if(right.some(k=>keys.current.has(k)))d="right";
 if(d){t.dir=d;const [dx,dy]=DIRS[d],nx=t.x+dx*t.speed,ny=t.y+dy*t.speed;if(!blocked(s.map,nx,ny)&&!s.tanks.some(o=>o!==t&&o.alive&&Math.hypot(nx-o.x,ny-o.y)<25)){t.x=clamp(nx,4,W-28);t.y=clamp(ny,4,H-28);}}
 if(shoot.some(k=>keys.current.has(k)))fire(s,t);
 });
 if(s.remaining>0&&s.tick%100===0&&s.tanks.filter(t=>t.ai&&t.alive).length<4){const lane=[1,6,11][Math.floor(Math.random()*3)];s.tanks.push({x:lane*SIZE+4,y:SIZE+4,dir:"down",speed:1.05+Math.min(stage*.12,.5),cooldown:35,player:9,color:"#ef765f",alive:true,ai:true});s.remaining--;}
 s.tanks.filter(t=>t.ai&&t.alive).forEach(t=>{const tx=6*SIZE+4,ty=11*SIZE+4;if(s.tick%75===0){const dx=tx-t.x,dy=ty-t.y;t.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up");}if(s.tick%42===0)fire(s,t);const [dx,dy]=DIRS[t.dir],nx=t.x+dx*t.speed,ny=t.y+dy*t.speed;if(blocked(s.map,nx,ny)||s.tanks.some(o=>o!==t&&o.alive&&Math.hypot(nx-o.x,ny-o.y)<24))t.dir=(["up","right","down","left"] as Direction[])[Math.floor(Math.random()*4)];else{t.x=clamp(nx,4,W-28);t.y=clamp(ny,4,H-28);}});
 s.bullets=s.bullets.filter(b=>{b.x+=b.vx;b.y+=b.vy;b.life--;const col=Math.floor(b.x/SIZE),row=Math.floor(b.y/SIZE);if(b.life<=0||col<0||row<0||col>=COLS||row>=ROWS)return false;if(col===6&&row===12){finish(s);return false;}const tile=s.map[row][col];if(tile===1){s.map[row][col]=0;return false;}if(tile===2)return false;
 const hit=s.tanks.find(t=>t.alive&&t.player!==b.owner&&Math.abs(t.x+16-b.x)<17&&Math.abs(t.y+16-b.y)<17);
 if(hit){playSound("explosion");if(hit.ai){hit.alive=false;s.score+=100;s.kills++;}else{hit.alive=false;s.lives[hit.player]=Math.max(0,(s.lives[hit.player]??0)-1);if(s.lives[hit.player]===0)finish(s);else{hit.alive=true;hit.x=(hit.player===0?6:8)*SIZE+4;hit.y=10*SIZE+4;}}return false;}return true;});
 if(s.remaining===0&&!s.tanks.some(t=>t.ai&&t.alive))finish(s,true);
 if(s.tick%6===0)setHud({score:s.score,lives:[...s.lives],remaining:s.remaining,over:s.over,won:s.won,kills:s.kills});
 }paint(ctx,s);raf.current=requestAnimationFrame(loop);};
 raf.current=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf.current);
 },[finish,paused,stage]);
 useEffect(()=>{const down=(e:KeyboardEvent)=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();keys.current.add(e.code);};const up=(e:KeyboardEvent)=>keys.current.delete(e.code);window.addEventListener("keydown",down);window.addEventListener("keyup",up);return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);};},[]);
 const hold=(code:string,on:boolean)=>{if(on)keys.current.add(code);else keys.current.delete(code);};
 const controls=(player:number)=>{const m=player===0?{up:"ArrowUp",down:"ArrowDown",left:"ArrowLeft",right:"ArrowRight",fire:"Space"}:{up:"KeyI",down:"KeyK",left:"KeyJ",right:"KeyL",fire:"KeyU"};return <div className="bc-pad" aria-label={player===0?"تحكم اللاعب الأول":"تحكم اللاعب الثاني"}><div className="bc-dpad"><span/><button onPointerDown={()=>hold(m.up,true)} onPointerUp={()=>hold(m.up,false)} onPointerLeave={()=>hold(m.up,false)}>▲</button><span/><button onPointerDown={()=>hold(m.left,true)} onPointerUp={()=>hold(m.left,false)} onPointerLeave={()=>hold(m.left,false)}>◀</button><span/><button onPointerDown={()=>hold(m.right,true)} onPointerUp={()=>hold(m.right,false)} onPointerLeave={()=>hold(m.right,false)}>▶</button><span/><button onPointerDown={()=>hold(m.down,true)} onPointerUp={()=>hold(m.down,false)} onPointerLeave={()=>hold(m.down,false)}>▼</button><span/></div><button className="bc-fire" onPointerDown={()=>hold(m.fire,true)} onPointerUp={()=>hold(m.fire,false)} onPointerLeave={()=>hold(m.fire,false)}>إطلاق</button></div>;};
 return <section className="battle-city" dir="rtl"><header className="bc-top"><div><span className="bc-kicker">ARCADE • TANK COMMAND</span><h2>معركة الدبابات</h2><p>المهمة: دافع عن القاعدة ولا تترك العدو يقترب.</p></div><div className="bc-stage"><span>المرحلة</span><strong>{stage.toLocaleString("ar")}</strong></div></header>
 <div className="bc-hud"><div><small>النقاط</small><b>{hud.score.toLocaleString("ar")}</b></div><div><small>الأعداء المتبقون</small><b>{hud.remaining.toLocaleString("ar")}</b></div>{hud.lives.map((v,i)=><div key={i}><small>{players===2?"لاعب "+(i+1):"فرصك"}</small><b>♥ {v.toLocaleString("ar")}</b></div>)}</div>
 <div className="bc-board-wrap"><canvas ref={canvas} width={W} height={H} className="bc-canvas" aria-label="ساحة معركة الدبابات"/></div>
 <div className="bc-status" role="status">{hud.over?(hud.won?"انتصار! تم تطهير المنطقة.":"انتهت المهمة — القاعدة سقطت."):paused?"اللعبة متوقفة مؤقتاً":hint}</div>
 {hud.over&&<div className="bc-result"><strong>{hud.won?"أحسنت يا قائد!":"حاول مرة أخرى"}</strong><span>دبابات مدمّرة: {hud.kills.toLocaleString("ar")} · النقاط: {hud.score.toLocaleString("ar")}</span><button onClick={()=>restart(stage)}>إعادة المعركة</button>{hud.won&&stage<3&&<button onClick={()=>restart(stage+1)}>المرحلة التالية ←</button>}</div>}
 <div className="bc-toolbar"><div className="bc-levels"><span>الميدان</span>{[1,2,3].map(n=><button key={n} className={stage===n?"active":""} onClick={()=>restart(n)}>٠{n}</button>)}</div><button onClick={()=>setPaused(v=>!v)}>{paused?"▶ متابعة":"Ⅱ إيقاف"}</button><button onClick={()=>restart(stage)}>↻ إعادة</button></div>
 <div className="bc-controls">{controls(0)}{players===2&&controls(1)}</div><p className="bc-help">{players===2?"الأول: الأسهم + مسافة · الثاني: I J K L + U":"التحريك: الأسهم أو WASD · الإطلاق: مسافة"} — أزرار لمس للهاتف.</p></section>;
}
