export type Owner = 0 | 1;
export type TileKind = "start" | "property" | "tax" | "chance" | "chest" | "jail" | "parking" | "go-to-jail" | "rail" | "utility";
export type Tile = { id:number; name:string; kind:TileKind; price?:number; group?:number; rent?:number; color:string };
export type Holding = { owner:Owner; houses:number; mortgaged:boolean };
export type GameState = {
  positions:[number,number]; cash:[number,number]; holdings:Record<number,Holding>;
  turn:Owner; round:number; dice:[number,number]; rolled:boolean; jailed:[number,number];
  message:string; winner:Owner|null; auction:number|null; auctionBid:number; auctionLeader:Owner|null;
};
const make=(id:number,name:string,kind:TileKind,price=0,group=-1,color="#718096",rent=0):Tile=>({id,name,kind,price,group,color,rent});
export const BOARD:Tile[]=[
 make(0,"انطلاقة","start",0,-1,"#d5b16f"),
 make(1,"حي الورود","property",60,0,"#9b7653",4),make(2,"صندوق المدينة","chest"),make(3,"شارع النخيل","property",60,0,"#9b7653",4),
 make(4,"ضريبة البلدية","tax"),make(5,"محطة القطار","rail",200,-1,"#8797a5",25),make(6,"حي الياسمين","property",100,1,"#8bc7d5",6),
 make(7,"فرصة","chance"),make(8,"شارع الواحة","property",100,1,"#8bc7d5",6),make(9,"حدائق السلام","property",120,1,"#8bc7d5",8),
 make(10,"استراحة","parking"),make(11,"حي المروج","property",140,2,"#c27b65",10),make(12,"شركة الكهرباء","utility",150,-1,"#d7b574",0),
 make(13,"شارع البحيرة","property",140,2,"#c27b65",10),make(14,"حي المرجان","property",160,2,"#c27b65",12),
 make(15,"محطة الميناء","rail",200,-1,"#8797a5",25),make(16,"فرصة","chance"),make(17,"شارع الجبل","property",180,3,"#d95d68",14),
 make(18,"صندوق المدينة","chest"),make(19,"مرتفعات النور","property",180,3,"#d95d68",14),make(20,"قصر المدينة","property",200,3,"#d95d68",16),
 make(21,"زيارة السجن","jail"),make(22,"حي الأندلس","property",220,4,"#e99a55",18),make(23,"فرصة","chance"),
 make(24,"شارع القمر","property",220,4,"#e99a55",18),make(25,"محطة المطار","rail",200,-1,"#8797a5",25),
 make(26,"شارع النخبة","property",240,4,"#e99a55",20),make(27,"حي الياقوت","property",260,5,"#a68acb",22),
 make(28,"شركة المياه","utility",150,-1,"#d7b574",0),make(29,"أبراج السحاب","property",260,5,"#a68acb",22),
 make(30,"اذهب إلى السجن","go-to-jail"),make(31,"شارع اللؤلؤ","property",280,5,"#a68acb",24),
 make(32,"فرصة","chance"),make(33,"حي الفيحاء","property",300,6,"#75ad83",26),make(34,"حدائق القصر","property",300,6,"#75ad83",26),
 make(35,"محطة العاصمة","rail",200,-1,"#8797a5",25),make(36,"صندوق المدينة","chest"),make(37,"شارع الذهب","property",350,7,"#5a9d9a",35),
 make(38,"ضريبة الرفاهية","tax"),make(39,"المدينة الملكية","property",400,7,"#5a9d9a",50)
];
export const GROUPS=Array.from({length:8},(_,g)=>BOARD.filter(t=>t.group===g).map(t=>t.id));
export const INITIAL_STATE=():GameState=>({positions:[0,0],cash:[1500,1500],holdings:{},turn:0,round:1,dice:[1,1],rolled:false,jailed:[0,0],message:"ابدأ رحلتك وارمِ النرد!",winner:null,auction:null,auctionBid:0,auctionLeader:null});
export const rentFor=(tile:Tile,h:Holding,owned:Record<number,Holding>)=>{
 if(h.mortgaged)return 0;
 if(tile.kind==="rail")return 25*Math.pow(2,Math.max(0,BOARD.filter(t=>t.kind==="rail"&&owned[t.id]?.owner===h.owner&&!owned[t.id]?.mortgaged).length-1));
 const base=tile.rent??0;
 if(tile.kind==="utility")return 0;
 return Math.round(base*Math.pow(2,h.houses));
};
export const ownsGroup=(id:number,owner:Owner,holdings:Record<number,Holding>)=>{
 const tile=BOARD[id]; if(tile.group===undefined||tile.group<0)return false;
 return GROUPS[tile.group].every(i=>holdings[i]?.owner===owner&&!holdings[i]?.mortgaged);
};
export function roll(state:GameState):GameState {
 if(state.rolled||state.winner!==null||state.auction!==null)return state;
 const p=state.turn, d1=1+Math.floor(Math.random()*6),d2=1+Math.floor(Math.random()*6),steps=d1+d2;
 const next={...state,positions:[...state.positions] as [number,number],cash:[...state.cash] as [number,number],dice:[d1,d2] as [number,number],rolled:true};
 if(next.jailed[p]>0){next.jailed[p]--;if(d1!==d2&&next.jailed[p]>0){next.message="لم تحصل على رقمين متطابقين؛ انتهى دورك في السجن.";return finish(next);} next.jailed[p]=0;next.message="خرجت من السجن!";if(d1!==d2)return finish(next);}
 const old=next.positions[p], dest=(old+steps)%40;
 if(old+steps>=40)next.cash[p]+=200;
 next.positions[p]=dest;
 const tile=BOARD[dest]; next.message=`وصلت إلى ${tile.name}.`;
 if(tile.kind==="tax"){const fee=dest===4?100:100;next.cash[p]-=fee;next.message+=` دفعت ضريبة ${fee}.`;}
 if(tile.kind==="go-to-jail"){next.positions[p]=10;next.jailed[p]=2;next.message="تم تحويلك إلى السجن! ستفوت دورين.";}
 if(tile.kind==="chance"||tile.kind==="chest"){
  const cards=tile.kind==="chance"?[{v:150,t:"مكافأة استثمار +١٥٠"},{v:-100,t:"صيانة طارئة −١٠٠"},{v:200,t:"هدية من المدينة +٢٠٠"},{v:-50,t:"رسوم خدمات −٥٠"},{v:0,t:"تقدم فرصة جديدة"}]:[{v:100,t:"توزيعات صندوق المدينة +١٠٠"},{v:-75,t:"مساهمة مجتمعية −٧٥"},{v:50,t:"استرداد رسوم +٥٠"},{v:-120,t:"إصلاحات عامة −١٢٠"}];
  const card=cards[Math.floor(Math.random()*cards.length)];next.cash[p]+=card.v;next.message+=` ${card.t}.`;
 }
 const holding=next.holdings[dest];
 if(holding&&holding.owner!==p&&!holding.mortgaged){
  const t=tile;let due=rentFor(t,holding,next.holdings);
  if(t.kind==="utility")due=steps*(BOARD.filter(x=>x.kind==="utility"&&next.holdings[x.id]?.owner===holding.owner).length===2?10:4);
  due=Math.min(due,next.cash[p]);next.cash[p]-=due;next.cash[holding.owner]+=due;next.message+=` دفعت إيجاراً ${due}.`;
 }
 if(next.cash[p]<0)next.cash[p]=0;
 if(next.cash[p]===0){next.winner=(1-p) as Owner;next.message="أفلست! انتهت المباراة.";}
 else if(d1!==d2)return finish(next);
 return next;
}
function finish(s:GameState):GameState {return {...s,rolled:false,turn:(1-s.turn) as Owner,round:s.turn===1?s.round+1:s.round};}
export function buy(state:GameState):GameState{
 const id=state.positions[state.turn],t=BOARD[id],p=state.turn;
 if(t.kind!=="property"&&t.kind!=="rail"&&t.kind!=="utility")return state;
 if(state.holdings[id]||state.cash[p]<(t.price??0))return {...state,message:"الرصيد غير كافٍ أو العقار مملوك."};
 return {...state,cash:state.cash.map((v,i)=>i===p?v-(t.price??0):v) as [number,number],holdings:{...state.holdings,[id]:{owner:p,houses:0,mortgaged:false}},message:`أصبحت ${t.name} ملكك!`};
}
export function develop(state:GameState,id:number):GameState{
 const h=state.holdings[id],t=BOARD[id],p=state.turn,fee=80;
 if(!h||h.owner!==p||t.group===undefined||t.group<0||!ownsGroup(id,p,state.holdings)||h.houses>=4||state.cash[p]<fee)return {...state,message:"يلزم امتلاك المجموعة كاملة ورصيد كافٍ للتطوير."};
 const next={...state,cash:state.cash.map((v,i)=>i===p?v-fee:v) as [number,number],holdings:{...state.holdings,[id]:{...h,houses:h.houses+1}},message:`تم تطوير ${t.name} إلى المستوى ${h.houses+1}.`};
 return next;
}
export function endTurn(s:GameState):GameState{return s.rolled?{...s,rolled:false,turn:(1-s.turn) as Owner,round:s.turn===1?s.round+1:s.round,message:"انتهى الدور. حان دور المنافس."}:s;}
export function auctionBid(s:GameState,amount:number):GameState{
 if(s.auction===null||amount<=s.auctionBid||amount>s.cash[s.turn])return s;
 return {...s,auctionBid:amount,auctionLeader:s.turn,turn:(1-s.turn) as Owner,message:`المزايدة الحالية ${amount}.`};
}
export function closeAuction(s:GameState):GameState{
 if(s.auction===null)return s;
 const id=s.auction, leader=s.auctionLeader;
 if(leader===null)return {...s,auction:null,auctionBid:0,message:"انتهى المزاد دون شراء."};
 return {...s,cash:s.cash.map((v,i)=>i===leader?v-s.auctionBid:v) as [number,number],holdings:{...s.holdings,[id]:{owner:leader,houses:0,mortgaged:false}},auction:null,auctionBid:0,auctionLeader:null,message:`رسا المزاد على اللاعب ${leader+1}.`};
}
