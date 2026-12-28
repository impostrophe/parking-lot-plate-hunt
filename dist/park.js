'use strict'
const $=id=>document.getElementById(id)
const {key,selected,select,today,empty}=ParkTrips
const {park,catalogs}=ParkTrips
const catalog=catalogs[park]
const epcot=park==='epcot'
const destination=PARKS[park]
const {goals}=destination
const steps=goals.trio.ids
const water=park==='typhoon'||park==='blizzard'
document.documentElement.classList.add(park)
document.title=destination.name+' · My stamps'
$('place').textContent=destination.name
$('place').setAttribute('aria-label',destination.name+', switch parks')
$('trip').href='/?trips='+park
document.querySelector('header').style.setProperty('--banner','url("/art/'+park+'.webp")')
const refs=$('references')
if(park==='resorts')refs.append('Check dining and activity availability. Parking and some activities require eligibility. Boats may pause for weather. A return boat from Disney Springs may require a room key or reservation.',document.createElement('br'))
if(water)refs.append('Water parks close periodically. Check dates before visiting.',document.createElement('br'))
for(const [name,href] of Object.entries(destination.links)){
 const a=document.createElement('a')
 a.textContent=name;a.href=href
 if(refs.querySelector('a'))refs.append(' · ')
 refs.append(a)
}
const make=id=>{const {name,kind,min}=catalog[id];return {id,name,kind,min}}
const label=id=>catalog[id]?.title||catalog[id]?.name||allCards().find(x=>x.id===id)?.name||'Custom stop'
let trips,trip,s,previous,timeout,syncEditor
const feedback=ParkTrips.feedback()
let undoOrigin
const {read,write}=ParkTrips.storage($('warning'))
function load(incoming=read()){
 trips=incoming||trips||[]
 trip=ParkTrips.parkTrip(trips)||{id:'park-'+crypto.randomUUID(),name:'My park trip',start:today(),end:'',spotted:[]}
 select(trip.id)
 s=structuredClone(trip[park]||empty(trip.start))
 previous=null
}
// A backup may contribute older visits without changing the plan's timestamp.
// Compare the full park so a later edit or Undo cannot erase imported visits.
const samePark=t=>t[park]?.modified===trip[park]?.modified&&JSON.stringify(t[park])===JSON.stringify(trip[park])
function save(){
 // Read again before writing so a plate spotted in another tab survives.
 const latest=$('warning').hidden?(read()||trips):trips
 // An unsaved park day is a draft until the first real action.
 if(!trips.some(t=>t.id===trip.id)&&!latest.some(t=>t.id===trip.id)&&!ParkTrips.parkTrip(latest))latest.unshift(trip)
 const dest=latest.find(t=>t.id===trip.id)
 if(!dest||!samePark(dest)){
  load();render()
  if($('sheet').open&&syncEditor){syncEditor();return false}
  message('Trip changed. Please tap again.')
  return false
 }
 s.modified=Math.max(Date.now(),(dest[park]?.modified||0)+1)
 dest[park]=structuredClone(s)
 trips=latest;trip=dest
 try{write(trips);$('warning').hidden=true}
 catch{$('warning').hidden=false}
 return true
}
function stats(){
 const map=new Map()
 for(const t of trips)for(const event of (t[park]?.events||[])){
  const item=map.get(event.stop)||{total:0,last:''}
  item.total++
  if(event.date>item.last)item.last=event.date
  map.set(event.stop,item)
 }
 return map
}
function change(text,fn,updatedStamp){
 previous=structuredClone(s)
 fn()
 if(!save())return
 $('sheet').close()
 undoOrigin=document.activeElement.dataset.act
 render(updatedStamp)
 sound('move')
 message(text)
}
function message(text,win=false){
 $('undoBar').classList.toggle('win',win)
 $('undo').hidden=!previous
 $('msg').textContent=$('warning').hidden?text:'Unsaved · Keep this tab open'
 $('undoBar').hidden=false
 feedback.announce($('msg').textContent)
 $('msg').getAnimations().forEach(a=>a.cancel())
 $('msg').animate([{opacity:1},{opacity:1,offset:.75},{opacity:0}],{duration:win?2600:1550,fill:'forwards'})
 clearTimeout(timeout)
 timeout=setTimeout(()=>{if(!previous||!feedback.hold)$('undoBar').hidden=true},4100)
}
// A quick touch after a captured drag may end without a synthesized click.
// Accept a stationary tap on Undo and leave keyboard and mouse clicks intact.
let undoTap
$('undo').addEventListener('pointerdown',e=>{
 undoTap=e.pointerType==='touch'&&e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY}:null
})
$('undo').addEventListener('pointercancel',()=>{undoTap=null})
$('undo').addEventListener('touchend',e=>{
 const start=undoTap
 undoTap=null
 const touch=e.changedTouches[0]
 if(start&&touch&&e.cancelable&&Math.hypot(touch.clientX-start.x,touch.clientY-start.y)<9){
  e.preventDefault()
  $('undo').click()
 }
},{passive:false})
$('undo').onclick=()=>{
 if(!previous)return
 s=previous;previous=null
 if(!save())return
 $('fx').replaceChildren()
 $('undoBar').hidden=true
 sound('remove')
 render()
 if(feedback.keyboard)feedback.focus(control(undoOrigin)||control('day')||control('status:'+statusFilter))
 feedback.announce($('warning').hidden?'Last change undone':'Unsaved · Keep this tab open')
}
function refresh(onlyChanged){
 if(document.hidden||!$('warning').hidden)return
 const incoming=read()
 if(!incoming)return
 const t=ParkTrips.parkTrip(incoming)
 if(!t&&!trips.some(x=>x.id===trip.id)){trips=incoming;return}
 if(!t||t.id!==trip.id||!samePark(t)){
  const editing=$('sheet').open&&syncEditor
  if(!editing)$('sheet').close()
  $('pick').close();$('undoBar').hidden=true
  load(incoming)
  if(editing)syncEditor()
 }else{trips=incoming;trip=t;if(onlyChanged===true)return}
 render()
}
window.addEventListener('storage',e=>{if(e.key===key)refresh()})
window.addEventListener('pageshow',e=>{if(e.persisted)refresh()})
document.addEventListener('visibilitychange',refresh)
function midnight(){
 const d=new Date()
 setTimeout(()=>{refresh();midnight()},new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)-d+100)
}
midnight()
load()

