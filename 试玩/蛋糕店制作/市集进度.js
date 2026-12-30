'use strict';
// 进度只记数字、选择和确认过的动作。订单文案和正确结果由地点、轮次和当前客人重建。
const Journey=(()=>{
  const F=Fair, num=F.inRange, same=F.same;
  const desk=(s)=>{
    const t=F.current(s);
    const first=t.hands&&s.fair.kind==='road';
    const old=s.fair.marks[s.fair.at]?.log;
    const previous=t.blue?(old?.find(x=>x.kind==='flavor')?.portion??s.fair.oldPortion):null;
    let screen=first?'mat':({gift:'gift',return:'claim',flavor:'divide',share:'divide',move:'divide',
      ready:'cash',pickup:t.parts?.[1]?'pick':'math',pack:'mat'})[t.k]||'math';
    return {screen,hand:!!first,entry:'',step:0,path:0,left:previous??t.a??0,flag:0,gift:-1,tag:'',leftovers:[],
      hint:0,opened:0,tens:0,ones:0,moved:[0,0],undo:[],used:false,joined:false,carry:0}
  };
  const snap=w=>[w.left,w.opened,w.tens,w.ones,...w.moved];
  function rewind(w,p){
    [w.left,w.opened,w.tens,w.ones,...w.moved]=p
  }
  const current=(s,w)=>F.selectGift(F.current(s),w.gift);
  function record(s,w,till){
    const q=current(s,w);
    const received=till?.paid||[];
    return F.receipt(q,{...w,received:till?.reverse?received.slice().reverse():received})
  }
  const bundle=t=>!!t.flags||t.other!==undefined&&t.k==='math'&&t.op==='＋'&&!t.compare;
  function correctOnTray(t,w){
    if(t.k==='pickup'&&t.parts[1])return F.sum(w.moved)===t.b&&w.moved.every((v,i)=>v<=t.parts[i]);
    if(t.k==='flavor')return num(w.left,t.blue?4:t.atLeast||8,t.blue?6:10);
    if(t.k==='share'||t.k==='move')return w.left===t.n;
    if(t.k==='pack')return w.tens===t.a&&w.ones===t.b;
    if(bundle(t))return 10*w.tens+w.ones===t.n;
    if(t.unitBox)return 10*w.tens===t.b&&w.ones===0;
    return 10*w.tens+w.ones===t.b
  }
  function till(){
    return {paid:[],coins:[],ask:false,entry:'',hint:0,count:false}
  }
  function mainPay(s,q){
    return [F.numbers(q.total,ShopPlan.storyMoney(s,q.total),q.withGuest===5?5:ShopPlan.today(s).list[s.slot][0])]
  }
  const validDigits=s=>typeof s==='string'&&/^(?:|0|[1-9][0-9]{0,2})$/.test(s);
  function tillOK(rows,c,done){
    if(c?.reverse!==undefined&&(typeof c.reverse!=='boolean'||rows.length!==2||rows.some(p=>p.auto)))return false;
    if(c?.reverse)rows=rows.slice().reverse();
    if(!c||!Array.isArray(c.paid)||c.paid.length>rows.length||
       !c.paid.every((r,i)=>F.paid(rows[i],r)&&Object.keys(r).every(k=>k==='back'))||
       !Array.isArray(c.coins)||c.coins.length>32||!c.coins.every(x=>[1,2,5,10,20,50].includes(x))||
       typeof c.ask!=='boolean'||typeof c.count!=='boolean'||!num(c.hint,0,3)||!validDigits(c.entry))return false;
    if(done)return c.paid.length===rows.length&&!c.coins.length&&!c.entry;
    return c.paid.length<rows.length&&F.sum(c.coins)<=F.sum(rows[c.paid.length].bills)
  }
  const validLog=(rows,log,n,offset=0)=>Array.isArray(log)&&log.length===n&&log.every((x,i)=>F.ledger(rows[i+offset],x));
  function validate(s,d,inside){
    try{
      const f=s.fair;
      if(!F.is(s)||!d||d.market!==1||!num(s.slot,0,3)||!num(f.at,0,15)||!num(f.past,0,1e8)||
         !num(f.run,0,1e7)||!['road','free','replay','single'].includes(f.kind)||
         inside!==['replay','single'].includes(f.kind)||!Array.isArray(f.runs)||f.runs.length!==16||!f.runs.every(v=>num(v,0,1e7))||
         !Array.isArray(f.replays)||f.replays.length!==16||!f.replays.every(v=>num(v,0,1e7))||
         !Array.isArray(f.marks)||f.marks.length>16)return false;
      if(f.oldPortion!==undefined&&(!inside||f.at!==2||!num(f.oldPortion,8,10)))return false;
      if(!Array.isArray(f.legacy)||f.legacy.length>8||!f.legacy.every((h,i)=>num(h.day,8,f.past+7)&&
         (!i||f.legacy[i-1].day<h.day)&&num(h.star,0,8)&&num(h.count,1,120)&&num(h.cash,0,120)))return false;
      if(f.kind==='road'&&(f.run!==0||f.marks.length!==f.at+Number(s.stage==='closing')))return false;
      if(f.kind==='free'&&(f.marks.length!==16||f.run===0||f.runs[f.at]!==f.run))return false;
      if(f.kind==='replay'&&!f.run||f.kind==='single'&&f.run)return false;
      if(!inside&&(!ShopPlan.completed(s)||s.day!==8+f.past+(f.kind==='free'?15+F.sum(f.runs):f.at)))return false;
      if(inside&&(f.marks.length||f.past||f.legacy.length||s.day!==8+f.at))return false;
      if(f.kind==='road'&&f.runs.some(Boolean))return false;
      if(!f.marks.every((m,i)=>num(m.star,0,8)&&validLog(F.goods(i),m.log,4)))return false;
      const {w,talk,money}=d,base=F.current(s),q=current(s,w);
      if(!num(talk,-1,base.lines.length-1)||!num(w.gift,-1,1)||base.k!=='gift'&&w.gift!==-1||
         !num(w.hint,0,3)||!num(w.path,0,2)||!num(w.step,0,2)||w.step>0&&q.k!=='chain'||!validDigits(w.entry)||
         !num(w.flag,0,1)||typeof w.joined!=='boolean'||![0,2,5].includes(w.carry)||
         (w.carry!==0&&q.hands!=='carry')||typeof w.hand!=='boolean'||typeof w.used!=='boolean'||
         w.hand&&(!q.hands||w.screen!=='mat'||f.kind!=='road')||
         !Array.isArray(w.undo)||w.undo.length>40||!Array.isArray(w.moved)||w.moved.length!==2||
         ![...w.undo,snap(w)].every(p=>Array.isArray(p)&&p.length===6&&p.every(x=>num(x,0,100))&&p[1]<=10&&p[2]<=10)||
         !Array.isArray(w.leftovers)||w.leftovers.length>2||w.leftovers.some(x=>!num(x,0,100))||
         w.tag!==''&&!F.stickers.includes(w.tag))return false;
      const end=w.screen==='sold',single=f.kind==='single';
      if(single&&q.k==='return')return false;
      if(w.hand&&s.slot!==0||w.carry&&!end||w.joined&&!bundle(q))return false;
      if(q.hands&&f.kind==='road'&&!end&&!w.hand&&(q.hands!=='borrow'||!w.used))return false;
      if(w.screen==='pick'&&!q.parts?.[1]||w.screen==='math'&&q.k==='flavor'||w.screen==='mat'&&q.parts?.[1])return false;
      if(w.entry&&w.screen!=='math'||w.tag&&(!end||q.k!=='pickup')||w.leftovers.length&&
         !(q.k==='pickup'&&(end||w.screen==='tag')))return false;
      if(![...w.undo,snap(w)].every(([left,opened,tens,ones,a,b])=>{
        if(ones>10||opened&&q.op!=='−')return false;
        if(q.op==='−'&&(opened+tens>Math.floor(q.a/10)||ones>q.a%10+10*opened))return false;
        if(q.k==='pickup')return a<=q.parts[0]&&b<=q.parts[1]&&a+b<=q.b;
        if(a||b)return false;
        if(q.k==='flavor')return num(left,4,10);
        return !['share','move'].includes(q.k)||left<=q.a+q.b
      }))return false;
      if(!['math','gift','divide','mat','pick','claim','tag','cash','sold'].includes(w.screen)||
         ((w.screen==='gift')!==(q.k==='gift'))||end&&talk!==-1||
         (w.screen==='claim'&&q.k!=='return')||(w.screen==='tag'||w.screen==='pick')&&q.k!=='pickup'||
         w.screen==='divide'&&!['move','share','flavor'].includes(q.k)||
         w.screen==='math'&&q.n===null||w.screen==='mat'&&!['math','pack','pickup'].includes(q.k))return false;
      if(w.screen==='tag'&&(w.leftovers.length!==2||F.sum(w.leftovers)!==q.n||w.leftovers.some((n,i)=>n>q.parts[i])))return false;
      if(w.screen==='cash'||end){
        if(!tillOK(q.pay,money,end)||!end&&q.pay[money.paid.length]?.auto)return false
      }else if(money!==null)return false;
      if(!validLog(F.goods(f.at,f.run),s.log,(single?0:s.slot)+Number(end),single?s.slot:0))return false;
      if(end&&!same(record(s,w,money),s.log.at(-1)))return false;
      if(s.stage==='opening'&&(end||(!single&&s.slot>0))||s.stage==='closing'&&(!end||!ShopPlan.last(s)))return false;
      if(s.stage==='closing'&&f.kind==='road'&&!same(s.log,f.marks.at(-1).log))return false;
      if(!inside&&s.stage==='closing'){
        const last=s.history.at(-1),t=ShopPlan.totals(s);
        if(last?.day!==s.day||last.count!==t.count||last.cash!==t.cash)return false
      }
      return true
    }catch{return false}
  }
  return {desk,current,record,bundle,correctOnTray,snap,rewind,till,tillOK,mainPay,validate}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Journey;
