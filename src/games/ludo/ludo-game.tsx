import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { playSound } from "../../lib/game-audio";
import { useResultSound } from "../../hooks/use-game-sound";
import {
  chooseLudoAiMove, ludoAdvance, ludoApplyMove, ludoCanMove, ludoHasWon,
  ludoThreeSixes, LUDO_FINISH, LUDO_SAFE_SQUARES,
} from "./rules";
import type { Mode } from "../types";

type Point = { r: number; c: number };
const TRACK: Point[] = [
  {r:6,c:1},{r:6,c:2},{r:6,c:3},{r:6,c:4},{r:6,c:5},
  {r:5,c:6},{r:4,c:6},{r:3,c:6},{r:2,c:6},{r:1,c:6},{r:0,c:6},
  {r:0,c:7},{r:0,c:8},{r:1,c:8},{r:2,c:8},{r:3,c:8},{r:4,c:8},{r:5,c:8},
  {r:6,c:9},{r:6,c:10},{r:6,c:11},{r:6,c:12},{r:6,c:13},{r:6,c:14},
  {r:7,c:14},{r:8,c:14},{r:8,c:13},{r:8,c:12},{r:8,c:11},{r:8,c:10},{r:8,c:9},
  {r:9,c:8},{r:10,c:8},{r:11,c:8},{r:12,c:8},{r:13,c:8},{r:14,c:8},
  {r:14,c:7},{r:14,c:6},{r:13,c:6},{r:12,c:6},{r:11,c:6},{r:10,c:6},{r:9,c:6},
  {r:8,c:5},{r:8,c:4},{r:8,c:3},{r:8,c:2},{r:8,c:1},{r:8,c:0},
  {r:7,c:0},{r:6,c:0},
];
const LANES: Point[][] = [
  Array.from({length:5},(_,i)=>({r:7,c:1+i})),
  Array.from({length:5},(_,i)=>({r:1+i,c:7})),
  Array.from({length:5},(_,i)=>({r:7,c:13-i})),
  Array.from({length:5},(_,i)=>({r:13-i,c:7})),
];
const COLORS = ["purple","orange","mint","sky"] as const;
const NAMES = ["البنفسجي","البرتقالي","الأخضر","الأزرق"];
const STARTS = [0,13,26,39];
const HOME_SLOTS: Point[][] = [
  [{r:1,c:1},{r:1,c:4},{r:4,c:1},{r:4,c:4}],
  [{r:1,c:10},{r:1,c:13},{r:4,c:10},{r:4,c:13}],
  [{r:10,c:10},{r:10,c:13},{r:13,c:10},{r:13,c:13}],
  [{r:10,c:1},{r:10,c:4},{r:13,c:1},{r:13,c:4}],
];
const DICE = ["","⚀","⚁","⚂","⚃","⚄","⚅"];
const pointFor = (player:number, progress:number):Point => progress < 52 ? TRACK[(STARTS[player]!+progress)%52]! : LANES[player]![progress-52] ?? {r:7,c:7};

