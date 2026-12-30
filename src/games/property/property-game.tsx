import { useEffect, useMemo, useState } from "react";
import { playSound } from "../../lib/game-audio";
import { useResultSound } from "../../hooks/use-game-sound";
import type { Mode } from "../types";
import { BOARD, INITIAL_STATE, auctionBid, buy, closeAuction, develop, endTurn, mortgage, ownsGroup, passAuction, roll, startAuction, unmortgage, type GameState, type Owner } from "./engine";
import "./styles.css";

const money=(n:number)=>new Intl.NumberFormat("ar").format(n);
const cellPosition=(i:number):{gridRow:number;gridColumn:number}=>{
 if(i<=10)return {gridRow:11,gridColumn:11-i};
 if(i<=20)return {gridRow:21-i,gridColumn:1};
 if(i<=30)return {gridRow:1,gridColumn:i-19};
 return {gridRow:i-29,gridColumn:11};
};
export function PropertyGame({mode}:{mode:Mode}){
 const [game,setGame]=useState<GameState>(()=>INITIAL_STATE());
 const [selected,setSelected]=useState(0);
 const [thinking,setThinking]=useState(false);
 const ai=mode==="computer"&&game.turn===1;
 const current=game.positions[game.turn],tile=BOARD[current]!,holding=game.holdings[current];
 const values=useMemo(()=>[0,1].map((p)=>game.cash[p as Owner]+Object.entries(game.holdings).filter(([,h])=>h.owner===p).reduce((sum,[id,h])=>sum+(BOARD[Number(id)]?.price??0)+h.houses*80,0)),[game.cash,game.holdings]);
 const over=game.winner!==null||game.round>35;
 const winner:Owner=game.winner??(values[0]!>=values[1]!?0:1);
 useResultSound(over,mode==="computer"&&winner===1);
 const act=(fn:(s:GameState)=>GameState)=>setGame(s=>fn(s));
 const doRoll=()=>{playSound("dice");act(roll);};
 const doBuy=()=>{playSound("buy");act(buy);};
 const doEnd=()=>act(endTurn);
 useEffect(()=>{
  if(!ai||over)return;
  let endTimer:ReturnType<typeof setTimeout>|undefined;
  const timer=setTimeout(()=>{
   if(game.auction!==null){
    if(game.auctionLeader!==1&&game.cash[1]>game.auctionBid+40&&Math.random()>.25)act(s=>auctionBid(s,s.auctionBid+20));
    else act(passAuction);
    return;
   }
   if(!game.rolled){doRoll();return;}
   const h=game.holdings[current],t=BOARD[current]!;
   if(!h&&(t.kind==="property"||t.kind==="rail"||t.kind==="utility")&&game.cash[1]>=(t.price??999)&&Math.random()>.12)doBuy();
   else if(h?.owner===1&&ownsGroup(current,1,game.holdings)&&h.houses<4&&game.cash[1]>300)act(s=>develop(s,current));
   setThinking(true);
   endTimer=setTimeout(()=>{setThinking(false);doEnd();},750);
  },850);
  return ()=>{clearTimeout(timer);if(endTimer!==undefined)clearTimeout(endTimer);};
 },[ai,over,game.rolled,game.turn,game.positions,game.cash,game.holdings,game.auction,game.auctionBid,game.auctionLeader,current]);
 const openTile=BOARD[selected]!,selectedHolding=game.holdings[selected];
 const reset=()=>{setThinking(false);setGame(INITIAL_STATE());};
 const mayBuy=game.rolled&&!over&&tile.price!==undefined&&tile.price>0&&!holding&&game.cash[game.turn]>=tile.price;
 return <section className="property-game dream-city-v2" aria-label="مدينة الأحلام">
  <header className="dream-head"><div><span className="dream-eyebrow">لعبة العقارات والاستثمار</span><h2>مدينة الأحلام</h2><p>ابنِ أحياءك، استثمر بذكاء، وامتلك المدينة.</p></div></header>
  <div className="dream-players">{([0,1] as Owner[]).map(p=><article key={p} className={game.turn===p&&!over?"dream-player active":"dream-player"}><div className="dream-player-top"><span className={`dream-avatar avatar-${p}`}>{p===0?"♟":"♜"}</span><div><b>{p===0?"أنت":mode==="computer"?"المنافس الذكي":"اللاعب الثاني"}</b><small>{game.turn===p&&!over?"الدور الحالي":"بانتظار الدور"}</small></div><strong>{money(game.cash[p])} <small>🪙</small></strong></div><div className="dream-wealth"><span>إجمالي الثروة</span><b>{money(values[p]!)}</b></div></article>)}</div>
  <div className="dream-board-wrap"><div className="dream-board">
   {BOARD.map((t,i)=>{const h=game.holdings[i],pos=cellPosition(i),players=game.positions.map((v,p)=>v===i?p:-1).filter(p=>p>=0);return <button key={i} className={`dream-tile kind-${t.kind} ${selected===i?"selected":""} ${h?"owned owner-"+h.owner:""}`} style={{...pos,"--tile-color":t.color} as React.CSSProperties} onClick={()=>setSelected(i)}><span className="dream-tile-band"/><span className="dream-tile-name">{t.name}</span>{t.price?<b className="dream-tile-price">{money(t.price)}</b>:<span className="dream-tile-symbol">{t.kind==="chance"?"✦":t.kind==="chest"?"▣":t.kind==="tax"?"٪":t.kind==="rail"?"🚉":t.kind==="utility"?"⚡":t.kind==="start"?"⌂":t.kind==="jail"?"▦":t.kind==="parking"?"P":"!"}</span>}{h&&<span className="dream-houses">{h.mortgaged?"مرهون":h.houses?"⌂".repeat(h.houses):"●"}</span>}{players.length>0&&<span className="dream-pawns">{players.map(p=><i key={p} className={`pawn pawn-${p}`}>{p===0?"♟":"♜"}</i>)}</span>}</button>})}
   <div className="dream-center"><span className="dream-center-mark">✦</span><small>حركتك القادمة</small><h3>مدينة الأحلام</h3><p>كل عقار فرصة.. وكل قرار يصنع إمبراطوريتك.</p><div className="dream-turn">{over?"انتهت المباراة":ai?(thinking?"المنافس ينفّذ قراره...":"المنافس يفكر..."):`الدور لك · الجولة ${game.round}`}</div><div className="dream-dice">{game.dice.map((d,i)=><b key={i}>{["","⚀","⚁","⚂","⚃","⚄","⚅"][d]??"⚀"}</b>)}</div><button className="dream-roll" disabled={game.rolled||ai||over||game.auction!==null} onClick={doRoll}>ارمِ النرد</button><span className="dream-round">الجولة {Math.min(game.round,35)} من ٣٥</span></div>
  </div></div>
  <div className="dream-info-grid"><article className="dream-inspect"><span className="dream-section-label">تفاصيل الخانة</span><h3>{openTile.name}</h3><p>{openTile.price? `سعر الشراء ${money(openTile.price)} 🪙 · الإيجار الأساسي ${money(openTile.rent??0)} 🪙`:openTile.kind==="chance"||openTile.kind==="chest"?"اسحب بطاقة مفاجأة عند الوقوف هنا.":"موقع خاص يؤثر على مجريات رحلتك."}</p>{selectedHolding&&<><small>المالك: {selectedHolding.owner===0?"أنت":mode==="computer"?"المنافس الذكي":"اللاعب الثاني"} · التطوير: {selectedHolding.houses}/4 · {selectedHolding.mortgaged?"مرهون":"غير مرهون"}</small>{selectedHolding.owner===game.turn&&!ai&&<div className="dream-actions">{selectedHolding.mortgaged?<button onClick={()=>act(s=>unmortgage(s,selected))}>فك الرهن · {money(Math.ceil((openTile.price??0)*.55))}</button>:<button disabled={selectedHolding.houses>0} onClick={()=>act(s=>mortgage(s,selected))}>رهن العقار · {money(Math.floor((openTile.price??0)/2))}</button>}</div>}</>}</article>
   <article className="dream-turn-panel"><span className="dream-section-label">إجراء الدور</span><h3>{game.rolled?tile.name:"بانتظار رمية النرد"}</h3><p>{game.message}</p><div className="dream-actions">{mayBuy&&<button onClick={doBuy}>شراء · {money(tile.price??0)}</button>}{game.rolled&&!over&&holding?.owner===game.turn&&holding.houses<4&&<button onClick={()=>act(s=>develop(s,current))} disabled={!ownsGroup(current,game.turn,game.holdings)||game.cash[game.turn]<80}>تطوير · ٨٠</button>}{game.rolled&&!over&&tile.price&&!holding&&<button className="secondary" onClick={()=>act(s=>startAuction(s,current))}>طرح للمزاد</button>}{game.rolled&&!over&&!ai&&<button className="secondary" onClick={doEnd}>إنهاء الدور ←</button>}{over&&<button onClick={reset}>جولة جديدة</button>}</div></article>
  </div>
  <div className="dream-portfolio"><div><span className="dream-section-label">محفظة العقارات</span><b>{Object.keys(game.holdings).length} عقار مملوك</b></div><div className="dream-holding-list">{Object.entries(game.holdings).map(([id,h])=><button key={id} onClick={()=>setSelected(Number(id))} className={`holding-chip owner-${h.owner}`}>{BOARD[Number(id)]?.name??"عقار"}<small>{h.mortgaged?"مرهون":h.houses? "⌂".repeat(h.houses):"●"}</small></button>)}</div></div>
  {game.auction!==null&&<div className="dream-auction"><b>مزاد: {BOARD[game.auction]?.name??"عقار"}</b><span>أعلى عرض: {money(game.auctionBid)} · {game.auctionLeader===null?"لا يوجد مزايد":game.auctionLeader===0?"أنت":"المنافس"}</span><div>{!ai&&<><button disabled={game.cash[game.turn]<=game.auctionBid} onClick={()=>act(s=>auctionBid(s,s.auctionBid+20))}>زايد +٢٠</button><button className="secondary" onClick={()=>act(passAuction)}>تمرير الدور</button></>}<button className="secondary" onClick={()=>act(closeAuction)}>إنهاء المزاد</button></div></div>}
  {over&&<div className="dream-result">🏆 الفائز: {winner===0?"أنت":mode==="computer"?"المنافس الذكي":"اللاعب الثاني"} · الثروة {money(values[winner]!)} 🪙</div>}
  <details className="dream-rules"><summary>قواعد مدينة الأحلام</summary><p>ابدأ برصيد ١٥٠٠. المرور بخانة الانطلاقة يمنحك ٢٠٠. اشترِ العقارات والمحطات والشركات، واجمع المجموعة اللونية لفتح التطوير. الإيجار يتضاعف مع كل مستوى تطوير. بطاقات الفرصة وصندوق المدينة قد تمنحك مكاسب أو تفرض رسوماً. تنتهي المباراة بعد ٣٥ جولة أو عند الإفلاس.</p></details>
 </section>;
}