const paths={
shop:'M5 8h14l2 13H3z M8 10V6a4 4 0 0 1 8 0v4',
slide:'M3 4h4c3 0 2 11 9 11h5M3 8h4M3 12h5M3 4v12m5-9v9m-5 4q2-2 4 0t5 0q2-2 4 0t5 0',
add:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M8 3v4m8-4v4M3 10h18 M9 15h6m-3-3v6',
pinned:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M8 3v4m8-4v4M3 10h18 M8 15l3 3 5-5',
meet:'M12 21s-9-5-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3q0 6-9 12z',

park:'M3 21V10l3-4 3 4v3h6v-3l3-4 3 4v11H3z M9 13V7l3-5 3 5v6 M10 21v-3a2 2 0 0 1 4 0v3 M3 10h6m6 0h6',
moment:'M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M19 10h.1',
collect:'M3 4h18v5a3 3 0 0 0 0 6v5H3v-5a3 3 0 0 0 0-6z M9 12l2 2 4-4',
plan:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M8 3v4m8-4v4M3 10h18 M7 14h2m3 0h1m3 0h1M7 17h2m3 0h1',
challenges:'M6 3h12v5c0 9-12 9-12 0z M6 5H2q0 6 5 6 M18 5h4q0 6-5 6 M12 15v3m-5 3 1-3h8l1 3z',


ride:'M3 13l9-4 9 4-3 5H6z M7 11V5h10v6M12 5v4M3 21q2-2 4 0t5 0q2-2 4 0t5 0',
show:'M12 2l3 6.5 7 .9-5.2 5 1.3 7-6.1-3.5-6.1 3.5 1.3-7L2 9.4 9 8.5z',
food:'M4 3v5q0 3 3 3t3-3V3 M7 3v18 M18 21V3q-5 4-4 10h4',
break:'M4 5h13v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 7h2a3 3 0 0 1 0 6h-2M3 21h16',
edit:'M4 16l12-12 4 4L8 20H4zM13 7l4 4',
done:'M4 12l5 5L20 6'}
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const pad=x=>String(x).padStart(2,'0')
const clock=n=> (Math.floor(n/60)%12||12)+':'+pad(n%60)+' '+(Math.floor(n/60)%24<12?'AM':'PM')+(n>=1440?' +'+Math.floor(n/1440):'')
const val=n=>pad(Math.floor(n/60)%24)+':'+pad(n%60)
const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3))

function itinerary(order=s.list){
 const todayVisits=s.events.filter(e=>!e.back&&e.date===s.date)
 let free=todayVisits.reduce((t,e)=>Math.max(t,e.end+s.gap),s.start)
 return order.map((x,i)=>{
   const begin=x.pin??free,slack=begin-free
   // A fixed window never stretches just because the previous stop ran late.
   // Keep the projected finish separate so the delay reaches later stops.
   const end=begin+x.min,earliest=Math.max(free,begin),projectedEnd=earliest+x.min
   free=projectedEnd+s.gap
   return {...x,i,begin,slack,end,earliest,projectedEnd}
 })
}
const btn=(act,label,style='btn',disabled=false)=>'<button class="'+style+'" data-act="'+act+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
const icon=x=>'<span class="icon '+x+'">'+svg(x)+'</span>'
const thumb=x=>'<span class="thumb">'+artwork(x.id)+'</span>'
function row(x,act){
 const finished=act==='history',start=finished?x.end:x.begin
 return '<div class="row"><div class="time">'+(start!=null?clock(start).replace(' ','<span>')+'</span>':'')+'</div>'+
 btn(act+':'+x.id,(catalog[x.id]?thumb(x):icon(finished?'done':x.kind))+'<span class="grow">'+esc(x.name)+'<small>'+
 (finished?'Completed':(x.pin!=null?'Fixed · ':'')+x.min+' min'+(steps.includes(x.id)?' · ✦ Trio':''))+
   '</small>'+(!finished&&x.slack<0?'<small class="late">'+(-x.slack)+' min short</small>':'')+
   '</span><span class="arrow">›</span>','card'+(finished?' done':x.pin!=null?' fixed':''))+'</div>'
}



// The park illustrations ship 16 at a time to keep the offline install small.
function artwork(id,alt=''){
 const n=catalog[id]?.art
 const col=n%4,row=Math.floor(n/4)%4
 const style='background-image:url(/art/'+park+Math.floor(n/16)+'.webp);background-position:'+col*100/3+'% '+row*100/3+'%'
 return '<span class="illustration" style="'+style+'" '+(alt?'role="img" aria-label="'+esc(alt)+'"':'aria-hidden="true"')+'></span>'
}
function flyingArt(id){
 const t=document.createElement('template')
 t.innerHTML=artwork(id)
 return t.content.firstElementChild
}
const typeNames=isResort()?{park:'Everything',break:'Finds',food:'Food',ride:'Travel'}:{park:'All types',ride:water?'Water':'Rides',food:'Food',show:'Shows',meet:'Meets',shop:'Shops',break:'Moments'}
const kinds=new Set(Object.values(catalog).map(x=>x.kind))
const types=Object.fromEntries(Object.entries(typeNames).filter(([id])=>id==='park'||id==='break'||kinds.has(id)))
const lands=[isResort()?'All resorts':park==='kingdom'?'All lands':'All areas',...destination.lands]
const shortAreas={
 'Main Street, U.S.A.':'Main Street','World Celebration':'Celebration','World Discovery':'Discovery',
 'World Nature':'Nature','World Showcase':'Showcase','American Adventure':'America','United Kingdom':'UK',
 'Hollywood Boulevard':'Hollywood','Sunset Boulevard':'Sunset Blvd','Commissary Lane':'Commissary',
 'Star Wars: Galaxy’s Edge':'Galaxy’s Edge','Toy Story Land':'Toy Story','Animation Courtyard':'Animation',
 'Discovery Island':'Discovery','Rafiki’s Planet Watch':'Planet Watch','Theater in the Wild':'Theater'
}
const areaName=()=>shortAreas[lands[land]]||lands[land]
function inArea(id){
 if(!land)return true
 const area=catalog[id]?.land
 if(epcot&&land===4)return lands.indexOf(area)>=4
 return area===lands[land]
}
const order=isResort()?Object.keys(catalog):Object.keys(catalog).sort((a,b)=>label(a).replace(/^The /,'').localeCompare(label(b).replace(/^The /,'')))
const allCards=()=>[...order.map(make),...[...s.list,...s.later,...s.done].filter(x=>!catalog[x.id]).sort((a,b)=>a.id.localeCompare(b.id))]
const defaultKind=()=>FieldPrefs.types?'park':isResort()?'break':park==='springs'?'shop':'ride'
let type=defaultKind(),statusFilter='all',land=0,currentGoal,planning=new URLSearchParams(location.search).get('plan')==='1'
const resortKey=new URLSearchParams(location.search).get('hotel')
if(isResort()&&resortKey)land=Math.max(0,lands.findIndex(l=>destination.hotels[l]?.key===resortKey))
const collected=id=>s.done.some(x=>x.id===id)
const progress=g=>g.ids.filter(collected).length
const complete=g=>progress(g)===g.ids.length
const filteredCards=()=>allCards().filter(x=>inArea(x.id)&&
 (type==='park'||type===x.kind)&&(!currentGoal||goals[currentGoal].ids.includes(x.id)))
