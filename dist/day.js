'use strict'
// A plan uses the same stops as the stamp album. Selection never creates a visit.
let overview=false,hiddenTip='',planScroll=0
const isResort=()=>park==='resorts'
const stopPlace=id=>catalog[id]?.land
const hotelInfo=()=>{
 if(!isResort())return ''
 const hotel=destination.hotels[lands[land]]
 if(!hotel)return '<div class="guideIntro">'+btn('lands','Choose a resort '+svg('park'),'hotelLink')+'<span>22 areas · 4 finds each</span></div>'
 const link=(path,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+hotel.url+path+'">'+title+' ↗</a>'
 return '<section class="resortNote"><b>'+esc(lands[land])+'</b><p>'+esc(hotel.tip)+'</p><div>'+link('','Overview')+link('dining/','Dining')+link('recreation/','Activities')+'</div></section>'
}
const tipKey=items=>JSON.stringify([trip.id,s.start,s.gap,s.date,items.map(x=>[x.id,x.pin,x.begin,x.min,x.slack])])
function agendaAdvice(items){
 const late=items.find(x=>x.slack<0)
 const key=tipKey(items)
 if(hiddenTip===key)return ''
 let copy,action=''
 if(late){
  const move=items[late.i-1]
  copy='<b>'+(-late.slack)+' min short for '+esc(late.name)+'</b><p>Fixed at '+clock(late.pin)+'. Starting at '+clock(late.earliest)+' would put the finish at '+clock(late.projectedEnd)+'.</p>'+
    (s.gap&&late.i>0?'<p>Includes '+s.gap+' min between stops.</p>':'')
  if(move&&move.pin==null&&move.min+s.gap>=-late.slack){
   const order=s.list.slice()
   order.splice(late.i,0,...order.splice(late.i-1,1))
   const result=itinerary(order)
   if(!result.some(x=>x.slack<0))action=btn('shift:'+late.id,'Swap stops '+(move.i+1)+' and '+(late.i+1)+' · Keep '+clock(late.pin),'')
  }
  action||=btn('edit:'+late.id,'Review fixed start','')
 }else{
  const i=items.findIndex((x,i)=>i>1&&stopPlace(x.id)&&stopPlace(x.id)===stopPlace(items[i-2].id)&&stopPlace(x.id)!==stopPlace(items[i-1].id)&&x.pin==null&&items[i-1].pin==null)
  const fixed=items.find(x=>x.pin!=null&&x.slack>0)
  const transfer=isResort()&&items.find((x,j)=>j>0&&stopPlace(x.id)&&stopPlace(items[j-1].id)&&stopPlace(x.id)!==stopPlace(items[j-1].id)&&x.kind!=='ride'&&items[j-1].kind!=='ride')
  if(i>=2){
   copy='<b>Stay in '+esc(stopPlace(items[i].id))+' a little longer?</b>'
   action=btn('group:'+items[i].id,'Move '+esc(items[i].name)+' before '+esc(items[i-1].name),'')
  }else if(transfer){
   copy='<b>Changing resorts?</b><p>You have '+s.gap+' min between '+esc(stopPlace(items[transfer.i-1].id))+' and '+esc(stopPlace(transfer.id))+'. Check transport or add travel time.</p>'
   action=btn('custom:'+transfer.id,'Add a travel stop','')
  }else if(fixed){
   copy='<b>'+fixed.slack+' min free</b> before '+esc(fixed.name)+' at '+clock(fixed.begin)+'.'
   const candidate=items.find(y=>y.i>fixed.i&&y.pin==null&&y.min+s.gap<=fixed.slack)
   if(candidate)action=btn('fit:'+candidate.id,'Fit '+esc(candidate.name)+' here','')
  }else return ''
 }
 return '<div class="advice '+(late?'risk':'note')+'"><button aria-label="Dismiss tip" class="dismiss" data-act="dismiss">×</button>'+copy+action+'</div>'
}
function agenda(){
 const items=itinerary(),next=items[0]
 const date=new Date(s.date+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})
 const heading=btn('day:settings',date+' · '+clock(s.start)+' '+svg('edit'),'link day')
 let html='<div class="top">'+heading+btn('custom','＋ Custom stop','link')+'</div>'
 html+=agendaAdvice(items)
 if(!next)html+='<p class="note">Choose Add stops, then tap a picture. Your stamps stay exactly where they are.</p>'
 else{
  html+='<div class="top"><h2>'+items.length+(items.length===1?' stop':' stops')+'</h2><small>Finish about '+clock(items.at(-1).projectedEnd)+'</small></div>'
  html+='<p class="orderHelp">Drag the grips to reorder. Tap a stop for timing, move options or Later.</p>'
  html+='<div id="route">'+items.map(x=>'<div class="routeRow" data-stop="'+x.id+'"><button aria-label="Move '+esc(x.name)+', position '+(x.i+1)+' of '+items.length+'" class="handle" data-act="edit:'+x.id+'"><span>'+(x.i+1)+'</span><i></i></button>'+
   btn('details:'+x.id,(catalog[x.id]?thumb(x):'')+'<span class="grow">'+esc(x.name)+'<small>'+(isResort()&&stopPlace(x.id)?esc(stopPlace(x.id))+' · ':'')+x.min+' min'+(x.pin!=null?' · Fixed':'')+'</small><small class="spanTime">'+clock(x.begin)+' – '+clock(x.end)+'</small>'+(x.slack<0?'<small class="slip">'+(-x.slack)+' min short</small>':'')+'</span><span class="chevron" aria-hidden="true">›</span>','routeStop')+'</div>').join('')+'</div>'
  html+='<div class="tools">'+btn('delay','＋15 min to first','btn',next.min>705)+btn('finish','✓ Finish first')+'</div>'
 }
 if(s.later.length)html+='<h2>Maybe later</h2><p class="muted">Tap a stop to add it back.</p>'+s.later.map(x=>row(x,'restore')).join('')
 if(s.done.length)html+='<details><summary>Completed · '+s.done.length+'</summary>'+s.done.map(x=>row(x,'history')).join('')+'</details>'
 return html+'<p class="orderHelp">Estimates include waiting. Allow extra time for travel. Nothing is booked here.</p>'
}
function tray(){
 const items=itinerary(),n=items.length
 const label=new Date(s.date+'T12:00:00').toLocaleDateString(undefined,{weekday:'long'})
 const risk=hiddenTip!==tipKey(items)&&items.find(x=>x.slack<0)
 const line=risk?'Check timing · See day':n?n+' stop'+(n===1?'':'s')+' · See my day':'See my day'
 const pile=items.slice(-3).map(x=>catalog[x.id]?thumb(x):'').join('')
 return '<aside class="tray">'+(overview?btn('browse','＋ Add stops','trayMain'):btn('overview','<span class="stack">'+pile+'</span><span><small>Tap to add to '+esc(label)+'</small><b>'+line+' ›</b></span>','trayMain'))+btn('start',n?'Start my day':'Done planning','startDay')+'</aside>'
}
function upNext(){
 const first=itinerary()[0]
 if(!first)return ''
 return '<div class="nextMini">'+btn('overview','<small>Up next · '+clock(first.begin)+'</small>'+esc(first.name)+'<small data-now="'+first.id+'" hidden></small>','nextOpen')+btn('finish','✓ Done','finishStop')+'</div>'
}
function showDay(id){
 if(!overview)planScroll=scrollY
 planning=true;overview=true;render()
 window.scrollTo(0,0)
 $('msg').getAnimations().forEach(a=>a.finish())
 const el=id&&document.querySelector('[data-stop="'+id+'"]')
 if(el){el.scrollIntoView({block:'center'});feedback.focus(el.querySelector('.routeStop'));if(!feedback.keyboard)pop(el)}
 else feedback.focus(control('day'))
}
function leaveDay(start){
 const wasOpen=overview
 overview=false;planning=!start;render()
 if(wasOpen)window.scrollTo(0,start?0:planScroll)
}
function planTap(id,b){
 if(collected(id)){manageVisit(id,b);return}
 if(s.list.some(x=>x.id===id)){sound('bling');showDay(id);return}
 pin(id,b)
}
function reorder(id,to){
 const from=s.list.findIndex(x=>x.id===id)
 if(from<0||from===to||to<0||to>=s.list.length)return
 change('Moved to stop '+(to+1)+' of '+s.list.length,()=>s.list.splice(to,0,...s.list.splice(from,1)))
 const h=document.querySelector('[data-stop="'+id+'"] .handle')
 if(h){h.focus({preventScroll:true});h.scrollIntoView({block:'nearest'})}
}
// Only the grip captures the pointer. Normal scrolling works anywhere else.
let drag=null
function dragPosition(){
 if(!drag)return
 const {el,y,offset}=drag
 if(!el.isConnected){drag=null;return}
 el.style.transform='none'
 const bounds=el.getBoundingClientRect()
 el.style.transform='translateY('+(y-offset-bounds.top)+'px)'
 const rows=[...el.parentNode.children]
 const middle=row=>(row===el?bounds.top:row.getBoundingClientRect().top)+row.offsetHeight/2
 const cursor=y-offset+bounds.height/2
 const over=rows.reduce((best,row)=>Math.abs(middle(row)-cursor)<Math.abs(middle(best)-cursor)?row:best)
 for(const row of rows)row.classList.toggle('dropHere',row===over&&row!==el)
 drag.index=rows.indexOf(over)
}
function edgeScroll(){
 if(!drag?.moving)return
 const y=drag.y
 const delta=y<65?-9:y>innerHeight-100?9:0
 if(!drag.el.isConnected){drag=null;return}
 if(delta){window.scrollBy(0,delta);dragPosition()}
 drag.frame=requestAnimationFrame(edgeScroll)
}
document.addEventListener('pointerdown',e=>{
 const grip=e.target.closest('.handle')
 if(!grip||!e.isPrimary||e.button!==0)return
 const el=grip.parentElement
 drag={el,grip,p:e.pointerId,start:e.clientY,offset:e.clientY-el.getBoundingClientRect().top}
 grip.setPointerCapture(e.pointerId)
})
document.addEventListener('pointermove',e=>{
 if(!drag||drag.p!==e.pointerId)return
 drag.y=e.clientY
 if(!drag.moving){
  if(Math.abs(drag.y-drag.start)<5)return
  drag.moving=true;drag.el.classList.add('lifting');edgeScroll()
 }
 dragPosition()
})
function drop(e){
 if(!drag||drag.p!==e.pointerId)return
 const {el,moving,frame,index}=drag
 drag=null
 if(!moving)return
 cancelAnimationFrame(frame)
 el.classList.remove('lifting');el.style.transform=''
 document.querySelectorAll('.dropHere').forEach(row=>row.classList.remove('dropHere'))
 if(e.type==='pointerup'&&el.isConnected){
  // A synthetic click can follow a drop. Never swallow a tap on Undo.
  const prevent=ev=>{
   if(ev.target.closest('.handle')){ev.stopImmediatePropagation();ev.preventDefault()}
  }
  el.addEventListener('click',prevent,{capture:true,once:true})
  setTimeout(()=>el.removeEventListener('click',prevent,true),300)
  reorder(el.dataset.stop,index)
 }
}
for(const evt of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(evt,drop)
document.addEventListener('keydown',e=>{
 const grip=e.target.closest('.handle')
 if(grip&&['ArrowUp','ArrowDown'].includes(e.key)){
  e.preventDefault()
  const id=grip.parentElement.dataset.stop
  reorder(id,s.list.findIndex(x=>x.id===id)+(e.key==='ArrowUp'?-1:1))
 }
})
