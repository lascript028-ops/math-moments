'use strict';
// 只在旁边示意，不动顾客的盒子。每张图一排十格，五格留一个小间隔。
function visualHint(q,ns) {
  if(q.kind==='collect'){
    q={kind:'add',given:[q.take,Bakery.sum(q.stock)],total:q.total}
  }
  const [a]=q.given;
  const cells=[];
  const dot=(from,to,color,mark='')=>cells.push({from,to,color,mark});
  let title,before,action,after;
  if(q.kind==='add'){
    const bridge=q.total>=10&&a<10;
    title=bridge?'先凑一排十个':'合在一起看';
    before=bridge?'第一排还差几个满十？':a===10?'第一排已经有十个。':'两排合起来有几个？';
    action=bridge?'凑成十':'排一排';
    after=q.total>10?'一排是十个，再加几个？':'一共有几个？';
    q.given.forEach((n,i)=>{
      for(let j=0;j<n;j++)dot(10*i+j,cells.length,i)
    });
    for(let j=a;j<10;j++)dot(j,j,null,'outline');
  }else if(q.kind==='change'){
    title='只改一盒';
    before='先看原来的两盒。';
    action=q.delta>0?'添上去':'拿出来';
    after='现在两盒一共几个？';
    q.stock.forEach((n,i)=>{
      const remain=i===q.index?n+q.delta:n;
      for(let j=0;j<Math.max(n,remain);j++){
        dot(i*10+j,i*10+j,i,j>=n?'appear extra':j>=remain?'out':'')
      }
    })
  }else if(q.kind==='pickup'){
    title='从十里面拿';
    before='先把十个摆成一排。';
    action='拿走 '+q.take+' 个';
    after='上面剩几个？再加下面的。';
    for(let j=0;j<q.total;j++)dot(j,j,-1,j<q.take?'out':'')
  }else if(q.kind==='compare'){
    title='把两排对齐';
    const b=a+q.delta;
    before=flavor(1)+'这排会更长还是更短？';
    action='对齐看看';
    after=q.delta>0?'看下面多出来的部分。':'看上面多出来的部分。';
    for(let j=0;j<a;j++)dot(j,j,0,j>=b?'extra':'');
    for(let j=0;j<b;j++)dot(10+j,10+j,1,j>=a?'appear extra':'appear');
  }else{
    const open=q.kind==='open';
    const triple=q.given.length===3;
    let filled=open?ns[0]:triple?a+q.given[1]:a;
    title=open?'想想怎样分':'总数不变';
    if(open&&(!filled||filled>=q.total||q.total-filled>10)){
      before=!filled?'第一种，你打算装几个？':filled>=q.total?'别忘了给第二种留位置。':'第二盒最多装十个。';
      const split=Math.ceil(q.total/2);
      after='分成两排，还能怎么分？';
      action='试着分开';
      for(let j=0;j<q.total;j++)dot(j,j<split?j:j+10-split,j<split?0:1)
    }else{
      before=triple?'先摆 '+a+' 个，再摆 '+q.given[1]+' 个。':'一共 '+q.total+' 个，先摆 '+filled+' 个。';
      action='看空位';
      after='空位留给'+flavor(triple?2:1)+'，数一数。';
      for(let j=0;j<q.total;j++)dot(j,j,j<filled?(triple&&j>=a?1:0):(triple?2:1),j<filled?'':'space')
    }
  }
  return {title,before,action,after,cells}
}
const coach=$('#coach');
function hideCoach(){
  if(coach.hidden)return;
  coach.hidden=true;
  keys.hidden=order.kind==='open'||choosing;
  $('#custom').hidden=order.kind!=='open';
  $('#selectSign').hidden=!choosing;
  $('#cat').setAttribute('aria-expanded','false')
}
function showCoach(){
  const guide=visualHint(order,counts);
  keys.hidden=true;$('#custom').hidden=true;$('#selectSign').hidden=true;
  coach.hidden=false;
  coach.classList.remove('step');
  $('#cat').setAttribute('aria-expanded','true');
  $('#coachTitle').textContent=guide.title;
  $('#demo').textContent=guide.action;
  $('#demo').disabled=false;
  $('#tipText').textContent=guide.before;
  $('#dots').innerHTML=guide.cells.map(({from,to,color,mark})=>{
    const tint=order.kind==='collect'&&color===1?'--tint:#bddfd8;--band:#20695c':order.kind==='collect'||color===null||color<0?'--tint:#ffdd84;--band:#9a4f17':paint(order.flavors[color]);
    const x=n=>(n%10)*2.04+((n%10)>=5 ? .39 : 0);
    const y=n=>Math.floor(n/10)*2.38;
    return '<i class="dot '+mark+'" style="'+tint+';left:'+x(from)+'cqw;top:'+y(from)+'cqw;--tx:'+(x(to)-x(from))+'cqw;--ty:'+(y(to)-y(from))+'cqw"></i>'
  }).join('');
  const rows=1+Math.floor(Math.max(...guide.cells.map(x=>Math.max(x.from,x.to)))/10);
  $('#dots').style.height=(2.38*rows-.42)+'cqw';
  $('#demo').onclick=()=>{
    const stepping=coach.classList.toggle('step');
    $('#tipText').textContent=stepping?guide.after:guide.before;
    $('#demo').textContent=stepping?'再看一次':guide.action
  };
  speak('看右边的小圆点，盒里的蛋糕不会动。')
}
$('#try').onclick=()=>{hideCoach();speak('好，接下来交给你啦！')};