function ticket(x,lifetime){
 const id=x.id,info=catalog[id],name=info?.title||x.name
 const done=collected(id),planned=s.list.some(item=>item.id===id)
 const {total,last}=lifetime.get(id)||{total:0}
 const days=last?Math.max(0,(Date.parse(today())-Date.parse(last))/86400000):null
 const art=info?artwork(id):svg(x.kind)
 const age=days==null?'Never visited':days===0?'Visited today':'Last visit '+days+(days===1?' day ago':' days ago')
 const description=name===x.name?'':' aria-description="'+esc(x.name)+'"'
 const position=s.list.findIndex(y=>y.id===id)+1
 const actionLabel=planning&&!done?(planned?'View stop '+position+', ':'Add to day, '):done&&(planning||statusFilter==='done')?'Manage ':done?'Do again, ':'Collect '
 const title=actionLabel+name+(isResort()&&info&&info.land!==name?', '+info.land:'')+
   (total?', '+(total===1?'once':total+' times')+' across trips. ':' · ')+age+(info?.flag?'. '+info.flag:'')
 const scene='<span class="scene">'+art+'</span><span class="visits"><span class="times-seen" title="All trips">×'+total+'</span>'+
  (days==null?'':'<span class="last-seen" title="'+age+'">'+days+'d</span>')+
  '</span>'
 const flags=info?.flag?'<span class="flag">'+info.flag+'</span>':''
 const check=done?'<span class="badge">'+svg('done')+'</span>':''
 const markers='<span class="markers"><span class="standby-min" hidden></span>'+flags+check+'</span>'
 const action='<button class="ticket" data-act="collect:'+id+'" data-base-name="'+esc(title)+'" aria-label="'+esc(title)+'"'+description+'>'+scene+markers+
  '<span class="ticket-name">'+(isResort()&&info&&info.land!==name?'<small>'+esc(info.land)+'</small>':'')+esc(name)+'</span></button>'
 const pin=planning&&!done?'<span class="ordinal">'+(position||'+')+'</span>':done?'':'<button class="pin'+(planned?' pinned':'')+'" data-act="pin:'+id+'" aria-label="'+esc((planned?'Edit in plan, ':'Add to plan, ')+name+(isResort()&&info&&info.land!==name?', '+info.land:''))+'"'+description+'>'+svg(planned?'pinned':'add')+'</button>'
 return '<div class="stamp'+(planning&&planned?' queued':'')+(done?' collected':'')+'">'+action+pin+'</div>'
}
function options(group,labels,counts){
 const selected=group==='type'?type:statusFilter
 return Object.entries(labels).filter(([id])=>group!=='type'||id!=='park'||FieldPrefs.types).map(([id,name])=>{
  const icon=group==='type'?svg(id==='break'?'moment':water&&id==='ride'?'slide':id):''
  const count=counts?' <span id="'+id+'-total">'+counts[id]+'</span>':''
  return '<button data-act="'+group+':'+id+'" aria-pressed="'+(id===selected)+'">'+icon+name+count+'</button>'
 }).join('')
}
const control=act=>act&&document.querySelector('[data-act="'+act+'"]')
// Browser Tab navigation respects scroll padding. The category row can wrap
// when text is enlarged, so reserve the real height of the sticky controls.
const measureControls=typeof ResizeObserver==='function'&&new ResizeObserver(([entry])=>{
 if(!entry.target.isConnected)return
 document.documentElement.style.setProperty('--controls-height',entry.target.offsetHeight+'px')
})
function render(updatedStamp){
 const cards=filteredCards()
 const done=cards.filter(x=>collected(x.id)).length
 const visible=cards.filter(x=>statusFilter==='all'||collected(x.id)===(statusFilter==='done'))
 const badges=Object.values(goals).filter(complete).length
 $('trip').textContent=trip.name
 $('trip').setAttribute('aria-label',trip.name+' · My trips')
 $('trip').title='My trips · '+trip.name
 const filters='<div class="filters"><div class="types" role="group" aria-label="Experience type">'+options('type',types)+'</div>'+
 '<div class="statuses" role="group" aria-label="Trip status">'+options('status',{todo:'To do',done:'Done',all:'All'},{todo:cards.length-done,done,all:cards.length})+'</div></div>'
 const shelf='<div class="shelf">'+btn('lands',areaName(),'land-choice'+(land?' chosen':''))+
 '<button data-act="plan" aria-expanded="'+planning+'">'+svg('plan')+' Plan <b id="plan-total">'+s.list.length+'</b></button>'+
 btn('badges',svg('challenges')+' Badges '+badges,'badges')+'</div>'
 const goal=currentGoal?goals[currentGoal]:null
 const focus=goal?btn('clearGoal','✦ '+goal.name+' · '+progress(goal)+'/'+goal.ids.length+'<span>×</span>','focus-goal'):''
 // Keep the user's place and the other hit targets intact during rapid taps.
 const updated=!s.list.length&&!document.querySelector('.nextMini')&&updatedStamp&&ticketFor(updatedStamp)
 if(!overview&&updated&&!planning&&visible.length){
  const x=visible.find(item=>item.id===updatedStamp)
  const hadFocus=updated.parentElement.contains(document.activeElement)
  const focused=document.activeElement.dataset.act
  if(x){
   updated.parentElement.outerHTML=ticket(x,stats())
   if(hadFocus)feedback.focus(control(focused)||ticketFor(x.id))
  }else{
   const stamp=updated.parentElement
   const adjacent=stamp.nextElementSibling||stamp.previousElementSibling
   stamp.remove()
   if(hadFocus)feedback.focus(adjacent?.querySelector('.ticket'))
  }
  $('done-total').textContent=done
  $('todo-total').textContent=cards.length-done
  $('plan-total').textContent=s.list.length
  document.querySelector('.badges').lastChild.nodeValue=' Badges '+badges
  if(goal)document.querySelector('.focus-goal').outerHTML=focus
  window.ParkWaits?.paint()
  return
 }
 const empty=!cards.length?'<h2>No matches in this area</h2>'+btn('clearFilters','Show all experiences','link'):statusFilter==='todo'?
 '<h2>All done!</h2>'+btn('switch:done','See your stamps','link'):
 '<h2>No stamps here yet</h2>'+btn('switch:todo','See what’s left','link')
 const lifetime=stats()
 const grid=visible.length?'<section class="album">'+visible.map(x=>ticket(x,lifetime)).join('')+'</section>':'<div class="empty">'+svg('collect')+empty+'</div>'
 const old=document.querySelector('#timeline details')?.open
 const focused=document.activeElement?.dataset.act
 const index=focused?.startsWith('collect:')?[...document.querySelectorAll('.ticket')].indexOf(document.activeElement):-1
 const summary=document.activeElement.matches('#timeline summary')
 const undoFocused=document.activeElement===$('undo')&&!$('undoBar').hidden
 document.body.append($('undoBar'))
 const standby='<div id="standby" hidden><span></span><a href="https://themeparks.wiki/" target="_blank" rel="noopener noreferrer">Powered by ThemeParks.wiki</a></div>'
 document.body.classList.toggle('building',planning)
 document.body.classList.toggle('overview',overview)
 const top=overview?'<div class="shelf routeTop">'+btn('browse','‹ Stamps','link')+'<b>My day</b>'+btn('day','Time','link')+'</div>':filters+shelf
 const content=overview?'<section id="timeline">'+agenda()+'</section>':(!planning?upNext():'')+focus+hotelInfo()+standby+grid
 $('body').dataset.day=s.date
 $('body').innerHTML='<div class="collect-controls">'+top+'</div>'+content+(planning?tray():'')
 window.ParkWaits?.paint()
 if(old&&document.querySelector('#timeline details'))document.querySelector('#timeline details').open=true
 document.querySelector('.shelf').append($('undoBar'))
 if(measureControls){
   measureControls.disconnect()
   measureControls.observe(document.querySelector('.collect-controls'))
 }
 if(undoFocused)feedback.focus($('undo'))
 else if(summary)feedback.focus(document.querySelector('#timeline summary')||control('plan'))
 else if(focused&&document.activeElement===document.body){
   const next=index>=0&&visible[Math.min(index,visible.length-1)]
   const replacement=control(focused)||(next&&ticketFor(next.id))||
     (planning&&document.querySelector('#timeline [data-act="custom"]'))||
     document.querySelector('.empty button')||control('status:'+statusFilter)
   feedback.focus(replacement)
 }
}
function badges(){
 modal('Challenges',Object.entries(goals).map(([id,g])=>{
  const pictures=g.ids.map(key=>'<span class="mini'+(collected(key)?' hit':'')+'">'+artwork(key,label(key))+'</span>').join('')
  return btn('goal:'+id,'<span class="medal">'+svg(complete(g)?'done':g.icon)+'</span><span class="grow"><strong>'+g.name+'</strong><span class="previews">'+pictures+'</span></span><span class="goal-score">'+(complete(g)?'Earned':progress(g)+' / '+g.ids.length)+'</span>','goal '+id+(complete(g)?' earned':''))
 }).join(''))
}
function redraw(b){
 const pinned=document.querySelector('.collect-controls').getBoundingClientRect().top<=0
 $('sheet').close()
 $('undoBar').hidden=true
 render()
 if(pinned)window.scrollTo(0,$('body').offsetTop)
 if(b)document.querySelector('[data-act="'+b.dataset.act+'"]')?.focus({preventScroll:true})
}
function resetTypes(){
 type=defaultKind();land=0;currentGoal=undefined
}
function chooseLand(){
 drawAreas()
 $('sheet').querySelector('.top').after(Object.assign(document.createElement('button'),{
  className:'pick-next',textContent:'✦ What fits next?'
 }))
 $('sheet').querySelector('.pick-next').dataset.act='suggest'
}
function suggestStops(){
 const visits=stats(),plan=itinerary()
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts()
 const t=Object.fromEntries(parts.map(x=>[x.type,x.value]))
 const live=s.date===t.year+'-'+t.month+'-'+t.day
 const now=live?+t.hour*60+Number(t.minute):s.start
 const fixed=plan.filter(x=>x.pin!=null).sort((a,b)=>a.pin-b.pin)[0]
 const room=fixed?fixed.pin-now-s.gap:Infinity
 const later=new Set(s.later.map(x=>x.id))
 const ranked=[]
 for(const id of order){
  if(!inArea(id)||collected(id)||later.has(id))continue
  const item=catalog[id],planned=plan.find(x=>x.id===id)
  const wait=live?window.ParkWaits?.minutes?.(id):null
  const duration=Math.max(planned?.min??item.min,wait==null?0:wait+10)
  if(planned?.pin!=null&&planned!==fixed)continue
  if(planned!==fixed&&duration>room)continue
  const goal=Object.values(goals).find(g=>g.ids.includes(id)&&progress(g)===g.ids.length-1)
  const prior=visits.get(id)
  const reasons=[]
  let score=0
  if(planned){
   score+=planned===fixed&&room<=15?120:Math.max(15,48-planned.i*8)
   reasons.push(planned.pin!=null?'Set for '+clock(planned.pin):'Plan #'+(planned.i+1))
  }
  if(goal){score+=36;reasons.push('Finish '+goal.name)}
  if(wait!=null){score+=Math.max(-25,24-wait);reasons.push(wait+' min standby')}
  if(!prior){score+=9;reasons.push('New to you')}
  else reasons.push('Last visit '+prior.last)
  if(duration<=15)score+=4
  ranked.push({id,score,reasons})
 }
 const context=(land?lands[land]:destination.name)+' · '+(live?'Now '+clock(now):'Plan for '+s.date)
 const note=fixed?label(fixed.id)+' at '+clock(fixed.pin)+(room<=0?' · Check your plan first.':' · '+room+' min before your buffer.'):'Estimates only. Allow time to walk.'
 const picks=ranked.sort((a,b)=>b.score-a.score).slice(0,3).map(({id,reasons})=>
  btn('reveal:'+id,thumb({id})+'<span><strong>'+esc(label(id))+'</strong><small>'+esc(reasons.join(' · '))+'</small></span>›','stop-pick')
 ).join('')
 modal('What fits next?', '<p class="pick-note">'+esc(context)+'<br>'+esc(note)+'</p>'+
  (picks||'<p>No matching stops. Try another area or check your plan.</p>')+
  '<p class="pick-note">Tap a pick to find its stamp. Check hours and access before heading over.</p>'+
  btn('lands','Change area','pick-next')+(land?btn('land:'+land,'Browse '+esc(lands[land]),'pick-next'):''))
}
function drawAreas(){
 if(isResort()){
  const choices=lands.map((name,i)=>btn('land:'+i,(i?thumb({id:destination.hotels[name].key+'visit'}):'')+name+(i?'<small>'+Object.keys(catalog).filter(id=>stopPlace(id)===name&&collected(id)).length+' of 4</small>':'')+(i===land?' ✓':''),'btn'+(i===land?' main':'')))
  modal('Choose a resort','<div class="area-picker hotels">'+choices.join('')+'</div>')
  return
 }
 if(epcot){
  const areas=lands.map((name,i)=>btn('land:'+i,name+(land===i?' ✓':''),'btn'+(land===i?' main':'')))
  modal('Choose an area','<div class="area-picker">'+areas.slice(0,5).join('')+'</div><h3>World Showcase pavilions</h3><div class="area-picker countries">'+areas.slice(5).join('')+'</div>')
  return
 }
 modal(park==='kingdom'?'Choose a land':'Choose an area','<div class="area-picker">'+lands.map((name,i)=>btn('land:'+i,name+(land===i?' ✓':''),'btn'+(land===i?' main':''))).join('')+'</div>')
}

