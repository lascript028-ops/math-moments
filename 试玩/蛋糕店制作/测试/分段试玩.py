"""生成只在当前页面内运行的重点订单试玩，独立于正式进度。"""
from pathlib import Path
import sys
import argparse

source = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(source))
from 打包 import website, publish

style = """
#sampler{width:85cqw;max-width:98vw;max-height:95dvh;border:solid .35cqw #95522c;border-radius:2.73cqw;color:#693b23;background:linear-gradient(145deg,#fffdf1,#fff3cd);padding:1.7cqw 2.5cqw 2.32cqw;box-shadow:0 .45cqw #bb7947;overscroll-behavior:contain}
#sampler::backdrop{background:#30160e99;backdrop-filter:blur(.45cqw)}
#sampler header,#sampler header>div,#shift,#samples button{display:flex;align-items:center}
#sampler header{justify-content:space-between;gap:1.3cqw;margin-bottom:1.44cqw}
#sampler header>div{gap:1.64cqw}
#sampler h1{margin:0;font-size:2.8cqw}
#sampler p{margin:0;color:#976035;font-size:1.53cqw}
#sampler header button{font-size:1.86cqw;color:#286653;background:#fffbee;border:.15cqw solid #96a66d;padding:.81cqw 1.62cqw;border-radius:4cqw;box-shadow:0 .23cqw #96a66d;white-space:nowrap}
#shift{width:100%;border-radius:1.76cqw;padding:.52cqw 2.21cqw .52cqw 1.53cqw;background:linear-gradient(115deg,#dfedce,#f1fbdd 65%,#d0ebc2);border:.21cqw solid #639169;color:#215d4b;box-shadow:inset 0 0 0 .3cqw #ffffebcc,0 .27cqw #619163;gap:2.1cqw;margin-bottom:1.64cqw}
#shift .host{display:block;position:relative;width:8.22cqw}
#shift .sealArt{position:absolute;right:-16%;bottom:3%;width:47%;transform:rotate(12deg);filter:drop-shadow(0 .21cqw 0 #a9794377)}
#shift strong{display:block;font-size:2.65cqw;margin-bottom:.32cqw}
#shift .story{font-size:1.67cqw;text-align:left}
#shift .enter{margin-left:auto;border-radius:4cqw;font-size:2.28cqw;padding:1.05cqw 2.92cqw;background:#257861;color:#fffdea;box-shadow:0 .34cqw #154e40}
#shift .enter:after{content:' ›';color:#ffebac}
#samples{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.07cqw 1.21cqw}
#samples button{gap:.81cqw;text-align:left;font-size:1.91cqw;background:linear-gradient(120deg,#ffedc4,#fff9e8);border:.16cqw solid #d69c58;border-radius:1.52cqw;box-shadow:0 .25cqw #c08b55;padding:.68cqw .88cqw}
#samples button .pic{width:6.95cqw;border-radius:50%;border:.15cqw solid #e8c592;background-color:#fffae5}
#samples button small{display:block;font-size:1.4cqw;color:#995023;margin-bottom:.36cqw}
#samples button[aria-pressed=true]{background:#e2f2d7;border-color:#51906d}
@media(max-aspect-ratio:1/1){
  #sampler{width:94cqw;padding:2.8cqw}
  #sampler header{margin-bottom:2.23cqw}
  #sampler h1{font-size:4cqw}
  #sampler p{font-size:2.16cqw}
  #sampler header button{font-size:2.95cqw;padding:1.3cqw 2.3cqw}
  #shift{gap:2.77cqw;border-radius:2.22cqw;margin-bottom:2.4cqw}
  #shift .host{width:12.05cqw}
  #shift strong{font-size:3.53cqw}
  #shift .story{font-size:2.4cqw}
  #shift .enter{font-size:3.2cqw;padding:1.72cqw 2.52cqw}
  #samples{grid-template-columns:repeat(2,minmax(0,1fr));gap:1.67cqw}
  #samples button{min-height:12.2cqw;font-size:2.89cqw;gap:1.65cqw;padding:.96cqw 1.56cqw}
  #samples button .pic{width:10.3cqw}
  #samples button small{font-size:2.17cqw}
}
@media(max-width:600px) and (orientation:portrait){
  #sampler{width:97cqw;padding:3.52cqw 2.38cqw}
  #sampler h1{font-size:5.36cqw}
  #sampler header>div{display:block}
  #sampler header{margin-bottom:3cqw}
  #sampler header button{min-height:11.2cqw;font-size:3.79cqw}
  #sampler p{font-size:3.29cqw;margin-top:.4cqw}
  #shift{gap:2.53cqw;min-height:19.44cqw;margin-bottom:3.11cqw;border-radius:2.75cqw}
  #shift .host{width:15.44cqw}
  #shift strong{font-size:4.48cqw;margin-bottom:.53cqw}
  #shift .story{font-size:3.26cqw}
  #shift .enter{font-size:3.99cqw;padding:2.85cqw 2.3cqw;border-radius:6cqw}
  #samples{gap:2.51cqw 1.81cqw}
  #samples button{min-height:16.26cqw;font-size:3.86cqw;padding:1.47cqw 1.05cqw;gap:.92cqw;border-radius:2.25cqw}
  #samples button .pic{width:13.44cqw}
  #samples button small{font-size:2.91cqw}
}
@media(max-aspect-ratio:1/1) and (min-aspect-ratio:5/8){
  #sampler{padding-block:2cqw}
  #sampler header{margin-bottom:1.52cqw}
  #shift{min-height:0;margin-bottom:2.17cqw}
  #samples{gap:1.57cqw}
  #samples button{min-height:0;padding-block:.58cqw}
  #samples button .pic{width:11.87cqw}
}
@media(max-aspect-ratio:1/1) and (min-aspect-ratio:4/5){
  #sampler{width:96cqw;padding-block:1.67cqw}
  #sampler header>div{display:flex}
  #sampler h1{font-size:3.76cqw}
  #sampler p{font-size:2.32cqw}
  #sampler header button{min-height:0;font-size:2.95cqw}
  #shift .host{width:10.2cqw}
  #shift strong{font-size:3.65cqw}
  #shift .story{font-size:2.48cqw}
  #shift .enter{font-size:3.2cqw;padding:1.55cqw 2.42cqw}
  #samples{grid-template-columns:repeat(3,minmax(0,1fr))}
  #samples button{min-height:13.08cqw;gap:.92cqw;font-size:2.69cqw;padding:.69cqw .57cqw}
  #samples button small{font-size:2.02cqw}
  #samples button .pic{width:9.26cqw}
}
"""
menu = """
<dialog id="sampler" aria-label="选一笔订单">
 <header><div><h1>猫咪蛋糕店</h1><p>试玩不改小店进度。</p></div><button id="tryFinish">看通关</button><button id="reroll">换一批题</button></header>
 <button id="shift" autofocus></button>
 <div id="samples"></div>
</dialog>
"""
style += """
#sampler header #tryFinish{margin-left:auto;background:#fff0c8;border-color:#d99e49;color:#873d1a;box-shadow:0 .24cqw #c18435}\n#tryFinish:before{content:"✦";color:#9b5414;padding-right:.22em}
"""
script = """
const sampler=$('#sampler');
const highlights=[
 [0,0,'跟粥粥凑十'],[0,1,'三盒送礼'],[1,0,'补齐另一盒'],[1,2,'换个搭配'],
 [2,0,'两排比一比'],[3,0,'多要几个'],[3,1,'少要几个'],[4,0,'分两趟取货'],
 [5,0,'三味篮连减'],[6,3,'哪一盒多'],[7,1,'改口再收银'],[7,4,'回店一起付']
];
const batch=ShopPlan.fresh(),turns=highlights.map(()=>0);
const shiftSlots=[0,1,4];
let lastSample=-1,shiftTurn=0,shiftStep=-1,roundEnd='';
function plan(day,slot,round){
  return {...batch,day,slot,round,star:day%ShopPlan.limit({day}),stage:'active',log:[],history:[]}
}
function samplePlan(i){
  return plan(highlights[i][0],highlights[i][1],turns[i])
}
function samples(){
  cancelSlide();cancelDrag();clearMark();totalInput.blur();
  const resume=shiftStep>=0;
  const stamp=resume?pending?.ticket.tag||order.tag:roundEnd?order?.tag:'flower';
  const title=resume?'小兔的取货单':roundEnd?'小兔拿齐啦！':'小兔的取货单';
  const line=resume?['帮小兔留一份','帮客人改一盒','小兔回来取货'][shiftStep]:roundEnd||'留蛋糕 · 改订单 · 来取货';
  $('#shift').innerHTML='<span class="host">'+pic('bunny')+stickerPic(stamp||'flower')+'</span>'+
    '<span class="story"><strong>'+title+'</strong>'+line+'</span>'+
    '<span class="enter">'+(resume?'继续营业':roundEnd?'再开一轮':'开店啦')+'</span>';
  $('#samples').innerHTML=highlights.map(([day,slot,title],i)=>{
    const s=samplePlan(i),[g]=ShopPlan.today(s).list[slot];
    return '<button data-sample="'+i+'" aria-pressed="'+(lastSample===i)+'">'+pic(faces[g])+'<span><small>第 '+(day+1)+' 天 · 第 '+(slot+1)+' 单</small>'+title+'</span></button>'
  }).join('');
  $('#reroll').textContent='换一批题';
  if(!sampler.open)sampler.showModal()
}
function freshCounter(s){
  shop=s;pending=null;slips.length=0;mode='shop';roundEnd='';
  sampler.close()
}
function sampleOrder(i){
  const s=samplePlan(i);lastSample=i;shiftStep=-1;
  freshCounter(s);
  // 单独体验回店时，先留好同一批次的两种蛋糕。连续营业始终使用孩子自己留的数量。
  for(let k=0;k<s.slot;k++){
    const prev=ShopPlan.mission({...s,slot:k},pending);
    if(prev.q.kind==='pickup'){
      const q=prev.q,left=q.total-q.take;
      const first=Math.max(left-q.stock[1],Math.min(q.stock[0],Math.ceil(left/2)));
      const tag=Object.keys(stickers)[(prev.guest+s.round)%Object.keys(stickers).length];
      pending={guest:prev.guest,ticket:Bakery.reserve(q,[first,left-first],tag)}
    }
    if(prev.q.kind==='collect')pending=null
  }
  startVisit();
  if(i===0)afterTalk=hint
}
function shortVisit(){
  shop.slot=shiftSlots[shiftStep];
  if(shiftStep!==1){startVisit();return}
  // 同一位庆典客人带着原单来更改，轮换第四天的添、减两种情境。
  guest=ShopPlan.today(shop).list[shop.slot][0];
  const {q}=ShopPlan.mission(plan(3,1-shiftTurn%2,shiftTurn));
  begin({...q,pay:20});showTalk()
}
$('#shift').onclick=()=>{
  if(shiftStep>=0){sampler.close();return}
  lastSample=-1;shiftStep=0;
  freshCounter(plan(7,0,shiftTurn));shortVisit()
};
$('#samples').onclick=e=>{const b=e.target.closest('[data-sample]');if(b)sampleOrder(+b.dataset.sample)};
$('#reroll').onclick=()=>{
  turns.forEach((_,i)=>turns[i]++);shiftTurn++;shiftStep=-1;roundEnd='';lastSample=-1;
  samples();$('#reroll').textContent='已换新题 ✓'
};
$('#name').onclick=$('#choose').onclick=samples;
$('#next').onclick=()=>{
  if(!done||sampler.open)return;
  if(shiftStep>=0){
    if(++shiftStep<shiftSlots.length){shortVisit();return}
    const sum=ShopPlan.totals(shop);
    roundEnd='送出 '+sum.count+' 个蛋糕，收了 '+sum.cash+' 元';
    shiftStep=-1;shiftTurn++;samples()
  }else if(order.kind==='pickup'){
    shop.slot=ShopPlan.today(shop).list.findIndex(row=>/collect/i.test(row[1]));
    startVisit()
  }else{turns[lastSample]++;samples()}
};
sampler.addEventListener('cancel',e=>{if(shiftStep<0&&lastSample<0)e.preventDefault()});
$('#tryFinish').onclick=()=>{
  sampler.close();shopPanel.showModal();showPrize()
};
musicIcon();samples();
if(location.hash==='#finish')$('#tryFinish').click();
else if(location.hash==='#story')$('#shift').click();
else if(location.hash==='#amend')sampleOrder(highlights.findIndex(([day,slot])=>day===7&&slot===1));
else if(location.hash==='#pair')sampleOrder(highlights.findIndex(([day,slot])=>day===1&&slot===2));
"""

