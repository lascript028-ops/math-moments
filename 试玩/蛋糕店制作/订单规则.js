'use strict';
// 一种口味一个十格盒。空白处由玩家填写，不从装盒数量反推出答案。
const Bakery = (() => {
  const LIMIT = 20, BOX = 10;
  const range = n => Array.from({length:n}, (_,i) => i);
  const sum = ns => ns.reduce((a,b) => a+b,0);
  const pick = (list,rng) => list[Math.floor(rng()*list.length)];
  function sample(list,n,rng) {
    const pool = list.slice();
    return range(n).map(() => pool.splice(Math.floor(rng()*pool.length),1)[0]);
  }
  const pairs = [], triples = [], missing = [];
  for(let a=1;a<=BOX;a++) for(let b=1;b<=BOX;b++){
    pairs.push([a,b]);
    if(a+b>10 && a<10 && b<10) missing.push([a,b]);
    for(let c=1;c<=BOX && a+b+c<=LIMIT;c++) triples.push([a,b,c]);
  }
  const baskets=triples.filter(([a,b,c])=>a>=4&&b>=3&&c>=3&&a!==b&&a+b+c>10&&a+b+c<20);
  const menu = {
    add:['照单装盒','算出一共几个，再照单装盒。'],
    missing:['还差几个','知道总数，算出另一种有几个。'],
    open:['自由搭配','两种都要，各装几个由你定。'],
    pickup:['分批取货','先拿一部分，稍后再取完。'],
    compare:['比一比','看谁多、谁少，算出另一盒。'],
    change:['临时改单','算新总数，只改客人说的那盒。']
  };
  const kinds=Object.keys(menu);
  // 两个备选算式的得数都能装进一盒，不能靠容量排除其中一个。
  const compare=pairs.filter(([a,b])=>{
    const d=Math.abs(a-b);
    return d>0 && a-d>=1 && a+d<=BOX
  });
  const changes=[];
  for(const [a,b] of pairs){
    if(Math.min(a,b)<2 || Math.max(a,b)>9)continue;
    for(const delta of [-5,-4,-3,-2,-1,1,2,3,4,5]){
      // 保留两个口味，两个时刻都不超过二十个。
      if(a+delta>=1&&a+delta<=BOX&&Math.max(a+b,a+b+delta)>10)changes.push([a,b,delta])
    }
  }
  function round(rng=Math.random){
    const extras=sample(['missing','open','pickup','compare','change'],5,rng);
    return ['add',...extras.slice(0,2),'add',...extras.slice(2)]
  }
  function make(kind,rng=Math.random) {
    let ns;
    if(kind==='open'){
      return {kind,flavors:sample(range(9),2,rng),given:[null,null],total:9+Math.floor(rng()*8)};
    }
    if(kind==='pickup'){
      const [take,left]=pick(missing,rng);
      const total=take+left;
      // 备货按口味分两盒，客人可任选口味，不限定唯一的取法。
      const stock=pick(pairs.filter(([a,b])=>a+b===total && Math.min(a,b)>=3),rng);
      return {kind,flavors:sample(range(9),2,rng),given:[null,null],total,take,stock:stock.slice()};
    }
    if(kind==='compare'){
      const [a,b]=pick(compare,rng);
      return {kind,flavors:sample(range(9),2,rng),given:[a,null],total:a+b,delta:b-a};
    }
    if(kind==='change'){
      const [a,b,delta]=pick(changes,rng),index=rng()<.5?0:1;
      return {kind,flavors:sample(range(9),2,rng),given:[null,null],
              stock:index?[b,a]:[a,b],delta,index,total:a+b+delta};
    }
    if(kind==='add') ns=pick(rng()<.5?pairs:triples,rng);
    else if(kind==='missing') ns=pick(rng()<.5?missing:baskets,rng);
    else throw new Error('无此订单');
    const total=sum(ns);
    return {kind,flavors:sample(range(9),ns.length,rng),
            given:kind==='missing'?[...ns.slice(0,-1),null]:ns.slice(),total};
  }
  const start = q => q.stock?q.stock.slice():q.fillBox?[q.given[0],0]:q.given.map(()=>0);
  const talkPages=q=>['pickup','collect','compare','change'].includes(q.kind)||q.moreBy?2:1;
  const startsWithBoxes=q=>q.kind==='open'||q.fillBox===true;
  const firstPhase=q=>startsWithBoxes(q)?'pack':q.model&&!q.confirmed?'model':'calc';
  const reference=q=>q.kind==='compare'?q.given[0]:q.stock[q.index];
  // 先记单，数量确认后再核对实物。装盒只读取已经确认的答案。
  function result(q){
    switch(q.kind){
      case 'compare': return q.given[0]+q.delta;
      case 'missing': return q.total-sum(q.given);
      case 'pickup': return q.total-q.take;
      case 'open': return null;
      default: return q.total
    }
  }
  function targets(q,value){
    if(q.kind==='change')return q.stock.map((n,i)=>n+(i===q.index?q.delta:0));
    if(q.kind==='compare'||q.kind==='missing')return q.given.map(n=>n??Number(value));
    return q.given.slice()
  }
  // full 是原式。每条路径指明所选的两个数，以及第一步的得数在第二步中放哪边。
  function expression(q){
    const [a,b,c]=q.given;
    if(q.kind==='change')return [q.stock[0],'+',q.stock[1],q.delta>0?'+':'-',Math.abs(q.delta)];
    if(q.kind==='missing')return b===null?[q.total,'-',a]:[q.total,'-',a,'-',b];
    if(q.kind==='collect'){
      if(q.tag&&q.stock.every(Boolean))return [q.take,'+',q.stock[0],'+',q.stock[1]];
      return [q.take,'+',sum(q.stock)]
    }
    if(q.kind==='pickup')return [q.total,'-',q.take];
    if(q.kind==='compare')return [a,q.delta>0?'+':'-',Math.abs(q.delta)];
    return c==null?[a,'+',b]:[a,'+',b,'+',c]
  }
  function paths(q){
    const full=expression(q);
    if(full.length!==5)return [];
    const [a,x,b,y,c]=full;
    const plans=[];
    const add=(id,first,second)=>{
      const [u,op,v]=first;
      plans.push({id,first,second,value:op==='+'?u+v:u-v})
    };
    add('01',[a,x,b],[null,y,c]);
    if(q.kind==='change'){
      // 混合运算可先改指定口味，再加上没动的另一盒。
      if(q.index===0)add('02',[a,y,c],[null,'+',b]);
      else add('12',[b,y,c],[a,'+',null])
    }else{
      add('02',[a,x,c],[null,x,b]);
      // 总数减去两份时，后两项应先相加。
      add('12',[b,'+',c],[a,x,null])
    }
    return plans
  }
  const resolveStep=(route,value)=>route.second.map(n=>n===null?value:n);
  const format=parts=>parts.map(v=>v==='+'?'＋':v==='-'?'−':v).join(' ');
  // 回头客沿用第一次交付的实际余量。不会重新随机分配口味。
  function reserve(q,ns,tag){
    if(q.kind!=='pickup'||check(q,ns,String(sum(ns))).error)throw Error('取货数量尚未核对');
    return {kind:'collect',flavors:q.flavors.slice(),given:[null,null],stock:ns.slice(),
            take:q.take,total:q.total,...(tag?{tag}:{})};
  }
  const equation = (ns,op,total) => ns.join(' '+op+' ')+' ＝ '+total;
  // 检查独立于画面和按钮状态，不能凭合计正确就放行。
  function check(q,ns,answer,previous=[],sign='') {
    if(ns.length!==q.given.length || ns.some(n=>!Number.isInteger(n)||n<0||n>BOX))return {error:'invalid'};
    const wrong=q.given.findIndex((v,i)=>v!==null && ns[i]!==v);
    if(wrong>=0) return {error:'box',index:wrong};
    if(q.kind==='pickup'){
      if(ns.some((v,i)=>v>q.stock[i]))return {error:'invalid'};
      const taken=q.total-sum(ns);
      if(taken!==q.take)return {error:'basket',more:taken>q.take};
      if(!answer)return {error:'blank'};
      if(String(sum(ns))!==answer)return {error:'math'};
      return {line:equation([q.total,taken],'−',sum(ns)),label:equation([taken,sum(ns)],'＋',q.total)}
    }
    if(q.kind==='collect'){
      if(sum(ns)!==0)return {error:'remain'};
      if(!answer)return {error:'blank'};
      if(String(q.total)!==answer)return {error:'math'};
      return {line:equation([q.take,sum(q.stock)],'＋',q.total),
              label:equation([q.total,q.take],'−',sum(q.stock))}
    }
    if(q.kind==='change'){
      const other=1-q.index;
      if(ns[other]!==q.stock[other])return {error:'keep',index:other};
      if(ns[q.index]!==q.stock[q.index]+q.delta)return {error:'change',index:q.index};
      if(!answer)return {error:'blank'};
      if(answer!==String(q.total))return {error:'math'};
      return {line:q.stock.join(' ＋ ')+(q.delta>0?' ＋ ':' − ')+Math.abs(q.delta)+' ＝ '+q.total,
              label:equation(ns,'＋',q.total)}
    }
    if(q.kind==='open'){
      if(ns.includes(0))return {error:'empty',index:ns.indexOf(0)};
      if(sum(ns)!==q.total)return {error:'sum',more:sum(ns)>q.total};
      if(previous.some(old=>old.every((v,i)=>v===ns[i])))return {error:'again'};
      if(q.more!==undefined){
        const before=previous.at(-1);
        if(!before||ns[q.more]<=before[q.more])return {error:'prefer'};
        if(q.moreBy!==undefined&&ns[q.more]-before[q.more]!==q.moreBy)return {error:'amount'}
      }
    }else{
      if(q.kind==='compare' && sign!==(q.delta>0?'+':'-'))return {error:'sign'};
      if(!/^(0|[1-9][0-9]?)$/.test(answer))return {error:'blank'};
      if(q.kind==='add' && +answer!==q.total)return {error:'math'};
      if(q.kind==='missing'){
        const hole=q.given.indexOf(null);
        if(sum(q.given.filter(v=>v!==null))+Number(answer)!==q.total)return {error:'math'};
        if(ns[hole]!==Number(answer))return {error:'match',index:hole};
      }
      if(q.kind==='compare'){
        if(+answer!==q.given[0]+q.delta)return {error:'math'};
        if(ns[1]!==Number(answer))return {error:'match',index:1};
        return {line:equation([ns[0],Math.abs(q.delta)],q.delta>0?'＋':'−',ns[1]),label:equation(ns,'＋',q.total)}
      }
    }
    return {line:equation(ns,'＋',q.total),label:(ns.length===3?'三':'两')+'盒共 '+q.total+' 个'};
  }
  function related(q,ns){
    const [a,b,c]=ns;
    if(q.kind==='change')return {caption:'换成新单看',line:equation(ns,'＋',q.total)};
    if(q.kind==='collect')return {caption:'第一次取完后',line:equation([q.total,q.take],'−',sum(q.stock))};
    if(q.kind==='compare'&&b<a)return {caption:'把少的补回去',line:equation([b,a-b],'＋',a)};
    if(q.kind==='compare')return {caption:'两种相差几个',line:equation([Math.max(a,b),Math.min(a,b)],'−',Math.abs(q.delta))};
    if(q.kind==='missing'&&c)return {caption:'去掉前两盒',line:equation([q.total,a+b],'−',c)};
    if(c)return {caption:'先合前两盒',line:equation([a+b,c],'＋',q.total)};
    return {caption:'去掉第一盒',line:equation([q.total,a],'−',b)}
  }
  // 换口味只移动两盒之间的分界。点任意一盒的数量，都得到同一份完整的搭配。
  function portion(total,i,n){
    const other=total-n;
    if((i!==0&&i!==1)||![n,other].every(x=>Number.isInteger(x)&&x>=1&&x<=BOX))return null;
    return i?[other,n]:[n,other]
  }
  function choices(q){
    return pairs.filter(ns=>sum(ns)===q.total).map(ns=>ns.slice())
  }
  return {BOX,LIMIT,kinds,menu,make,start,talkPages,startsWithBoxes,firstPhase,reference,sum,choices,portion,result,targets,expression,paths,resolveStep,format,check,round,sample,reserve,related};
})();
if(typeof module!=='undefined' && module.exports)module.exports=Bakery;