const liveVisits=id=>s.events.filter(e=>e.stop===id&&!e.back)
const ticketFor=id=>document.querySelector('[data-act="collect:'+id+'"]')
function logStop(id,card,timing){
 const repeat=s.done.find(x=>x.id===id)
 const source=['list','later'].find(k=>s[k].some(x=>x.id===id))
 const index=source?s[source].findIndex(x=>x.id===id):-1
 const earned=Object.values(goals).filter(g=>!repeat&&g.ids.includes(id)&&progress(g)===g.ids.length-1)
 const name=label(id),from=(card||document.querySelector('#timeline .next'))?.getBoundingClientRect()
 previous=structuredClone(s)
 const record=repeat||(source?s[source].splice(index,1)[0]:make(id))
 if(timing)Object.assign(record,timing)
 if(!repeat&&source)Object.assign(record,{source,index})
 const now=new Date()
 const at=now.getHours()*60+now.getMinutes()
 record.end=at
 s.events.push({id:crypto.randomUUID(),stop:id,date:today(),end:at})
 if(repeat)s.done.splice(s.done.indexOf(repeat),1)
 s.done.push(record)
 $('sheet').close()
 if(!save())return
 undoOrigin=document.activeElement.dataset.act||'collect:'+id
 const full=!repeat&&s.done.length===allCards().length
 const win=full||!!earned.length
 sound(id,!!repeat,win)
 render(id)
 const dest=card&&ticketFor(id)
 if(from)reward(dest,id,!!repeat,win,from)
 else if(win)pop($('plan-total'))
 const badge=earned.find(g=>g===goals[currentGoal])||earned[0]
 const msg=full?'✦ Every stamp collected!':badge?'✦ '+badge.name+' complete!'+(earned.length>1?' +1 badge':''):repeat?name+' · ×'+stats().get(id).total+' all time':name+' collected!'
 message(msg,win)
}
function pop(el){
 if(!el?.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 el.animate([{transform:'scale(.86)'},{transform:'scale(1.26) rotate(-6deg)'},{transform:'none'}],{duration:300})
}
function pin(id,b){
 const existing=s.list.find(x=>x.id===id)
 if(existing){edit(existing);return}
 const later=s.later.findIndex(x=>x.id===id)
 const start=b.getBoundingClientRect()
 change(label(id)+' added to plan',()=>s.list.push(later<0?make(id):s.later.splice(later,1)[0]),id)
 travel(id,start,document.querySelector('.trayMain')||$('plan-total'))
}
function travel(id,from,target){
 if(!target||!catalog[id]||!target.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const r=target.getBoundingClientRect()
 const x=from.x+from.width/2,y=from.y+from.height/2
 const img=flyingArt(id)
 Object.assign(img.style,{width:'96px',height:'58px',left:x-48+'px',top:y-29+'px'})
 $('fx').append(img)
 const a=img.animate([{transform:'scale(.6)'},{transform:'scale(1.12) rotate(-6deg)',offset:.25},
 {transform:'translate('+(r.x+r.width/2-x)+'px,'+(r.y+r.height/2-y)+'px) rotate(7deg) scale(.15)',opacity:.5}],{duration:410,easing:'ease-in-out'})
 a.onfinish=()=>{img.remove();pop(target)}
}
function returnVisit(id,one=false){
 const stop=s.done.find(x=>x.id===id)
 if(!stop)return
 const visits=liveVisits(id)
 previous=structuredClone(s)
 if(one&&visits.length>1){
  s.events.splice(s.events.indexOf(visits.at(-1)),1)
  stop.end=visits.at(-2).end
  s.done.sort((a,b)=>a.end-b.end)
 }else{
  // Returning a stamp changes this trip's checkmark, never its lifetime stats.
  visits.forEach(e=>e.back=true)
  s.done.splice(s.done.indexOf(stop),1)
  if(stop.source||!catalog[id])s[stop.source||'later'].splice(stop.index??0,0,stop)
  delete stop.source;delete stop.index;delete stop.end
 }
 $('sheet').close()
 if(!save())return
 undoOrigin=document.activeElement.dataset.act||'collect:'+id
 render(id);sound('remove')
 message(label(id)+(one?' · One visit undone':' · Back in To do'))
}
function manageVisit(id,b){
 const visits=liveVisits(id)
 if(!visits.length)return
 sound('bling')
 $('undoBar').hidden=true
 const d=$('pick')
 $('pick-art').innerHTML=b.querySelector('.scene').innerHTML
 $('pick-name').textContent=label(id)
 $('pick-stats').textContent=visits.length+' this trip · '+stats().get(id).total+' all time'
 $('less').hidden=visits.length<2
 $('again').onclick=()=>{
  d.close()
  logStop(id,b)
 }
 function back(one){
  const origin=$('pick-art').getBoundingClientRect()
  d.close()
  returnVisit(id,one)
  travel(id,origin,one?ticketFor(id):$('todo-total'))
 }
 $('back').onclick=()=>back(false)
 $('less').onclick=()=>back(true)
 const from=b.getBoundingClientRect()
 d.showModal()
 if(d.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const to=$('pick-art').getBoundingClientRect()
  $('pick-art').animate([{transform:'translate('+(from.x+from.width/2-to.x-to.width/2)+'px,'+(from.y+from.height/2-to.y-to.height/2)+'px) scale(.6)'},{transform:'scale(1.05) rotate(-3deg)'},{transform:'none'}],{duration:220,easing:'ease-out'})
 }
}
$('cancel').onclick=()=>$('pick').close()
$('pick').onclick=e=>{if(e.target===$('pick'))$('pick').close()}

let audio,output,sequence=0
const melodies={cruise:[62,69,74,78],whip:[78,81,86,90],tiki:[81,78,83,86],lunch:[66,74,76,81],tree:[69,74,78,86],pause:[74,78,81],photo:[81,86,90],carpet:[71,78,81,83,90]}
async function sound(id,repeat,win){
 const seq=++sequence
 try{
   if(localStorage.getItem('plate-trip.sound.v1')==='off')return
   audio??=new (window.AudioContext||window.webkitAudioContext)()
   if(audio.state!=='running')await audio.resume()
   if(seq!==sequence)return
   const start=audio.currentTime
   if(output)output.gain.setTargetAtTime(0,start,.018)
   const master=output=audio.createGain()
   master.connect(audio.destination)
   let voices=0
   function ring(note,t,len,amp,type='sine'){
    const osc=audio.createOscillator(),g=audio.createGain(),a=start+t
    osc.type=type
    osc.frequency.value=440*2**((note-69)/12)
    g.gain.setValueAtTime(.0001,a)
    g.gain.exponentialRampToValueAtTime(amp,a+.006)
    g.gain.exponentialRampToValueAtTime(.0001,a+len)
    osc.connect(g).connect(master)
    voices++
    osc.onended=()=>{osc.disconnect();g.disconnect();if(--voices===0){master.disconnect();if(master===output)output=null}}
    osc.start(a);osc.stop(a+len+.01)
   }
   const tunes=Object.values(melodies)
   const notes=id==='bling'?[86,93]:id==='move'?[74,81,86]:id==='remove'?[83,76,79]:repeat?(seq%2?[78,86]:[74,81]):melodies[id]||tunes[seq%tunes.length]
   ring(53,0,.105,.11,'triangle')
   notes.forEach((n,i)=>{
     const t=i*.085
     ring(n,t,.32,.087,id==='tiki'||id==='cruise'?'triangle':'sine')
     ring(n+12,t,.14,.025)
   })
   if(win){
    ;[74,78,81,86,90,93].forEach((n,i)=>ring(n,.35+i*.078,.55,.065,'triangle'))
    ;[50,62,69,78].forEach(n=>ring(n,.74,.86,.055))
   }
 }catch{/* The collection still works without audio. */}
}
function reward(card,id,repeat,win,r){
 const layer=$('fx')
 if(!layer.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return

 const bounce=(node,a)=>node.animate([{transform:'scale(.92)'},{transform:'scale('+a+') rotate(-3deg)'},{transform:'none'}],{duration:330,easing:'ease-out'})
 if(card)bounce(card.querySelector('.scene'),repeat?1.03:1.08)
 if(card)pop(card.querySelector('.times-seen'))
 const x=r.left+r.width/2,y=r.top+r.height*.42
 function fly(el,x,y,frames,ms){
   el.style.left=x+'px';el.style.top=y+'px'
   layer.append(el)
   const animation=el.animate(frames,{duration:ms,easing:'ease-out'})
   animation.onfinish=animation.oncancel=()=>el.remove()
 }
 function shower(x,y,size,num){
   for(let i=0;i<num;i++){
     const angle=i*Math.PI*2/num,d=size*(1+.35*(i%3))
     const star=document.createElement('span')
     star.style.color=['#fff8b5','#fa4797','#10efda','#ffbe19','#8851fd'][i%5]
     star.textContent=i%3?'✦':'★'
     const dest='translate('+Math.cos(angle)*d+'px,'+Math.sin(angle)*d*.75+'px)'
     fly(star,x-9,y-9,[{transform:'scale(.2)'},{transform:dest+' scale(1.2)',offset:.5},{transform:dest+' translateY(12px) rotate(65deg)',opacity:0}],460+35*(i%4))
   }
 }
 shower(x,y,repeat?24:48,repeat?5:12)
 if(repeat){
   const point=document.createElement('span')
   point.className='pop';point.textContent='+1'
   fly(point,x-20,y-8,[{transform:'scale(.4)'},{transform:'translateY(-20px) scale(1.2)',offset:.36},{transform:'translateY(-42px)',opacity:0}],520)
 }
 const target=$('done-total')||$('goal-total')
 if(!repeat&&target&&catalog[id]){
   const t=target.getBoundingClientRect()
   if(t.top>=0&&t.bottom<innerHeight){
     const copy=flyingArt(id)
     Object.assign(copy.style,{width:'96px',height:'61px'})
     const dx=t.left+t.width/2-x,dy=t.top+t.height/2-y
     fly(copy,x-48,y-30,[{transform:'scale(.9) rotate(-7deg)'},{transform:'translate('+dx*.35+'px,'+(dy*.45-25)+'px) rotate(11deg)'},{transform:'translate('+dx+'px,'+dy+'px) scale(.33)',opacity:.6}],420)
     target.animate([{transform:'scale(1)'},{transform:'scale(1.35)'},{transform:'none'}],{delay:375,duration:320})
   }
 }
 if(win){
   pop(document.querySelector('.badges svg'))
   shower(innerWidth*.3,innerHeight*.32,80,21)
   shower(innerWidth*.7,innerHeight*.48,75,19)
 }
}




function modal(title,html){
 syncEditor=null
 $('undoBar').hidden=true
 const d=$('sheet')
 d.innerHTML='<div class="top"><h2 id="heading">'+esc(title)+'</h2>'+btn('close','×','close')+'</div>'+html
 d.querySelector('.close').setAttribute('aria-label','Close')
 if(!d.open)d.showModal()
 d.scrollTop=0
}
// Keep the form node and its text selection alive while the plan behind it
// updates. Resolve targets by identity on save, never by a stale array index.
function form(title,fields,label,submit,{current=()=>({}),describe,actions,missing,timedActions,allowed}={}){
 modal(title,'<form><div class="draft-fields">'+fields+'</div><div class="draft-note" role="status"></div>'+
   '<button class="btn wide main">'+label+'</button></form><div class="draft-actions"></div>')
 const sheet=$('sheet'),f=sheet.querySelector('form'),note=f.querySelector('.draft-note')
 const primary=f.querySelector('button'),extras=sheet.querySelector('.draft-actions')
 const tripId=trip.id,initial=current()
 let reviewed,pending
 function restore(){
  reviewed=null;pending=''
  f.classList.remove('comparing')
  primary.textContent=label
  note.textContent=''
  const saved=tripId===trip.id&&current()
  primary.disabled=!saved
  extras.innerHTML=saved&&actions?actions():''
  if(!saved){
   note.textContent=tripId!==trip.id?'The active trip changed. Your draft is still here.':missing
   return
  }
  if(describe&&Object.keys(initial).some(k=>initial[k]!==saved[k])){
   note.textContent='Saved in another tab · '+describe(saved)
  }
 }
 syncEditor=restore
 restore()
 // Direction and save-for-later buttons share validation, conflict review
 // and one Undo snapshot with Save changes. Removing still discards the stop.
 if(timedActions)extras.addEventListener('click',e=>{
  const action=e.target.closest('[data-act]')?.dataset.act.split(':')[0]
  if(!Object.hasOwn(timedActions,action))return
  e.stopPropagation()
  if(f.reportValidity())commit(action)
 })
 f.onsubmit=e=>{e.preventDefault();commit(pending)}
 function commit(action,keepSaved=false){
  // Also catch a recent save whose storage event has not arrived yet.
  refresh(true)
  const saved=tripId===trip.id&&current()
  if(!saved){restore();return}
  if(action&&!allowed(action)){
   restore()
   note.textContent='The order changed in another tab. Check the stop before moving it.'
   return
  }
  const draft=Object.fromEntries(new FormData(f))
  const next={...draft}
  let conflict=false
  for(const field of Object.keys(initial)){
   if(draft[field]===initial[field])next[field]=saved[field]
   else if(saved[field]!==initial[field]&&saved[field]!==draft[field])conflict=true
  }
  const choice=JSON.stringify([action,saved,next])
  if(conflict&&reviewed!==choice){
   reviewed=choice;pending=action
   f.classList.add('comparing')
   note.textContent=action?'The timing changed in another tab. Which timing should we use to '+timedActions[action]+'?':
    'The timing changed in another tab. Which version should we keep?'
   note.tabIndex=-1
   primary.innerHTML='<strong>Save my timing</strong>'+esc(describe(next))
   extras.innerHTML='<button type="button" class="btn wide saved-time"><strong>Keep saved timing</strong>'+esc(describe(saved))+'</button>'+
     '<button type="button" class="link wide revise">Back to editing</button>'
   extras.querySelector('.saved-time').onclick=()=>action?commit(action,true):sheet.close()
   extras.querySelector('.revise').onclick=()=>{restore();f.querySelector('input').focus()}
   note.focus({preventScroll:true});sheet.scrollTop=0
   return
  }
  submit(keepSaved?saved:next,action)
 }
}
const duration=x=>'<label>Minutes, including wait<input type="number" min="1" max="'+Math.max(720,x.min)+'" name="min" required value="'+x.min+'"></label>'
function edit(x){
 const id=x.id,stop=()=>s.list.find(t=>t.id===id)
 const allowed=action=>{
  const i=s.list.findIndex(t=>t.id===id)
  return i>=0&&(action!=='up'||i>0)&&(action!=='down'||i<s.list.length-1)
 }
 const options={
  allowed,
  timedActions:{up:'move it earlier',down:'move it later',later:'save it for later',done:'mark it complete'},
  current(){
   const item=stop()
   return item&&{min:String(item.min),pin:item.pin==null?'':val(item.pin)}
  },
  describe:v=>v.min+' min · '+(v.pin?'fixed at '+clock(minutes(v.pin)):'flexible start'),
  missing:'This stop left the plan in another tab. Your draft is here for reference.',
  actions(){
   const sort=(allowed('up')?btn('up:'+id,'↑ Earlier'):'')+(allowed('down')?btn('down:'+id,'↓ Later'):'')
   return (sort?'<div class="tools">'+sort+'</div>':'')+btn('later:'+id,'Save for later','btn wide')+
     btn('done:'+id,'Mark complete','btn wide')+btn('remove:'+id,'Remove from plan','btn wide danger')
  }
 }
 form(x.name,duration(x)+'<label>Fixed start · leave blank for flexible<input type="time" name="pin" value="'+(x.pin!=null?val(x.pin):'')+'"></label>',
  'Save changes',(v,action)=>{
   const timing={min:+v.min,pin:v.pin?minutes(v.pin):undefined}
   if(action==='done'){logStop(id,null,timing);return}
   change(action==='later'?'Saved for later':action?'Order updated':'Stop updated',()=>{
    const index=s.list.indexOf(stop())
    const item=Object.assign(s.list[index],timing)
    if(!action)return
    s.list.splice(index,1)
    if(action==='later')s.later.push(item)
    else s.list.splice(index+(action==='up'?-1:1),0,item)
   })
  },options)
}

document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return
 const [action,id]=b.dataset.act.split(':'),i=s.list.findIndex(x=>x.id===id),x=s.list[i]
 switch(action){
 case 'collect':
  if(planning){planTap(id,b);break}
  if(statusFilter==='done')manageVisit(id,b)
  else logStop(id,b)
  break
 case 'pin':pin(id,b);break
 case 'type':type=id;currentGoal=undefined;redraw(b);break
 case 'switch':case 'status':statusFilter=id;redraw(b);break
 case 'lands':chooseLand();break
 case 'suggest':suggestStops();break
 case 'reveal':{
  type=FieldPrefs.types?'park':catalog[id].kind;currentGoal=undefined;statusFilter='all'
  redraw()
  const card=ticketFor(id)
  card?.scrollIntoView({block:'center'})
  card?.focus({preventScroll:true})
  card?.closest('.stamp')?.classList.add('suggested-stop')
  break
 }
 case 'land':FieldPrefs.manual();land=+id;if(currentGoal)type=defaultKind();currentGoal=undefined;redraw();window.scrollTo(0,0);break
 case 'clearFilters':resetTypes();redraw();break
 case 'plan':if(planning)showDay();else{planning=true;render();pop(document.querySelector('.trayMain'));sound('bling')}break
 case 'overview':showDay();break
 case 'start':leaveDay(true);sound('bling');break
 case 'browse':leaveDay(false);break
 case 'dismiss':hiddenTip=tipKey(itinerary());render();feedback.focus(control('day'));break
 case 'badges':badges();break
 case 'goal':resetTypes();type='park';currentGoal=id;statusFilter='all';redraw();break
 case 'clearGoal':type=defaultKind();currentGoal=undefined;redraw();break
 case 'day':day();break
 case 'close':$('sheet').close();break
 case 'edit':case 'details':if(x)edit(x);break
 case 'group':if(x)reorder(id,i-1);break
 case 'finish':logStop(s.list[0].id);break
 case 'custom':{
  const anchor=()=>s.list.findIndex(stop=>stop.id===id)
  const options=x?{current:()=>anchor()>=0?{}:null,missing:'This stop left the plan in another tab. Your travel idea is here for reference.'}:{}
  form(x?'Travel time':'Custom stop','<label>Name<input name="name" required maxlength="60" pattern=".*\\S.*" value="'+(x?esc('Travel to '+stopPlace(id)):'')+'" placeholder="e.g. Meet up for lunch"></label>'+duration({min:25})+'<label>Fixed start (optional)<input name="pin" type="time"></label>','Add to day',v=>change('Added to day',()=>s.list.splice(x?anchor():s.list.length,0,{id:String(Date.now()),name:v.name.trim(),kind:'break',min:+v.min,pin:v.pin?minutes(v.pin):undefined})),options);break
 }
 case 'delay':if(s.list[0]?.min<=705)change('Added 15 minutes',()=>s.list[0].min+=15);else message('Maximum 720 minutes per stop');break
 case 'fit':{
  const anchor=itinerary().find(y=>y.pin!=null&&y.slack>0)
  if(anchor&&anchor.i<i&&anchor.slack>=x.min+s.gap)change('Moved before '+clock(anchor.begin),()=>{s.list.splice(i,1);s.list.splice(anchor.i,0,x)})
  break
 }
 case 'shift':change('Order updated',()=>{const [move]=s.list.splice(i-1,1);s.list.splice(i,0,move)});break
 case 'restore':change('Back in your day',()=>s.list.push(...s.later.splice(s.later.findIndex(y=>y.id===id),1)));break
 case 'remove':change('Stop removed',()=>s.list.splice(i,1));break

 case 'history':{
  const stop=s.done.find(y=>y.id===id)
  const visit=liveVisits(id).at(-1).id
  const current=()=>liveVisits(id).at(-1)
  form(stop.name,'<p>'+liveVisits(id).length+' this trip</p><label>Last finish time<input type="time" name="end" required value="'+val(stop.end)+'"></label>','Save time',v=>change('Time updated',()=>{
    const item=s.done.find(y=>y.id===id)
    item.end=minutes(v.end)
    current().end=item.end
    s.done.sort((a,b)=>a.end-b.end)
  }),{
    current:()=>current()?.id===visit&&{end:val(current().end)},
    describe:v=>'Finished at '+clock(minutes(v.end)),
    actions:()=>btn('reopen:'+id,'Return to To do','btn wide'),
    missing:'The latest visit changed. Your draft is still here. Reopen the stop to edit the new visit.'
  });break}
 case 'reopen':returnVisit(id);break
 }
})
const day=()=>form(isResort()?'Resort day':'Park day','<label>Date<input type="date" required name="date" value="'+s.date+'"></label><label>Start time<input required type="time" name="start" value="'+val(s.start)+'"></label><label>Minutes between stops<input type="number" name="gap" min="0" max="120" required value="'+s.gap+'"></label><p class="muted">Use local park time. The same buffer applies between stops for walking or a quick break.</p>','Save day',v=>change('Day updated',()=>{s.start=minutes(v.start);s.date=v.date;s.gap=+v.gap}),{
 current:()=>({date:s.date,start:val(s.start),gap:String(s.gap)}),
 describe:v=>new Date(v.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})+
   ' · '+clock(minutes(v.start))+' · '+v.gap+' min between stops'
})
render()
window.activePlan=()=>planning||overview
window.addEventListener('fieldsettings',()=>{
 if(!currentGoal)type=defaultKind()
 render()
})
window.focusArea=(area,picks=false)=>{
 if(!lands[area])return
 land=area
 currentGoal=undefined
 type=defaultKind()
 statusFilter='all'
 render()
 scrollTo(0,0)
 if(picks)suggestStops()
}
window.areaEntry=/^#(around|focus)=/.test(location.hash)
if(/^#focus=\d+$/.test(location.hash)){
 window.focusArea(Number(location.hash.slice(7)))
 history.replaceState(null,'',location.pathname+location.search)
}
if(/^#around=\d+$/.test(location.hash)){
 const area=Number(location.hash.slice(8))
 if(lands[area]){
  land=area
  render()
  modal('What fits next?', '<p class="pick-note" id="matching" role="status">Checking your day and wait times…</p>')
  const matching=$('matching')
  Promise.race([window.ParkWaits?.ready,new Promise(resolve=>setTimeout(resolve,850))]).then(()=>{
   if(matching.isConnected&&$('sheet').open)suggestStops()
  })
 }
 history.replaceState(history.state,'',location.pathname+location.search)
}
