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
 // ThemeParks.wiki park children, matched by the existing attraction IDs.
 // Only fixed public landmarks are bundled. A user's fix never leaves this callback.
 const landmarks={"kingdom":{"astro":[28.41849,-81.57899],"barnstormer":[28.42077,-81.57839],"thunder":[28.41996,-81.58464],"buzz":[28.41829,-81.57941],"pianist":[28.41811,-81.58142],"bears":[28.41879,-81.58372],"dans":[28.41741,-81.58122],"cavalcade":[28.41686,-81.58119],"fantasyparade":[28.41895,-81.58379],"starlight":[28.41686,-81.58119],"dumbo":[28.42051,-81.57895],"belle":[28.42099,-81.58093],"frozen":[28.41921,-81.5812],"presidents":[28.41945,-81.58232],"happily":[28.41917,-81.5812],"mansion":[28.4202,-81.58288],"smallworld":[28.42048,-81.58204],"jingle":[28.41798,-81.58344],"tea":[28.42002,-81.57982],"carpet":[28.41843,-81.58347],"vehicles":[28.41687,-81.58151],"pooh":[28.42021,-81.58027],"ariel":[28.42089,-81.57961],"princesses":[28.42005,-81.58092],"mickey":[28.41673,-81.58075],"visiting":[28.42007,-81.58089],"faire":[28.41917,-81.5812],"merriest":[28.41921,-81.58123],"christmasparade":[28.41695,-81.58147],"philharmagic":[28.42003,-81.58148],"christmasfireworks":[28.41942,-81.58089],"laugh":[28.4184,-81.57974],"pan":[28.42026,-81.58189],"pirates":[28.41797,-81.58423],"carousel":[28.42017,-81.58125],"mine":[28.42037,-81.58031],"space":[28.41883,-81.5782],"tree":[28.41843,-81.5828],"bayou":[28.41942,-81.58498],"speedway":[28.41937,-81.5793],"peoplemover":[28.41815,-81.57903],"tron":[28.41962,-81.57798],"mermaid":[28.42112,-81.57998],"railfantasy":[28.42093,-81.57837],"railfrontier":[28.41969,-81.58508],"railmain":[28.41654,-81.5812],"tiki":[28.41823,-81.58374],"flag":[28.41686,-81.58119],"progress":[28.41803,-81.57901],"circusdaring":[28.42128,-81.57893],"circusdashing":[28.42128,-81.57893]},"epcot":{"eearth":[28.37558,-81.5494],"etest":[28.37323,-81.54749],"ecosmic":[28.3749,-81.54784],"emission":[28.37393,-81.54716],"enemo":[28.3749,-81.55085],"eamerica":[28.37359,-81.55225],"efigment":[28.37299,-81.5514],"efiesta":[28.37165,-81.54737],"efrozen":[28.37074,-81.54653],"eremy":[28.36825,-81.5531],"eglimmer":[28.37424,-81.5523],"eluminous":[28.36976,-81.54712],"eadventure":[28.36752,-81.54945],"eplanet":[28.3743,-81.55214],"esingalong":[28.36886,-81.55298],"ecanada":[28.37169,-81.55196],"ecommand":[28.37054,-81.55249],"eshorts":[28.37263,-81.55115],"emill":[28.3712,-81.55151],"egazebo":[28.36865,-81.54658],"efrance":[28.36886,-81.55298],"ejam":[28.3741,-81.55043],"ematsu":[28.36786,-81.55039],"echina":[28.36979,-81.54638],"epubmusic":[28.37047,-81.55168],"esergio":[28.36787,-81.54818],"eturtle":[28.37525,-81.55105],"eacro":[28.36788,-81.54822],"ejoyful":[28.37363,-81.54975],"esisters":[28.37097,-81.54713],"easha":[28.37188,-81.54885],"epals":[28.3739,-81.54991],"eimagine":[28.37277,-81.55128],"ecaballero":[28.37119,-81.5473],"epluto":[28.37557,-81.54969],"eaurora":[28.36876,-81.55212],"emulan":[28.36986,-81.54619]},"animal":{"safari":[28.35933,-81.59228],"everest":[28.35848,-81.58738],"kali":[28.35878,-81.58894],"flight":[28.35555,-81.59215],"navi":[28.35526,-81.59164],"train":[28.35981,-81.59142],"feather":[28.35879,-81.59006],"lionking":[28.35811,-81.59264],"nemo":[28.3574,-81.58746],"band":[28.35873,-81.59195],"drums":[28.35873,-81.59193],"viva":[28.35712,-81.58967],"awake":[28.35799,-81.5906],"zoo":[28.35749,-81.59012],"kevin":[28.35554,-81.59008],"bluey":[28.36533,-81.58872],"outpost":[28.35797,-81.5898],"moana":[28.35709,-81.58937],"gather":[28.35742,-81.59015],"menagerie":[28.35713,-81.59037],"twilight":[28.35933,-81.59228]},"studios":{"saucers":[28.35538,-81.56238],"railway":[28.35668,-81.56057],"falcon":[28.35389,-81.56169],"roller":[28.35971,-81.56059],"slinky":[28.35625,-81.56279],"stars":[28.3557,-81.55889],"rise":[28.35488,-81.56046],"mania":[28.3564,-81.56189],"beauty":[28.35892,-81.5596],"holiday":[28.35892,-81.5596],"clubhouse":[28.35792,-81.56073],"movie":[28.35696,-81.56042],"villains":[28.35987,-81.56095],"fantasmic":[28.36123,-81.55823],"firstorder":[28.35433,-81.56256],"frozen":[28.35682,-81.55969],"drums":[28.35581,-81.56234],"hollygroove":[28.35727,-81.5602],"indiana":[28.35667,-81.55861],"mermaid":[28.35749,-81.56085],"studiofilm":[28.35793,-81.56105],"records":[28.35727,-81.5602],"vacation":[28.35632,-81.55903],"wonderful":[28.35696,-81.56042],"carpet":[28.35607,-81.55948],"edna":[28.35609,-81.56074],"joy":[28.35637,-81.56084],"olaf":[28.35607,-81.55916],"toys":[28.35618,-81.56207],"tower":[28.35955,-81.55977]},"blizzard":{"chair":[28.35219,-81.57425],"summit":[28.35192,-81.57583],"slush":[28.35187,-81.57578],"team":[28.35197,-81.57591],"snow":[28.35144,-81.57569],"toboggan":[28.35171,-81.57577],"dipper":[28.35122,-81.57568],"runoff":[28.35146,-81.5761],"bay":[28.35139,-81.57458],"creek":[28.35134,-81.57368],"tikes":[28.35294,-81.57457],"patrol":[28.35226,-81.57535]},"typhoon":{"surf":[28.36591,-81.52996],"creek":[28.36604,-81.52875],"bay":[28.3654,-81.52984],"kids":[28.36507,-81.53051],"mayday":[28.36562,-81.53052],"gangplank":[28.36574,-81.53055],"keelhaul":[28.36549,-81.53051],"humunga":[28.36658,-81.53032],"storm":[28.36679,-81.53043],"gusher":[28.36669,-81.5283],"adventure":[28.3668,-81.5288]}}
 const locate=document.createElement('div')
 locate.className='nearby-park'
 locate.innerHTML='<button type="button">◎ Find my park</button><span role="status">One location check on this device. Nothing saved.</span>'
 dialog.querySelector('.destinations').before(locate)
 const [find,result]=locate.children
 let request=0
 dialog.addEventListener('close',()=>{
  request++
  find.disabled=false
  result.textContent='One location check on this device. Nothing saved.'
 })
 find.onclick=()=>{
  const token=++request
  const active=()=>dialog.open&&token===request
  const finish=text=>{
   if(!active())return
   find.disabled=false
   result.textContent=text
  }
  const fail=e=>finish(e?.code===1?'Location is off. Pick a park below.':'No location fix. Pick a park below or retry.')
  if(!navigator.geolocation)return fail()
  find.disabled=true
  result.textContent='Checking nearby rides…'
  try{navigator.geolocation.getCurrentPosition(({coords:c})=>{
   if(!active())return
   if(!(c.accuracy<=180))return finish('Location is too broad. Pick a park below.')
   const points=[]
   for(const [p,items] of Object.entries(landmarks))for(const [id,[lat,lon]] of Object.entries(items)){
    const meters=Math.hypot((lat-c.latitude)*111200,(lon-c.longitude)*97800)
    if(meters<=430&&catalogs[p][id])points.push({p,meters,area:catalogs[p][id].land})
   }
   points.sort((a,b)=>a.meters-b.meters)
   const best=points[0]
   if(!best)return finish('No nearby park match. Choose a destination below.')
   const {p,area,meters}=best
   if(points.some(x=>x.p!==p&&x.meters-meters<c.accuracy*2))return finish('Between parks? Choose one below.')
   const index=PARKS[p].lands.indexOf(area)+1
   const precise=index>0&&meters<=150&&c.accuracy<=75&&!points.some(x=>x.area!==area&&x.meters-meters<c.accuracy)
   finish('Near '+PARKS[p].name+' ')
   const a=document.createElement('a')
   a.href=parkURL(p)+'#around='+(precise?index:0)
   a.textContent=(precise?area:'See picks')+' →'
   result.append(a)
  },fail,{timeout:10000,maximumAge:0,enableHighAccuracy:true})}catch{fail()}
 }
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
