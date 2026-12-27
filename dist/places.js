// Shared by the plate and park pages. The selected trip follows this tab.
window.ParkTrips=(()=>{
 const key='plate-trip.trips.v1', selection='plate-trip.current'
 const selected=()=>{try{return sessionStorage.getItem(selection)}catch{return null}}
 function select(id){try{sessionStorage.setItem(selection,id)}catch{}}
 // Keep the last known on-disk version separate from unsaved progress. Missing
 // storage on first launch is different from a read error or damaged content.
 function storage(warning){
  let snapshot,blocked=false
  function protect(){
   blocked=true
   warning.textContent='Saved trips couldn’t be loaded safely. Changes stay in this tab. Keep it open and check your trips in another tab.'
   warning.hidden=false
  }
  function read(){
   if(blocked)return null
   try{
    const raw=localStorage.getItem(key)
    if(raw===null&&snapshot===undefined){snapshot=null;return null}
    if(raw===null&&snapshot===null)return null
    const item=JSON.parse(raw)
    if(raw!==snapshot&&!(Array.isArray(item)&&item.length===0))checkTrips(item)
    snapshot=raw
    return item
   }catch{protect();return null}
  }
  function write(items){
   if(blocked)throw Error('Saved trips unavailable')
   const data=JSON.stringify(items)
   try{
    if(localStorage.getItem(key)!==snapshot)throw Error('Trip data changed')
   }catch(e){protect();throw e}
   localStorage.setItem(key,data)
   snapshot=data
  }
  return {read,write,get blocked(){return blocked}}
 }
 const today=()=>{
  const d=new Date()
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 }
 // Plate hunts roll over independently so a multi-day park plan stays put.
 const dailyId=()=> 'daily-'+today()
 const isDaily=id=>/^daily-\d{4}-\d{2}-\d{2}$/.test(id)
 function plateId(){
  try{
   const choice=JSON.parse(sessionStorage.getItem('plate-trip.plate-choice'))
   if(choice?.day===today() && typeof choice.id==='string')return choice.id
  }catch{}
  return dailyId()
 }
 function choosePlate(id){
  try{sessionStorage.setItem('plate-trip.plate-choice',JSON.stringify({day:today(),id}))}catch{}
 }
 function parkTrip(trips){
  return trips.find(t=>t.id===selected())||trips.find(t=>!isDaily(t.id))
 }
 function empty(date){return {date,start:600,gap:10,list:[],later:[],done:[],events:[],modified:0}}
 const catalogs=Object.fromEntries(Object.entries(PARKS).map(([id,p])=>[id,p.items]))
 function validDate(date){
  if(typeof date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(date))return false
  const parsed=new Date(date+'T12:00:00Z')
  return Number.isFinite(+parsed)&&parsed.toISOString().slice(0,10)===date
 }
 // Older trips can have a spotted list without individual sightings.
 // Check the whole file before accepting any one trip, including inactive ones.
 function checkTrips(items,codes){
  const require=ok=>{if(!ok)throw Error('Invalid saved trips')}
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
  const code=x=>typeof x==='string'&&(codes?codes.has(x):/^[A-Z]{2}$/.test(x))
  const unique=new Set()
  require(Array.isArray(items)&&items.length)
  for(const t of items){
   require(object(t)&&typeof t.id==='string'&&t.id&&!unique.has(t.id)&&typeof t.name==='string'&&t.name.trim())
   unique.add(t.id)
   require(validDate(t.start)&&(t.end===''||validDate(t.end)&&t.end>=t.start))
   require(Array.isArray(t.spotted)&&t.spotted.every(code))
   if(t.lastSeen!=null){
    require(object(t.lastSeen))
    for(const [c,d] of Object.entries(t.lastSeen))require(code(c)&&validDate(d))
   }
   if(t.sightings!=null){
    require(object(t.sightings))
    for(const [c,list] of Object.entries(t.sightings)){
     require(code(c)&&Array.isArray(list)&&list.length)
     const ids=new Set()
     for(const e of list){
      require(object(e)&&typeof e.id==='string'&&e.id&&!ids.has(e.id))
      require(validDate(e.date)||(e.id==='legacy'&&e.date===null))
      require(e.lifetimeOnly==null||typeof e.lifetimeOnly==='boolean')
      ids.add(e.id)
     }
    }
   }
   for(const park of Object.keys(catalogs))if(t[park]!=null)validate(t[park],validDate,park)
  }
 }
 function validate(s,validDate,park){
  const ensure=ok=>{if(!ok)throw Error('Invalid park day')}
  const minutes=x=>Number.isSafeInteger(x)&&x>=0&&x<1000000
  const valid=id=>typeof id==='string'&&(Object.hasOwn(catalogs[park],id)||/^\d{10,18}$/.test(id))
  ensure(s&&validDate(s.date)&&minutes(s.start)&&s.start<1440&&minutes(s.gap)&&s.gap<=120&&Number.isSafeInteger(s.modified))
  const ids=new Set()
  for(const list of [s.list,s.later,s.done]){
   ensure(Array.isArray(list))
   for(const x of list){
    // Previous releases let +15 min extend an existing stop beyond the form limit.
    ensure(x&&valid(x.id)&&!ids.has(x.id)&&typeof x.name==='string'&&x.name.length<=250&&['ride','show','food','meet','break','shop'].includes(x.kind)&&minutes(x.min)&&x.min>0&&(x.pin==null||minutes(x.pin)&&x.pin<1440))
    ids.add(x.id)
    if(list===s.done)ensure(minutes(x.end)&&(!x.source||['list','later'].includes(x.source))&&(x.index==null||minutes(x.index)))
   }
  }
  const eventIds=new Set(),active=new Set()
  ensure(Array.isArray(s.events))
  for(const e of s.events){
   ensure(valid(e.stop)&&typeof e.id==='string'&&e.id&&!eventIds.has(e.id)&&validDate(e.date)&&minutes(e.end)&&(!e.back||e.back===true))
   eventIds.add(e.id)
   if(!e.back)active.add(e.stop)
  }
  ensure(active.size===s.done.length&&s.done.every(x=>active.has(x.id)))
  return s
 }
 function merge(a,b){
  if(!a||!b)return a||b
  const [latest,older]=b.modified>a.modified?[b,a]:[a,b]
  const out=structuredClone(latest)
  // Keep the latest visit order, including manually corrected finish times.
  // A shared visit must not jump to the front each time the file is opened.
  const known=new Set(latest.events.map(e=>e.id))
  const returned=new Set(older.events.filter(e=>e.back).map(e=>e.id))
  const extra=older.events.filter(e=>!known.has(e.id))
  const visits=[]
  let i=0
  for(const e of out.events){
   while(i<extra.length&&(extra[i].date<e.date||extra[i].date===e.date&&extra[i].end<=e.end)){
    visits.push(extra[i++])
   }
   if(returned.has(e.id))e.back=true
   visits.push(e)
  }
  out.events=visits.concat(extra.slice(i))
  const active=new Map()
  for(const e of out.events)if(!e.back)active.set(e.stop,e)
  const records=[...out.done,...older.done]
  out.done=Array.from(active,([id,e])=>({...records.find(x=>x.id===id),end:e.end})).sort((x,y)=>x.end-y.end)
  for(const k of ['list','later'])out[k]=out[k].filter(x=>!active.has(x.id))
  return out
 }
 function parkURL(id){
  if(!Object.hasOwn(catalogs,id))return null
  return id==='kingdom'?'/park-day':'/park-day?place='+id
 }
 const places=[['plates','Parking Lot Plate Hunt','/'],...Object.entries(PARKS).map(([id,p])=>[id,p.name,parkURL(id)])]
 const requested=new URLSearchParams(location.search).get('place')
 const park=parkURL(requested)?requested:'kingdom'
 const dialog=document.createElement('dialog')
 dialog.id='places'
 dialog.setAttribute('aria-labelledby','where')
 dialog.innerHTML='<div class="place-title"><h2 id="where">Walt Disney World</h2><button aria-label="Close places">×</button></div><div class="destinations">'+places.map(([art,name,path])=>{
  const here=art===(location.pathname==='/park-day'?park:'plates')
  return '<a href="'+path+'"'+(here?' aria-current="page"':'')+'><img src="/art/'+art+'.webp" alt=""><span>'+name+'</span><small data-progress="'+art+'"></small></a>'
 }).join('')+'</div>'
 document.body.append(dialog)
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog||e.target.closest('a'))dialog.close()}
 document.getElementById('place').onclick=()=>{
  let trip,plateTrip
  try{
   const trips=JSON.parse(localStorage.getItem(key))||[]
   trip=parkTrip(trips)
   plateTrip=trips.find(t=>t.id===plateId())
  }catch{}
  for(const el of dialog.querySelectorAll('[data-progress]')){
   const id=el.dataset.progress
   if(id==='plates'){
    const count=plateTrip?.spotted?.length||0
    el.textContent=count+' spotted'
   }else{
    const done=trip?.[id]?.done||[]
    const total=Object.keys(catalogs[id]).length+['done','later','list'].reduce((n,k)=>n+(trip?.[id]?.[k]||[]).filter(x=>!Object.hasOwn(catalogs[id],x.id)).length,0)
    el.textContent=done.length+' of '+total
   }
  }
  dialog.showModal()
 }
 // Keep touch feedback short. A keyboard or switch user can take time to
 // reach Undo, and can return to the original control after using it.
 function feedback(){
  const undo=document.getElementById('undo')
  const live=document.createElement('span')
  live.className='hunt-announcement'
  live.setAttribute('role','status')
  live.setAttribute('aria-atomic','true')
  document.body.append(live)
  undo.setAttribute('aria-keyshortcuts','Control+z Meta+z')
  undo.title='Undo (Ctrl+Z or ⌘Z)'
  let keys=false
  document.addEventListener('pointerdown',()=>{keys=false},true)
  document.addEventListener('click',e=>{if(e.detail===0&&e.isTrusted)keys=true},true)
  document.addEventListener('keydown',e=>{
   keys=true
   if(e.key.toLowerCase()!=='z'||(!e.ctrlKey&&!e.metaKey)||e.shiftKey||e.altKey||
      e.defaultPrevented||e.isComposing||e.repeat||document.querySelector('dialog[open]')||
      e.target.isContentEditable||e.target.closest('input,textarea,select')||!undo.getClientRects().length)return
   e.preventDefault()
   undo.click()
  })
  function focus(el){
   if(!el)return
   el.focus({preventScroll:true})
   if(!keys)return
   const r=el.getBoundingClientRect()
   const bar=document.querySelector('.hunt-bar,.collect-controls')
   const top=bar&&!bar.contains(el)&&getComputedStyle(bar).position==='sticky'?bar.getBoundingClientRect().bottom:0
   if(r.top<top+4||r.bottom>innerHeight-4)el.scrollIntoView({block:'center',behavior:'instant'})
  }
  return {focus,get keyboard(){return keys},get hold(){return keys||document.activeElement===undo},
   announce(text){live.replaceChildren(document.createTextNode(text))}}
 }
 return {dailyId,isDaily,plateId,choosePlate,parkTrip,key,selected,select,today,empty,merge,validate,parkURL,park,catalogs,storage,checkTrips,feedback}
})()
