import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { playSound } from "../../lib/game-audio";
import type { Mode } from "../types";

type Point = { r:number; c:number };
const TRACK:Point[]=[
{r:6,c:1},{r:6,c:2},{r:6,c:3},{r:6,c:4},{r:6,c:5},{r:5,c:6},{r:4,c:6},{r:3,c:6},{r:2,c:6},{r:1,c:6},{r:0,c:6},{r:0,c:7},{r:0,c:8},{r:1,c:8},{r:2,c:8},{r:3,c:8},{r:4,c:8},{r:5,c:8},{r:6,c:9},{r:6,c:10},{r:6,c:11},{r:6,c:12},{r:6,c:13},{r:6,c:14},{r:7,c:14},{r:8,c:14},{r:8,c:13},{r:8,c:12},{r:8,c:11},{r:8,c:10},{r:8,c:9},{r:9,c:8},{r:10,c:8},{r:11,c:8},{r:12,c:8},{r:13,c:8},{r:14,c:8},{r:14,c:7},{r:14,c:6},{r:13,c:6},{r:12,c:6},{r:11,c:6},{r:10,c:6},{r:9,c:6},{r:8,c:5},{r:8,c:4},{r:8,c:3},{r:8,c:2},{r:8,c:1},{r:8,c:0},{r:7,c:0},{r:6,c:0}
];
const LANES:Point[][]=[Array.from({length:5},(_,i)=>({r:7,c:1+i})),Array.from({length:5},(_,i)=>({r:1+i,c:7})),Array.from({length:5},(_,i)=>({r:7,c:13-i})),Array.from({length:5},(_,i)=>({r:13-i,c:7}))];
const HOME:Point[][]=[
[{r:2,c:2},{r:2,c:4},{r:4,c:2},{r:4,c:4}],
[{r:2,c:10},{r:2,c:12},{r:4,c:10},{r:4,c:12}],
[{r:10,c:10},{r:10,c:12},{r:12,c:10},{r:12,c:12}],
[{r:10,c:2},{r:10,c:4},{r:12,c:2},{r:12,c:4}]
];
const COLORS=["violet","amber","emerald","blue"] as const;
const NAMES=["البنفسجي","الذهبي","الأخضر","الأزرق"];
const START=[0,13,26,39], SAFE=[0,8,13,21,26,34,39,47], FINISH=57;
const fresh=(n:number)=>Array.from({length:n},()=>[-1,-1,-1,-1]);
const key=(r:number,c:number)=>r+","+c;
const world=(p:number,pos:number)=>(START[p]!+pos)%52;
const safeAt=(p:number,pos:number)=>pos>=0&&pos<52&&SAFE.includes(world(p,pos));
const canMove=(pos:number,d:number)=>pos===-1?d===6:pos<FINISH&&pos+d<=FINISH;
const advance=(pos:number,d:number)=>canMove(pos,d)?(pos===-1?0:pos+d):pos;
const pointFor=(p:number,pos:number):Point=>pos<52?TRACK[world(p,pos)]!:LANES[p]![pos-52]??{r:7,c:7};
function aiMove(tokens:number[][],p:number,d:number,legal:number[]){
 const score=(i:number)=>{const old=tokens[p]![i]!,next=advance(old,d);if(next===FINISH)return 10000;if(next>=52)return 8000+next;const square=world(p,next);const capture=tokens.some((row,q)=>q!==p&&row.some(v=>v>=0&&v<52&&world(q,v)===square))&&!safeAt(p,next);if(capture)return 7000;if(old===-1)return 6000;if(safeAt(p,next))return 5000+next;const danger=tokens.some((row,q)=>q!==p&&row.some(v=>v>=0&&v<52&&!safeAt(q,v)&&(world(q,v)-square+52)%52<=6));return next-(danger?100:0);};
 return [...legal].sort((a,b)=>score(b)-score(a))[0];
}