export function LudoGame({ mode }: { mode: Mode }) {
  const [playerCount,setPlayerCount] = useState<2|3|4>(2);
  const [tokens,setTokens] = useState<number[][]>(Array.from({length:2},()=>[-1,-1,-1,-1]));
  const [turn,setTurn] = useState(0), [dice,setDice] = useState(0), [rolled,setRolled] = useState(false);
  const [sixStreak,setSixStreak] = useState(0), [message,setMessage] = useState("ارمِ ٦ لإخراج قطعة من البيت، ثم أكمل المسار حتى خط النهاية.");
  const [rolling,setRolling] = useState(false), [animating,setAnimating] = useState(false), [rankings,setRankings] = useState<number[]>([]);
  const [hovered,setHovered] = useState<number|null>(null), [returnedTokens,setReturnedTokens] = useState<string[]>([]);
  const isComputer = useCallback((p:number) => mode === "computer" && p !== 0,[mode]);
  const winner = tokens.findIndex((row)=>ludoHasWon(row));
  useResultSound(winner >= 0, mode === "computer" && winner !== 0);
  const movable = useMemo(()=> (tokens[turn]??[]).map((p,i)=>ludoCanMove(p,dice)?i:-1).filter(i=>i>=0),[tokens,turn,dice]);

  function newGame(count:2|3|4=playerCount) {
    setPlayerCount(count); setTokens(Array.from({length:count},()=>[-1,-1,-1,-1]));
    setTurn(0); setDice(0); setRolled(false); setSixStreak(0); setRolling(false); setAnimating(false); setRankings([]); setHovered(null); setReturnedTokens([]);
    setMessage("بدأت اللعبة! اللاعب البنفسجي يبدأ. ارمِ النرد."); playSound("start");
  }
  const passTurn = useCallback((text:string) => {
    setMessage(text); setRolled(false); setDice(0); setSixStreak(0); setTurn(t=>(t+1)%playerCount);
  },[playerCount]);
  function roll(force = false) {
    if((rolled&&!force)||rolling||winner>=0||animating||isComputer(turn)) return;
    playSound("dice"); setRolling(true);
    const result=1+Math.floor(Math.random()*6);
    window.setTimeout(()=>{
      setDice(result); setRolling(false);
      if(ludoThreeSixes(sixStreak,result)) { passTurn("ثلاث ستات متتالية! يُلغى الدور وينتقل اللعب إلى المنافس."); return; }
      setSixStreak(result===6?sixStreak+1:0); setRolled(true);
      const can=(tokens[turn]??[]).some(p=>ludoCanMove(p,result));
      if(!can) {
        if(result===6) setMessage("لا توجد حركة متاحة، لكن حصلت على ٦! ارمِ النرد مرة أخرى.");
        else passTurn("لا توجد حركة قانونية؛ انتقل الدور تلقائياً.");
      } else setMessage(result===6?"٦! يمكنك إخراج قطعة أو تحريك قطعة أخرى، وتحصل على دور إضافي.":"اختر إحدى القطع المضيئة لتحريكها.");
    },520);
  }
  function move(index:number) {
    if(!rolled||!movable.includes(index)||isComputer(turn)||animating) return;
    const before=tokens[turn]![index]!;
    const result=ludoApplyMove(tokens,turn,index,dice);
    setAnimating(true); playSound("move");
    // Step animation is deliberately short and local; the final rules state is committed after it.
    const steps=before===-1?1:Math.max(1,Math.min(dice,6));
    let step=0;
    const animateStep=()=>{
      step++;
      if(step<steps) {
        setTokens(old=>old.map((row,p)=>row.map((value,i)=>p===turn&&i===index?before+step:value)));
        window.setTimeout(animateStep,95);
        return;
      }
      setTokens(result.tokens); setAnimating(false);
      if(result.captured.length) { setReturnedTokens(result.captured.map(({player,token})=>`${player}-${token}`)); window.setTimeout(()=>setReturnedTokens([]),520); playSound("capture"); setMessage(`ضربة موفقة! أعدت ${result.captured.length} من قطع الخصم إلى البيت، وحصلت على دور إضافي.`); }
      else if(result.finished) { playSound("finish"); setMessage("وصلت قطعة إلى منطقة النهاية! أحسنت."); }
      else if(before===-1) setMessage("خرجت قطعة من البيت! وبما أنك أخرجتها برمية ٦، لك دور إضافي.");
      else if(result.safe) setMessage("وصلت إلى مربع آمن ⭐؛ لا يمكن أسر قطعتك هنا.");
      else setMessage("تحركت القطعة بنجاح.");
      if(result.won) { setRankings(r=>[...r,turn]); setMessage(`🏆 فاز ${NAMES[turn]}! اكتملت القطع الأربع.`); setRolled(false); return; }
      setRolled(false); setDice(0);
      if(dice===6||result.captured.length) setMessage(m=>`${m} الدور لك مجدداً، ارمِ النرد.`);
      else { setSixStreak(0); setTurn(t=>(t+1)%playerCount); }
    };
    window.setTimeout(animateStep,95);
  }
  useEffect(()=>{
    if(!isComputer(turn)||winner>=0||rolling||animating) return;
    const timer=window.setTimeout(()=>{
      if(!rolled) { playSound("dice"); const d=1+Math.floor(Math.random()*6); setDice(d); if(ludoThreeSixes(sixStreak,d)){passTurn("ثلاث ستات متتالية للكمبيوتر؛ انتقل الدور إليك.");return;} setSixStreak(d===6?sixStreak+1:0); setRolled(true); const legal=(tokens[turn]??[]).map((p,i)=>ludoCanMove(p,d)?i:-1).filter(i=>i>=0); if(!legal.length&&d!==6) passTurn("لم يجد الكمبيوتر حركة قانونية؛ دورك الآن."); else if(!legal.length) setMessage("الكمبيوتر حصل على ٦ ولا توجد حركة؛ يعيد الرمية."); else setMessage("الكمبيوتر يفكر في أفضل حركة…"); }
      else { const legal=(tokens[turn]??[]).map((p,i)=>ludoCanMove(p,dice)?i:-1).filter(i=>i>=0); if(!legal.length&&dice===6){setRolled(false);setDice(0);setMessage("حصل الكمبيوتر على ٦ بلا حركة؛ يعيد الرمية.");return;} const best=chooseLudoAiMove(tokens,turn,dice,legal); if(best!==undefined){ const result=ludoApplyMove(tokens,turn,best,dice); setTokens(result.tokens); setRolled(false); setDice(0); if(result.captured.length){setReturnedTokens(result.captured.map(({player,token})=>`${player}-${token}`));window.setTimeout(()=>setReturnedTokens([]),520);playSound("capture");setMessage("الكمبيوتر أسر قطعة! يحصل على دور إضافي.");}else if(result.finished){playSound("finish");setMessage("أوصل الكمبيوتر قطعة إلى النهاية!");}else setMessage("حرّك الكمبيوتر قطعته."); if(result.won){setMessage(`🏆 فاز ${NAMES[turn]}!`);return;} if(dice===6||result.captured.length){setMessage("الكمبيوتر يلعب مرة أخرى.");}else{setSixStreak(0);setTurn(t=>(t+1)%playerCount);setMessage("انتهى دور الكمبيوتر. دورك الآن.");} playSound("move");}else passTurn("لا توجد حركة للكمبيوتر؛ دورك الآن."); }
    },750);
    return ()=>window.clearTimeout(timer);
  },[turn,rolled,dice,tokens,playerCount,mode,winner,rolling,animating,sixStreak,isComputer,passTurn]);

  const cellMap=new Map<string,{kind:string;index:number}>();
  TRACK.forEach((p,i)=>cellMap.set(`${p.r},${p.c}`,{kind:LUDO_SAFE_SQUARES.includes(i as never)?"safe":"track",index:i}));
  LANES.forEach((lane,p)=>lane.forEach((v,i)=>cellMap.set(`${v.r},${v.c}`,{kind:`lane lane-${p}`,index:i})));
  const tokensAt=(r:number,c:number)=>tokens.flatMap((row,p)=>row.flatMap((progress,i)=>{
    if(progress===-1){const h=HOME_SLOTS[p]?.[i];return h?.r===r&&h.c===c?[{p,i,home:true}]:[];}
    if(progress===LUDO_FINISH)return [];
    const q=pointFor(p,progress);return q.r===r&&q.c===c?[{p,i,home:false}]:[];
  }));
  return <section className="ludo-game" dir="rtl">
    <div className="ludo-toolbar"><div><span className="ludo-eyebrow">اللعبة الكلاسيكية</span><h3>لودو · طريقك إلى الفوز</h3></div><button className="ludo-new" onClick={()=>newGame()}>↻ لعبة جديدة</button></div>
    <div className="ludo-setup"><label>عدد اللاعبين <select value={playerCount} onChange={e=>newGame(Number(e.target.value) as 2|3|4)}><option value={2}>لاعبان</option><option value={3}>٣ لاعبين</option><option value={4}>٤ لاعبين</option></select></label><span>{mode==="computer"?"أنت البنفسجي · البقية حاسوب":"لعب محلي · تناوبوا على الجهاز"}</span></div>
    <div className="ludo-players">{Array.from({length:playerCount},(_,p)=><div key={p} className={`ludo-player ${turn===p?"is-active":""} player-${COLORS[p]}`}><i/><div><b>{p===0?"أنت":mode==="computer"?`الكمبيوتر ${p}`:`اللاعب ${p+1}`}</b><small>{tokens[p]?.filter(v=>v===LUDO_FINISH).length??0} من ٤ في النهاية</small></div><strong>{(tokens[p]??[]).filter(v=>v!==LUDO_FINISH).length} متبقية</strong></div>)}</div>
    <div className="ludo-turn-panel"><div className="ludo-turn-copy"><small>الدور الحالي · {NAMES[turn]}</small><p role="status">{message}</p></div><button className="ludo-roll" disabled={(rolled&&!(dice===6&&movable.length===0))||rolling||winner>=0||isComputer(turn)||animating} onClick={()=>{if(rolled&&dice===6&&movable.length===0){setRolled(false);setDice(0);window.setTimeout(()=>roll(true),0);}else roll();}}>{rolling?"جارٍ الرمي…":rolled&&dice===6&&movable.length===0?"🎲 أعد رمي النرد":"🎲 ارمِ النرد"}</button></div>
    <div className="ludo-board-frame"><div className="ludo-board-classic" aria-label="لوحة لودو كلاسيكية ١٥ في ١٥" dir="ltr">
      <div className="ludo-base base-purple"><div className="ludo-base-title">ب</div>{HOME_SLOTS[0]!.map((_,i)=><span key={i}/>)}</div>
      <div className="ludo-base base-orange"><div className="ludo-base-title">ت</div>{HOME_SLOTS[1]!.map((_,i)=><span key={i}/>)}</div>
      <div className="ludo-base base-mint"><div className="ludo-base-title">خ</div>{HOME_SLOTS[2]!.map((_,i)=><span key={i}/>)}</div>
      <div className="ludo-base base-sky"><div className="ludo-base-title">ز</div>{HOME_SLOTS[3]!.map((_,i)=><span key={i}/>)}</div>
      {Array.from({length:15},(_,r)=>Array.from({length:15},(_,c)=>{const item=cellMap.get(`${r},${c}`);const base=(r<6&&c<6)?"purple":(r<6&&c>8)?"orange":(r>8&&c>8)?"mint":(r>8&&c<6)?"sky":"";const occupants=tokensAt(r,c);const movableHere=occupants.some(t=>t.p===turn&&movable.includes(t.i));return <div key={`${r}-${c}`} className={`ludo-cell ${base?`base-cell-${base}`:""} ${item?.kind??""} ${item?.index===0?"start-square start-purple":item?.index===13?"start-square start-orange":item?.index===26?"start-square start-mint":item?.index===39?"start-square start-sky":""} ${movableHere?"can-move":""}`} style={{gridRow:r+1,gridColumn:c+1}}>{item?.kind==="safe"?<span className="safe-star">★</span>:null}{occupants.map((t,k)=><button key={`${t.p}-${t.i}`} className={`ludo-piece piece-${COLORS[t.p]} ${movableHere&&t.p===turn&&movable.includes(t.i)?"piece-ready":""} ${t.home?"piece-home":""} ${t.home&&returnedTokens.includes(`${t.p}-${t.i}`)?"piece-return":""}`} style={{"--stack":k} as CSSProperties} aria-label={`قطعة ${NAMES[t.p]} رقم ${t.i+1}`} disabled={!rolled||t.p!==turn||!movable.includes(t.i)||isComputer(turn)||animating} onClick={()=>move(t.i)} onMouseEnter={()=>setHovered(t.p===turn&&movable.includes(t.i)?t.i:null)} onMouseLeave={()=>setHovered(null)}>{t.i+1}</button>)}</div>}))}
      {hovered!==null&&rolled&&movable.includes(hovered)&&(()=>{const target=pointFor(turn,ludoAdvance(tokens[turn]![hovered]!,dice));return <div className="ludo-preview" style={{gridRow:target.r+1,gridColumn:target.c+1}}/>;})()}
      <div className="ludo-center-art"><div className="finish-triangle tri-purple"/><div className="finish-triangle tri-orange"/><div className="finish-triangle tri-mint"/><div className="finish-triangle tri-sky"/><div className="finish-crown">♛</div></div>
      <div className={`ludo-dice ${rolling?"is-rolling":""}`} aria-label={rolling?"النرد يدور":`نتيجة النرد ${dice||"لم يُرمَ بعد"}`}>
        <span>النرد</span>
        <div className="ludo-die-cube" aria-hidden="true">
          <i className="die-face die-front">{DICE[dice||1]}</i>
          <i className="die-face die-back">⚅</i>
          <i className="die-face die-right">⚃</i>
          <i className="die-face die-left">⚁</i>
          <i className="die-face die-top">⚄</i>
          <i className="die-face die-bottom">⚂</i>
        </div>
      </div>
    </div></div>
    {rankings.length>0&&<p className="ludo-ranking">🏅 الترتيب: {rankings.map(p=>NAMES[p]).join(" ← ")}</p>}
    <p className="rules-note ludo-rules">تحتاج إلى ٦ لإخراج القطعة من البيت، والنجوم ومربعات الانطلاق آمنة من الأسر.<br/>أكمل دورة اللوحة ثم ادخل عمودك الملوّن؛ يجب الوصول إلى النهاية بالعدد الدقيق.</p>
  </section>;
}