def build():
    html = website(standalone=True)['index.html'].decode()
    html = html.replace('</style>', style + '</style>').replace('<dialog id="book"', menu + '<dialog id="book"')
    html = html.replace('猫咪蛋糕店 · 数学拾光', '小兔的取货单 · 猫咪蛋糕店')
    html = html.replace('localStorage', 'trialStorage').replace('<script>', '''<script>
const trialStorage={getItem(){return null},setItem(){}};
''', 1)
    html = html.replace('function busy(){return drag', "function busy(){return $('#sampler').open||drag")
    html = html[:html.index("window.addEventListener('hashchange'")] + html[html.index("window.addEventListener('keydown',"):]
    html = html.replace("replayHome?'回原店':'订单簿'", "'换一单'")
    html = html.replace("  progress()\n}", """  if(shiftStep>=0){
    tag.innerHTML='<strong>小店长</strong><span>小兔的取货单</span>';
    tag.setAttribute('aria-label','小兔的取货单，选择订单')
  }
  progress()
}""", 1)
    start = html.index("  const day=ShopPlan.today(shop);", html.index('function progress(){'))
    end = html.index('  tag.append(box)', start)
    html = html[:start] + """  const steps=shiftStep>=0?shiftSlots:ShopPlan.today(shop).list;
  const at=shiftStep>=0?shiftStep:shop.slot;
  const box=document.createElement('span');
  box.className='pips';
  box.innerHTML=steps.map((_,i)=>'<i class="'+(i<at+Number(done)?'served':i===at?'here':'')+'"></i>').join('');
  box.setAttribute('aria-label','第 '+(at+1)+' / '+steps.length+' 次');
""" + html[end:]
    html = html.replace('const demoEnding=false;', 'const demoEnding=true;')
    html = html.replace("musicIcon();startGame();", script)
    start = html.index("  $('#next').textContent=ShopPlan.last(shop)")
    end = html.index('\n}', start)
    html = html[:start] + """  $('#next').textContent=shiftStep>=0?['下一位客人','小兔回来啦','收店啦'][shiftStep]:
    order.kind==='pickup'?'回来取货':'再选一单'""" + html[end:]
    return html.encode()

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--output', type=Path, default=source.parent/'重点订单试玩'/'index.html')
    args = ap.parse_args()
    publish(args.output, build())
    print(args.output)