export function LudoGame({mode}:{mode:Mode}){
 const [count,setCount]=useState<2|3|4>(2);
 const [tokens,setTokens]=useState<number[][]>(()=>fresh(2));
 const [turn,setTurn]=useState(0),[dice,setDice]=useState<number|null>(null);
 const [rolling,setRolling]=useState(false),[moving,setMoving]=useState(false);
 const [message,setMessage]=useState("ارمِ النرد، واختر قطعتك للانطلاق.");
 const [winner,setWinner]=useState<number|null>(null),[sixStreak,setSixStreak]=useState(0);
 const [lastPawn,setLastPawn]=useState<string|null>(null),[help,setHelp]=useState(false);
 const [selectedPawn,setSelectedPawn]=useState(0);
 const timers=useRef<number[]>([]);
 const computer=(p:number)=>mode==="computer"&&p!==0;
 const legal=useMemo(()=>dice===null?[]:(tokens[turn]??[]).map((v,i)=>canMove(v,dice)?i:-1).filter(i=>i>=0),[tokens,turn,dice]);
 const done=(p:number)=>(tokens[p]??[]).filter(v=>v===FINISH).length;
 const later=(fn:()=>void,ms:number)=>{const id=window.setTimeout(fn,ms);timers.current.push(id);};
 useEffect(()=>()=>timers.current.forEach(id=>window.clearTimeout(id)),[]);
 const newGame=(n:2|3|4=count)=>{timers.current.forEach(id=>window.clearTimeout(id));timers.current=[];setCount(n);setTokens(fresh(n));setTurn(0);setDice(null);setRolling(false);setMoving(false);setWinner(null);setSixStreak(0);setLastPawn(null);setMessage("جولة جديدة! البنفسجي يبدأ.");playSound("start");};
 const pass=(extra=false)=>{setDice(null);setLastPawn(null);if(!extra){setSixStreak(0);setTurn(v=>(v+1)%count);}};
 const roll=(auto=false)=>{if(rolling||moving||winner!==null||dice!==null||(!auto&&computer(turn)))return;setRolling(true);playSound("dice");later(()=>{const d=1+Math.floor(Math.random()*6);setDice(d);setRolling(false);if(d===6&&sixStreak>=2){setMessage("ثلاث ستات متتالية! الدور التالي.");later(()=>pass(),700);return;}setSixStreak(d===6?sixStreak+1:0);const options=(tokens[turn]??[]).map((v,i)=>canMove(v,d)?i:-1).filter(i=>i>=0);setSelectedPawn(options[0]??0);if(!options.length){setMessage(d===6?"ستة أخرى! لا توجد قطعة متاحة، أعد الرمية.":"لا توجد حركة متاحة؛ ينتقل الدور.");later(()=>d===6?setDice(null):pass(),800);}else setMessage(d===6?"ستة! أخرج قطعة أو تقدّم بها.":"اختر إحدى القطع المضيئة.");},650);};
 const move=(index:number,auto=false)=>{const start=tokens[turn]?.[index]??-2;if(dice===null||!canMove(start,dice)||moving||winner!==null||(!auto&&computer(turn)))return;const d=dice,end=advance(start,d);const result=tokens.map(row=>[...row]);result[turn]![index]=end;const captured:{p:number;i:number}[]=[];if(end>=0&&end<52&&!safeAt(turn,end)){const square=world(turn,end);result.forEach((row,p)=>{if(p!==turn)row.forEach((v,i)=>{if(v>=0&&v<52&&world(p,v)===square){row[i]=-1;captured.push({p,i});}});});}
 setMoving(true);setLastPawn(turn+"-"+index);playSound("move");let step=0;const total=start===-1?1:Math.max(1,Math.min(d,6));const animate=()=>{step++;if(step<total){setTokens(old=>old.map((row,p)=>row.map((v,i)=>p===turn&&i===index?(start===-1?0:start+step):v)));later(animate,100);return;}setTokens(result);setMoving(false);setDice(null);setLastPawn(null);if(captured.length){playSound("capture");setMessage("ضربة موفقة! أعدت قطعة منافسك إلى البيت.");}else if(end===FINISH){playSound("finish");setMessage("وصلت قطعتك إلى النهاية!");}else if(start===-1)setMessage("انطلقت قطعتك إلى السباق!");else if(safeAt(turn,end))setMessage("قطعتك في مربع آمن.");else setMessage("حركة جميلة!");if(result[turn]!.every(v=>v===FINISH)){setWinner(turn);setMessage("فاز "+NAMES[turn]+"!");playSound("win");return;}const extra=d===6||captured.length>0;if(extra)setMessage(captured.length?"الأسر يمنحك رمية إضافية.":"ستة! لك رمية إضافية.");else setMessage("انتهى دورك. حظاً أوفر في الدور القادم.");if(!extra)pass();};later(animate,110);};
 useEffect(()=>{if(!computer(turn)||winner!==null||rolling||moving)return;const id=window.setTimeout(()=>{if(dice===null){roll(true);return;}const options=(tokens[turn]??[]).map((v,i)=>canMove(v,dice)?i:-1).filter(i=>i>=0);if(options.length){const choice=aiMove(tokens,turn,dice,options);if(choice!==undefined)move(choice,true);}},850);return()=>window.clearTimeout(id);},[turn,dice,tokens,winner,rolling,moving,sixStreak]);
 const occupants=(r:number,c:number)=>tokens.flatMap((row,p)=>row.flatMap((pos,i)=>{const pt=pos===-1?HOME[p]?.[i]:pos===FINISH?null:pointFor(p,pos);return pt?.r===r&&pt.c===c?[{p,i}]:[];}));
 const cells=new Map<string,{kind:string;index:number}>();
 TRACK.forEach((pt,i)=>cells.set(key(pt.r,pt.c),{kind:SAFE.includes(i)?"safe":"path",index:i}));
 LANES.forEach((lane,p)=>lane.forEach((pt,i)=>cells.set(key(pt.r,pt.c),{kind:"lane-"+p,index:i})));
 const pipCount=dice??1;
 const human=!computer(turn)&&winner===null;
 const handleBoardKeyDown=(event:ReactKeyboardEvent<HTMLElement>)=>{
  if(!human||rolling||moving||winner!==null)return;
  if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)&&dice!==null&&legal.length){event.preventDefault();setSelectedPawn(current=>{const at=legal.indexOf(current);return legal[(at+1+legal.length)%legal.length]??legal[0]??0;});return;}
  if(event.target!==event.currentTarget)return;
  if(event.key===" "&&dice===null){event.preventDefault();roll();}
  else if(event.key==="Enter"&&dice!==null&&legal.length){event.preventDefault();move(legal.includes(selectedPawn)?selectedPawn:legal[0]!);}
 };
 return <section className="ludo-pro" dir="rtl" tabIndex={0} onKeyDown={handleBoardKeyDown} aria-label="لعبة لودو. استخدم المسافة لرمي النرد والأسهم لاختيار البيدق وEnter لتحريكه.">
  <header className="ludo-pro-top"><div className="ludo-brand"><span>✦</span><div><b>لــودو</b><small>رحلة إلى القمّة</small></div></div><div className="ludo-turn-indicator"><i className={winner!==null?"won":""}/>{winner!==null?"انتهت الجولة":"دور "+NAMES[turn]}</div><div className="ludo-top-actions"><button onClick={()=>setHelp(v=>!v)} aria-label="المساعدة">؟</button><button onClick={()=>newGame()} aria-label="إعادة اللعبة">↻</button></div></header>
  <div className="ludo-pro-layout">
   <div className="ludo-board-area"><div className="ludo-board-shell"><div className="ludo-pro-board" dir="ltr">
    <div className="ludo-home-zone zone-violet"><span>البنفسجي</span></div><div className="ludo-home-zone zone-amber"><span>الذهبي</span></div><div className="ludo-home-zone zone-emerald"><span>الأخضر</span></div><div className="ludo-home-zone zone-blue"><span>الأزرق</span></div>
    {Array.from({length:15},(_,r)=>Array.from({length:15},(_,c)=>{const cell=cells.get(key(r,c));const start=cell?.kind==="path"?START.indexOf(cell.index):-1;return <div key={key(r,c)} className={["ludo-square",cell?.kind??"",start>=0?"start-"+COLORS[start]:""].join(" ")} style={{gridRow:r+1,gridColumn:c+1}}>{cell?.kind==="safe"&&<span className="ludo-safe-star">✦</span>}{start>=0&&<span className="ludo-start-dot"/>}</div>;}))}
    <div className="ludo-center"><i className="center-violet"/><i className="center-amber"/><i className="center-emerald"/><i className="center-blue"/><b>✦</b></div>
    {tokens.flatMap((row,p)=>row.flatMap((pos,i)=>{if(pos===FINISH)return [];const pt=pos===-1?HOME[p]![i]!:pointFor(p,pos);const occupantsHere=occupants(pt.r,pt.c);const stack=occupantsHere.findIndex(v=>v.p===p&&v.i===i);const angle=occupantsHere.length>1?(stack/occupantsHere.length)*Math.PI*2:0;const offset=occupantsHere.length>1?7:0;const ready=human&&dice!==null&&turn===p&&legal.includes(i)&&!moving;const keyboardSelected=ready&&selectedPawn===i;return [<button key={p+"-"+i} type="button" className={["ludo-pawn","pawn-"+COLORS[p],pos===-1?"at-home":"",ready?"ready":"",keyboardSelected?"keyboard-selected":"",lastPawn===p+"-"+i?"last-moved":"",lastPawn===p+"-"+i?"last-moved":""].filter(Boolean).join(" ")} style={{gridRow:pt.r+1,gridColumn:pt.c+1,"--stack-x":Math.cos(angle)*offset+"px","--stack-y":Math.sin(angle)*offset+"px"} as CSSProperties} disabled={!ready} onClick={()=>move(i)} aria-label={pos===-1?"إخراج بيدق "+NAMES[p]+" من المنزل":"تحريك بيدق "+NAMES[p]}><svg className="pawn-sculpture" viewBox="0 0 48 64" aria-hidden="true"><ellipse cx="24" cy="58" rx="17" ry="4" fill="#171321" opacity=".28"/><path d="M9 49 C9 44 14 41 18 39 L18 34 C13 31 12 26 14 21 C16 16 20 14 24 14 C28 14 32 16 34 21 C36 26 35 31 30 34 L30 39 C34 41 39 44 39 49 L39 52 C39 56 34 58 24 58 C14 58 9 56 9 52 Z" fill="currentColor" stroke="#ffffffa8" strokeWidth="1.5"/><path d="M18 18 C20 14 27 13 31 18 C27 16 22 17 19 22 C17 27 19 31 23 34 L23 52 C17 52 14 50 14 47 C14 44 18 42 21 40 L21 34 C15 30 14 24 18 18Z" fill="#ffffff" opacity=".24"/><circle cx="24" cy="8" r="7" fill="currentColor" stroke="#ffffffcc" strokeWidth="1.5"/><ellipse cx="21.5" cy="5.5" rx="2.4" ry="1.7" fill="#fff" opacity=".72"/></svg></button>];}))}
   </div></div></div>
   <aside className="ludo-console">
    <div className="ludo-player-list">{Array.from({length:count},(_,p)=><div key={p} className={"ludo-player-card player-"+COLORS[p]+(turn===p?" active":"")}><i/><div><b>{p===0?"أنت":mode==="computer"?"الكمبيوتر":"اللاعب "+(p+1)}</b><small>{NAMES[p]}</small></div><strong>{done(p)}<small>/٤</small></strong></div>)}</div>
    <div className={"ludo-dice-stage"+(rolling?" rolling":"")+(dice!==null?" has-dice":"")}><span>{rolling?"النرد يتدحرج":dice!==null?"نتيجة الرمية":"حان وقت الرمي"}</span><div className="ludo-cube-scene"><div className="ludo-cube"><div className="cube-face cube-front">{Array.from({length:pipCount},(_,i)=><i key={i}/>)}</div><div className="cube-face cube-back">{Array.from({length:6},(_,i)=><i key={i}/>)}</div><div className="cube-face cube-right">{Array.from({length:4},(_,i)=><i key={i}/>)}</div><div className="cube-face cube-left">{Array.from({length:2},(_,i)=><i key={i}/>)}</div><div className="cube-face cube-top">{Array.from({length:5},(_,i)=><i key={i}/>)}</div><div className="cube-face cube-bottom">{Array.from({length:3},(_,i)=><i key={i}/>)}</div></div></div><b>{dice===null?"—":dice.toLocaleString("ar")}</b></div>
    <div className="ludo-action-card"><div className="ludo-action-message"><small>رسالة اللعبة</small><b>{message}</b></div>{winner!==null?<button className="ludo-roll-button" onClick={()=>newGame()}>العب مجدداً <span>↻</span></button>:<button className="ludo-roll-button" disabled={!human||rolling||moving||dice!==null} onClick={()=>roll()}>{rolling?"جارٍ الرمي…":"ارمِ النرد"} <span>⚄</span></button>}<small className="ludo-mode-note">{mode==="computer"?"أنت ضد الكمبيوتر":"لعب محلي على جهاز واحد"}</small></div>
    <div className="ludo-count-picker"><span>اللاعبون</span>{([2,3,4] as const).map(n=><button key={n} className={count===n?"selected":""} onClick={()=>newGame(n)}>{n}</button>)}</div>
   </aside>
  </div>
  {help&&<div className="ludo-help"><button onClick={()=>setHelp(false)}>×</button><b>كيف تلعب؟</b><p>ارمِ النرد ثم اختر قطعة مضيئة. تحتاج إلى ستة للخروج من البيت، والعدد الدقيق للوصول إلى النهاية. أسر قطعة الخصم يمنحك رمية إضافية.</p></div>}
  {winner!==null&&<div className="ludo-win-overlay"><div><span>🏆</span><small>بطل الجولة</small><h2>{NAMES[winner]}</h2><p>وصلت جميع القطع إلى خط النهاية!</p><button onClick={()=>newGame()}>جولة جديدة</button></div></div>}
 </section>;
}
