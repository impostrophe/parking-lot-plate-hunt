// Activities share the destination switcher. No tracking code runs in the background.
;(()=>{
'use strict'
const $=id=>document.getElementById(id)
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const get=(key,def)=>{try{return JSON.parse(localStorage.getItem('field.'+key))??def}catch{return def}}
const put=(key,v)=>{try{localStorage.setItem('field.'+key,JSON.stringify(v));return true}catch{alert('This browser could not save the change. Check storage space.');return false}}
const defaults={auto:false,types:true,voice:false}
let prefs={...defaults,...get('settings',{})}
const menu=$('places'),place=$('place')
document.querySelector('.fd-launch').onclick=()=>place.click()
const panel=document.createElement('dialog')
panel.id='field'
panel.setAttribute('aria-labelledby','field-name')
document.body.append(panel)
let screen='',beeper
let twinkle=0
function activateAudio(){
 try{
  if(localStorage.getItem('plate-trip.sound.v1')==='off')return
  beeper??=new (window.AudioContext||window.webkitAudioContext)()
  if(beeper.state!=='running')beeper.resume().catch(()=>{})
  return beeper
 }catch{}
}
const fx=(up=true,cue='')=>{
 try{
  const ctx=activateAudio()
  if(!ctx)return
  const colors={find:[[740,1109,1480],[830,1245,1660],[690,1035,1380]],copy:[[698,1047],[784,1176]],full:[[523,1046,1568,2092]],back:[[660,440]]}
  const bank=colors[cue]
  const tones=bank?bank[twinkle++%bank.length]:up?[659,988,1318]:[587,440]
  for(const [i,f] of tones.entries()){
   const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*(cue==='copy' ? .046 : .072)
   const decay=cue==='full' ? .48 : cue==='copy' ? .16 : .27
   o.frequency.value=f
   if(bank)o.frequency.exponentialRampToValueAtTime(f*(up?1.018:.946),t+.055)
   g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(bank ? .063 : .09,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+decay)
   o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+decay+.03)
  }
 }catch{}
}
const btn=(key,title,cls='')=>`<button type="button" data-f="${key}" class="${cls}">${title}</button>`
const options=(data,active)=>data.map(([v,label])=>`<option value="${esc(v)}" ${String(v)===String(active)?'selected':''}>${esc(label)}</option>`).join('')
const icons={magnets:'M4 4h5v9a3 3 0 0 0 6 0V4h5v9a8 8 0 0 1-16 0ZM4 9h5M15 9h5',
 pins:'M12 22 2 9l4-6h12l4 6zM2 9h20M8 9l4 13 4-13-4-6z',
 run:'M9 2h6m-3 0v3m7 1 2-2M12 9v5l3 1M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0Z',
 parking:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2Zm5 14V7h3a3 3 0 1 1 0 6h-3',
 settings:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z'
}
const icon=id=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[id]}"/></svg>`
const titles={magnets:'Magnets',pins:'Pins',run:'Training',parking:'Parking',settings:'Settings',merch:'Merch',creators:'Creators'}
menu.querySelector('#where').textContent='Explore'
const dock=document.createElement('div')
dock.className='field-dock'
dock.innerHTML=['pins','magnets','run','parking','settings'].map(k=>btn(k,icon(k)+titles[k])).join('')
menu.querySelector('.nearby-park').before(dock)
const coming=document.createElement('div')
coming.className='field-previews'
coming.setAttribute('role','group')
coming.setAttribute('aria-label','Coming soon')
coming.innerHTML=`<span>Coming soon</span>
 <button type="button" data-f="merch" aria-label="Merch preview">
 <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7H20L21 21H3ZM8 10V6A4 4 0 0 1 16 6V10"/></svg>Merch</button>
 <button type="button" data-f="creators" aria-label="Creators preview">
 <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="8" r="4"/><path d="M2 21Q2 14 10 14T18 21M20 3V9M17 6H23"/></svg>Creators</button>`
dock.after(coming)
const updateDock=()=>{
 dock.querySelector('[data-f=parking]').classList.toggle('active',!!get('car',null))
 dock.querySelector('[data-f=run]').classList.toggle('active',!!workout)
}
function show(key,html,keep=false){
 const top=panel.scrollTop
 menu.close()
 screen=key
 panel.onscroll=null
 panel.className='fd-'+key
 panel.innerHTML=`<div class="fd-top">${btn('menu','‹ Menu')}<strong id="field-name">${titles[key]}</strong>${btn('exit','×')}</div><div class="fd-content">${html}</div>`
 panel.querySelector('[data-f=exit]').setAttribute('aria-label','Close')
 if(!panel.open)panel.showModal()
 panel.scrollTop=keep?top:0
}
let manual=false
try{manual=sessionStorage.getItem('field.manual')==='yes'}catch{}
function override(on){
 manual=on
 try{sessionStorage.setItem('field.manual',on?'yes':'no')}catch{}
}
// One registration entry for plates, parks and the direct Explore screen.
// An existing worker can be active while its replacement is still staging.
// The active worker reports its version and the actual route inventory.
const offlineVersion='v62'
let offlineText='Checking the offline copy…',offlineMode='working',offlineCount=0,offlineTicket=0,retryJob
let registering=false
const watched=new WeakSet()
function offlineStatus(mode,text){
 offlineMode=mode;offlineText=text
 const label=$('offline-state'),button=$('offline-retry'),update=$('offline-open')
 if(!label||!button||!update)return
 label.textContent=text;label.dataset.state=mode
 button.hidden=['working','unavailable','current','new'].includes(mode)||!navigator.onLine
 button.textContent=mode==='partial'?'Restore missing files':'Try again'
 update.hidden=mode!=='new'
}
function offlineCheck(active,repair=false){
 if(!active)return offlineProblem()
 const ticket=++offlineTicket
 const channel=new MessageChannel()
 const timeout=setTimeout(()=>finish(null),repair?65000:4000)
 function finish(status){
  clearTimeout(timeout);channel.port1.close()
  if(ticket!==offlineTicket)return
  if(!status||!Number.isInteger(status.total)||status.total<1||!/^(v[0-9]+)$/.test(status.version))return offlineProblem()
  if(status.version!==offlineVersion){
   if(Number(status.version.slice(1))>Number(offlineVersion.slice(1)))
    return offlineStatus('new','A newer version is installed. Reopen Explore to use it.')
   return offlineProblem()
  }
  const summary=status.present+' of '+status.total+' files'
  if(status.present===status.total){
   clearTimeout(retryJob)
   offlineStatus('current','Ready offline · '+summary)
  }else offlineStatus('partial',summary+' saved. '+(navigator.onLine?'Restore the rest before going offline.':'Reconnect to finish setup.'))
 }
 channel.port1.onmessage=e=>finish(e.data)
 try{active.postMessage({kind:'offline-state',version:offlineVersion,repair},[channel.port2])}
 catch{finish(null)}
}
function offlineProblem(){
 offlineTicket++
 offlineStatus('retry',navigator.onLine?'Couldn’t verify this version. Keep the app open and try again.':'Reconnect to check the offline copy.')
 if(navigator.onLine&&!offlineCount){
  offlineCount++
  retryJob=setTimeout(()=>{if(navigator.onLine&&offlineMode==='retry')offlineSetup(true)},15000)
 }
}
function followInstall(reg){
 const worker=reg.installing||reg.waiting
 if(!worker||watched.has(worker))return
 watched.add(worker);offlineTicket++
 offlineStatus('working','Saving this version. Keep the app open while online.')
 const check=()=>{
  if(worker.state==='activated'||worker.state==='redundant'){
   worker.removeEventListener('statechange',check)
   if(worker.state==='activated')offlineCheck(worker)
   else if(!reg.installing||reg.installing===worker)offlineProblem()
  }
 }
 worker.addEventListener('statechange',check)
 check()
}
async function offlineSetup(retry=false){
 if(!('serviceWorker' in navigator)||location.protocol==='file:'||!window.isSecureContext)
  return offlineStatus('unavailable','Offline setup needs a supported browser and a secure site.')
 if(registering)return
 registering=true;offlineTicket++;clearTimeout(retryJob)
 offlineStatus('working',retry?'Checking for missing files…':'Checking the offline copy…')
 try{
  const sw=navigator.serviceWorker
  let reg=await sw.getRegistration('/')
  if(!reg||!reg.active&&!reg.installing&&!reg.waiting)
   reg=await sw.register('/sw.js',{updateViaCache:'none'})
  if(!watched.has(reg)){
   watched.add(reg)
   reg.addEventListener('updatefound',()=>followInstall(reg))
  }
  if(reg.installing||reg.waiting){followInstall(reg);return}
  const active=reg.active
  if(!active)return offlineProblem()
  offlineCheck(active,retry)
  if(navigator.onLine&&(retry||location.pathname==='/explore'))await reg.update().catch(()=>{})
  else if(navigator.onLine)await sw.register('/sw.js',{updateViaCache:'none'}).catch(()=>{})
 }catch{offlineProblem()}finally{registering=false}
}
function offlineRefresh(){
 if(!('serviceWorker' in navigator))return
 navigator.serviceWorker.getRegistration('/').then(reg=>{
  if(!reg?.active||reg.installing||reg.waiting)return
  offlineCheck(reg.active)
 }).catch(()=>{})
}
window.addEventListener('online',()=>{
 if(['partial','retry'].includes(offlineMode))offlineSetup(true)
 else offlineRefresh()
})
window.addEventListener('offline',()=>{
 if(['retry','partial'].includes(offlineMode))offlineStatus(offlineMode,'Reconnect to finish offline setup.')
})
offlineSetup()
function settings(){
 let audible=true
 try{audible=localStorage.getItem('plate-trip.sound.v1')!=='off'}catch{}
 const toggle=(id,label,checked,desc)=>`<label class="fd-check"><span>${label}<small>${desc}</small></span><input type="checkbox" id="${id}" ${checked?'checked':''}></label>`
 const bundle=prefs.auto&&!prefs.types?'ry':!prefs.auto&&prefs.types?'default':''
 show('settings',`<h2>Make it yours</h2><p>Choose a starting point or adjust one setting at a time.</p>
 <div class="fd-tabs">${btn('default','Default',bundle==='default'?'on':'') }${btn('ry','Ry',bundle==='ry'?'on':'')}<button disabled>Kel · TBD</button></div>
 ${toggle('fd-auto','Follow current location',prefs.auto,'Check on open, return and every 90 seconds while idle in the foreground. A manual choice pauses following until you tap Current location.')}
 ${toggle('fd-types','Show All types',prefs.types,'Off starts parks on rides, resorts on finds and Disney Springs on shops.')}
 ${toggle('fd-sound','Sound effects',audible,'Includes timer cues, stamps and plate celebrations.')}
 ${toggle('fd-voice','Spoken intervals',!!prefs.voice,'Announce changes while the timer is visible. Requires sound and browser speech support.')}
 <p>Ry turns on location and hides All types. Sound stays as you set it. Settings are local to this browser.</p>
 <button class="fd-main" data-f="apply">Done</button>
 <div class="fd-offline"><b>Offline copy</b><small role="status" id="offline-state"></small>
 <button class="fd-link" type="button" id="offline-retry" hidden>Try again</button>
 <a class="fd-link" id="offline-open" href="/explore" hidden>Reopen Explore</a></div>`)
 $('offline-retry').onclick=()=>offlineSetup(true)
 offlineStatus(offlineMode,offlineText)
 if(offlineMode!=='working')offlineRefresh()
 updateSettings()
}
function customize(auto,types){
 if(!put('settings',{auto,types}))return
 if(auto!==prefs.auto)override(false)
 prefs={...prefs,auto,types}
 window.dispatchEvent(new Event('fieldsettings'))
 settings()
}
window.FieldPrefs={get types(){return prefs.types},manual:()=>{if(prefs.auto)override(true)}}

// Section centres derived from OpenStreetMap. No device coordinates are stored.
const lots={
 kingdom:[['Woody',28.40268,-81.58316],['Simba',28.40062,-81.58312],['Mulan',28.39813,-81.58194],['Rapunzel',28.39846,-81.57986],['Peter Pan',28.40062,-81.5812],['Aladdin',28.40262,-81.58073],['Jafar',28.40255,-81.57842],['Hook',28.40063,-81.5775],['Ursula',28.39846,-81.57706],['Scar',28.40063,-81.57557],['Zurg',28.40269,-81.57623],['Cruella',28.39861,-81.5751]],
 animal:[['Butterfly',28.35201,-81.58526],['Peacock',28.35218,-81.58734],['Yeti',28.35014,-81.58492],['Giraffe',28.35012,-81.58648],['Dinosaur',28.35012,-81.58795],['Unicorn',28.35079,-81.58998]],
 epcot:[['Rocket',28.38021,-81.54564],['HeiHei',28.37854,-81.55082],['Gamora',28.37897,-81.54357],['WALL-E',28.37816,-81.54641],['Moana',28.3784,-81.54822],['Dory',28.38057,-81.54804],['Crush',28.38046,-81.55108],['EVE',28.37618,-81.54431]],
 studios:[['Minnie',28.3582,-81.55618],['Jessie',28.36019,-81.55339],['Mickey',28.35644,-81.5557],['Buzz',28.35758,-81.55325],['Olaf',28.35434,-81.55574],],
 springs:[['Strawberry',28.37323,-81.52334],['Orange Garage',28.36879,-81.52101],['Lime Garage',28.36986,-81.51544],['Mango',28.36941,-81.52246],['Grapefruit Garage',28.36851,-81.51449],['Watermelon',28.37055,-81.52455]],
 typhoon:[['Main lot',28.36543,-81.52615]],blizzard:[['Main lot',28.34881,-81.57689]]
}
const resortCenters={
 con:[28.41481,-81.57456],poly:[28.40551,-81.58535],grand:[28.41128,-81.58771],
 lodge:[28.40950,-81.57240],fort:[28.41163,-81.56198],jambo:[28.35311,-81.60303],
 kidani:[28.35434,-81.60558],beach:[28.37079,-81.55626],yacht:[28.37014,-81.55879],
 board:[28.36719,-81.55521],riv:[28.36574,-81.54219],carib:[28.36283,-81.54187],
 cor:[28.36350,-81.57168],river:[28.38672,-81.53675],fq:[28.38049,-81.53697],
 key:[28.37542,-81.53369],saratoga:[28.37763,-81.52381],pop:[28.35049,-81.54302],
 aoa:[28.35031,-81.54840],movies:[28.33598,-81.57215],music:[28.33968,-81.57279],sports:[28.34372,-81.57535]
}
const springsCenters={'Marketplace':[28.37261,-81.51470],'Town Center':[28.37024,-81.51728],'The Landing':[28.37144,-81.51882],'West Side':[28.37140,-81.52159]}
const lotName=p=>p==='kingdom'?'Magic Kingdom · TTC':PARKS[p].name
const sections=(p,name)=>options([['','Select section'],...lots[p].map(([v])=>[v,v]),['Other','Other / see note']],name)
function parking(match){
 const saved=get('car',null)
 const p=match?.p||saved?.p||(lots[ParkTrips.park]?ParkTrips.park:'kingdom')
 show('parking',`<div class="fd-scene" style="background-image:url(/art/plates.webp)"><h2>Where we parked</h2></div>
 ${saved?`<div class="fd-saved"><b>${esc(lotName(saved.p))}</b><h2>${esc(saved.section)} ${esc(saved.note)}</h2><small>${esc(saved.day)} · Saved here</small>${btn('forget','Clear spot')}</div>`:''}
 ${btn('locate','◎ Current location','fd-alt')}
 <p id="lot-tip">${match?'Near '+esc(lotName(p))+'. Confirm the sign before saving.':'Pick a lot and section. Add a row or a garage level if you like.'}</p>
 <form id="fd-car"><label>Parking lot<select id="fd-lot">${options(Object.keys(lots).map(k=>[k,lotName(k)]),p)}</select></label>
 <label>Section<select id="fd-section" required>${sections(p,match?match.section:saved?.section)}</select></label>
 <label>Row, level or landmark<input id="fd-note" maxlength="70" placeholder="e.g. Row 37, near the tram" value="${esc(match?'':saved?.note)}"></label>
 <button class="fd-main">Save this spot</button></form>
 <a class="fd-alt" href="/" data-plates>Go to plates →</a><p>Estimates only. Check posted signs. Section data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>.</p>`)
 $('fd-lot').onchange=e=>{$('fd-section').innerHTML=sections(e.target.value);$('fd-note').value='';$('lot-tip').textContent='Choose your section.';request++}
 $('fd-car').onsubmit=e=>{
  e.preventDefault()
  if(put('car',{p:$('fd-lot').value,section:$('fd-section').value,note:$('fd-note').value,day:ParkTrips.today()})){
   fx();parking();updateDock()
  }
 }
}
const find=menu.querySelector('.nearby-park button'),result=find.nextElementSibling
menu.insertAdjacentHTML('beforeend','<div class="fd-version">Collector 1.36 · <a href="/explore">Check for updates</a></div>')
const hint='Check once or choose a place below.'
find.textContent='◎ Current location'
result.textContent=hint
let request=0
const interrupted=()=>document.hidden||document.querySelector('dialog[open]')||workout||window.activePlan?.()
const here=location.pathname.startsWith('/park-day')?ParkTrips.park:'plates'
function matchLocation(c){
 const distance=(lat,lon)=>Math.hypot((lat-c.latitude)*111200,(lon-c.longitude)*97800)
 const points=[]
 for(const [area,hotel] of Object.entries(PARKS.resorts.hotels)){
  const anchor=resortCenters[hotel.key]
  if(anchor&&distance(...anchor)<260)points.push({p:'resorts',area,d:distance(...anchor)})
 }
 for(const [area,xy] of Object.entries(springsCenters)){
  const d=distance(...xy)
  if(d<230)points.push({p:'springs',area,d})
 }
 for(const [p,items] of Object.entries(ParkTrips.landmarks))for(const [id,[lat,lon]] of Object.entries(items)){
  const d=distance(lat,lon)
  if(d<=430&&PARKS[p].items[id])points.push({p,d,area:PARKS[p].items[id].land})
 }
 for(const [p,items] of Object.entries(lots))for(const [section,lat,lon] of items){
  const d=distance(lat,lon)
  if(d<=230)points.push({p,d,section})
 }
 points.sort((a,b)=>a.d-b.d)
 const first=points[0]
 if(!first||c.accuracy>180||points.some(x=>(x.p!==first.p||!!x.section!==!!first.section)&&x.d-first.d<c.accuracy))return null
 const margin=points.every(x=>(x.area===first.area&&x.section===first.section)||x.d-first.d>c.accuracy)
 if(first.section)return {p:first.p,lot:true,section:margin&&c.accuracy<=60&&first.d<=145?first.section:'',d:first.d}
 const area=margin&&first.d<=150&&c.accuracy<=75?PARKS[first.p].lands.indexOf(first.area)+1:0
 return {p:first.p,area,d:first.d}
}
function locate(mode){
 const token=++request
 const label=mode==='car'?$('lot-tip'):result
 const active=()=>token===request&&(mode==='auto'?!manual&&!interrupted():mode==='car'?panel.open&&screen==='parking':menu.open)
 const say=msg=>{if(active())label.textContent=msg}
 const fail=e=>say(e?.code===1?'Location is off. Choose manually.':'No fix. Choose manually or try again.')
 if(!navigator.geolocation)return fail()
 say('Checking your location…')
 try{navigator.geolocation.getCurrentPosition(({coords})=>{
  if(!active())return
  if(coords.accuracy>180)return say('Location is too broad. Choose manually.')
  const m=matchLocation(coords)
  if(!m)return say('No clear match. Choose manually.')
  if(mode==='car'){
   if(m.lot)parking(m)
   else say('No clear parking match. Pick a lot below.')
   return
  }
  const confident=coords.accuracy<=85&&m.d<210
  const key=m.p+':'+(m.section||m.area||'')
  if(mode==='auto'&&confident){
   if(lastFocus===key)return
   lastFocus=key
  }
  if(m.lot){
   if((mode==='auto'||mode==='current')&&confident){
    if(here!=='plates')location.replace('/#parking')
    else parking(m)
    return
   }
   say('Near '+lotName(m.p)+' ')
   const b=document.createElement('button')
   b.textContent=m.section||'Parking'
   b.onclick=()=>parking(m)
   label.append(b)
   return
  }
  const url=ParkTrips.parkURL(m.p)
  if((mode==='auto'||mode==='current')&&confident){
   menu.close()
   if(here!==m.p)location.replace(url+'#focus='+m.area)
   else window.focusArea?.(m.area)
   return
  }
  say('Near '+PARKS[m.p].name+' ')
  const a=document.createElement('a')
  a.href=url+'#around='+m.area
  a.textContent=(m.area?PARKS[m.p].lands[m.area-1]:'See picks')+' →'
  a.onclick=e=>{if(here===m.p){e.preventDefault();menu.close();window.focusArea?.(m.area,true)}}
  label.append(a)
 },fail,{timeout:10000,maximumAge:0,enableHighAccuracy:true})}catch{fail()}
}
find.onclick=()=>{override(false);locate(prefs.auto?'current':'menu')}
menu.addEventListener('close',()=>{request++;result.textContent=hint})
menu.querySelector('.destinations').addEventListener('click',e=>{if(e.target.closest('a'))override(true)})
place.addEventListener('click',()=>{
 updateDock()
 if(prefs.auto&&!manual)locate('menu')
 else result.textContent=manual&&prefs.auto?'Manual choice · tap to follow again.':hint
})
function follow(){
 if(prefs.auto&&!manual&&!interrupted())locate('auto')
}
let lastInteraction=Date.now(),lastFocus='',hiddenAt=0
document.addEventListener('pointerdown',()=>{lastInteraction=Date.now()},{passive:true})
document.addEventListener('scroll',()=>{lastInteraction=Date.now()},{passive:true})
setInterval(()=>{if(!document.hidden&&Date.now()-lastInteraction>45000)follow()},90000)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hiddenAt=Date.now();request++}
 else if(Date.now()-hiddenAt>30000)follow()
})
document.addEventListener('pointerdown',e=>{if(!menu.open&&!panel.open||e.target.closest('#fd-car'))request++},true)

// Public checklists and personal records use stable IDs. Each personal record has its own
// IndexedDB key, so a new find doesn't rewrite anyone's photo collection.
const library=[
 ['2025','Hidden Disney · Castles','Balloons|Walt & Mickey|Candy Apple|Haunted Mansion|Sorcerer Mickey|EPCOT · Chaser','🎈,✦,🍎,👻,☽,🌐'],
 ['2024','Hidden Disney · Stitch Holidays','Valentine’s Day|St. Patrick’s Day|Easter|Fourth of July|Halloween|Christmas · Chaser','♥,☘,🥚,🎆,🎃,🎄'],
 ['2022','Mickey · The Main Attraction','Space Mountain|Pirates of the Caribbean|Mad Tea Party|It’s a Small World|Enchanted Tiki Room|Peter Pan’s Flight|Regal Carrousel|Dumbo|Big Thunder Mountain|Haunted Mansion|Jungle Cruise|Castle Fireworks','🚀,⚓,☕,🌏,🪶,⭐,🎠,🐘,🚂,👻,🛶,🎆'],
 ['2019','Hidden Mickey · Ribbons','Mickey Mouse|Donald Duck|Elliot|Cheshire Cat|Flower|Ursula','✦,⚓,🐉,☾,✿,🐚'],
 ['2019','Hidden Mickey · 8-Bit','Simba|Young Simba|Pumbaa|Baymax · Chaser','☀,🐾,🌿,♥']
]
const basePins=library.flatMap(([year,set,names,marks],i)=>names.split('|').map((name,j)=>({year,set,name,id:'p'+i+'_'+j,mark:marks.split(',')[j]})))
for(const g of FieldData.pins)g.names.forEach((name,i)=>basePins.push({id:g.ids[i],set:g.set,year:g.year,name}))
const baseById=new Map(basePins.map(p=>[p.id,p]))
// Preserve old checklist links and saves when the public name is corrected.
const correctedNames=new Map(),previousNames=new Map()
for(const entry of FieldData.openIndex.records){
 const base=baseById.get(entry.id)
 if(!base||!entry.aliases?.length&&base.name===entry.name)continue
 previousNames.set(base.id,[...new Set([base.name,...(entry.aliases||[])])])
 base.name=entry.name
 correctedNames.set(base.id,base.name)
}
const currentLabel=p=>correctedNames.has(p.id)?{...p,name:correctedNames.get(p.id)}:p
const pins=new Map(basePins.map(x=>[x.id,x]))
let db,tab='all',year='',setName='',query='',undoPin,pageSize=60,pending=false,selectedPin
const colors=['#9754ec','#00a2ba','#fa7354','#e33d8b','#287de0','#22b78d']
const shade=s=>colors[Array.from(s).reduce((a,b)=>a+b.charCodeAt(0),0)%colors.length]
function token(p){
 const id=['space','pirates','tea','smallworld','tiki','pan','carousel','dumbo','thunder','mansion','cruise','christmasfireworks'][Number(p.id?.split('_')[1])]
 const n=p.id?.startsWith('p2_')?PARKS.kingdom.items[id]?.art:null
 const art=p.photo?'':n==null?(p.mark?esc(p.mark):treatBadge(p)||parkKeepsake(p)||stateArt(p)):`<i style="background-image:url(/art/kingdom${Math.floor(n/16)}.webp);background-position:${n%4*100/3}% ${Math.floor(n/4)%4*100/3}%"></i>`
 return `<span class="fd-jewel" style="--gem:${shade(p.name)}" aria-hidden="true">${p.photo?'<img alt="" src="'+p.photo+'">':art}</span>`
}
const boardOrder=(a,b)=>(a.boardIndex||0)-(b.boardIndex||0)
function transact(mode,fn){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('pins',mode),req=fn(tx.objectStore('pins'))
  tx.oncomplete=()=>resolve(req?.result)
  tx.onabort=()=>reject(tx.error)
 })
}
async function openPins(destination=''){
 show('pins','<p>Opening your case…</p>')
 try{
  if(!db)db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('field-pin-case',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('pins',{keyPath:'id'})
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
  })
  const records=await transact('readonly',s=>s.getAll())
  referenceCache=new WeakMap();cacheSize=0
  pins.clear()
  for(const p of [...basePins,...records.sort(boardOrder)])pins.set(p.id,currentLabel(p))
  if(panel.open&&screen==='pins'){
   if(location.hash.startsWith('#list='))openBoardLink()
   else if(destination.startsWith('pin='))designView(destination.slice(4))
   else if(destination==='index')indexView()
   else if(destination==='contribute')contributeView()
   else if(destination==='inspections')inspectionsView()
   else if(destination==='lens')lensView()
   else pinShelf()
  }
 }catch{show('pins','<p>Couldn’t open this device’s pin case. Allow browser storage and try again.</p>')}
}
const allPins=()=>Array.from(pins.values())
// A set index keeps Gallery usable even with a large imported collection.
let pinPriority=null
let collection='',sortPins='catalog',summary,editMode=false,toolsOpen=false,winText=''
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const nameAliases=new Map()
const labelKey=(p,name)=>JSON.stringify([p.year,p.set,name].map(norm))
for(const [id,aliases] of previousNames){
 const p=baseById.get(id)
 for(const name of aliases)nameAliases.set(labelKey(p,name),p.name)
}
const preferredName=p=>nameAliases.size&&nameAliases.get(labelKey(p,p.name))||p.name
const pinKey=p=>JSON.stringify([p.year,p.set,preferredName(p),p.variant].map(norm))
const ownedBy=p=>p.count>0
function pinTime(last){
 const days=Math.max(0,Math.round((Date.parse(ParkTrips.today())-Date.parse(last))/86400000))
 if(!Number.isFinite(days))return ''
 const label=days?days+'d':'Today'
 return `<span class="fd-last" aria-label="Last found ${days?days+(days===1?' day':' days')+' ago':'today'}">${label}</span>`
}
const groups=()=>{
 const groups=new Map(),years=new Set(),cases=new Set()
 let count=0
 for(const p of pins.values()){
  const g=groups.get(p.set)||{first:p,n:0,have:0}
  g.n++
  if(p.count){g.have++;count++;g.first=p}
  groups.set(p.set,g)
  for(const y of pinDates.get(p.id)||[p.year])years.add(y)
  if(p.board)cases.add(p.board)
 }
 return {groups,years:[...years].sort().reverse(),cases:[...cases].sort(),count}
}
function pinShelf(keep=false){
 summary=groups()
 const {groups:sets,years,cases}=summary
 if(!sets.has(setName))setName=''
 if(!years.includes(year)&&!year.endsWith('s'))year=''
 const eras=[...new Set(years.filter(x=>/^\d{4}$/.test(x)).map(x=>x.slice(0,3)+'0s'))]
 const favorites=[...sets].sort((a,b)=>b[1].have-a[1].have).slice(0,14)
 if(setName&&!favorites.some(([k])=>k===setName))favorites.push([setName,sets.get(setName)])
 const orbs=[['',{n:pins.size,first:{name:'Sky',mark:'✧'},have:summary.count}],...favorites]
 const oldTop=panel.scrollTop
 show('pins',`<div class="fd-cosmos"><div class="fd-line"><h2>${btn('index','Index<small>'+openIndex.designs.toLocaleString()+' pins ›</small>')}</h2>${btn('lens','◉ Lens')}${btn('scan','Scan board')}${btn('newpin','＋ Add')}</div>
 <div class="fd-orbs">${orbs.map(([s,g],i)=>btn('orb:'+i,token(g.first)+'<b>'+esc(s?s.split(' · ').at(-1):'Every set')+'</b><small>'+(uncertainSets.has(s)?g.have+' found':g.have+' / '+Math.max(g.n,s&&setSizes.get(s)||0))+'</small>',setName===s?'chosen':'')).join('')}</div></div>
 <div class="fd-line fd-filter"><input type="search" aria-label="Search pins" id="pin-search" value="${esc(query)}" placeholder="Find a pin…">
 <button type="button" id="pin-options" aria-controls="pin-tools" aria-label="Tools, filters, sharing and backup" aria-expanded="${toolsOpen}">${icon('settings')} Tools</button>
 ${btn('manage',editMode?'Done':'Edit','fd-link')}</div>
 <div id="pin-tools"${toolsOpen?'':' hidden'}>
 <button type="button" class="fd-alt" data-f="cups">Starbucks · 11 new checklists ›</button>
 <div class="fd-line fd-sub"><select aria-label="Release year or decade" id="pin-year">${options([['','Any year'],...[...eras,...years].map(y=>[y,y])],year)}</select>
 <select id="pin-sort" aria-label="Sort pins">${options([['catalog','Set order'],['recent','Last added'],['name','A to Z'],['year','Newest year']],sortPins)}</select></div>
 <div class="fd-line fd-sub"><select aria-label="Pin set" id="pin-set">${options([['','All '+sets.size+' sets'],...[...sets.keys()].sort().map(s=>[s,s])],setName)}</select>
 <select id="pin-collection" aria-label="Collection">${options([['','All pins'],['wish','Wishlist'],['trade','For trade'],['extra','Duplicates'],['open','Open index'],['own','My additions'],...cases.map(x=>['case:'+x,x])],collection)}</select>
 </div>
 <div class="fd-line fd-tools">${btn('shareSet','Share set','fd-link')}${btn('files','Import & backup','fd-link')}</div></div>
 <div id="pin-grid"></div>
 <p>Tap a design to collect it. Tap Edit to mark wishes, offer duplicates for trade, or build a display case. These symbols represent the subjects. Add your own photos to see the real pins.</p>
 <details id="pin-refs"><summary>Catalog references</summary><p>Independent checklists, including partial sets. Dates refer to release years. Personal entries are stored on this device.</p></details>`)
 $('pin-refs').ontoggle=function(){
  if(!this.open||this.querySelector('a'))return
  const links=new Set(['https://disneypinsblog.com/pages/hidden-disney-pin-series','https://www.pintradingdb.com/',...FieldData.pins.flatMap(g=>[g.source,...(g.links||[])])])
  this.insertAdjacentHTML('beforeend',[...links].filter(x=>typeof x==='string'&&/^https:\/\//.test(x)).map((s,i)=>'<a target="_blank" rel="noopener noreferrer" class="fd-source" href="'+esc(s)+'">'+(i+1)+' · '+esc(s.split('/')[2])+'</a>').join(''))
 }
 $('pin-options').onclick=()=>{
  toolsOpen=!toolsOpen
  $('pin-options').setAttribute('aria-expanded',String(toolsOpen))
  $('pin-tools').hidden=!toolsOpen
 }
 if(undoPin){
  const header=$('field-name')
  header.insertAdjacentHTML('afterend',btn('pinRewind',winText.startsWith('✦')?'✦ Undo':'✓ Undo','fd-rewind'))
  const rewind=header.nextElementSibling
  const update=()=>{
   if(!header.isConnected||!$('pin-grid'))return
   const deep=panel.querySelector('.fd-note').getBoundingClientRect().bottom<=panel.querySelector('.fd-top').getBoundingClientRect().bottom
   rewind.hidden=!deep
   header.classList.toggle('fd-quiet',deep)
  }
  rewind.hidden=true
  panel.onscroll=update
  requestAnimationFrame(update)
 }
 panel.querySelectorAll('.fd-orbs button').forEach((b,i)=>b.onclick=()=>{
  pinPriority=null;setName=orbs[i][0];query=year=collection='';pageSize=60;pinShelf()
 })
 const draw=()=>{pageSize=60;pinGrid()}
 $('pin-search').oninput=e=>{pinPriority=null;query=e.target.value;draw()}
 $('pin-year').onchange=e=>{pinPriority=null;year=e.target.value;draw()}
 $('pin-set').onchange=e=>{pinPriority=null;setName=e.target.value;pinShelf(true)}
 $('pin-collection').onchange=e=>{pinPriority=null;collection=e.target.value;draw()}
 $('pin-sort').onchange=e=>{pinPriority=null;sortPins=e.target.value;draw()}
 const strip=panel.querySelector('.fd-orbs')
 strip.scrollLeft=strip.querySelector('.chosen').offsetLeft-strip.offsetLeft-40
 pinGrid()
 if(keep)panel.scrollTop=oldTop
}
function pinGrid(){
 const active=[year,setName,collection,sortPins!=='catalog'].filter(Boolean).length
 $('pin-options').classList.toggle('filtered',!!active)
 $('pin-options').setAttribute('aria-label','Tools, filters, sharing and backup'+(active?' · '+active+' active':''))
 const words=pinTokens(query).split(/\s+/).filter(Boolean)
 const filter=p=>!collection||(collection==='wish'?p.wish:collection==='trade'?p.trade&&p.count:collection==='extra'?p.count>1:collection==='open'?openEntries.has(p.id):collection==='own'?p.id.startsWith('u'):'case:'+p.board===collection)
 const filtered=allPins().filter(p=>(!setName||p.set===setName)&&yearMatches(p,year)&&filter(p)&&pinMatch(p,words,true))
 const found=filtered.filter(ownedBy).length
 let list=filtered.filter(p=>tab==='all'||ownedBy(p)===(tab==='case'))
 const by={recent:(a,b)=>(b.added||0)-(a.added||0),name:(a,b)=>a.name.localeCompare(b.name),year:(a,b)=>(Number(b.year)||0)-(Number(a.year)||0)}
 if(by[sortPins])list.sort(by[sortPins])
 if(pinPriority&&(pinPriority.set!==setName||collection!=='open'||query||year))pinPriority=null
 const matches=pinPriority&&list.filter(p=>pinPriority.ids.has(p.id))
 const focus=matches?.length&&matches.length<list.length
 if(focus)list=matches.concat(list.filter(p=>!pinPriority.ids.has(p.id)))
 const gap=activeCoverage()
 const completed=tab==='todo'&&!list.length&&found>1&&collection==='open'&&setName&&!query&&!year&&
  publicSources.get(openEntries.get(filtered[0]?.id)?.series)?.finishable
 const hint=editMode?'Choose a pin to edit':focus?(matches.length===1?'Match first':matches.length+' matches first')+' · '+found+' found':gap?found+' found · '+gap:found===filtered.length&&found?'✦ All shown pins found!':esc(setName||'Every collection')+' · '+found+' found'
 $('pin-grid').innerHTML=`<div class="fd-tabs">${[['todo','To Collect',filtered.length-found],['case','Collected',found],['all','All',filtered.length]].map(([k,label,n])=>btn('pinTab:'+k,label+' '+n,k===tab?'on':'')).join('')}</div>
 <div class="fd-note" role="status">${undoPin?(gap?'Added · '+gap+' ':esc(winText||undoPin.name+' added')+' ')+btn('undoPin','Undo'):hint}${(year||setName||collection||query)&&!undoPin?btn('clearPins','Reset'):''}</div>
 <div class="fd-grid ${tab==='case'?'fd-display':''}">${list.slice(0,pageSize).map(p=>btn('pin:'+p.id,`${token(p)}<strong>${esc(galleryName(p))}</strong><small>${esc(pinCardLabel(p))} · ${esc(gallerySet(p))}</small>${p.count?'<em>✓ ×'+p.count+'</em>':''}${p.wish||p.trade?'<span class="fd-flag">'+(p.wish?'♥':'⇄')+'</span>':''}${p.count&&p.last?pinTime(p.last):''}`,(p.count?'owned':'')+(focus&&pinPriority.ids.has(p.id)?' fd-query-match':''))).join('')}</div>
 ${list.length>pageSize?btn('more','Show more · '+(list.length-pageSize)+' left','fd-alt'):completed?`<div class="fd-finished"><span aria-hidden="true">✦</span><h3>Set complete!</h3>
 <p>${esc(setName)} · ${found} of ${filtered.length}</p>
 ${btn('pinTab:case','See your set','fd-main')}${btn('index','Find another set ›','fd-link')}</div>`:gap&&tab==='todo'&&!list.length?`<p>All listed designs found. This checklist is still growing.</p>${btn('index','Browse sets ›','fd-link')}`:!list.length?'<p>No matches here. Try All or reset the filters.</p>':''}`
}
function files(){
 show('pins',`${btn('shelf','‹ Gallery','fd-link')}<h2>Bring your collection</h2>
 <p>Your pin file holds your personal records and photos. Opening a file adds new records and leaves existing ones alone. Keep the file private.</p>
 ${btn('export','Save pin file','fd-main')}<label>Open pin file<input id="pin-open" type="file" accept=".json"></label>
 ${btn('inspections','Inspections & private backup ›','fd-link')}
 ${btn('bulkPhotos','Link multiple photos ›','fd-alt')}
 <h3>Spreadsheets</h3><p>Choose a CSV or TSV you can use. Check the columns and counts before saving. Existing records stay safe.</p>
 <details class="fd-origin"><summary>Save my CSV or get a template</summary><p>The CSV includes personal notes, counts, wishes and cases. Photos and inspection records stay out.</p>
 ${btn('mySheet','Save my CSV','fd-alt')}<small role="status" id="sheet-info"></small>
 ${btn('template','Download example CSV','fd-link')}</details>
 <label>Choose CSV or TSV<input id="csv-file" type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values"></label><div id="fd-preview"></div>`)
 $('pin-open').onchange=e=>importPins(e.target.files[0])
 $('csv-file').onchange=e=>previewPins(e.target.files[0])
}
// Assign local photos only after review. A filename hint is never evidence
// of ownership or authenticity. Match one unambiguous identity or leave blank.
function batchNames(){
 const labels=new Map()
 for(const p of pins.values()){
  const keys=[p.id,p.name,galleryName(p),p.year+' '+p.name,p.set+' '+p.name,...(previousNames.get(p.id)||[])]
  for(const value of keys){
   const key=norm(value)
   if(!key)continue
   if(!labels.has(key))labels.set(key,p.id)
   else if(labels.get(key)!==p.id)labels.set(key,null)
  }
 }
 return labels
}
function batchMap(source){
 const [head,...rows]=csvRows(source)
 if(!head||head.length!==2||norm(head[0])!=='file'||norm(head[1])!=='id'||!rows.length||rows.length>100000)throw Error()
 const links=new Map()
 for(const r of rows){
  const [file,id]=r
  if(r.length!==2||!file||file.length>240||/[\\/\x00-\x1f]/.test(file)||!id||id.length>160||links.has(norm(file)))throw Error()
  links.set(norm(file),id)
 }
 return links
}
function batchAssignments(entries,labels,links){
 const names=new Set(),dupes=new Set()
 for(const row of entries){
  const file=norm(row.name)
  if(names.has(file))dupes.add(file)
  names.add(file)
 }
 for(const row of entries){
  const file=norm(row.name)
  const stem=file.replace(/\.[^.]*$/,'')
  const id=links?links.get(file):labels.get(stem)
  row.reason=dupes.has(file)?'Repeated filename':links&&!id?'Missing from list':id===null?'More than one design':id&&!pins.has(id)?'Unknown ID':id?'':'Choose a design'
  row.id=row.reason?'':id
  row.omit=false
 }
}
function assessAssignments(rows){
 const used=new Set(),dupes=new Set()
 for(const row of rows)if(!row.omit&&row.photo&&row.id){
  if(used.has(row.id))dupes.add(row.id)
  used.add(row.id)
 }
 for(const row of rows){
  const pin=pins.get(row.id)
  row.hold=row.omit?'Skipped':row.error||(!pin?row.reason||'Choose a design':
   pin.photo?'Already has a photo':dupes.has(pin.id)?'Design used twice':'')
 }
 return rows.filter(r=>!r.hold)
}
// Re-read on the same IDB transaction to preserve a count or photo edited
// while the review was open. A failed transaction changes no in-memory row.
async function storeAssignments(ready){
 const changed=[]
 await transact('readwrite',store=>{
  for(const {id,photo,features} of ready){
   const get=store.get(id)
   get.onsuccess=()=>{
    const saved=get.result||baseById.get(id)
    if(!saved||saved.photo)return
    const p={...saved,count:saved.count??0,photo}
    store.put(p)
    changed.push({p,features})
   }
  }
 })
 for(const {p,features} of changed){
  const pin=currentLabel(p)
  pins.set(p.id,pin)
  rememberReference(pin,features)
 }
 return changed.length
}
function bulkPhotos(){
 show('pins',`<div class="fd-line">${galleryBack()}${btn('files','Files ›','fd-link')}</div>
 <h2>Link photos</h2>
 <div id="pin-bulk"><div id="batch-intro">
 <p>Pick up to 200 photos, one pin per picture. Name files by design ID or unique pin name for automatic matches.</p>
 <details class="fd-origin"><summary>Use a filename list (CSV)</summary>
 <p>Keep the camera filenames and list each one beside its design ID. Choose the list before selecting your photos. IDs are in the open index download and your private pin backup.</p>
 <button type="button" id="photo-sample" class="fd-alt">Download example CSV</button>
 <label>Optional list<input type="file" id="photo-list" accept=".csv,text/csv"></label></details>
 <div id="photo-list-state"></div>
 <label class="fd-pick" id="choose-many">Choose photos<input type="file" id="photo-pick" accept="image/jpeg,image/webp,image/png,image/heic,image/heif" multiple></label>
 <small>Saved photos stay on this device and appear in Lens and private backups. Counts and existing pictures stay as they are.</small></div>
 <p id="photo-status" role="status"></p><div id="photo-results"></div>
 </div>`)
 const root=$('pin-bulk'),output=$('photo-results'),status=$('photo-status'),picker=$('photo-pick'),list=$('photo-list')
 const badge=$('photo-list-state')
 let rows=[],revision=0,mapping=null,filter=false,limit=20,saving=false
 const active=id=>id===revision&&root.isConnected&&panel.open
 function reset(){
  rows=[];filter=false;limit=20
  $('batch-intro').hidden=false
  output.replaceChildren();status.textContent=''
  picker.value=''
  return ++revision
 }
 $('photo-sample').onclick=()=>{
  const a=document.createElement('a')
  const ids=[...openEntries.keys()].slice(0,3)
  const text=['file,id',...ids.map((id,i)=>'Photo-'+(i+1)+'.jpg,'+id)].join('\r\n')
  a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}))
  a.download='photo-list.csv';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 function clearList(message=''){
  reset();mapping=null;picker.disabled=false;list.value=''
  badge.textContent=message
 }
 list.onchange=async()=>{
  if(saving||!list.files[0])return
  const file=list.files[0],id=reset()
  picker.disabled=true;mapping=null;badge.textContent='Checking list…'
  try{
   if(!file.size||file.size>12*1024*1024)throw Error()
   const table=batchMap(await file.text())
   if(!active(id))return
   mapping=table;picker.disabled=false
   badge.innerHTML=`<div class="fd-line"><small>${mapping.size.toLocaleString()} filenames in list</small><button type="button" id="photo-clear" class="fd-link">Remove list</button></div>`
   $('photo-clear').onclick=()=>{if(!saving)clearList()}
  }catch{if(active(id))clearList('List not loaded. Use file,id columns with one row per filename.')}
 }
 picker.onchange=async()=>{
  const files=Array.from(picker.files||[])
  if(!files.length||saving)return
  const id=reset()
  if(files.length>200){status.textContent='Choose up to 200 photos per batch.';return}
  const staged=files.map(({name})=>({name}))
  batchAssignments(staged,batchNames(),mapping)
  const seen=new Set([...pins.values()].map(p=>p.photo).filter(Boolean))
  for(const [i,file] of files.entries()){
   if(!active(id))return
   status.textContent='Preparing '+(i+1)+' of '+files.length+'…'
   const row=staged[i]
   if(!file.size||file.size>24*1024*1024||!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type)){
    row.error='Choose a supported photo up to 24 MB';continue
   }
   try{
    const image=await pinImage(file)
    if(!active(id))return
    if(Math.min(image.width,image.height)<48){row.error='Too small';continue}
    const c=boardPhoto(image,460)
    const photo=c.toDataURL('image/jpeg',.87)
    if(seen.has(photo))row.error='Repeated photo'
    else{
     const features=pinFeatures(await decodeReference(photo))
     if(features.flat)row.error='Too little detail'
     else{row.photo=photo;row.features=features;seen.add(photo)}
    }
   }catch{row.error='Couldn’t read this photo'}
  }
  if(!active(id))return
  rows=staged
  $('batch-intro').hidden=true
  review()
  panel.scrollTop=0
 }
 function review(){
  const ready=assessAssignments(rows)
  const held=rows.length-ready.length
  if(!held)filter=false
  const choices=rows.filter(r=>!filter||r.hold)
  status.textContent=ready.length+' ready · '+held+' left out'
  if(ready.length&&choices.length>5){
   const jump=document.createElement('button')
   jump.type='button';jump.className='fd-link';jump.textContent='Save options ↓'
   jump.onclick=()=>$('batch-confirm')?.scrollIntoView({block:'center'})
   status.append(jump)
  }
  output.innerHTML=`<div class="fd-line"><button id="photo-held" class="fd-link" type="button" ${held?'':'hidden'}>${filter?'Show all':'Check skipped · '+held}</button>
  <button id="photo-reset" class="fd-link" type="button">Clear batch</button></div>
  <div id="batch-rows">${choices.slice(0,limit).map(row=>{
   const pin=pins.get(row.id),i=rows.indexOf(row)
   const title=pin?galleryName(pin):'No design linked'
   return `<div class="fd-photo-row" data-photo="${i}" data-ready="${!row.hold}">
    <div class="fd-line">
    ${row.photo?`<img alt="" src="${row.photo}">`:'<span class="fd-noimage" aria-hidden="true">×</span>'}
    <span><small>${esc(row.name)}</small><b>${esc(title)}</b>
    ${pin?`<small>${esc(pin.year)} · ${esc(gallerySet(pin))}</small>`:''}
    <strong>${esc(row.hold||'✓ Ready')}</strong></span></div>
    ${row.photo?`<div class="fd-line">
     <button class="fd-link" type="button" data-batch="edit">${pin?'Change design':'Find design'}</button>
     <button class="fd-link" type="button" data-batch="omit">${row.omit?'Include':'Skip'}</button></div>`:''}
   </div>`
  }).join('')}</div>
  ${choices.length>limit?`<button type="button" class="fd-alt" id="batch-more">Show more · ${choices.length-limit} left</button>`:''}
  ${ready.length?`<small>${choices.length>limit?'All ready matches will be included, even those below Show more. ':''}Your counts and existing photos stay as they are.</small><label class="fd-batch-check"><input type="checkbox" autocomplete="off" id="batch-confirm"> I’ve checked the matches and have permission to keep these pictures for private comparison.</label>
   <button id="batch-store" class="fd-main" type="button" disabled>Save ${ready.length} linked photo${ready.length===1?'':'s'}</button>`:''}
  <small id="batch-note" role="status"></small>`
  $('photo-held').onclick=()=>{filter=!filter;limit=20;review()}
  $('photo-reset').onclick=()=>{reset();panel.scrollTop=0;picker.focus()}
  if($('batch-more'))$('batch-more').onclick=()=>{limit+=20;review()}
  for(const box of output.querySelectorAll('[data-photo]')){
   const item=rows[Number(box.dataset.photo)]
   const omit=box.querySelector('[data-batch=omit]')
   if(!omit)continue
   omit.onclick=()=>{item.omit=!item.omit;review()}
   box.querySelector('[data-batch=edit]').onclick=()=>edit(box,item)
  }
  const confirm=$('batch-confirm'),save=$('batch-store')
  if(confirm){
   confirm.checked=false
   confirm.onchange=()=>{save.disabled=!confirm.checked}
   save.onclick=async()=>{
    if(!confirm.checked||saving||!ready.length)return
    saving=true;picker.disabled=list.disabled=true
    output.querySelectorAll('button,input').forEach(el=>el.disabled=true)
    status.textContent='Saving linked photos…'
    const id=revision
    try{
     const n=await storeAssignments(ready)
     undoPin=null
     if(!active(id))return
     const missed=rows.length-n
     reset()
     panel.scrollTop=0
     status.textContent=n+' photo'+(n===1?'':'s')+' saved · '+missed+' skipped. Pin counts unchanged.'
     output.innerHTML=btn('lens','Try Lens','fd-main')+btn('shelf','See gallery','fd-alt')
     if(n)fx(true,'full')
    }catch{
     if(!active(id))return
     review()
     $('batch-note').textContent='No photos saved. Check available storage and try a smaller batch.'
    }finally{
     saving=false;picker.disabled=list.disabled=false
    }
   }
  }
 }
 function edit(box,item){
  output.querySelector('#batch-edit')?.remove()
  const editor=document.createElement('div')
  editor.id='batch-edit'
  editor.innerHTML='<div class="fd-line"><input type="search" aria-label="Search for a design" placeholder="Name, year or set"><button type="button" class="fd-link">Close</button></div><div id="batch-options"></div>'
  box.append(editor)
  const field=editor.querySelector('input'),choices=editor.lastElementChild
  editor.querySelector('button').onclick=()=>editor.remove()
  field.oninput=()=>{
   const words=pinTokens(field.value).split(' ').filter(Boolean)
   choices.replaceChildren()
   if(!words.length)return
   const found=pinNameResults(words).slice(0,10)
   if(!found.length){choices.textContent='No matches. Try a shorter name.';return}
   for(const {p} of found){
    const button=document.createElement('button')
    button.type='button';button.className='fd-pick-row'
    button.innerHTML=token(p)+'<span>'+esc(p.name)+'<small>'+esc(p.year)+' · '+esc(p.set)+(p.photo?' · Has a photo':'')+'</small></span>'
    button.disabled=!!p.photo
    button.onclick=()=>{
     item.id=p.id;item.omit=false;item.reason=''
     review()
    }
    choices.append(button)
   }
  }
  field.focus()
 }
}
function csvRows(text){
 const rows=[]
 let field='',row=[],quoted=false
 for(let i=0;i<text.length;i++){
  const ch=text[i]
  if(ch==='"'){
   if(quoted&&text[i+1]==='"'){field+='"';i++}
   else quoted=!quoted
  }else if(!quoted&&ch===','){row.push(field.trim());field=''}
  else if(!quoted&&(ch==='\r'||ch==='\n')){
   row.push(field.trim());if(row.some(Boolean))rows.push(row)
   field='';row=[]
  }else field+=ch
 }
 if(quoted)throw Error('Unclosed quotation mark.')
 row.push(field.trim());if(row.some(Boolean))rows.push(row)
 return rows
}
// Personal interchange is independent of published data. Use only fields
// explicitly chosen in the review. Ignore all URLs and external image columns.
const importColumns={
 name:['Name','name','title','pin name','pin title','design','design name','item name','nom','nombre'],
 set:['Set','set','set name','series','series name','pin series','collection name','group','serie'],
 year:['Year','year','release year','year released','annee','ano'],
 count:['Count','count','qty','quantity','quantity owned','copies','owned count','number owned','quantite','cantidad'],
 owned:['Owned','owned','have','in collection','collected','own','is owned'],
 board:['Case','case','board','case name','board name','binder','display case'],
 variant:['Variant','variant','finish','version','variante'],
 wish:['Wish','wish','want','wanted','wishlist','wish list','want list','is wanted'],
 trade:['Trade','trade','trader','for trade','tradable','traders','is trading'],
 last:['Last found','last','last seen','last found','date acquired','acquired'],
 notes:['Notes','notes','note','comments','my notes','memo'],
 id:['Field Notes ID','field notes id','fieldnotes id']
}
const interchangeHeader='field_notes_id,name,set,year,count,case,variant,wish,trade,last,notes'
const keyHeader=value=>norm(value).replace(/[_\-]+/g,' ').replace(/\s+/g,' ')
function separatorFor(text){
 const scores=new Map([[',',0],[';',0],['\t',0]])
 let quoted=false
 for(const ch of text){
  if(ch==='"')quoted=!quoted
  if(quoted)continue
  if(ch==='\n'||ch==='\r')break
  if(scores.has(ch))scores.set(ch,scores.get(ch)+1)
 }
 return [...scores].sort((a,b)=>b[1]-a[1])[0][0]
}
function spreadsheetRows(text,sep){
 const rows=[]
 if(text.includes('\0'))throw Error('Save this as a UTF-8 CSV or TSV file first.')
 let row=[],cell='',quote=false,after=false,cells=0
 const finish=()=>{
  if(++cells>1800000||row.length>=128)throw Error('Try a sheet with fewer rows or columns.')
  row.push(cell.trim());cell='';after=false
 }
 for(let i=0;i<=text.length;i++){
  const c=text[i]
  if(quote){
   if(c==null)throw Error('A quoted field does not close. Check record '+(rows.length+1)+'.')
   if(c==='"'){
    if(text[i+1]==='"'){cell+='"';i++}
    else{quote=false;after=true}
   }else cell+=c
  }else if(c==null||c==='\n'||c==='\r'||c===sep){
   finish()
   if(c!==sep){
    if(row.some(Boolean))rows.push(row)
    if(rows.length>100001)throw Error('Split the file into groups of up to 100,000 records.')
    row=[]
    if(c==='\r'&&text[i+1]==='\n')i++
   }
  }else if(after){
   if(!/\s/.test(c))throw Error('Check the separator or quotes in record '+(rows.length+1)+'.')
  }else if(c==='"'&&!cell.trim()){quote=true;cell=''}
  else cell+=c
 }
 if(rows.length<2)throw Error('Include a header and at least one record.')
 return rows
}
const hasPersonal=p=>!!p&&(p.id.startsWith('u')||p.count||p.photo||p.board||p.trade||p.wish||p.notes||p.variant||p.last||p.added)
function spreadsheetCell(value){
 const s=String(value??'')
 return '"'+(/^[\s\uFEFF]*[=+@\-'＝＋－＠]/u.test(s)?"'":'')+s.replaceAll('"','""')+'"'
}
function localCsv(filename,content){
 const a=document.createElement('a')
 a.download=filename
 a.href=URL.createObjectURL(new Blob(['\uFEFF',content],{type:'text/csv;charset=utf-8'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function exportPinSheet(){
 const data=allPins().filter(hasPersonal)
 if(!data.length){$('sheet-info').textContent='Add a pin, wish or note first.';return}
 const rows=data.map(p=>[p.id,p.name,p.set,p.year,p.count??0,p.board,p.variant,p.wish?'yes':'no',p.trade?'yes':'no',p.last,p.notes].map(spreadsheetCell).join(','))
 localCsv('my-pins-'+ParkTrips.today()+'.csv',[interchangeHeader,...rows].join('\r\n'))
 $('sheet-info').textContent='Saved '+data.length+' personal records. Keep this sheet private.'
}
function inferSheet(headers){
 const fields=headers.map(keyHeader)
 const picks={}
 for(const [key,[title,...aliases]] of Object.entries(importColumns)){
  const matches=fields.flatMap((f,i)=>aliases.includes(f)?[i]:[])
  picks[key]=matches.length===1?matches[0]:-1
 }
 const isOpen=fields.join(',')==='id,name,variant,variant of'||fields.slice(0,9).join(',')==='id,name,variant,release,year,theme,series,title,region'
 if(isOpen){
  picks.id=0;picks.name=1;picks.set=fields.indexOf('title')
 }
 return picks
}
function pinRowFlag(s){
 const value=norm(s)
 if(['1','yes','true','y','x','oui','si','✓','✔'].includes(value))return true
 if(['','0','false','no','n','non'].includes(value))return false
 return null
}
function reviewSheet(headers,rows,map,defaultCount){
 const columns=Object.values(map).filter(x=>x>=0)
 if(map.name<0)throw Error('Which column has the pin name?')
 if(new Set(columns).size!==columns.length)throw Error('Use each column only once.')
 const ours=headers.join(',')===interchangeHeader&&map.id===0
 const saved=new Set(allPins().filter(hasPersonal).map(pinKey))
 const existing=new Map(),ids=new Set(),seen=new Set()
 for(const p of basePins){
  const k=pinKey(p)
  existing.set(k,existing.has(k)?null:p)
 }
 const items=[],skips=[],reasons=new Map()
 let known=0,owned=0,wishes=0
 function skip(i,reason){
  skips.push([i+2,reason])
  reasons.set(reason,(reasons.get(reason)||0)+1)
 }
 for(const [i,row] of rows.entries()){
  if(row.length!==headers.length){skip(i,'Different column count');continue}
  const value=key=>{
   const cell=row[map[key]]||''
   return ours&&cell.startsWith("'")?cell.slice(1):cell
  }
  const id=value('id'),year=value('year')||'Unknown',name=value('name')
  const variant=value('variant'),board=value('board'),notes=value('notes'),last=value('last')
  const set=value('set')||'My finds'
  const wish=pinRowFlag(value('wish')),trade=pinRowFlag(value('trade')),own=pinRowFlag(value('owned'))
  const qty=value('count')
  if(!name){skip(i,'Missing name');continue}
  if(name.length>160||set.length>160||variant.length>100||board.length>80||notes.length>1000){skip(i,'Text too long');continue}
  if(!/^(?:[12]\d{3}|Unknown)$/.test(year)){skip(i,'Use a four-digit year');continue}
  if(last&&(!/^[12]\d{3}-\d\d-\d\d$/.test(last)||!Number.isFinite(Date.parse(last))||new Date(last).toISOString().slice(0,10)!==last)){skip(i,'Use YYYY-MM-DD for last found');continue}
  if([trade,wish,own].includes(null)){skip(i,'Use yes or no for flags');continue}
  if(qty&&(!/^\d+$/.test(qty)||!Number.isSafeInteger(Number(qty)))){skip(i,'Check count');continue}
  const count=qty?Number(qty):value('owned')?Number(own):defaultCount
  if(value('owned')&&qty&&!!count!==own){skip(i,'Count and owned disagree');continue}
  const p={name,set,year,count,variant,board,wish,trade,notes,last}
  let base=null,uid=''
  if(id){
   base=baseById.get(id)
   if(base){
    const record=openEntries.get(id)
    const names=[base.name,record?.name,...(previousNames.get(id)||[])].filter(Boolean).map(norm)
    if(!names.includes(norm(name))||year!=='Unknown'&&!yearMatches(base,year)){
     skip(i,'ID conflicts with name or year');continue
    }
   }else if(/^u[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id))uid=id
   else{skip(i,'Unknown Field Notes ID');continue}
  }else{
   const k=pinKey(p)
   if(existing.has(k)&&!existing.get(k)){skip(i,'More than one design matches');continue}
   base=existing.get(k)
  }
  if(base){
   p.name=base.name;p.set=base.set;p.year=base.year
   if(base.mark)p.mark=base.mark
   if(!ours&&openEntries.get(base.id)?.variant===variant)p.variant=''
  }
  p.id=base?.id||uid||'u'+crypto.randomUUID()
  const key=pinKey(p),prior=pins.get(p.id)
  if((!ours||!id)&&seen.has(key)||ids.has(p.id)){skip(i,'Repeated in file');continue}
  if(hasPersonal(prior)||(!ours||!id)&&saved.has(key)){skip(i,'Already saved');continue}
  if(base&&!hasPersonal(p)){skip(i,'Already in gallery');continue}
  ids.add(p.id);seen.add(key)
  if(base)known++
  if(count)owned++
  if(wish)wishes++
  items.push(p)
 }
 return {items,skips,reasons,known,owned,wishes}
}
// Serialize the final check and writes on the same transaction. Existing
// personal rows win, even if another tab changed one during review.
async function mergeUnseen(batch,byId=false){
 const fresh=[],used=new Set(),snapshot=new Map()
 const targeted=new Set(batch.map(x=>x.id))
 await transact('readwrite',store=>{
  const scan=store.getAllKeys()
  scan.onsuccess=()=>{
   let waiting=0
   const save=()=>{
    try{
     for(const p of batch){
      const key=pinKey(p)
      if(!byId&&used.has(key)||hasPersonal(snapshot.get(p.id)))continue
      used.add(key)
      snapshot.set(p.id,p)
      store.put(p)
      fresh.push(p)
     }
    }catch{store.transaction.abort()}
   }
   for(const id of scan.result){
    if(!targeted.has(id)&&(byId||baseById.has(id)))continue
    const check=store.get(id)
    waiting++
    check.onsuccess=()=>{
     const saved=check.result
     if(hasPersonal(saved)){
      used.add(pinKey(saved))
      if(targeted.has(id)||!pins.has(id))snapshot.set(id,currentLabel(saved))
     }
     if(!--waiting)save()
    }
   }
   if(!waiting)save()
  }
  return scan
 })
 for(const [id,p] of snapshot)pins.set(id,p)
 return fresh.length
}
let sheetTicket=0
async function previewPins(file){
 const view=$('fd-preview'),ticket=++sheetTicket
 if(!file){view.replaceChildren();return}
 view.textContent='Checking records…'
 try{
  if(file.size>32*1024*1024)throw Error('Split this file into pieces smaller than 32 MB.')
  const source=(await file.text()).replace(/^\uFEFF/,'')
  if(!view.isConnected||ticket!==sheetTicket)return
  const sep=separatorFor(source)
  const [headers,...rows]=spreadsheetRows(source,sep)
  const mapping=inferSheet(headers)
  const blank='Blank counts'
  const select=(title,key,choices,pick)=>`<label>${esc(title)}<select id="sheet-${key}" data-column="${key}">${options(choices,String(pick))}</select></label>`
  const choices=[['-1','Skip'],...headers.map((h,i)=>[String(i),(i+1)+' · '+(h.slice(0,45)||'Unnamed')])]
  view.innerHTML=`<div class="fd-saved"><strong>${rows.length.toLocaleString()} rows</strong> · ${sep==='\t'?'Tab':sep===','?'Comma':'Semicolon'} separated<small>Review on this device. No links or images are fetched.</small></div>
  <div class="fd-sheet-pair">${select('Pin name','name',choices,mapping.name)}${select(blank,'default',[['0','To Collect'],['1','I own one']],0)}</div>
  <details class="fd-origin"><summary>Match columns</summary>
  <div class="fd-sheet-pair">${Object.entries(importColumns).filter(([k])=>k!=='name').map(([key,[title]])=>select(title,key,choices,mapping[key])).join('')}</div>
  <small>Map only Field Notes IDs. Leave other IDs out. Count or Owned takes priority over the blank-count setting. Use YYYY-MM-DD for Last found.</small></details>
  <div id="sheet-results" role="status"></div>`
  const output=$('sheet-results')
  const review=()=>{
   const values=Object.fromEntries([...view.querySelectorAll('select')].map(el=>[el.dataset.column,+el.value]))
   const fallback=values.default
   delete values.default
   try{
    const {items,skips,reasons,known,owned,wishes}=reviewSheet(headers,rows,values,fallback)
    const label=items.length+' ready · '+skips.length+' skipped'
    output.innerHTML=`<div class="fd-sheet-label"><strong>${label}</strong>
    <small>${known} gallery matches · ${items.length-known} new · ${owned} owned · ${wishes} wishes</small></div>
    ${items.slice(0,3).map(p=>`<div class="fd-sheet-row"><strong>${esc(p.name)}</strong><small>${esc(p.set)} · ${esc(p.year)} · ${p.count?'×'+p.count:'To Collect'}${p.wish?' · Wish':''}</small></div>`).join('')}
    ${skips.length?`<details class="fd-origin"><summary>Why rows were skipped</summary>
    ${[...reasons].map(([reason,n])=>`<small>${n} · ${esc(reason)}</small>`).join('')}
    <button type="button" class="fd-link" id="sheet-report">Save row numbers and reasons</button></details>`:''}
    <div class="fd-line"><button type="button" class="fd-alt" id="sheet-cancel">Cancel</button>
    ${items.length?btn('commitImport','Import '+items.length,'fd-main'):''}</div>`
    if(skips.length)$('sheet-report').onclick=()=>localCsv('skipped-pins.csv',['record,reason',...skips.map(([n,reason])=>n+','+spreadsheetCell(reason))].join('\r\n'))
    const go=output.querySelector('[data-f="commitImport"]')
    if(!go)return
    go.onclick=async()=>{
     if(!go.isConnected||ticket!==sheetTicket||go.disabled)return
     for(const el of view.querySelectorAll('button,select'))el.disabled=true
     const picker=$('csv-file')
     picker.disabled=true
     try{
      const n=await mergeUnseen(items,headers.join(',')===interchangeHeader&&values.id===0)
      if(view.isConnected){
       if(n!==items.length)alert(n+' added. '+(items.length-n)+' changed since your preview and were kept.')
       clearPins();fx()
      }
     }catch{output.textContent='Import failed. No records changed. Check storage space.'}
     finally{picker.disabled=false}
    }
   }catch(e){output.textContent=e.message}
  }
  view.onchange=review
  view.onclick=e=>{
   if(e.target.id==='sheet-cancel'){
    $('csv-file').value=''
    view.replaceChildren();view.onchange=view.onclick=null
   }
  }
  review()
 }catch(e){if(ticket===sheetTicket)view.textContent=e.message}
}

function clearPins(){
 pinPriority=null;query=setName=year=collection='';tab='all';pageSize=60;editMode=false;undoPin=null;pinShelf()
}
// The object store is authoritative. Two app windows can each have stale
// counts even when the shelf they were opened from looked identical.
const samePinState=(a,b)=>a===b||!!a&&!!b&&
 [...new Set([...Object.keys(a),...Object.keys(b)])].every(key=>Object.is(a[key],b[key]))
function pinNotice(text,button){
 if(!panel.open||screen!=='pins')return
 $('pin-conflict')?.remove()
 const node=document.createElement('div')
 node.className='fd-saved';node.id='pin-conflict';node.setAttribute('role','status')
 node.textContent=text
 if(button){
  const go=document.createElement('button')
  go.type='button';go.className='fd-link';go.textContent='Load saved version'
  go.onclick=button;node.append(go)
 }
 const target=$('pin-form')?.querySelector('button')||$('lens-attach')||$('pin-grid')
 if(target)target.before(node);else panel.querySelector('.fd-content').prepend(node)
 node.scrollIntoView({block:'nearest'})
}
async function changeOne(id,resolve){
 if(pending)return
 pending=true
 let before,after
 try{
  await transact('readwrite',store=>{
   const q=store.get(id)
   q.onsuccess=()=>{
    before=q.result?currentLabel(q.result):baseById.get(id)
    after=resolve(before)
    if(after===undefined)return
    if(after===null)store.delete(id)
    else store.put(after)
   }
  })
  const latest=after===undefined?before:after
  if(latest)pins.set(id,latest)
  else pins.delete(id)
  return {before,after}
 }catch{alert('Could not save this pin. Check browser storage.')}
 finally{pending=false}
}
async function savePin(p,remove=false,expected=pins.get(p.id)){
 const item=p.count===undefined?{...p,count:0}:p
 const saved=await changeOne(p.id,current=>samePinState(current,expected)?(remove?null:item):undefined)
 if(!saved)return false
 if(saved.after!==undefined)return true
 pinNotice('This pin changed in another window. Nothing was overwritten. ',()=>{
  const current=pins.get(p.id)
  if(current)pinEditor(current);else openPins()
 })
 return false
}
function undoOne(){
 activateAudio()
 const undo=undoPin
 if(!undo)return
 const commit=async()=>{
  if(undo!==undoPin)return
  const old=undo.previous
  const result=await changeOne(old.id,now=>samePinState(now,undo.applied)?
   old.count===undefined?{...old,count:0}:old:undefined)
  if(!result||undoPin!==undo)return
  undoPin=null
  if($('pin-grid')&&panel.open)pinShelf(true)
  if(result.after===undefined){
   pinNotice('This pin changed in another window. Kept the newer version.')
  }else fx(false,'back')
 }
 pinQueue=pinQueue.then(commit,commit)
}
function celebratePin(origin,cue){
 if(!origin||cue==='back'||matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate)return
 const rect=panel.getBoundingClientRect()
 const x=origin.left-rect.left+origin.width/2,y=origin.top-rect.top+origin.height/2+panel.scrollTop
 const count=cue==='full'?13:cue==='find'?8:4
 const colors=['#0469e6','#df2f92','#00a780','#7648d8']
 for(let i=0;i<count;i++){
  const star=document.createElement('span')
  star.className='fd-pin-pop'
  star.setAttribute('aria-hidden','true')
  star.textContent=i%2?'✧':'✦'
  star.style.cssText=`left:${x}px;top:${y}px;color:${colors[i%4]}`
  panel.append(star)
  const a=Math.PI*2*i/count+.15,r=32+count*1.7+i%3*4
  const dx=Math.cos(a)*r,dy=Math.sin(a)*r
  const move=(factor,scale)=>`translate(${dx*factor}px,${dy*factor-6*factor}px) rotate(${factor*75}deg) scale(${scale})`
  const animation=star.animate([{opacity:0,transform:move(.4,.5)},{opacity:1,transform:move(.8,1.05),offset:.3},{opacity:0,transform:move(1.24,.36)}],
    {duration:320+count*15,delay:i%3*18,easing:'ease-out'})
  animation.oncancel=animation.onfinish=()=>star.remove()
 }
}
let pinQueue=Promise.resolve()
function countPin(p,n,extra={}){
 // Unlock during the gesture, before IndexedDB waits on other windows.
 activateAudio()
 const grid=$('pin-grid')
 const origin=grid?.querySelector('[data-f="pin:'+p.id+'"] .fd-jewel')?.getBoundingClientRect()
 const source=panel.querySelector('.fd-content')
 const commit=async()=>{
  let problem=''
  const outcome=await changeOne(p.id,current=>{
   if(!current||p.id.startsWith('u')&&(current.set!==p.set||current.name!==p.name||current.year!==p.year)){
    problem='This design was removed or renamed in another window. Nothing added.';return
   }
   if(extra.photo&&current.photo&&current.photo!==extra.photo){
    problem='A photo was added in another window. Your current photo wasn’t saved.';return
   }
   if(n<0&&!current.count){problem='The count is already zero.';return}
   if(n>0&&current.count===Number.MAX_SAFE_INTEGER){problem='The saved count is already at its limit.';return}
   return {...current,...extra,count:(current.count||0)+n,
    added:n>0?Date.now():current.added,last:n>0?ParkTrips.today():current.last}
  })
  if(!outcome)return
  const {before:previous,after:record}=outcome
  if(!record){
   undoPin=null
   if($('pin-grid')&&panel.open)pinShelf(true)
   pinNotice(problem,()=>openPins())
   return
  }
  const count=record.count
  const group=count===1&&n>0?groups().groups.get(previous.set):null
  const total=Math.max(group?.n||0,setSizes.get(previous.set)||0)
  const complete=total>1&&group&&group.have===total&&!uncertainSets.has(previous.set)
  const cue=n<0?'back':complete?'full':previous.count?'copy':'find'
  fx(n>0,cue)
  undoPin=n>0?{name:previous.name,previous,applied:record}:null
  winText=complete?'✦ All '+total+' listed pins found!':galleryName(previous)+(count>1?' ×'+count:' added')
  if(!panel.open||screen!=='pins'||!source?.isConnected&&!(grid&&$('pin-grid')))return
  pinShelf(!!$('pin-grid'))
  const jewel=panel.querySelector('[data-f="pin:'+p.id+'"] .fd-jewel')
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   jewel?.animate?.([{transform:'scale(.8) rotate(-16deg)'},{transform:'scale(1.13) rotate(8deg)'},{transform:'none'}],{duration:340})
   celebratePin(origin||jewel?.getBoundingClientRect(),cue)
  }
 }
 pinQueue=pinQueue.then(commit,commit)
 return pinQueue
}
function pinEditor(p){
 selectedPin=p
 const custom=!p||p.id.startsWith('u')
 show('pins',`${btn('shelf','‹ Gallery','fd-link')}
 ${p?`<div class="fd-feature">${token(p)}<h2>${esc(p.id.startsWith('w_hk-bday-')?galleryName(p):p.name)}</h2><p>${esc(seriesTerms(p.set))} · ${esc(p.year)}<br>${p.count||0} collected ${p.count?' · Last added '+esc(p.last):''}</p></div>
 <div class="fd-line">${btn('again','＋ One more','fd-main')}${p.count?btn('minus','− One','fd-alt'):''}</div>`:'<h2>Add a pin</h2>'}
 ${p?pinProvenance(p)+(p.photo?btn("checkPin","Compare a photo","fd-alt")+btn('inspections:'+p.id,'Inspections for this design ›','fd-link'):""):""}
 <form id="pin-form">${custom?`<label>Name<input name="title" required maxlength="160" value="${esc(p?.name)}"></label>
 <label>Set or theme<input name="group" maxlength="160" placeholder="My finds" value="${esc(p?.set)}"></label>
 <label>Release year<input name="year" type="number" min="1900" max="2100" placeholder="Unknown" value="${p?.year==='Unknown'?'':esc(p?.year)}"></label>`:''}
 <div class="fd-line"><label><input type="checkbox" name="wish" ${p?.wish?'checked':''}> Wishlist</label><label><input type="checkbox" name="trade" ${p?.trade?'checked':''}> For trade</label></div>
 <label>Display case<input name="board" list="boards" maxlength="80" value="${esc(p?.board)}" placeholder="My favorites"><datalist id="boards">${(summary||groups()).cases.map(x=>'<option value="'+esc(x)+'"></option>').join('')}</datalist></label>
 <label>Edition, variant or catalog number<input name="variant" maxlength="100" value="${esc(p?.variant)}"></label>
 <label>Notes or where found<input name="notes" maxlength="1000" value="${esc(p?.notes)}"></label>
 <label>Photo from your collection<input name="pic" type="file" accept="image/*"></label>
 ${p?.photo?'<label><input type="checkbox" name="clear"> Remove photo</label>':''}
 ${!p?'<label><input name="owned" type="checkbox" checked> Add to My case now</label>':''}
 <button class="fd-main">Save pin</button></form>
 ${custom&&p?btn('deletePin','Delete custom pin','fd-link'):''}`)
 $('pin-form').onsubmit=async e=>{
  e.preventDefault()
  const f=new FormData(e.target)
  const item=p?{...p}:{id:'u'+crypto.randomUUID(),count:f.has('owned')?1:0,last:ParkTrips.today()}
  if(custom){
   item.name=f.get('title').trim()
   if(!item.name)return
   item.set=f.get('group').trim()||'My finds'
   item.year=f.get('year')||'Unknown'
  }
  for(const key of ['variant','board','notes'])item[key]=f.get(key).trim()
  item.wish=f.has('wish');item.trade=f.has('trade')
  if(!p&&item.count)item.added=Date.now()
  if(f.has('clear'))delete item.photo
  const file=f.get('pic')
  if(file?.size){
   try{
    const bmp=await createImageBitmap(file)
    const c=document.createElement('canvas'),scale=Math.min(1,460/Math.max(bmp.width,bmp.height))
    c.width=Math.max(1,Math.round(bmp.width*scale));c.height=Math.max(1,Math.round(bmp.height*scale))
    c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close()
    item.photo=c.toDataURL('image/jpeg',.84)
   }catch{return alert('Try a JPEG or PNG photo.')}
  }
  if(await savePin(item,false,p||undefined)){editMode=false;collection='';setName=item.set;year=query='';undoPin=null;tab='all';fx();pinShelf()}
 }
}
function exportPins(){
 const data=allPins().filter(x=>x.count||x.photo||x.board||x.wish||x.trade||x.notes||x.variant||x.id.startsWith('u')).map(p=>({...p,count:p.count??0}))
 const a=document.createElement('a')
 a.download='pin-case-'+ParkTrips.today()+'.json'
 a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'pins-1',data})],{type:'application/json'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
async function importPins(file){
 if(!file)return
 try{
  const {format,data}=JSON.parse(await file.text())
  if(format!=='pins-1'||!Array.isArray(data))throw Error()
  const add=[],importedIds=new Set()
  for(const p of data){
   if(importedIds.has(p.id))throw Error()
   importedIds.add(p.id)
   const base=baseById.get(p.id)
   // Previous wish-only and photo-only checklist saves may omit count.
   if(base&&p.count===undefined)p.count=0
   if(!base&&!/^u[0-9a-f-]{36}$/.test(p.id)||![p.name,p.year,p.set].every(x=>typeof x==='string'&&x.length>0&&x.length<=160)||!Number.isSafeInteger(p.count)||p.count<0||p.photo!=null&&(typeof p.photo!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.photo)))throw Error()
   const old=pins.get(p.id)
   if(old?.count||old?.photo||old?.board||old?.wish||old?.trade||old?.notes||old?.variant||old&&!base)continue
   add.push({...(base||{name:p.name,id:p.id,year:p.year,set:p.set}),count:p.count,boardIndex:Number.isSafeInteger(p.boardIndex)?p.boardIndex:0,photo:p.photo,last:/^\d{4}-\d{2}-\d{2}$/.test(p.last)?String(p.last):'',added:Number(p.added)||0,board:String(p.board||'').slice(0,80),variant:String(p.variant||'').slice(0,100),notes:String(p.notes||'').slice(0,1000),trade:p.trade===true,wish:p.wish===true})
  }
  const n=await mergeUnseen(add,true)
  undoPin=null;tab='all';setName=year=query='';pinShelf();alert(n+' records added.')
 }catch{alert('Could not open that pin file. Check the file and available storage.')}
}

const updateSettings=()=>{
 const custom=get('profiles',[])
 const group=document.createElement('details')
 group.innerHTML=`<summary>Custom bundles · ${custom.length}</summary><p>Save your current location, filters, training voice and sound preferences under a name.</p>
 ${custom.map((p,i)=>`<div class="fd-line">${btn('profile:'+i,esc(p.name),'fd-alt')}${btn('dropProfile:'+i,'Delete')}</div>`).join('')}
 <form id="profile-form"><label>Bundle name<input name="name" maxlength="36" required></label><button class="fd-alt">Save current settings</button></form>`
 panel.querySelector('[data-f=apply]').before(group)
 $('profile-form').onsubmit=e=>{
  e.preventDefault()
  const name=new FormData(e.target).get('name').trim()
  if(!name||['default','ry','kel'].includes(norm(name))||custom.some(c=>norm(c.name)===norm(name)))return alert('Choose a new name.')
  if(put('profiles',[...custom,{name,...prefs,sound:$('fd-sound').checked}])){settings();fx()}
 }
}
function chooseProfile(i,del){
 const list=get('profiles',[]),p=list[i]
 if(!p)return
 if(del){if(confirm('Remove '+p.name+'?')){list.splice(i,1);put('profiles',list)}settings();return}
 try{localStorage.setItem('plate-trip.sound.v1',p.sound?'on':'off')}catch{}
 prefs.voice=p.voice
 override(false)
 customize(p.auto,p.types)
}
function playCue(phase){
 if(!prefs.voice||!('speechSynthesis' in window))return
 try{
  if(localStorage.getItem('plate-trip.sound.v1')==='off')return
  const msg=new SpeechSynthesisUtterance(phase)
  msg.lang='en-US';speechSynthesis.cancel();speechSynthesis.speak(msg)
 }catch{}
}
function nextPhase(){
 if(!workout?.start)return
 const [phase,remaining]=state(workout)
 if(!['Warm-up walk','Run','Walk'].includes(phase))return
 workout.skipped=(workout.skipped||0)+remaining
 workout.elapsed+=remaining*1000
 put('session',workout);tick()
}
function stateArt(p){
 const name=p.name.toLowerCase()
 if(/regional pins|state characters|state mickeys/i.test(p.set)){
  const plate=window.PLATES?.find(x=>name===x.name.toLowerCase()||name.startsWith(x.code.toLowerCase()+' ')||name.startsWith(x.name.toLowerCase()+' ·'))
  if(plate)return '<i style="background-image:url(/vanity/'+plate.code+'.webp);background-size:contain;background-repeat:no-repeat;background-position:center"></i>'
 }
 const subject=Object.keys(PARKS.kingdom.items).find(id=>{
  const item=PARKS.kingdom.items[id]
  return item.name.length>5&&name.includes(item.name.toLowerCase())
 })
 if(subject){
  const n=PARKS.kingdom.items[subject].art
  return `<i style="background-image:url(/art/kingdom${Math.floor(n/16)}.webp);background-position:${n%4*100/3}% ${Math.floor(n/4)%4*100/3}%"></i>`
 }
 return enamelMark(p)
}
// Original wayfinding marks. They never become photo inputs or source evidence.
const brooch=(inside)=>'<svg aria-hidden="true" class="fd-enamel fd-brooch" viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg">'+inside+'</svg>'
const jewelPath=(d,fill,stroke='#773d38',width=2)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"/>'
const jewelDot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>'
const morsel=(d,fill)=>jewelPath(d,fill,'#563242',2.6)
const glaze=d=>jewelPath(d,'none','#fff5cf',3)
const iced=d=>jewelPath(d,'#fff8d5','#b97739',2)
const snackDrawings=[
 // A gilded pretzel, popcorn tub, layered macaron and lollipop.
 ()=>['#693633','#ffa33d','#ffd687'].map((color,i)=>jewelPath('M18 58C47 37 39 12 22 15 1 19 11 54 35 54S70 19 50 15C32 12 27 37 54 58','none',color,[15,10,3][i])).join('')+[[22,14],[49,36],[15,41],[31,55],[58,21]].map(x=>jewelDot(...x,2.2,'#fff8db')).join(''),
 ()=>morsel('M13 25H59L52 63H20Z','#fa3953')+iced('M22 27H30L32 61H25ZM41 27H50L46 61H39Z')+morsel('M10 32Q2 19 15 18 12 5 27 12 37 0 43 12 57 6 55 19 68 19 61 32Z','#ffdd74')+glaze('M13 25Q17 19 20 23M31 16Q35 10 38 17M47 23Q52 18 56 24'),
 ()=>morsel('M9 34C7 6 65 6 63 34L59 37H13Z','#ff6492')+iced('M15 36H57Q68 41 57 46H15Q4 41 15 36Z')+morsel('M10 45H62C60 65 12 65 10 45Z','#ea4287')+glaze('M19 25Q24 19 32 19'),
 ()=>morsel('M33 41H40V65H33Z','#d6fffb')+morsel('M13 29A23 23 0 1 0 59 29A23 23 0 1 0 13 29','#fe446f')+jewelPath('M32 49C5 37 23 4 44 15 66 30 38 53 30 35Q26 24 39 27','none','#fff2c3',5),
 // Waffle cone, glazed donut, shaved ice and pineapple swirl.
 ()=>morsel('M15 30H57L36 66Z','#ffb544')+jewelPath('M25 38L41 53M44 39L31 51','none','#cf7339',3)+morsel('M12 33C6 0 64 0 60 33Q65 42 53 41 45 35 42 42L40 49Q33 53 31 43Q23 35 18 41 3 42 12 33','#7fe4cc')+glaze('M21 21Q24 15 34 15'),
 ()=>morsel('M9 36A27 27 0 1 0 63 36A27 27 0 1 0 9 36M27 36A9 9 0 1 1 45 36A9 9 0 1 1 27 36','#f28a37')+morsel('M11 38C6 2 64 -1 61 36Q52 31 49 44C43 59 33 44 29 45Q19 54 11 38M27 33A9 9 0 1 1 45 33A9 9 0 1 1 27 33','#ff6394')+glaze('M19 25L24 21M38 14L42 17M50 23L55 26M22 34L25 38'),
 ()=>morsel('M12 40Q7 10 36 10T60 40Z','#62e4f4')+jewelPath('M21 37Q25 10 32 15L33 36M38 33Q44 11 49 23L52 35','#ff7db4','none')+morsel('M6 34H66Q61 57 41 57L49 64H23L31 57Q11 57 6 34Z','#eb4278')+glaze('M19 41Q22 48 29 49'),
 ()=>morsel('M12 44H60L53 63H19Z','#00c1aa')+morsel('M14 45C5 38 14 32 20 32Q13 26 27 20Q35 17 30 6Q54 9 48 23 60 25 56 34 67 38 59 45Z','#ffcc39')+glaze('M21 38Q39 39 50 32M27 27Q35 28 43 22'),
 // Candy apple, churros, gingerbread and a mug of cocoa.
 ()=>morsel('M34 26L43 5 49 8 40 26Z','#ffc85a')+morsel('M36 20C-1 4 6 64 29 62L36 60 42 62C66 64 71 5 36 20Z','#e63657')+morsel('M14 36C18 42 28 37 31 44Q38 51 44 41L59 37Q56 67 37 60 16 67 14 36Z','#8f4629')+glaze('M20 30Q22 22 28 25'),
 ()=>morsel('M17 55L40 6 52 12 31 61ZM34 59L53 16 65 22 48 65Z','#eb8e34')+glaze('M25 54L44 14M43 57L56 24')+morsel('M8 41H31L28 60H11Z','#e34e67')+morsel('M7 42Q16 34 32 42Q20 49 7 42','#793a24'),
 ()=>morsel('M27 29A13 13 0 1 1 45 29C66 20 68 39 48 41L54 55C56 64 46 68 41 60L36 53 30 61C25 69 14 63 18 54L24 41C4 38 7 21 27 29Z','#d88436')+glaze('M31 21Q36 27 41 21M16 29L14 36M56 29L58 36M22 51L30 55M43 55L51 51')+jewelDot(31,16,2,'#4a2841')+jewelDot(41,16,2,'#4a2841')+jewelDot(36,36,3,'#fffbea')+jewelDot(36,44,3,'#dd1747'),
 ()=>jewelPath('M44 30C72 17 72 53 41 53','none','#834339',10)+jewelPath('M44 30C72 17 72 53 41 53','none','#ffb624',5)+morsel('M9 23H52L49 55Q32 65 14 55Z','#ed4466')+morsel('M10 23Q32 10 52 23Q32 34 10 23','#763323')+iced('M15 14H29V23H15ZM31 17L43 11 47 19 35 25Z')+glaze('M22 41H41M31 34V50M25 36L37 47M25 47L37 36')
]
const pinBite=snackDrawings.map(f=>f())
const shellShapes={
 cameo:'M5 36A31 31 0 1 0 67 36A31 31 0 1 0 5 36Z',
 heart:'M36 65C24 55 5 44 5 27C5 6 24 2 36 16C48 2 67 6 67 27C67 44 48 55 36 65Z',
 gem:'M19 7H53L68 24 60 48 36 66 12 48 4 24Z',
 crest:'M6 16L36 5 66 16V35Q62 54 36 67Q10 54 6 35Z',
 ticket:'M5 14H67V28A8 8 0 0 0 67 44V58H5V44A8 8 0 0 0 5 28Z',
 medal:'M12 4H28L36 16 44 4H60L48 23A23 23 0 1 1 24 23Z',
 star:'M36 3L47 19 68 25 55 43 56 63 36 56 16 63 17 43 4 25 25 19Z',
 cloud:'M36 9C24 0 14 7 13 19C0 21 2 37 9 41C3 56 17 63 25 59Q36 73 47 59C55 63 69 56 63 41 70 37 72 21 59 19C58 7 48 0 36 9Z',
 key:'M14 25A22 22 0 1 1 42 46V50H54V57H49V65H31V46Q14 41 14 25Z',
 castle:'M7 61V25L15 11 23 25V31H27V17L36 3 45 17V31H49V25L57 11 65 25V61L36 66Z',
 crown:'M9 54L4 16 24 28 36 7 48 28 68 16 63 54Q36 63 9 54Z',
 book:'M5 12Q23 7 36 14 49 7 67 12V59Q51 56 36 63 21 56 5 59Z'
}
const glint=(x,y,r=5)=>'<g transform="translate('+x+' '+y+') scale('+(r/5)+')">'+jewelPath('M0 -6Q0 0 5 0 -0 0 0 6 0 0 -5 0 0 0 0 -6','#fff6bb','#fff6bb',1.7)+'</g>'
const charmed=(shape,base,accent,inside)=>{
 const path=shellShapes[shape]
 const arc=shape==='medal'||shape==='castle'?'':jewelPath(shape==='key'?'M21 22Q23 13 33 10':shape==='crown'?'M10 24L12 35':shape==='ticket'||shape==='book'?'M12 20H26':shape==='heart'?'M12 26Q12 14 23 14':shape==='star'?'M16 28L26 25':shape==='crest'?'M13 21L29 15':shape==='gem'?'M14 24L23 13H36':'M15 26Q17 19 24 15','none','#fff9e5',2.5)
 return jewelPath(path,base,'#633e35',5)+jewelPath(path,base,'#ffda78',3.5)+'<g transform="translate(4 4) scale(.89)">'+jewelPath(path,accent,'#fff1bc',1.4)+'</g>'+arc+inside
}
const pinSwatches=[
 ['#a44bea','#6335bf'],['#03bee3','#096bbd'],['#fe6d8f','#ca2d6e'],['#22c999','#068477'],
 ['#fc8f33','#c34e31'],['#7096fe','#3a46b0'],['#d563ca','#922b96'],['#14b8c3','#096784']
]
function treatBadge(p){
 const snack=/^sn24_(\d\d)_([sat])$/.exec(p.id)
 if(!snack)return ''
 const piece=pinBite[Number(snack[1])-1]
 if(!piece)return ''
 if(snack[2]==='t')return brooch(piece+glint(55,14))
 const blue=snack[2]==='s'
 const within='<g transform="translate(11 12) scale(.69)">'+piece+'</g>'
 return brooch(charmed(blue?'cloud':'heart',blue?'#40d8fb':'#ff91d6',blue?'#1864c7':'#cd277f',within+glint(56,25,3)+glint(17,40,2)))
}
// Visual shorthand for the open checklists, never a reference photo.
const islandEmblem=id=>{
 const ivory='#fff6d0',sky='#6bfcff',pink='#ff5878'
 const line=(d,color=ivory,width=1.7)=>jewelPath(d,'none',color,width)
 const fill=(d,color=ivory)=>jewelPath(d,color,'none',0)
 switch(id){
  case 'slide':return fill('M23 40Q27 22 42 28Q32 29 38 36Q41 40 48 34Q42 47 23 40',sky)+line('M25 38Q30 23 43 30Q31 32 39 38Q43 41 48 36')
  case 'scuba':return fill('M25 31Q36 27 47 31L45 39Q42 46 36 37Q30 46 27 39Z',sky)+line('M25 31Q36 27 47 31L45 39Q42 46 36 37Q30 46 27 39Z')+line('M40 28Q44 19 45 29',ivory,2)
  case 'musubi':return fill('M26 32H46V40Q46 43 42 43H30Q26 43 26 40Z')+fill('M26 35V33Q26 29 30 29H42Q46 29 46 33V35Z','#ff9d75')+fill('M33 29H39V43H33Z','#164d5a')
  case 'button':return line('M26 36A10 10 0 1 0 46 36A10 10 0 1 0 26 36Z')+[[33,33],[39,33],[33,39],[39,39]].map(a=>jewelDot(...a,1.7,ivory)).join('')
  case 'board':return fill('M27 44Q30 26 45 26Q45 41 27 44')+line('M31 40L42 29',pink,2)
  case 'boat':return fill('M24 39H48L42 44H30ZM34 25V37H26Z')+fill('M36 26V37H45Z',sky)
  case 'flower':return jewelDot(36,36,10,'#ffbf36')+glint(35,35,6)
  case 'minnie':return fill('M27 44V34H25L36 26L47 34H45V44H39V37H33V44Z')
  case 'rest':return line('M36 29L32 44M25 44H41')+fill('M24 34Q36 17 48 34Z')+fill('M30 34Q36 17 42 34Z',pink)
 }
}
// Original series symbols. Slot numbers come from the open release
// metadata. A portfolio starter has no monthly number.
function parkKeepsake(p){
 const entry=openEntries.get(p.id)
 const series=entry?.series
 const anniversary=series==='world-d23-resort21'||series==='world-wdw-blind21'
 if(!anniversary&&series!=='seq-ma20'&&series!=='world-mk-crest21')return ''
 const outline=(d,c)=>jewelPath(d,c,'#633542',5)+jewelPath(d,c,'#ffdb92',2.7)
 const trim=(d,c='#fff7d5',n=2)=>jewelPath(d,'none',c,n)
 const badge=(x,y,s,label)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><text x="0" y="7">'+esc(label)+'</text></g>'
 if(anniversary){
  const shapes={
   'd23-gold21':'M17 29H55V37H17ZM21 37V51H51V37M36 28V52M35 28C8 27 27 3 35 28C64 24 42 5 35 28',
   'd23-kingdom21':'M18 51V33H26V39H30V25L36 14L42 25V39H46V33H54V51H41V46Q36 38 31 46V51ZM18 29L22 22L26 29ZM46 29L50 22L54 29Z',
   'd23-vacation21':'M13 38H60M24 37A12 12 0 0 1 48 37M36 20V15M21 33L15 31M50 33L56 31M25 25L21 20M47 25L51 20M19 45Q25 41 31 45T43 45T55 45M26 51H46',
   'd23-galactic21':'M51 35A15 15 0 1 1 21 35A15 15 0 1 1 51 35M22 35C-6 62 78 28 51 27M25 40L47 31',
   'd23-mouse21':'M18 30H54V52H18ZM17 24L51 15L53 21L18 30ZM25 23L31 27M34 20L41 24M31 35L42 41L31 47Z',
   'wdw-blind21':'M26 28C26 13 47 15 47 27C47 36 36 32 36 41M36 48V50'
  }
  const key=entry.release
  const paletteIndex=Array.from(p.id).reduce((hash,ch)=>(hash*23+ch.charCodeAt(0))&7,0)
  const [light,dark]=pinSwatches[paletteIndex]
  const subject=p.name.split(' · ').at(-1)
  const letters=({'Space Mickey':'SP','Scuba Mickey':'SC','SMRT-1':'S1'})[subject]||subject.split(/[ -]/).filter(s=>s&&s!=='and'&&s!=='of').map(s=>s[0]).join('').slice(0,3)
  return brooch(outline('M36 4L44 9L55 10L60 20L66 29L63 41L61 49L50 57H21L11 49L9 41L6 29L12 20L17 10L28 9Z',dark)+
   jewelPath('M36 7L43 24L61 25L47 35L52 51L36 42L20 51L25 35L11 25L29 24Z',light,'none',0)+
   trim(shapes[key],'#282060',5)+trim(shapes[key],'#fff1c6',2.7)+glint(20,18,4)+
   outline('M12 49Q36 55 60 49L55 64Q36 69 17 64Z',dark)+badge(36,58,.64,letters))
 }
 if(series==='world-mk-crest21'){
  const title=galleryName(p).replace(/^Walt Disney World /,'')
  const letters=title.split(' ').filter(s=>!['the','of','a'].includes(s.toLowerCase())).map(s=>s[0]).join('').slice(0,3)
  const k=Array.from(p.id).reduce((m,c)=>(31*m+c.charCodeAt(0))&7,1)
  const [light,dark]=pinSwatches[k]
  return brooch(outline('M36 5Q49 16 63 13L60 41Q58 56 36 67Q14 56 12 41L9 13Q23 16 36 5Z',dark)+
   jewelPath('M16 20L31 33L36 11L41 33L56 20L52 41L36 56L20 41Z',light,'none',0)+
   outline('M8 30Q36 23 64 30L62 48Q36 41 10 48Z',dark)+badge(36,36,.82,letters)+
   badge(36,54,.52,'50')+glint(36,19,5))
 }
 const n=editions.get(p.id)?.[0]?.number
 if(!n)return brooch(outline('M9 10H61V60H9Z','#302974')+trim('M18 12V58M22 49H54M27 47V31L32 24L36 31V47M36 46V21L40 14L44 21V47M44 46V33L48 27L52 33V47')+glint(54,15,5))
 const [light,dark]=pinSwatches[(n+5)%8]
 const label=String(n).padStart(2,'0')
 const code=entry.name.endsWith(' · Minnie')?'ribbon':entry.name.endsWith(' · Ear headband')?'band':'ride'
 const bow=outline('M36 34Q9 9 7 28L8 45Q9 58 36 41Q63 58 64 45L65 28Q63 9 36 34Z',light)+
  trim('M18 31L30 37L19 42M53 31L42 37L54 42',dark,3)+jewelDot(36,37,7,dark)
 if(code==='ribbon')return brooch(outline('M25 30L16 64L28 59L34 65L37 43L41 65L48 59L56 64L48 30Z',dark)+
  '<g transform="translate(0 -11)">'+bow+'</g>'+jewelDot(36,42,14,'#ffda93')+jewelDot(36,42,12,dark)+badge(36,42,.74,label)+glint(11,11,4))
 if(code==='band')return brooch(outline('M15 61C-3 0 75 0 57 61H50C56 16 16 16 22 61Z',dark)+
   jewelDot(17,21,12,'#ffda93')+jewelDot(55,21,12,'#ffda93')+jewelDot(17,21,10,light)+jewelDot(55,21,10,light)+
   '<g transform="translate(14 1) scale(.61)">'+bow+'</g>'+jewelDot(36,49,13,'#ffda93')+jewelDot(36,49,11,dark)+badge(36,49,.69,label))
 return brooch(outline('M6 17L60 9L65 26C55 29 57 41 67 41L66 54L12 63L9 48C19 45 17 34 6 34Z',dark)+
  trim('M18 24L51 19M24 54L56 49',light,3)+badge(36,36,1.14,label)+glint(55,15,4)+glint(16,54,3))
}
function seriesSymbol(p,seed){
 const release=/^s_(dd23|haw25)_(\d\d)_(\w+)$/.exec(p.id)
 const specific=release?.[1]==='dd23'?({tilt:3,tongue:6,startle:1,boo:0,nemo:4,edna:2,buzz:7})[release[3]]:undefined
 const [light,dark]=pinSwatches[specific??((seed^(seed>>>9))&7)]
 const metal=(path,fill)=>jewelPath(path,fill,'#5a332b',4.5)+jewelPath(path,fill,'#ffdb86',2.6)
 const num=(x,y,n)=>'<text x="'+x+'" y="'+y+'">'+n+'</text>'
 const birthday=/^w_hk-bday-(\d{4})_pin$/.exec(p.id)
 if(birthday){
  const n=Number(birthday[1])
  const [frost,fondant]=pinSwatches[(n-2005)%8]
  const candle=x=>jewelPath('M'+x+' 26v-9','none','#fff7cc',4)+
   jewelPath('M'+x+' 15q-6 -2 0 -10q6 8 0 10','#ff9949','#ffde69',1.7)
  const tier=metal('M11 52V33Q11 25 36 25T61 33V52C61 63 11 63 11 52Z',fondant)
  const icing=jewelPath('M11 35V32C11 20 61 20 61 32V36Q58 41 53 36Q50 32 46 35Q39 38 33 35Q28 33 24 37Q19 41 11 35Z',frost,'#fff2bd',1.8)
  return brooch(metal('M5 52L67 52Q64 65 36 65T5 52Z',frost)+tier+icing+
   [24,36,48].map(candle).join('')+num(36,55,birthday[1].slice(-2))+glint(9,21,4)+glint(62,44,3))
 }
 if(/^w_hk-(?:letter14_\w+|end14_alice)$/.test(p.id)){
  const letter=p.id.endsWith('_alice')?'H':galleryName(p)[0]
  return brooch(metal('M14 7H58L50 29H22Z',light)+jewelPath('M31 9H41V24H31Z','#fff4c9','none',0)+
   metal('M36 16L59 29V52L36 66L13 52V29Z',dark)+jewelDot(36,41,19,light)+jewelDot(36,41,16,dark)+
   num(36,48,esc(letter))+glint(55,27,4))
 }
 if(release){
  const [,line,no,slot]=release
  if(line==='dd23'){
   // A film slate. The two-digit decade stays the same across each issue.
   const slate='M9 24H63V56Q63 61 58 61H14Q9 61 9 56Z'
   const top='M9 24V13H62V24Z'
   const lift=slot==='tilt'||slot==='nemo'?-4:slot==='startle'||slot==='buzz'?-11:-8
   const stripes='M18 14H25L19 23H12ZM33 14H40L34 23H27ZM48 14H55L49 23H42Z'
   return brooch(metal(slate,dark)+jewelPath('M12 36V27H60V32H23Z',light,light,1)+
    '<g transform="rotate('+lift+' 9 24)">'+metal(top,'#233866')+jewelPath(stripes,'#fffbde','none',0)+'</g>'+
    jewelDot(15,29,2.4,'#fff9d7')+num(36,53,String((Number(no)*10+10)%100).padStart(2,'0'))+glint(55,39,3))
  }
  // Pair each illustrated book with a sealed envelope in the same color.
  const [a,b]=pinSwatches[(Number(no)+1)%8]
  if(slot==='extra')return brooch(metal('M6 17H66V58H6Z','#fff4c4')+
   jewelPath('M7 57L28 34H44L65 57Z',a,b,1.8)+jewelPath('M7 18L36 44 65 18Z','#fffbdf','#bf7538',2)+
   jewelDot(36,42,14,'#ffc560')+jewelDot(36,42,12.5,b)+num(36,48,+no)+glint(55,46,3))
  return brooch(charmed('book',a,b,jewelPath('M36 20V55','none','#fff1bc',1.8)+
   jewelPath('M48 13H56V30L52 26 48 30Z','#ff5c61','#ffe18c',1.5)+num(22,45,+no)+glint(48,42,5)))
 }
 if(/^w_aul-/.test(p.id)){
  const petals=Array.from({length:5},(_,i)=>'<g transform="rotate('+i*72+' 36 36)">'+
   metal('M35 39C18 36 13 11 27 7Q55 -4 47 23Z',p.id.endsWith('_flower')?'#fff9ee':light)+
   jewelPath('M34 35Q24 22 34 13','none','#fff8c7',2.4)+'</g>').join('')
  const subject=p.name.split(' · ').at(-1).replace(/\band\b/gi,'').trim()
  const label=subject.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()
  return brooch(petals+jewelDot(36,36,17,'#fff0ab')+jewelDot(36,36,15,dark)+(islandEmblem(p.id.split('_').at(-1))||'<g transform="translate(9 9) scale(.75)">'+num(36,43,esc(label))+'</g>'))
 }
 return ''
}
function enamelMark(p){
 const topic=galleryName(p)
 const chunks=topic.split(/\s+·\s+/).filter(word=>!/^#?\d+$/.test(word))
 const bit=s=>Array.from(s.replace(/[^\p{L}\p{N}]/gu,''))[0]||''
 const last=chunks.at(-1)||topic
 const lead=chunks.length>1?bit(chunks[0])+bit(last):last.replace(/^#?\d+\s*[-·:]?\s+/,'').split(/\s+/).filter(s=>!/^(&|and|the)$/i.test(s)).map(bit).join('')
 const label=Array.from(lead.toUpperCase()).slice(0,2).join('')||'✦'
 const group=p.set+' '+topic
 const shape=[[/(?:mystery keys|friends keys|christmas keys)/i,'key'],[/marathon|race\b|rundisney|\b\dk\b/i,'medal'],
  [/castle|palace/i,'castle'],[/princess|crown|royal/i,'crown'],[/ear hat|ribbon|love|valentine/i,'heart'],
  [/millennium|milestone|anniversary|dreams/i,'star'],[/attraction|sign\b|park pass/i,'ticket'],
  [/wisdom|story book|memoir/i,'book'],[/snack|sweet|food|dessert|candy|cupcake/i,'cloud']].find(([re])=>re.test(group))?.[1]
 const seed=Array.from(p.id||topic).reduce((n,s)=>(Math.imul(n,31)+s.codePointAt(0))>>>0,19)
 const custom=seriesSymbol(p,seed)
 if(custom)return custom
 const motif=shape||['crest','gem','cameo','cloud','heart'][seed%5]
 const tint=/^Minnie\b/i.test(topic)?2:/^Mickey\b/i.test(topic)?1:/^Donald\b/i.test(topic)?5:/^Daisy\b/i.test(topic)?6:(seed^(seed>>>9))&7
 const [base,accent]=pinSwatches[tint]
 const y=({key:25,medal:44,castle:45,crown:41,star:37,heart:34})[motif]||36
 const letter='<text x="36" y="'+(y+7)+'">'+esc(label)+'</text>'
 const spark=y>40?glint(36,y-16,3):glint(36,y+15,2.5)
 return brooch(charmed(motif,base,accent,letter+spark+(motif==='key'?jewelDot(36,10,3,'#674021'):'')))
}

const raceGuide=()=>FieldData.races.find(r=>r.race===plans.race).programs
const program=()=>raceGuide().find(g=>g.id===plans.program)||raceGuide()[0]
let weekShown=null,sessionKey='',trailSearch='',booked=''
const trainTabs=id=>'<div class="fd-tabs run-tabs">'+[['run','Timer'],['program','Race plan'],['paths','Paths'],['log','Log']].map(([key,title])=>btn(key,title,key===id?'on':'')).join('')+'</div>'
const dateShift=(day,days)=>new Date(Date.parse(day)+86400000*days).toISOString().slice(0,10)
const dayLabel=date=>new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})
const goalKey=g=>g.id+'-'+plans.date
function calendar(g){
 if(!plans.date)return ''
 const start=dateShift(plans.date,-(g.weeks-1)*7-(new Date(plans.date+'T12:00:00').getDay()+6)%7)
 const today=ParkTrips.today(),current=Math.floor((Date.parse(today)-Date.parse(start))/604800000)
 const w=weekShown=Math.max(0,Math.min(weekShown??current,g.totalWeeks-1))
 const from=dateShift(start,w*7),raceStart=dateShift(plans.date,1-g.days)
 const log=get('runs',[]),slots=get('schedule',{})
 const selectedDays=plans.weekdays||[1,3,5]
 const days=Array.from({length:7},(_,i)=>{
  const d=dateShift(from,i),race=d>=raceStart&&d<=plans.date
  const key=goalKey(g)+'-'+d,slot=slots[key]
  const complete=slot?.done||log.some(l=>l.plan===key)
  const subtitle=slot?.note?slot.at+' · '+slot.note: (race?'Race day '+(g.days>1?(1+(Date.parse(d)-Date.parse(raceStart))/86400000)+' / '+g.days:''):d>plans.date?'Recovery':selectedDays.includes(i)?(i>=5?'Weekend • see guide':'Training window'):'Open')
  return btn('schedule:'+d,'<span>'+dayLabel(d)+'</span><strong>'+esc(subtitle)+'</strong><b>'+(complete?'✓':'›')+'</b>','fd-day'+(complete?' complete':'')+(d===today?' today':''))
 }).join('')
 return `<article class="fd-saved"><b>${dayLabel(start)} → ${dayLabel(plans.date)}</b><small>${current<0?'Starts in '+(-current)+' weeks':current>=g.totalWeeks?'Program ended':'Current week '+(current+1)} · ${g.weeks} weeks through race week</small></article>
 <div class="fd-line">${btn('weekBack','‹','fd-pager')}<select aria-label="Select week" id="race-week">${options(Array.from({length:g.totalWeeks},(_,n)=>[n,'Week '+(n+1)+' · '+dayLabel(dateShift(start,n*7))]),w)}</select>${btn('weekNext','›','fd-pager')}</div>
 ${days}<p>Tap a day to plan, reschedule or log an outing. These time slots are editable reminders. Follow the official guide for that week’s distances, rest and challenge days.</p>`
}
function racePlan(){
 const g=program()
 show('run',trainTabs('program')+`<h2>Pick your finish line</h2>
 <form id="fd-goal"><div class="fd-line"><label>Race<select name="race">${options(FieldData.races.map(r=>[r.race,r.race]),plans.race)}</select></label>
 <label>Final race day<input type="date" min="2000-01-01" max="2099-12-31" name="date" value="${esc(plans.date)}"></label></div>
 <label>Program<select name="program">${options(raceGuide().map(p=>[p.id,p.name]),g.id)}</select></label>
 <p>${esc(g.entry)} ${esc(g.focus)}</p><a class="fd-reference" href="${esc(g.url)}" rel="noopener" target="_blank">Official ${g.totalWeeks}-week guide ↗</a>
 <details><summary>My usual training days</summary><div class="fd-weekdays">${['M','T','W','T','F','S','S'].map((x,i)=>`<label>${x}<input type="checkbox" name="slots" value="${i}" ${(plans.weekdays||[1,3,5]).includes(i)?'checked':''}></label>`).join('')}</div></details>
 </form>${calendar(g)||'<p>Choose a race date to build your calendar. Use the last day of a multi-day challenge.</p>'}`)
 $('fd-goal').onchange=e=>{
  const f=e.currentTarget
  if(!f.checkValidity())return
  const vals=new FormData(f)
  plans.program=plans.race===vals.get('race')?vals.get('program'):''
  plans.race=vals.get('race')
  plans.date=vals.get('date')
  plans.weekdays=vals.getAll('slots').map(Number)
  weekShown=null;put('training',plans)
  if(e.target.name==='slots'){
   const y=panel.scrollTop;racePlan();panel.querySelector('details').open=true;panel.scrollTop=y
  }else racePlan()
 }
 if($('race-week'))$('race-week').onchange=e=>{weekShown=Number(e.target.value);racePlan();$('race-week').scrollIntoView({block:'center'})}
}
function schedule(day){
 const g=program(),key=goalKey(g)+'-'+day
 const slots=get('schedule',{}),s=slots[key]||{}
 show('run',trainTabs('program')+`<h2>${dayLabel(day)}</h2><p>${esc(g.name)} · <a target="_blank" rel="noopener" href="${esc(g.url)}">Check this week’s guide ↗</a></p>
 <form id="day-plan"><label>Session or target<input name="note" maxlength="90" placeholder="e.g. Easy walk around the lake" value="${esc(s.note)}"></label>
 <div class="fd-line"><label>Date<input type="date" name="day" required value="${day}"></label><label>Time<input name="at" type="time" required value="${esc(s.at||'07:00')}"></label></div>
 <label>Path<select name="trail">${options(trails.map(([n],i)=>[i,n]),s.trail??plans.trail)}</select></label>
 <label><input type="checkbox" name="done" ${s.done?'checked':''}> Completed outside the timer</label>
 <button class="fd-main">Save to my plan</button><button name="play" class="fd-alt">Use with timer →</button>
 </form>`)
 $('day-plan').onsubmit=e=>{
  e.preventDefault()
  const f=new FormData(e.target),d=f.get('day')
  const dest=goalKey(g)+'-'+d
  const monday=dateShift(plans.date,-(g.weeks-1)*7-(new Date(plans.date+'T12:00:00').getDay()+6)%7)
  const week=Math.floor((Date.parse(d)-Date.parse(monday))/604800000)
  if(week<0||week>=g.totalWeeks)return alert('Choose a day within this race calendar.')
  if(dest!==key&&slots[dest])return alert('That day already has a session.')
  delete slots[key]
  slots[dest]={note:f.get('note').trim()||'Training',at:f.get('at'),trail:+f.get('trail'),done:f.has('done')}
  if(!put('schedule',slots))return
  weekShown=week;fx()
  if(e.submitter?.name==='play'){
   booked=dest;plans.trail=slots[dest].trail;put('training',plans);training()
  }else racePlan()
 }
}
function paths(){
 const saved=get('paths',[])
 show('run',trainTabs('paths')+`<h2>Pick a running path</h2><p>Distances are approximate. Confirm access and ask for today’s map at the resort. A connector may need a return walk.</p>
 <input type="search" id="trail-search" placeholder="Resort, lake or distance…" aria-label="Search routes" value="${esc(trailSearch)}"><div id="fd-paths"></div>`)
 const draw=()=>{
  $('fd-paths').innerHTML=FieldData.trails.map((x,i)=>({...x,i})).slice(1).filter(x=>norm(x.name+' '+x.distance+' '+x.guide).includes(norm(trailSearch))).sort((a,b)=>Number(saved.includes(b.i))-Number(saved.includes(a.i))).map(x=>`<article class="fd-path">
  <div class="fd-line"><strong>${esc(x.name)}</strong>${btn('starPath:'+x.i,saved.includes(x.i)?'★ Saved':'☆ Save')}</div>
  <b>${esc(x.distance)}</b><p>${esc(x.guide)}</p>
  <div class="fd-line"><a href="${esc(x.url)}" target="_blank" rel="noopener">Disney guide ↗</a>${btn('usePath:'+x.i,'Use path →')}</div></article>`).join('')||'<p>No matches. Try a resort name.</p>'
 }
 $('trail-search').oninput=e=>{trailSearch=e.target.value;draw()};draw()
}
function runLog(){
 const logs=get('runs',[]),lastWeek=dateShift(ParkTrips.today(),-6)
 const recent=logs.filter(l=>l.day>=lastWeek)
 show('run',trainTabs('log')+`<h2>Training log</h2><div class="fd-saved"><b>${recent.length} in the last 7 days</b><small>${Math.floor(recent.reduce((n,l)=>n+l.elapsed,0)/60)} min this week · ${logs.length} total workouts</small></div>
 ${btn('manualLog','＋ Log a workout','fd-alt')}
 ${logs.map((l,i)=>btn('editLog:'+i,`<b>${esc(l.title)} · ${time(l.elapsed)}</b><small>${esc(l.day)} · ${esc(l.route)} ${esc(l.distance)}</small>`,'fd-history')).join('')}`)
}
function editLog(i){
 const logs=get('runs',[]),l=logs[i]
 show('run',trainTabs('log')+`<h2>${l?'Workout details':'Log a workout'}</h2>
 <form id="fd-record"><label>Session<input name="title" maxlength="80" required value="${esc(l?.title||'Walk')}"></label>
 <label>Date<input type="date" required name="day" max="${ParkTrips.today()}" value="${l?.day||ParkTrips.today()}"></label>
 <label>Path<input name="route" maxlength="100" value="${esc(l?.route||trails[plans.trail][0])}"></label>
 <div class="fd-line"><label>Minutes<input name="min" type="number" required min="0" max="9999" value="${l?Math.floor(l.elapsed/60):20}"></label>
 <label>Seconds<input name="sec" required type="number" min="0" max="59" value="${l?l.elapsed%60:0}"></label></div>
 <label>Distance<input name="distance" placeholder="e.g. 3.1 mi" maxlength="25" value="${esc(l?.distance)}"></label>
 <label>Notes<input name="notes" maxlength="320" value="${esc(l?.notes)}"></label><button class="fd-main">Save workout</button></form>
 ${l?btn('removeLog:'+i,'Remove this entry','fd-alt'):''}`)
 $('fd-record').onsubmit=e=>{
  e.preventDefault()
  const f=new FormData(e.target),elapsed=Number(f.get('min'))*60+Number(f.get('sec'))
  if(!elapsed)return alert('Enter a duration.')
  const record={...l,id:l?.id||crypto.randomUUID(),day:f.get('day'),title:f.get('title'),elapsed,route:f.get('route'),distance:f.get('distance'),notes:f.get('notes')}
  if(l)logs[i]=record;else logs.push(record)
  logs.sort((a,b)=>b.day.localeCompare(a.day))
  if(put('runs',logs)){fx();runLog()}
 }
}
const trails=FieldData.trails.map(x=>[x.name,x.distance,x.guide])
const modes=[['jeff','Run • Walk • Run'],['custom','Intervals'],['walk','Walk'],['timer','Countdown'],['watch','Stopwatch']]
const plans=get('training',{mode:'jeff',trail:0,ratio:10,work:30,rest:30,length:20,warm:10,race:'5K',date:''})
let workout=get('session',null),ticker,lock,phaseKey=''
const time=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
const nInput=(id,text,max,min=1)=>`<label>${text}<input required type="number" inputmode="numeric" name="${id}" value="${plans[id]}" min="${min}" max="${max}"></label>`
const routeText=i=>`<b>${trails[i][1]}</b> · ${trails[i][2]}`
const modeName=m=>modes.find(([id])=>id===m)?.[1]
function training(){
 if(workout)return timerView()
 const m=plans.mode,logs=get('runs',[])
 const days=plans.date?Math.round((Date.parse(plans.date)-Date.parse(ParkTrips.today()))/86400000):null
 const lead=days==null||days<0?'Train at your pace':days?days+' days to your '+plans.race:'Race day · '+plans.race
 show('run',trainTabs('run')+`<div class="fd-scene" style="background-image:url(/art/resorts.webp)"><h2>${esc(lead)}</h2></div>
 ${booked?'<p>Logging to '+esc(booked.slice(-10))+' '+btn('detach','Unlink')+'</p>':''}
 <form id="run-form">
 <label>Workout<select name="mode">${options(modes,m)}</select></label>
 ${m==='jeff'?`<p>Jeff Galloway’s runDisney approach · beginner preset. Start with walking. When a 30-minute walk feels comfortable, try short, easy runs with walk breaks from the start.</p>
 <label>Run / walk per minute<select name="ratio">${options([5,10,15,20,30].map(n=>[n,n+' sec run · '+(60-n)+' sec walk']),plans.ratio)}</select></label>
 <div class="fd-line">${nInput('warm','Warm-up walk · min',60,1)}${nInput('length','Intervals · min',240)}</div>
 <p>Ends with a 5-minute walk. This is an adjustable timer, not an official race plan. <a href="https://cdn1.parksmedia.wdprapps.disney.com/media/rd/redesign/running-training-programs/runDisney-10K-Training-Plan.pdf#page=2" target="_blank" rel="noopener">Read the training guide ↗</a></p>`:
 m==='custom'?`<div class="fd-line">${nInput('work','Run · sec',3600)}${nInput('rest','Walk · sec',3600)}</div>${nInput('length','Session · min',360)}`:m!=='watch'?nInput('length','Minutes',360):''}
 <label>Running path<select name="trail">${options(trails.map(([name],i)=>[i,name]),plans.trail)}</select></label>
 <p id="fd-route">${routeText(plans.trail)}</p>
 <button class="fd-main">Start ${m==='jeff'?'warm-up':modeName(m).toLowerCase()}</button>
 <details><summary>Race goal · ${esc(plans.race)}</summary>
 <label>Distance<select name="race">${options(['5K','10K','Half marathon','Marathon','Challenge'].map(x=>[x,x]),plans.race)}</select></label>
 <label>Race day<input name="date" type="date" value="${esc(plans.date)}"></label>${btn('race','Save goal','fd-alt')}</details></form>
 <p>Distances are approximate. Ask the resort for access, closures and a route map. <a href="https://disneyworld.disney.go.com/recreation/jogging/" rel="noopener" target="_blank">Disney jogging paths ↗</a></p>
 <h3>Training log</h3><p>${logs.length} session${logs.length===1?'':'s'} · ${Math.floor(logs.reduce((n,l)=>n+l.elapsed,0)/60)} min on this device</p>
 ${logs.slice(0,12).map(l=>`<div class="fd-saved"><b>${time(l.elapsed)} · ${esc(l.title)}</b><small>${esc(l.day)} · ${esc(l.route)}</small></div>`).join('')}`)
 const f=$('run-form')
 const read=()=>{
  for(const [k,v] of new FormData(f))plans[k]=['mode','race','date'].includes(k)?v:Number(v)
  put('training',plans)
 }
 f.onchange=e=>{
  if(!f.checkValidity())return
  read()
  if(e.target.name==='mode')training()
  else if(e.target.name==='trail')$('fd-route').innerHTML=routeText(plans.trail)
 }
 f.onsubmit=e=>{
  e.preventDefault();read()
  const warm=m==='jeff'?plans.warm*60:0
  workout={...plans,plan:booked,warm,work:m==='jeff'?plans.ratio:plans.work,rest:m==='jeff'?60-plans.ratio:plans.rest,
   total:m==='watch'?0:warm+plans.length*60+(m==='jeff'?300:0),start:Date.now(),elapsed:0,id:crypto.randomUUID()}
  booked='';put('session',workout);phaseKey='';timerView()
 }
}
function state(w){
 const elapsed=Math.max(0,Math.floor((w.elapsed+(w.start?Date.now()-w.start:0))/1000))
 if(w.total&&elapsed>=w.total)return ['Complete',0,w.total,true]
 if(w.mode==='watch')return ['Stopwatch',elapsed,elapsed]
 if(w.mode==='timer'||w.mode==='walk')return [w.mode==='timer'?'Time left':'Walk',w.total-elapsed,elapsed]
 if(elapsed<w.warm)return ['Warm-up walk',w.warm-elapsed,elapsed]
 const remaining=w.warm+w.length*60-elapsed
 if(remaining<=0)return ['Cool-down walk',w.total-elapsed,elapsed]
 const offset=(elapsed-w.warm)%(w.work+w.rest)
 const run=offset<w.work
 return [run?'Run':'Walk',Math.min(remaining,(run?w.work:w.work+w.rest)-offset),elapsed]
}
async function wake(){
 if(lock||!workout?.start||document.hidden)return
 try{
  const acquired=await navigator.wakeLock.request('screen')
  if(!workout?.start||state(workout)[3]){acquired.release();return}
  lock=acquired;lock.onrelease=()=>{if(lock===acquired)lock=null}
 }catch{}
}
function tick(){
 if(!workout)return
 const [phase,remaining,elapsed,done]=state(workout)
 const key=phase+'-'+(['jeff','custom'].includes(workout.mode)&&(phase==='Run'||phase==='Walk')?Math.floor((elapsed-workout.warm)/(workout.work+workout.rest)):0)
 if(key!==phaseKey){if(workout.start){fx(phase==='Run'||done);if(!document.hidden)playCue(phase)};phaseKey=key}
 if(done){clearInterval(ticker);lock?.release()}
 if(screen!=='run'||!$('fd-dial'))return
 $('fd-clock').textContent=time(remaining)
 const name=workout.start||done?phase:'Paused'
 if($('fd-phase').textContent!==name)$('fd-phase').textContent=name
 $('fd-dial').style.setProperty('--progress',(workout.total?elapsed/workout.total*360:elapsed%60*6)+'deg')
 $('fd-dial').classList.toggle('running',phase==='Run')
 $('fd-elapsed').textContent=time(elapsed-(workout.skipped||0))+' active'+(workout.total?' · '+time(workout.total-elapsed)+' left':'')
 $('fd-pause').hidden=!!done
 $('skip-phase').hidden=!!done||!workout.start||phase==='Cool-down walk'||!['jeff','custom'].includes(workout.mode)
 $('fd-upnext').textContent=done?'Session complete':!workout.start?'Paused during '+phase:!['jeff','custom'].includes(workout.mode)?'':phase==='Warm-up walk'?'Next · Run':elapsed+remaining>=workout.warm+workout.length*60?(phase==='Cool-down walk'||workout.mode==='custom'?'Finishing':'Next · Cool-down walk'):'Next · '+(phase==='Run'?'Walk':'Run')
}
function timerView(){
 show('run',`<h2>${trails[workout.trail][0]}</h2><p>${modeName(workout.mode)} · ${routeText(workout.trail)}</p>
 <div id="fd-dial"><div><b role="status" id="fd-phase"></b><strong id="fd-clock"></strong><small id="fd-elapsed"></small></div></div>
 <div class="fd-line"><span id="fd-upnext"></span><button id="skip-phase" data-f="skip">Next interval ›</button></div>
 <button id="fd-pause" data-f="pause" class="fd-main">${workout.start?'Pause':'Resume'}</button>
 ${btn('finish','Finish & save','fd-alt')}
 <details><summary>End without saving</summary>${btn('discard','Discard this session','fd-alt')}</details>
 <p>Keep this screen visible for cues. Your phone may mute or suspend them in the background. The timer catches up when you return.</p>`)
 clearInterval(ticker)
 if(workout.start){wake();ticker=setInterval(tick,200)}
 tick();updateDock()
}
function end(save){
 if(save){
  const elapsed=state(workout)[2]-(workout.skipped||0)
  if(!elapsed){alert('Give the timer one second before saving.');return}
  const logs=get('runs',[]).filter(l=>l.id!==workout.id)
  logs.unshift({id:workout.id,elapsed,title:modeName(workout.mode),route:trails[workout.trail][0],plan:workout.plan,day:ParkTrips.today()})
  if(!put('runs',logs))return
 }
 clearInterval(ticker);lock?.release();workout=null;put('session',null);fx();updateDock();training()
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()})


// Sample the outside edge of a plain board, then find connected areas of contrast.
// Work on a reduced copy. Only selected thumbnails can reach IndexedDB.
function boardRegions(canvas,threshold,adaptive=false){
 const {width:w,height:h}=canvas,n=w*h
 const rgb=canvas.getContext('2d').getImageData(0,0,w,h).data
 const edges=[[],[],[]]
 for(let i=0;i<n;i++)if(i<w||i>=n-w||i%w===0||i%w===w-1)
  for(let j=0;j<3;j++)edges[j].push(rgb[4*i+j])
 const [r,g,b]=edges.map(c=>c.sort((a,b)=>a-b)[c.length>>1])
 const mask=new Uint8Array(n),q=new Int32Array(n)
 const colors=adaptive?backing(rgb,w,h):[]
 const limit=colors.length?(threshold*.7)**2:threshold**2
 if(!colors.length)colors.push({r,g,b})
 for(let i=0;i<n;i++){
  const rr=rgb[4*i],gg=rgb[4*i+1],bb=rgb[4*i+2]
  mask[i]=1
  for(const c of colors){
   if((rr-c.r)**2+(gg-c.g)**2+(bb-c.b)**2<=limit){mask[i]=0;break}
  }
 }
 const list=[]
 for(let i=0;i<n;i++){
  if(!mask[i])continue
  let l=w,t=h,right=0,bot=0,end=1
  q[0]=i;mask[i]=0
  for(let k=0;k<end;k++){
   const p=q[k],x=p%w,y=Math.floor(p/w)
   l=Math.min(l,x);right=Math.max(right,x);t=Math.min(t,y);bot=Math.max(bot,y)
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const j=p+dx+w*dy
    if(x+dx>=0&&x+dx<w&&mask[j]){mask[j]=0;q[end++]=j}
   }
  }
  const a=right-l+1,d=bot-t+1
  if(end<n*.00065||Math.min(a,d)<6||a*d>n*.55||Math.max(a/d,d/a)>5)continue
  const pad=Math.ceil(Math.max(a,d)*.07)
  list.push({x:l-pad,y:t-pad,w:a+2*pad,h:d+2*pad})
 }
 const boxes=[]
 for(const v of list.sort((a,b)=>b.w*b.h-a.w*a.h)){
  if(!boxes.some(o=>inside(o,v.x+v.w/2,v.y+v.h/2)))boxes.push(v)
  if(boxes.length===100)break
 }
 return boxes.sort((a,b)=>a.y-b.y)
}
// Estimate the backing from repeated colors across the entire reduced image.
// Frequency alone can accidentally pick a pin or the border of a frame.
function backing(rgb,w,h){
 const colors=new Map(),bins=8
 let samples=0
 for(let y=1;y<h-1;y+=3){
  for(let x=1+(y%2);x<w-1;x+=3){
   const i=4*(w*y+x),r=rgb[i],g=rgb[i+1],b=rgb[i+2]
   const k=(r>>4)*256+(g>>4)*16+(b>>4)
   const bin=Math.floor(y*bins/h)*bins+Math.floor(x*bins/w)
   let entry=colors.get(k)
   if(!entry){
    entry={r:0,g:0,b:0,n:0,cells:new Set()}
    colors.set(k,entry)
   }
   entry.r+=r;entry.g+=g;entry.b+=b;entry.n++;entry.cells.add(bin)
   samples++
  }
 }
 const modes=[]
 for(const entry of colors.values()){
  if(entry.n<samples*.0008||entry.cells.size<3)continue
  entry.r/=entry.n;entry.g/=entry.n;entry.b/=entry.n
  entry.weight=entry.n*Math.min(1,entry.cells.size/32)
  modes.push(entry)
 }
 modes.sort((a,b)=>b.weight-a.weight)
 const first=modes[0]
 if(!first||first.cells.size<10||first.n<samples*.01)return []
 const choices=[first]
 // Sharp transitions (a shadow or seam) and smooth changes (glare) both
 // shift brightness. Pool nearby histogram bins with the same color cast.
 const levels=new Map()
 for(const m of modes){
  const dr=m.r-first.r,dg=m.g-first.g,db=m.b-first.b
  if(Math.max(dr,dg,db)-Math.min(dr,dg,db)>28)continue
  const key=Math.round((dr+dg+db)/90)
  if(!key)continue
  if(!levels.has(key))levels.set(key,{r:0,g:0,b:0,n:0,cells:new Set()})
  const level=levels.get(key)
  for(const k of ['r','g','b'])level[k]+=m[k]*m.n
  level.n+=m.n
  for(const cell of m.cells)level.cells.add(cell)
 }
 const sweep=[...levels.values()].filter(l=>l.n>=samples*.005&&l.cells.size>=7)
 if(sweep.length<5){
  for(const m of modes.slice(1)){
   const dr=m.r-first.r,dg=m.g-first.g,db=m.b-first.b
   if(m.n<samples*.009||m.cells.size<12||Math.max(dr,dg,db)-Math.min(dr,dg,db)>24)continue
   if(choices.some(c=>(c.r-m.r)**2+(c.g-m.g)**2+(c.b-m.b)**2<25**2))continue
   choices.push(m)
   if(choices.length>=9)break
  }
  return choices
 }
 for(const l of sweep){
  choices.push({r:l.r/l.n,g:l.g/l.n,b:l.b/l.n})
 }
 return choices
}
function scanPinBoard(canvas,threshold){
 return boardRegions(canvas,threshold,true)
}
function inside(o,x,y){return x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h}
function boardPhoto(image,max,box={x:0,y:0,w:image.width,h:image.height}){
 const c=document.createElement('canvas'),s=Math.min(1,max/Math.max(box.w,box.h))
 c.width=Math.max(1,Math.round(box.w*s));c.height=Math.max(1,Math.round(box.h*s))
 const ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)
 ctx.drawImage(image,box.x,box.y,box.w,box.h,0,0,c.width,c.height)
 return c
}
const galleryBack=()=>btn('shelf','‹ Gallery','fd-link')
function boundBox(b,w,h){
 const x=Math.max(0,b.x),y=Math.max(0,b.y)
 return {x,y,w:Math.min(w,b.x+b.w)-x,h:Math.min(h,b.y+b.h)-y}
}
// Establish rows first. A pairwise "same row" comparator isn't transitive.
function boardOrderByRow(boxes){
 const rows=[],cy=b=>b.y+b.h/2
 for(const b of [...boxes].sort((a,b)=>cy(a)-cy(b)||a.x-b.x)){
  let row=rows.at(-1)
  if(!row||cy(b)-row.y>Math.min(b.h,row.h)*.48){
   row={y:cy(b),h:b.h,boxes:[]}
   rows.push(row)
  }
  const n=row.boxes.push(b)
  row.y+=(cy(b)-row.y)/n;row.h+=(b.h-row.h)/n
 }
 return rows.flatMap(r=>r.boxes.sort((a,b)=>a.x-b.x||a.y-b.y))
}
// Separate crop drafts and inspection photos from collected designs.
// Reading a list never has to decode every image in the database.
function privatePhotoStore(name){
 let connection
 return async (mode,operation)=>{
  if(!connection)connection=new Promise((resolve,reject)=>{
   const req=indexedDB.open(name,1)
   req.onupgradeneeded=()=>{
    req.result.createObjectStore('entries',{keyPath:'id'})
    req.result.createObjectStore('images')
   }
   req.onerror=()=>{connection=null;reject(req.error)}
   req.onsuccess=()=>{
    const conn=req.result
    conn.onversionchange=()=>{conn.close();connection=null}
    conn.onclose=()=>{connection=null}
    resolve(conn)
   }
  })
  const db=await connection
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(['entries','images'],mode)
   let read
   tx.onabort=()=>reject(tx.error||Error('Cancelled'))
   tx.oncomplete=()=>resolve(read?.())
   try{read=operation(tx.objectStore('entries'),tx.objectStore('images'))}
   catch(e){tx.abort();reject(e)}
  })
 }
}
const draftTx=privatePhotoStore('field-pin-drafts')
const draftList=()=>draftTx('readonly',s=>{
 const req=s.getAll()
 return ()=>req.result.sort((a,b)=>b.updated-a.updated)
})
const versionConflict='This draft changed in another window. Reopen Scan board for the latest copy.'
function draftChange(prior,body=null){
 const id=prior?.id||crypto.randomUUID()
 const record=body&&{id,revision:crypto.randomUUID(),updated:Date.now(),label:body.label,n:body.rows.length,photos:!!body.items[0].photo}
 return draftTx('readwrite',(s,images)=>{
  const get=s.get(id)
  let ok=false
  get.onsuccess=()=>{
   if(prior?!get.result||get.result.revision!==prior.revision:get.result)return
   if(body){s.put(record);images.put(body,id)}
   else{s.delete(id);images.delete(id)}
   ok=true
  }
  return ()=>ok&&(record||true)
 })
}
async function resumeDraft(prior){
 const saved=await draftTx('readonly',(s,images)=>{
  const a=s.get(prior.id),b=images.get(prior.id)
  return ()=>a.result?.revision===prior.revision&&b.result
 })
 if(!saved)return false
 const clean=(s,max)=>typeof s==='string'&&s.length<=max
 const {label,year,dest,items,rows}=saved
 if(!clean(label,160)||!clean(year,4)||!['case','todo'].includes(dest)||!Array.isArray(items)||!Array.isArray(rows)||
   items.length!==rows.length||!items.length||rows.length>(prior.photos?100:300)||
   !items.every(item=>prior.photos?clean(item.photo,400000)&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(item.photo):item.photo===undefined)||
   !rows.every(r=>clean(r.name,160)&&(!r.link||clean(r.link,160))))throw Error('Check the draft')
 // Never rely on imported or dangling links. The user can relink to a current design.
 let lost=0
 const state=rows.map(r=>{
  const pin=pins.get(r.link)
  if(!r.link||pin&&(r.identity===pinIdentity(pin)||previousNames.get(pin.id)?.some(name=>r.identity===JSON.stringify([pin.year,pin.set,name,pin.variant].map(norm)))))return {name:r.name,link:r.link}
  lost++
  return {name:r.name}
 })
 return {items:items.map(p=>p.photo?{photo:p.photo}:{}),draft:{label,year,dest,rows:state,lost,prior}}
}
async function showDrafts(node){
 const notice=$('draft-status')
 try{
  const records=await draftList()
  if(!node.isConnected)return
  node.replaceChildren()
  if(!records.length)return
  node.innerHTML='<h3>Continue a review</h3>'
  for(const r of records){
   const row=document.createElement('div')
   row.className='fd-line fd-draft'
   row.innerHTML=`<button type="button" class="fd-alt"><strong>${esc(r.label||'Untitled board')}</strong>
   <small>${esc(r.n)} ${r.photos?'crops':'names'} · ${esc(new Date(r.updated).toLocaleDateString())}</small></button>
   <button type="button" class="fd-link">Discard</button>`
   const [go,remove]=row.querySelectorAll('button')
   const fail=()=>{notice.textContent='Couldn’t open this draft. Check device storage.'}
   go.onclick=async()=>{
    try{
     const resumed=await resumeDraft(r)
     if(!row.isConnected||!panel.open)return
     if(!resumed){notice.textContent=versionConflict;showDrafts(node);return}
     reviewBoard(resumed.items,resumed.draft.dest==='case',resumed.draft)
    }catch{fail()}
   }
   remove.onclick=async()=>{
    if(!row.isConnected)return
    if(remove.textContent==='Discard'){
     remove.textContent='Discard now?'
     setTimeout(()=>{remove.textContent='Discard'},5000)
     return
    }
    try{
     notice.textContent=await draftChange(r)?'Draft discarded. Your case is unchanged.':versionConflict
     showDrafts(node)
    }catch{notice.textContent='Couldn’t remove this draft.'}
   }
   node.append(row)
  }
 }catch{if(notice?.isConnected)notice.textContent='Drafts unavailable. You can still scan and save pins.'}
}
function boardStudio(notice=''){
 show('pins',`${galleryBack()}<h2>Scan a pin board</h2>
 <small id="draft-status" role="status">${esc(notice)}</small><div id="draft-list"></div>
 <p>Spread pins apart on a plain, contrasting background. Fill the frame and leave a little room around the edges. Your photo stays here.</p>
 <label class="fd-pick">Choose a photo or take one<input type="file" accept="image/*" id="board-file"></label>
 <div id="board-stage" role="status"></div>
 <details><summary>Start with a list instead</summary>
 <label>One design per line<textarea id="board-list" rows="5" placeholder="Monorail&#10;Castle&#10;Fireworks"></textarea></label>
 <button id="board-paste" class="fd-alt">Review names</button></details>`)
 showDrafts($('draft-list'))
 const stage=$('board-stage')
 $('board-paste').onclick=()=>{
  const names=$('board-list').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  if(!names.length||names.length>300||names.some(x=>x.length>160))return alert('Use 1 to 300 names, up to 160 characters each.')
  reviewBoard(names.map(name=>({name})),false)
 }
 let sequence=0
 $('board-file').onchange=async e=>{
  const file=e.target.files[0],seq=++sequence
  if(!file)return
  stage.textContent='Looking for pins…'
  try{
   const bmp=await createImageBitmap(file)
   if(!stage.isConnected||seq!==sequence){bmp.close();return}
   let source
   try{source=boardPhoto(bmp,2200)}finally{bmp.close()}
   if(!stage.isConnected||seq!==sequence)return
   const preview=boardPhoto(source,560)
   stage.innerHTML=`<canvas id="board-canvas" aria-label="Detected pins. Tap to remove or add. Drag to draw a box."></canvas>
    <div class="fd-line fd-scan"><button id="board-undo" disabled>Undo</button><button id="board-redo" disabled>Redo</button>
    <button id="board-split" aria-pressed="false">Split</button><button id="board-clear">Clear</button></div>
    <button id="board-next" class="fd-main"></button>
    <small id="board-help"></small>
    <details><summary>Adjust scan</summary>
    <label>Background<select id="board-mode"><option value="auto">Auto lighting</option><option value="edges">Plain edges</option></select></label>
    <label>Contrast<input id="board-level" type="range" min="20" max="260" value="85"></label>
    <p>Changing the scan starts fresh. Undo brings back your boxes.</p></details>`
   const c=$('board-canvas'),ctx=c.getContext('2d'),next=$('board-next')
   c.width=preview.width;c.height=preview.height
   const back=$('board-undo'),forward=$('board-redo'),split=$('board-split'),level=$('board-level'),mode=$('board-mode')
   const past=[],future=[],drafts=new WeakMap()
   let boxes=[],start,splitting=false,formDraft,sliding=false,contrast=level.value,method=mode.value
   function snapshot(){return {boxes:[...boxes],contrast,method}}
   function record(){
    past.push(snapshot())
    if(past.length>50)past.shift()
    future.length=0
   }
   function restore(from,to){
    if(!from.length)return
    to.push(snapshot())
    const state=from.pop()
    level.value=contrast=state.contrast;mode.value=method=state.method
    boxes=state.boxes;start=null;sliding=splitting=false;paint()
   }
   function paint(temp){
    ctx.drawImage(preview,0,0)
    ctx.lineWidth=Math.max(1,c.width/180)
    const size=Math.max(9,Math.round(Math.min(c.width,c.height)/24))
    ctx.font='bold '+size+'px system-ui'
    const sorted=boardOrderByRow(boxes)
    for(const [i,b] of (temp?[...sorted,temp]:sorted).entries()){
     ctx.strokeStyle='#002759';ctx.strokeRect(b.x-1,b.y-1,b.w+2,b.h+2)
     ctx.strokeStyle=splitting?'#ffce54':'#48ffce';ctx.strokeRect(b.x,b.y,b.w,b.h)
     if(b===temp||Math.min(b.w,b.h)<size*1.55)continue
     const label=String(i+1),width=Math.ceil(ctx.measureText(label).width)+5
     ctx.fillStyle='#0b275f'
     ctx.fillRect(b.x,b.y,width,size+3)
     ctx.fillStyle='white';ctx.fillText(label,b.x+2,b.y+size)
    }
    next.textContent='Review '+boxes.length+(boxes.length===1?' pin':' pins')
    next.disabled=!boxes.length
    back.disabled=!past.length;forward.disabled=!future.length
    split.disabled=!boxes.length||boxes.length>=100
    $('board-clear').disabled=!boxes.length
    split.setAttribute('aria-pressed',String(splitting))
    $('board-help').textContent=splitting?'Tap a box between two pins to divide it along its longer side.':boxes.length>=100?'100 boxes max. Remove a box or scan the next group separately.':'Tap to add or remove. Drag to draw a box. Use Split for touching pins.'
   }
   const scan=()=>{
    contrast=level.value;method=mode.value;splitting=false
    const found=(method==='auto'?scanPinBoard:boardRegions)(preview,Number(contrast))
    boxes=found.map(b=>boundBox(b,c.width,c.height));paint()
   }
   level.oninput=()=>{if(!sliding)record();sliding=true;scan()}
   level.onchange=()=>{sliding=false}
   mode.onchange=()=>{record();scan()}
   back.onclick=()=>restore(past,future)
   forward.onclick=()=>restore(future,past)
   split.onclick=()=>{splitting=!splitting;paint()}
   $('board-clear').onclick=()=>{record();boxes=[];splitting=false;paint()}
   const point=e=>{
    const r=c.getBoundingClientRect()
    return [Math.min(c.width,Math.max(0,(e.clientX-r.left)*c.width/r.width)),Math.min(c.height,Math.max(0,(e.clientY-r.top)*c.height/r.height))]
   }
   const drag=e=>{
    const [x,y]=point(e),[a,b]=start
    return {x:Math.min(x,a),y:Math.min(y,b),w:Math.abs(a-x),h:Math.abs(b-y)}
   }
   c.onpointerdown=e=>{if(e.isPrimary){start=point(e);c.setPointerCapture(e.pointerId)}}
   c.onpointermove=e=>{if(start&&e.isPrimary&&!splitting)paint(drag(e))}
   c.onpointercancel=()=>{start=null;paint()}
   c.onpointerup=e=>{
    if(!start||!e.isPrimary)return
    const d=drag(e),[x,y]=start
    start=null
    const b=boxes.filter(o=>inside(o,x,y)).sort((a,b)=>a.w*a.h-b.w*b.h)[0]
    if(splitting){
     if(b&&boxes.length<100){
      const axis=b.w>=b.h?'x':'y',side=axis==='x'?'w':'h'
      const length=b[side],cut=Math.max(length*.22,Math.min(length*.78,(axis==='x'?x:y)-b[axis]))
      if(Math.min(cut,length-cut)>=4){
       record();boxes.splice(boxes.indexOf(b),1,{...b,[side]:cut},{...b,[axis]:b[axis]+cut,[side]:length-cut})
       splitting=false
      }
     }
    }else if(Math.min(d.w,d.h)>Math.max(4,c.width*.023)){
     if(boxes.length<100){record();boxes.push(d)}
    }else if(b){record();boxes.splice(boxes.indexOf(b),1)}
    else if(boxes.length<100){
     const sizes=boxes.map(o=>Math.max(o.w,o.h)).sort((a,b)=>a-b)
     const s=sizes.length>=3?sizes[sizes.length>>1]:Math.min(c.width,c.height)*.17
     record();boxes.push(boundBox({x:x-s/2,y:y-s/2,w:s,h:s},c.width,c.height))
    }
    paint()
   }
   next.onclick=()=>{
    const sx=source.width/c.width,sy=source.height/c.height
    const sorted=boardOrderByRow(boxes)
    const items=sorted.map(b=>({photo:boardPhoto(source,320,{x:b.x*sx,y:b.y*sy,w:b.w*sx,h:b.h*sy}).toDataURL('image/jpeg',.87)}))
    const nodes=[...panel.children],top=panel.scrollTop
    reviewBoard(items,true,{...formDraft,rows:sorted.map(b=>drafts.get(b)),adjust:state=>{
     formDraft=state.form
     sorted.forEach((b,i)=>drafts.set(b,state.rows[i]))
     panel.replaceChildren(...nodes);panel.scrollTop=top;paint()
     next.focus({preventScroll:true})
    }})
   }
   scan()
   stage.scrollIntoView({block:'center'})
  }catch{stage.textContent='Try a smaller JPEG or PNG, or start with a list below.'}
 }
}

function pinNameResults(words){
  const terms=words.join(' ')
  const found=[]
  for(const p of pins.values()){
   if(!pinMatch(p,words))continue
   const {name}=searchablePin(p)
   const priority=(name===terms?90:name.startsWith(terms)?50:0)+(p.wish?20:0)+(p.count?10:0)
   found.push({p,priority})
  }
  found.sort((a,b)=>b.priority-a.priority)
  return found
}
const pinIdentity=pinKey

// A checklist key can describe several separate records. Never let the
// order returned by IndexedDB decide which photo or count gets changed.
function groupBoardPins(records){
 const groups=new Map()
 for(const p of records){
  const key=pinIdentity(p)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(p)
 }
 return groups
}
function boardPinLabel(p){
 return [baseById.has(p.id)?'Catalog':'Personal',p.board,p.variant,p.count?'×'+p.count:p.wish?'Wishlist':'To Collect',p.photo?'Has photo':'',p.notes?.slice(0,56)].filter(Boolean).join(' · ')
}
function reviewBoard(items,owned,draft){
 let label='Board · '+ParkTrips.today(),n=1
 while(groups().groups.has(label))label='Board · '+ParkTrips.today()+' #'+(++n)
 const refs=items.some(item=>item.photo)?allPins().filter(p=>p.photo):[]
 const linked=new Map()
 show('pins',`<div class="fd-line">${galleryBack()}${draft?.adjust?'<button id="board-adjust" type="button">‹ Adjust boxes</button>':''}</div><h2>${items.length} ${items.length===1?'design':'designs'}</h2>
 ${draft?.lost?'<p role="alert">'+draft.lost+(draft.lost===1?' link changed or disappeared.':' links changed or disappeared.')+' Check the names or link again before saving.</p>':''}
 <p>${items[0].photo?'Tap a thumbnail to inspect it or link by name. A new photo fills an empty spot. Saved photos and counts stay intact.':'Keep the numbered names or enter your own. Pick a catalog set to match designs by name and year.'}</p>
 ${refs.length?'<button id="board-find" type="button" class="fd-alt">◉ Match against '+refs.length+' gallery photos</button><div id="board-suggestions" role="status"></div>':''}
 <form id="board-form">
 <label>Set name<input required maxlength="160" id="board-set" list="known-sets" value="${esc(label)}"></label>
 <datalist id="known-sets">${[...groups().groups.keys()].map(s=>`<option value="${esc(s)}"></option>`).join('')}</datalist>
 <div class="fd-line"><label>Year<input type="number" id="board-year" min="1900" max="2100" placeholder="Optional"></label>
 <label>Save to<select id="board-dest">${options([['case','My case'],['todo','To Collect']],owned?'case':'todo')}</select></label></div>
 <datalist id="known-designs"></datalist>
 ${items.map((p,i)=>`<div class="fd-line fd-crop">${p.photo?`<div class="fd-numbered"><button type="button" aria-label="Inspect or link pin ${i+1}" aria-expanded="false">${token({...p,name:String(i)})}</button><span>${i+1}</span></div>`:i+1}<input list="known-designs" aria-label="Design ${i+1}" maxlength="160" value="${esc(p.name)}" placeholder="Pin ${String(i+1).padStart(2,'0')}"><button type="button" aria-label="Skip design ${i+1}">×</button></div>`).join('')}
 <details id="board-pause" class="fd-origin"><summary>Save for later</summary>
 <p>${items[0].photo?'Keeps selected crops, names and links on this device. The original board and skipped pins are left out. Finish adjusting the boxes before you leave.':'Keeps selected names on this device. Skipped pins are left out.'} Drafts stay out of backups.</p>
 <button id="draft-save" type="button" class="fd-alt">${draft?.prior?'Update draft':'Keep a draft'}</button>
 <small id="draft-result" role="status"></small></details>
 <div class="fd-stick"><small id="board-hint" role="status"></small><button id="board-jump" type="button" class="fd-link" hidden></button><button class="fd-main" id="board-save">Save pins</button></div></form>`)
 const form=$('board-form'),save=$('board-save'),rows=[...form.querySelectorAll('.fd-crop')]
 const known=groupBoardPins(allPins()),conflicts=new Map(),duplicates=new WeakMap()
 function resolve(i,choices){
  const prior=conflicts.get(i)
  if(prior&&prior.choices!==choices){prior.box.remove();conflicts.delete(i)}
  if(!choices||prior?.choices===choices)return
  const row=rows[i],box=document.createElement('section')
  box.className='fd-resolve'
  box.innerHTML='<strong>Which pin is #'+(i+1)+'?</strong><small>Choose a match or change the name.</small>'
  conflicts.set(i,{box,choices})
  if(!duplicates.has(choices)){
   const labels=new Map()
   for(const p of choices){
    const label=boardPinLabel(p)
    labels.set(label,(labels.get(label)||0)+1)
   }
   duplicates.set(choices,labels)
  }
  const labels=duplicates.get(choices)
  const appendChoice=p=>{
   const label=boardPinLabel(p)
   const detail=labels.get(label)>1?' · '+(baseById.has(p.id)?p.id:'…'+p.id.slice(-8)):''
   const option=document.createElement('button')
   option.type='button'
   option.innerHTML=token(p)+'<span><strong>'+esc(p.name)+'</strong><small>'+esc(label+detail)+'</small></span><b>Link</b>'
   option.onclick=()=>{
    closeInspector()
    const input=row.querySelector('input')
    input.dataset.manual=input.value
    input.value=p.name;input.disabled=true
    linked.set(i,p)
    showChoices(i,[{p}])
    update();fx()
    row.nextElementSibling.querySelector('button').focus({preventScroll:true})
    row.scrollIntoView({block:'center'})
   }
   box.append(option)
  }
  let start=0
  function page(){
   box.querySelectorAll('button').forEach(el=>el.remove())
   choices.slice(start,start+5).forEach(appendChoice)
   if(choices.length>5){
    const more=document.createElement('button')
    more.type='button'
    more.textContent=start+5<choices.length?'Next matches · '+(choices.length-start-5)+' left':'Back to first matches'
    more.onclick=()=>{
     start=start+5<choices.length?start+5:0
     page();box.querySelector('button').focus()
    }
    box.append(more)
   }
  }
  page()
  const anchor=row.nextElementSibling?.classList.contains('fd-pair')?row.nextElementSibling:row
  anchor.after(box)
 }
 function read(){
  const set=$('board-set').value.trim(),year=$('board-year').value||'Unknown'
  return rows.flatMap((row,i)=>{
   const input=row.querySelector('input')
   if(row.classList.contains('skip')){resolve(i);return []}
   const p=linked.get(i)
   const item=p?{name:p.name,set:p.set,year:p.year,variant:p.variant||'',matchedId:p.id,photo:items[i].photo}:{...items[i],name:input.value.trim()||input.placeholder,set,year}
   const candidates=!p&&known.get(pinIdentity(item))
   resolve(i,candidates?.length>1?candidates:undefined)
   return [item]
  })
 }
 const jump=$('board-jump')
 jump.onclick=()=>{
  const target=form.querySelector('.fd-resolve')
  if(target){target.scrollIntoView({block:'center'});target.querySelector('button').focus({preventScroll:true})}
 }
 function update(){
  const list=read(),keys=new Set(list.map(p=>p.matchedId||known.get(pinIdentity(p))?.[0].id||pinIdentity(p)))
  const matches=list.filter(p=>known.has(pinIdentity(p))).length
  const allLinked=list.length>0&&list.every(p=>p.matchedId)
  $('board-set').disabled=$('board-year').disabled=allLinked
  save.disabled=!list.length||keys.size!==list.length||list.some(p=>!p.set)||conflicts.size>0
  jump.hidden=!conflicts.size
  jump.textContent=conflicts.size===1?'Choose a match ›':'Choose matches ('+conflicts.size+') ›'
  $('board-hint').textContent=conflicts.size?'':keys.size!==list.length?'Rename, unlink or skip repeated designs.':keys.size+' selected · '+matches+' already listed'
  save.textContent='Save to '+$('board-dest').selectedOptions[0].text
  $('draft-save').disabled=!list.length
 }
 $('board-set').oninput=e=>{
  const found=allPins().filter(p=>norm(p.set)===norm(e.target.value))
  $('known-designs').innerHTML=found.map(p=>`<option value="${esc(p.name)}"></option>`).join('')
  if(found.length&&new Set(found.map(p=>p.year)).size===1)$('board-year').value=found[0].year==='Unknown'?'':found[0].year
 }
 for(const [i,row] of rows.entries())row.querySelector(':scope > button').onclick=e=>{
  closeInspector()
  const skip=row.classList.toggle('skip')
  e.target.textContent=skip?'↶':'×';e.target.setAttribute('aria-label',(skip?'Restore design ':'Skip design ')+(i+1))
  row.querySelector('input').disabled=skip||linked.has(i)
  const thumb=row.querySelector('.fd-numbered button')
  if(thumb)thumb.disabled=skip
  if(row.nextElementSibling?.classList.contains('fd-pair'))row.nextElementSibling.hidden=skip
  update()
 }
 function closeInspector(){
  const current=$('board-inspect')
  if(!current)return
  current.remove()
  form.querySelector('.fd-numbered button[aria-expanded=true]')?.setAttribute('aria-expanded','false')
 }
 for(const [i,row] of rows.entries()){
  const inspect=row.querySelector('.fd-numbered button')
  if(!inspect)continue
  inspect.onclick=()=>{
   const wasOpen=inspect.getAttribute('aria-expanded')==='true'
   closeInspector()
   if(wasOpen||row.classList.contains('skip'))return
   inspect.setAttribute('aria-expanded','true')
   const box=document.createElement('div')
   box.id='board-inspect'
   box.innerHTML=`<div class="fd-line"><strong>Pin ${i+1}</strong><button type="button" class="fd-link">Done</button></div>
    <img alt="Selected pin ${i+1}" src="${items[i].photo}">
    <input type="search" placeholder="Find a design by name…" aria-label="Link to gallery by name" autocomplete="off">
    <div class="fd-candidates" aria-live="polite"></div>`
   const anchor=row.nextElementSibling?.classList.contains('fd-pair')?row.nextElementSibling:row
   anchor.after(box)
   const field=box.querySelector('input'),results=box.querySelector('.fd-candidates')
   box.querySelector('button').onclick=()=>{closeInspector();inspect.focus({preventScroll:true});row.scrollIntoView({block:'center'})}
   field.value=row.querySelector('input').value
   field.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
   field.oninput=()=>{
    const words=pinTokens(field.value).split(' ').filter(Boolean)
    if(document.activeElement===field)field.scrollIntoView({block:'center'})
    results.replaceChildren()
    if(!words.length)return
    const found=pinNameResults(words)
    const summary=document.createElement('small')
    summary.textContent=!found.length?'No matches. Try fewer words.':found.length>12?'12 of '+found.length+' results. Add a year to narrow it down.':'Choose a design to link.'
    results.append(summary)
    for(const {p} of found.slice(0,12)){
     const button=document.createElement('button')
     button.type='button';button.className='fd-pick-row'
     button.innerHTML=token(p)+'<span><strong>'+esc(p.name)+'</strong><small>'+esc(p.set)+' · '+esc(p.year)+(p.photo?' · Keeps saved photo':' · Adds photo')+'</small></span>'
     button.onclick=()=>{
      const input=row.querySelector('input')
      if(!linked.has(i))input.dataset.manual=input.value
      input.value=p.name;input.disabled=true
      linked.set(i,p)
      closeInspector();showChoices(i,[{p}]);update();fx()
      row.scrollIntoView({block:'center'})
      row.nextElementSibling.querySelector('button').focus({preventScroll:true})
     }
     results.append(button)
    }
   }
   field.oninput()
   row.scrollIntoView({block:'start'})
  }
 }
 function showChoices(i,choices){
   const row=rows[i],input=row.querySelector('input')
   if(row.nextElementSibling?.classList.contains('fd-pair'))row.nextElementSibling.remove()
   const pair=document.createElement('div')
   pair.className='fd-pair';pair.hidden=row.classList.contains('skip')
   row.after(pair)
   for(const {p} of choices){
    const option=document.createElement('button')
    option.type='button'
    const selected=linked.get(i)===p
    option.setAttribute('aria-pressed',String(selected))
    option.innerHTML=token(p)+'<span><strong>'+esc(p.name)+'</strong><small>'+esc(p.year)+' · '+esc(p.set)+(known.get(pinIdentity(p))?.length>1?' · '+esc(boardPinLabel(p)):p.count?' · ×'+p.count:p.wish?' · Wishlist':'')+'</small></span><b>'+(selected?'Unlink':'Link')+'</b>'
    option.onclick=()=>{
     const active=linked.get(i)!==p
     if(active)linked.set(i,p);else linked.delete(i)
     for(const sibling of pair.children){
      const chosen=sibling===option&&active
      sibling.setAttribute('aria-pressed',String(chosen))
      sibling.querySelector('b').textContent=chosen?'Unlink':'Link'
     }
     if(!input.disabled)input.dataset.manual=input.value
     input.value=active?p.name:input.dataset.manual||''
     input.disabled=active;update();fx(active)
    }
    pair.append(option)
   }
  }
 if(draft){
  if(draft.label!==undefined){
   $('board-set').value=draft.label
   $('board-set').dispatchEvent(new Event('input'))
   $('board-year').value=draft.year
   $('board-dest').value=draft.dest
  }
  for(const [i,entry] of draft.rows.entries()){
   if(!entry)continue
   const input=rows[i].querySelector('input')
   input.value=entry.name
   if(entry.link){
    const p=pins.get(entry.link)
    if(p){
     linked.set(i,p)
     input.dataset.manual=entry.name;input.value=p.name;input.disabled=true
     showChoices(i,[{p}])
    }
   }
   if(entry.skip)rows[i].querySelector(':scope > button').click()
  }
  if(draft.adjust)$('board-adjust').onclick=()=>{
   if(pending)return
   draft.adjust({form:{label:$('board-set').value,year:$('board-year').value,dest:$('board-dest').value},
    rows:rows.map((row,i)=>{
     const input=row.querySelector('input')
     return {name:linked.has(i)?input.dataset.manual||'':input.value,skip:row.classList.contains('skip'),link:linked.get(i)?.id}
    })})
  }
 }
 // Compare photos only on request. Each decision uses the same edit state
 // as the list below. No count, photo or link is written until Save pins.
 const proposed=new Map()
 function comparisonCards(){
  const originalOrder=[...proposed.keys()].filter(i=>!rows[i].classList.contains('skip'))
  let order=originalOrder
  const launcher=$('board-review')
  if(!order.length){$('board-suggestions').textContent='All suggestions are skipped. Restore a pin to compare it.';return}
  closeInspector()
  const content=form.closest('.fd-content'),top=panel.scrollTop
  const card=document.createElement('section')
  card.id='board-deck'
  card.className='fd-content'
  card.setAttribute('aria-label','Compare possible gallery matches')
  content.hidden=true
  panel.append(card)
  function leave(){
   card.remove();content.hidden=false
   panel.scrollTop=top
   launcher.textContent='Review again · '+originalOrder.filter(i=>linked.has(i)).length+' linked'
   launcher.focus({preventScroll:true})
  }
  let at=0,which=0
  const undo=[],later=new Set()
  function apply(i,choice){
   const link=linked.get(i)
   if(link===choice)return
   const input=rows[i].querySelector('input')
   if(choice){
    if(!link)input.dataset.manual=input.value
    linked.set(i,choice)
    input.value=choice.name;input.disabled=true
   }else{
    linked.delete(i)
    input.value=input.dataset.manual||'';input.disabled=false
   }
   const choices=proposed.get(i)
   showChoices(i,choice&&!choices.some(x=>x.p===choice)?[{p:choice},...choices]:choices)
   update()
  }
  const taken=p=>[...linked].find(([i,q])=>i!==order[at]&&!rows[i].classList.contains('skip')&&q.id===p.id)?.[0]
  function go(n){
   at=n;which=0
   const i=order[at]
   if(i!==undefined){
    const choices=proposed.get(i),current=linked.get(i)
    if(current?.photo&&!choices.some(x=>x.p===current))choices.unshift({p:current})
    const first=choices.findIndex(x=>x.p.photo&&x.p===current)
    which=first<0?0:first
   }
   render()
  }
  function render(swap=false){
   // Drop delayed decoding work when the user moves to a different pair.
   const done=at>=order.length,n=originalOrder.filter(i=>linked.has(i)).length
   const summary=done?'Review complete':'Match '+(at+1)+' of '+order.length
   const step=done?order.length:at
   const head=`<div class="fd-line"><button type="button" class="fd-link" id="deck-leave">‹ Board</button>
    <strong id="deck-step" tabindex="-1">${summary}</strong>
    <button type="button" class="fd-link" id="deck-undo" ${undo.length?'':'disabled'}>Undo</button></div>
    <progress max="${order.length}" value="${step}" aria-label="Pairs reviewed"></progress>`
   if(done){
    card.innerHTML=head+`<div class="fd-sky"><small>MATCH REVIEW</small><h2>${n} of ${originalOrder.length} linked</h2>
     <p>${later.size?'You left '+later.size+' for later. ':''}Return to the board to check your choices and save.</p></div>
     ${later.size?`<button type="button" id="deck-later" class="fd-alt">Revisit ${later.size} left for later</button>`:''}
     <button type="button" id="deck-done" class="fd-main">Back to board</button>
     <button type="button" id="deck-again" class="fd-alt">Review again</button>`
    if($('deck-later'))$('deck-later').onclick=()=>{order=originalOrder.filter(i=>later.has(i));go(0)}
    $('deck-done').onclick=leave
    $('deck-again').onclick=()=>{order=originalOrder;go(0)}
   }else{
    const i=order[at],choices=proposed.get(i),pick=choices[which].p
    const other=taken(pick),conflict=other!==undefined
    const selected=linked.get(i),same=selected===pick
    const note=conflict?'Already linked to pin '+(other+1)+'.':same?'Linked to this design.':
      selected?'Currently linked to '+selected.name+'.':'Your saved photo will stay in place.'
    card.innerHTML=head+`<div class="fd-deck-images">
     <figure><figcaption>Board · ${i+1}</figcaption><img alt="Pin ${i+1} from your board"></figure>
     <figure><figcaption>Gallery</figcaption><img alt="Saved photo of ${esc(pick.name)}"></figure>
    </div>
    <div class="fd-deck-meta"><strong>${esc(galleryName(pick))}</strong>
     <small>${esc(pick.set)}${pick.year&&pick.year!=='Unknown'?' · '+esc(pick.year):''}</small></div>
    <div class="fd-line fd-deck-tools">
     <button type="button" id="deck-align" class="fd-alt" aria-pressed="false">Line up</button>
     ${choices.length>1?`<button type="button" class="fd-alt" id="deck-option">Option ${which+1} of ${choices.length} ›</button>`:''}
    </div>
    <small id="deck-status" role="status">${esc(note)}</small>
    <button type="button" id="deck-link" class="fd-main" ${conflict?'disabled':''}>${same?'Keep link':selected?'Change link':'Link'}${at+1===order.length?' & finish':' & next'}</button>
    <div class="fd-line fd-deck-tools">
     <button type="button" class="fd-link" id="deck-prev" ${at?'':'disabled'}>‹ Back</button>
     <button type="button" class="fd-alt" id="deck-pass">${selected?'Unlink':'No link'}</button>
     <button type="button" class="fd-link" id="deck-next">Later ›</button>
    </div>
    <small>Compare designs only. Save from the board.</small>`
    const photos=[items[i].photo,pick.photo]
    const pictures=[...card.querySelectorAll('img')]
    const originals=()=>pictures.forEach((pic,j)=>pic.src=photos[j])
    originals()
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const frames=card.querySelector('.fd-deck-images')
     frames.animate?.([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:150})
    }
    $('deck-align').onclick=async e=>{
     const button=e.currentTarget
     if(button.getAttribute('aria-pressed')==='true'){
      originals()
      button.setAttribute('aria-pressed','false');button.textContent='Line up'
      return
     }
     button.disabled=true
     try{
      const frames=await Promise.all(photos.map(photo=>photoCanvas(photo)))
      if(!button.isConnected||!panel.open)return
      const pair=alignedPinPair(...frames)
      if(!pair)throw Error('No detail')
      pictures.forEach((pic,j)=>pic.src=pair.canvases[j].toDataURL('image/jpeg',.88))
      button.textContent='Originals'
      button.setAttribute('aria-pressed','true')
     }catch{
      if(button.isConnected){
       originals();button.textContent='Can’t align'
      }
     }finally{button.disabled=false}
    }
    if($('deck-option'))$('deck-option').onclick=()=>{which=(which+1)%choices.length;render(true)}
    const choose=choice=>{
     if(choice&&taken(choice)!==undefined)return
     undo.push({at,i,which,order,old:linked.get(i),deferred:later.has(i)})
     later.delete(i)
     apply(i,choice)
     fx(!!choice,choice?at===order.length-1?'full':'copy':'back')
     go(at+1)
    }
    $('deck-link').onclick=()=>choose(pick)
    $('deck-pass').onclick=()=>choose(null)
    $('deck-next').onclick=()=>{later.add(i);go(at+1)}
    $('deck-prev').onclick=()=>{if(at)go(at-1)}
   }
   $('deck-leave').onclick=leave
   $('deck-undo').onclick=()=>{
    const last=undo.pop()
    if(!last)return
    at=last.at;which=last.which;order=last.order
    if(last.deferred)later.add(last.i);else later.delete(last.i)
    apply(last.i,last.old)
    fx(false,'back');render()
   }
   panel.scrollTop=0
   $(swap?'deck-option':'deck-step').focus({preventScroll:true})
  }
  go(0)
 }
 if(refs.length)$('board-find').onclick=async e=>{
  const button=e.currentTarget,status=$('board-suggestions')
  button.disabled=true
  button.textContent='Looking for matches…'
  const stillHere=()=>form.isConnected&&panel.open
  const features=[]
  for(const item of items){
   if(!stillHere())return
   try{features.push(pinFeatures(await photoCanvas(item.photo)))}catch{features.push(null)}
  }
  const best=await photoRanks(features,refs,stillHere,n=>{status.textContent=n+' of '+refs.length+' references checked'})
  if(!best||!stillHere())return
  button.hidden=true
  let count=0
  for(const [i,candidates] of best.entries()){
   const choices=nearPin(candidates)?candidates.filter(s=>s.d<=35&&s.d<=candidates[0].d+10):[]
   if(!choices.length)continue
   count++
   proposed.set(i,choices.slice())
   const previous=linked.get(i)
   if(previous&&!choices.some(x=>x.p===previous))choices.unshift({p:previous})
   showChoices(i,choices)
  }
  if(count){
   const review=document.createElement('button')
   review.id='board-review';review.type='button';review.className='fd-main'
   review.textContent='Review '+count+(count===1?' pair':' pairs')+' ›'
   review.onclick=comparisonCards
   status.after(review)
  }
  status.textContent=count?'Possible matches for '+count+' of '+items.length+'. Tap Link to use a saved design. Linked pins keep their own set and photo. Existing counts stay intact.':'No close matches. Check the crops and names before saving.'
 }
 $('board-pause').ontoggle=e=>{
  if(e.currentTarget.open)e.currentTarget.scrollIntoView({block:'center'})
 }
 $('draft-save').onclick=async e=>{
  const button=e.currentTarget,status=$('draft-result')
  if(pending||!form.isConnected)return
  const kept=[],state=[]
  for(const [i,row] of rows.entries()){
   if(row.classList.contains('skip'))continue
   const input=row.querySelector('input'),p=linked.get(i)
   const name=p?input.dataset.manual||'':input.value
   state.push({name:name||input.placeholder,...(p?{link:p.id,identity:pinIdentity(p)}:{})})
   kept.push(items[i].photo?{photo:items[i].photo}:{})
  }
  if(!kept.length)return
  const body={label:$('board-set').value,year:$('board-year').value,dest:$('board-dest').value,items:kept,rows:state}
  pending=true
  button.disabled=true
  try{
   const result=await draftChange(draft?.prior,body)
   if(!form.isConnected||!panel.open)return
   if(!result){status.textContent=versionConflict;return}
   fx();boardStudio('Draft saved here. Nothing added to your case.')
  }catch{status.textContent='Draft not saved. Check free space and try again.'}
  finally{pending=false;button.disabled=false}
 }
 form.oninput=update;update()
 form.onsubmit=e=>{e.preventDefault();if(!save.disabled)storeBoard(read(),$('board-dest').value==='case',save,draft?.prior)}
}
// Merge inside a single read-write transaction, including the duplicate check.
// A second tab or a repeated import must never bump a count or replace a photo.
async function storeBoard(list,own,button,prior){
 if(pending)return
 pending=true;button.disabled=true
 let changes=[],existing=[],collected=0,stale=false,retained=false
 try{
  if(prior&&!(await draftList()).some(r=>r.id===prior.id&&r.revision===prior.revision)){
   button.disabled=false;alert(versionConflict);return
  }
  await transact('readwrite',s=>{
   const req=s.getAll()
   req.onsuccess=()=>{
    existing=req.result
    const current=new Map([...basePins,...existing].map(p=>[p.id,currentLabel(p)]))
    const byKey=groupBoardPins(current.values()),priorKeys=groupBoardPins(pins.values())
    for(const item of list){
     const key=pinIdentity(item)
     if(item.matchedId){
      const ref=current.get(item.matchedId)
      if(!ref||pinIdentity(ref)!==key||ref.photo!==pins.get(ref.id)?.photo){
       stale=true;s.transaction.abort();return
      }
     }else{
      const before=priorKeys.get(key)||[],now=byKey.get(key)||[]
      if(before.length!==now.length||now.some(p=>!pins.has(p.id)||pinIdentity(pins.get(p.id))!==key||p.photo!==pins.get(p.id).photo)){
       stale=true;s.transaction.abort();return
      }
     }
    }
    const stamp=Date.now()*1000
    for(const [index,item] of list.entries()){
     const key=pinIdentity(item),candidates=byKey.get(key)
     // Shared lists cannot identify a person's intended copy. When several
     // are already present, keep every existing photo and skip that row.
     if(!item.matchedId&&candidates?.length>1)continue
     const old=item.matchedId?current.get(item.matchedId):candidates?.[0]
     const p=old?{...old}:{...item,id:'u'+crypto.randomUUID(),count:0,boardIndex:stamp+index}
     if(own&&!p.count){p.count=1;p.last=ParkTrips.today();p.added=Date.now();collected++}
     if(!p.photo&&item.photo)p.photo=item.photo
     if(p.count===undefined)p.count=0
     if(old&&old.count===p.count&&old.photo===p.photo)continue
     changes.push(p);if(!old)byKey.set(key,[p]);s.put(p)
    }
   }
  })
  pins.clear()
  for(const p of [...basePins,...existing.concat(changes).sort(boardOrder)])pins.set(p.id,currentLabel(p))
  if(prior){
   try{retained=!await draftChange(prior)}catch{retained=true}
  }
  if(!button.isConnected||!panel.open)return
  query=year=collection='';setName=(list.find(p=>!p.matchedId)||list[0]).set;tab='all';pageSize=60;editMode=false;undoPin=null
  pinShelf()
  $('pin-grid').insertAdjacentHTML('beforebegin',`<div role="status" id="board-saved" class="fd-saved">${changes.length?changes.length+' saved'+(own?' · '+collected+' newly collected':''):'Already in your gallery'} · ${list.length-changes.length} unchanged${retained?' · Check saved drafts':''}</div>`)
  fx()
 }catch{button.disabled=false;alert(stale?'A linked design changed in another window. Nothing was saved. Unlink it or reopen your gallery.':'Couldn’t save the set. Check free space and try again.')}
 finally{pending=false}
}

function shareBoard(){
 const sets=[...groups().groups.keys()].sort()
 show('pins',`${galleryBack()}<h2>Swap checklists</h2>
 <p>Send a set to a friend. They can collect it at their own pace. Your counts, notes, cases and trade status stay private.</p>
 <label>Choose a set<select id="send-set">${options([['','Choose a set'],...sets.map(s=>[s,s])],setName)}</select></label>
 <div id="set-actions"></div>
 <h3>Got a checklist?</h3><label class="fd-pick">Open checklist file<input type="file" accept=".json,application/json" id="read-set"></label><small id="set-error" role="alert"></small>`)
 const select=$('send-set'),actions=$('set-actions')
 select.onchange=()=>{
  const designs=allPins().filter(p=>p.set===select.value)
  if(!select.value){actions.innerHTML='';return}
  if(designs.length>5000){actions.textContent='This set is too large to send.';return}
  const data={format:'pin-list-1',set:select.value,items:designs.map(p=>[p.name,p.year,p.variant||''])}
  const raw=JSON.stringify(data),bytes=new TextEncoder().encode(raw)
  const url=bytes.length<=4300?location.origin+'/explore#list='+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,''):''
  actions.innerHTML=`<div class="fd-saved">${designs.length} designs · names, years and variants</div>
   ${url?`<div class="fd-line">${navigator.share?'<button class="fd-main" id="send-link">Share link</button>':''}<button class="fd-alt" id="copy-list">Copy link</button></div><input aria-label="Checklist link" id="set-link" readonly>`:'<p>Use a file for a set this large.</p>'}
   ${designs.some(p=>p.photo)?'<label><input type="checkbox" id="with-crops"> Include pin photos in file only</label>':''}
   <button class="fd-alt" id="send-file">Save checklist file</button>`
  if(url){
   const input=$('set-link')
   input.value=url
   if($('send-link'))$('send-link').onclick=async()=>{try{await navigator.share({title:data.set,url})}catch{}}
   $('copy-list').onclick=async e=>{
    const button=e.currentTarget
    try{await navigator.clipboard.writeText(url);button.textContent='Copied ✓'}catch{input.focus();input.select();button.textContent='Select & copy'}
   }
  }
  photoOffer(actions,designs)
  $('send-file').onclick=()=>{
   const content=$('with-crops')?.checked?JSON.stringify({...data,items:data.items.map((v,i)=>designs[i].photo?[...v,designs[i].photo]:v)}):raw
   const blob=new Blob([content],{type:'application/json'})
   if(blob.size>24*1024*1024)return alert('Try saving without photos. The file is over 24 MB.')
   const a=document.createElement('a')
   a.download='pin-checklist.json';a.href=URL.createObjectURL(blob);a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }
 }
 select.onchange()
 $('read-set').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  try{
   if(file.size>24*1024*1024)throw Error()
   const data=JSON.parse(await file.text())
   if(e.target.isConnected)receiveBoard(data,true)
  }catch{if(e.target.isConnected)$('set-error').textContent='Choose a checklist file under 24 MB. For a private backup, use Import & backup.'}
 }
}
function receiveBoard(data,photos){
 const valid=(s,n)=>typeof s==='string'&&s.trim().length&&s.length<=n&&!/[\x00-\x1f]/.test(s)
 if(data?.format!=='pin-list-1'||!valid(data.set,160)||!Array.isArray(data.items)||!data.items.length||data.items.length>5000)throw Error()
 const list=new Map(),known=groupBoardPins(allPins())
 let skippedPhoto=false
 for(const row of data.items){
  if(!Array.isArray(row)||row.length<3||row.length>4)throw Error()
  const [name,year,variant,photo]=row
  if(!valid(name,160)||!valid(year,160)||typeof variant!=='string'||variant.length>100)throw Error()
  const p={set:data.set.trim(),name:name.trim(),year:year.trim(),variant:variant.trim()}
  if(photo!=null){
   if(!photos||typeof photo!=='string'||photo.length>600000||!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(photo))throw Error()
   p.photo=photo
  }
  const key=pinIdentity(p),prior=list.get(key)
  if(prior){
   if(prior.photo!==p.photo){delete prior.photo;skippedPhoto=true}
  }else list.set(key,p)
 }
 const items=[...list.values()],matches=[...list.keys()].filter(k=>known.has(k)).length
 show('pins',`${galleryBack()}<h2>${esc(data.set)}</h2>
 <div class="fd-saved">${list.size-matches} new · ${matches} already listed</div>
 <p>New designs go to To Collect. Your counts and photos stay as they are.</p>
 ${skippedPhoto||items.some(p=>p.photo&&known.get(pinIdentity(p))?.length>1)?'<p role="status">Some names appear more than once. Photos for those entries will be skipped.</p>':''}
 <button class="fd-main" id="accept-list">Add to gallery</button>
 ${items.slice(0,100).map(p=>`<div class="fd-line fd-crop">${token(p)}<div>${esc(p.name)}<small>${esc(p.year)} ${esc(p.variant)}</small></div></div>`).join('')}
 ${list.size>100?'<p>Plus '+(list.size-100)+' more</p>':''}`)
 $('accept-list').onclick=e=>storeBoard(items,false,e.currentTarget)
}
function openBoardLink(){
 const code=location.hash.slice(6)
 history.replaceState(null,'',location.pathname+'#pins')
 try{
  if(code.length>6000)throw Error()
  const json=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)))
  receiveBoard(JSON.parse(json),false)
 }catch{show('pins',galleryBack()+'<p>This checklist link looks incomplete. Ask for a fresh link or a checklist file.</p>')}
}


// Always export the public snapshot, never a joined view with collection records.
const openIndex=FieldData.openIndex
const openEntries=new Map(),publicSources=new Map(),pinDates=new Map(),editions=new Map()
const detailsByRelease=new Map((openIndex.details||[]).map(r=>[r.release,r]))
const wordsForPin=new Map(),families=new Map(),marketTerms=new Map()
const venuesFor=d=>[d.venue,...(d.locations||[])]
// Search vocabulary is local to the app. Keep original labels, stable IDs,
// panel counts, imports and published facts independent of search aliases.
const foldPinText=s=>norm(String(s||'').normalize('NFKC')).normalize('NFC')
 .replace(/['’]/g,'').replace(/[.\-·・/,、，]+/g,' ').replace(/\s+/g,' ').trim()
const pinMonths='january february march april may june july august september october november december'.split(' ')
const monthTerms=date=>{
 const n=Number(date.slice(5))
 return n?pinMonths[n-1]+' '+n+'月':''
}
const pinVocabulary=[
 ['january','janvier','enero'],['february','fevrier','febrero'],['march','mars','marzo'],
 ['april','avril','abril'],['may','mai','mayo'],['june','juin','junio'],
 ['july','juillet','julio'],['august','aout','agosto'],['september','septembre','septiembre'],
 ['october','octobre','octubre'],['november','novembre','noviembre'],['december','decembre','diciembre'],
 ['forky','fourchette','フォーキー'],['fauna','paquerette'],['merryweather','pimprenelle'],
 ['princess','princesse','princesses','princesa','princesas','プリンセス','公主'],

 ['tokyo disneysea','tds','東京ディズニーシー','ディズニーシー','東京迪士尼海洋','东京迪士尼海洋','東京海洋迪士尼'],
 ['tokyo disneyland','tdl','東京ディズニーランド','東京迪士尼樂園','东京迪士尼乐园'],
 ['tokyo disney resort','tdr','東京ディズニーリゾート','東京迪士尼度假區','东京迪士尼度假区'],
 ['hong kong disneyland','hkdl','香港迪士尼樂園','香港迪士尼乐园','香港迪士尼','香港ディズニーランド','港迪'],
 ['shanghai disneyland','shdl','上海迪士尼乐园','上海迪士尼樂園','上海迪士尼','上海ディズニーランド','上迪'],
 ['disneyland paris','dlp','ディズニーランド パリ','巴黎迪士尼樂園','巴黎迪士尼乐园','巴黎迪士尼'],
 ['disneyland resort','dlr','カリフォルニア ディズニーランド リゾート'],
 ['walt disney world','wdw','ウォルト ディズニー ワールド','华特迪士尼世界','華特迪士尼世界'],
 ['disney cruise line','dcl','ディズニー クルーズライン','迪士尼邮轮','迪士尼郵輪'],
 ['disney store','ディズニーストア','迪士尼商店'],
 ['tokyo','東京','东京'],['shanghai','上海'],['hong kong','hongkong','香港'],['paris','巴黎','パリ'],
 ['autograph books','簽名簿','签名簿','簽名冊','签名册','サイン帳'],
 ['name tags','名牌','姓名牌','name badges','nametags','name tag','name badge','nametag'],
 ['lunar new year','chinese new year','農曆新年','农历新年','春節','春节','舊曆新年','新春','旧正月','cny'],
 ['paint the night','迪士尼光影匯','迪士尼光影汇'],
 ['anniversary','週年','周年'],['8th','八週年','八周年','第八週年','8週年','8周年'],
 ['9th','九週年','九周年','第九週年','9週年','9周年'],
 ['10th','十週年','十周年','第十週年','10週年','10周年'],
 ['walts birthday','華特迪士尼生日','华特迪士尼生日','walt disney birthday','walt disneys birthday'],
 ['birthday','生日','誕生日','anniversaire','cumpleanos'],
 ['cast','演藝人員','演艺人员'],['jumbo','珍寶','珍宝'],
 ['chip','鋼牙','钢牙'],['dale','大鼻'],['oswald','奧斯華','奥斯华','奥斯華','オズワルド'],
 ['genie','精靈'],['elsa','愛莎','爱莎'],['anna','安娜'],['gelatoni','小東尼','小东尼'],
 ['mike','大眼仔','米高華素基'],['sulley','毛毛'],['olaf','小白'],
 ['peter pan','小飛俠','小飞侠'],['hook','鐵勾船長','铁钩船长'],
 ['alice','愛麗絲','爱丽丝'],['lotso','勞蘇','劳苏','草莓熊'],['alien','綠色小人','绿色小人'],
 ['cheshire cat','妙妙貓','妙妙猫','チェシャ猫'],['queen of hearts','紅心皇后','红心皇后'],
 ['thumper','大腳','大脚'],['tinker bell','奇妙仙子'],['rex','抱抱龍','抱抱龙'],
 ['toy story','反斗奇兵'],['figaro','阿飛','阿飞'],['nemo','MO仔','尼莫'],['bambi','班比'],
 ['dopey','糊塗','糊涂'],['white rabbit','白兔先生'],['mad hatter','瘋帽子','疯帽子'],
 ['hidden mickey','隠れミッキー','隐藏米奇','隱藏米奇'],
 ['hidden disney','隠れディズニー','隐藏迪士尼','隱藏迪士尼'],
 ['game','ゲーム景品','景品','ゲーム','遊戲獎品','游戏奖品'],
 ['abus bazaar','アブーズ バザール','アブーズバザール'],
 ['jungle carnival','ジャングルカーニバル'],
 ['mystery','ミステリー','盲盒','盲包','神秘'],
 ['ear hat','イヤーハット','耳帽'],['headband','カチューシャ','髮箍','发箍'],
 ['mickey','mickey mouse','ミッキーマウス','ミッキー','米奇老鼠','米老鼠','米奇','raton mickey'],
 ['minnie','minnie mouse','ミニーマウス','ミニー','米妮老鼠','米妮','美妮'],
 ['donald','donald duck','ドナルドダック','ドナルド','唐老鴨','唐老鸭','pato donald'],
 ['daisy','daisy duck','デイジーダック','デイジー','黛絲','黛丝','黛西','pata daisy'],
 ['goofy','グーフィー','高飛','高飞','dingo','tribilin'],
 ['pluto','プルート','布魯托','布鲁托'],
 ['chip dale','tic tac','chip and dale','chip & dale','チップとデール','チップ&デール','奇奇蒂蒂','奇奇與蒂蒂','奇奇和蒂蒂','tic et tac','chip y dale'],
 ['chip','チップ','奇奇'],['dale','デール','蒂蒂'],['clarice','クラリス','克莉絲','克莉丝'],
 ['max','マックス'],['figaro','フィガロ'],['duffy','ダッフィー','達菲','达菲'],
 ['shelliemay','shellie may','シェリーメイ','雪莉玫'],['gelatoni','ジェラトーニ','傑拉多尼','杰拉多尼'],
 ['stellalou','stella lou','ステラ ルー','史黛拉兔','星黛露'],
 ['cookieann','cookie ann','クッキー アン','可琦安'],['olu mel','オル メル','奥乐米拉','奧樂米拉'],
 ['linabell','lina bell','リーナ ベル','玲娜貝兒','玲娜贝儿'],
 ['lil lin lin','lil rin rin','lil linlin','リルリンリン'],
 ['pooh','winnie the pooh','winnie lourson','winnie l ourson','くまのプーさん','プーさん','プー','小熊維尼','小熊维尼','維尼','维尼'],
 ['piglet','ピグレット','小豬','小猪','porcinet'],['eeyore','イーヨー','屹耳','bourriquet'],
 ['tigger','ティガー','跳跳虎','tigrou'],['dumbo','ダンボ','小飛象','小飞象'],
 ['stitch','スティッチ','史迪奇','史迪仔'],['angel','エンジェル','安琪'],
 ['simba','シンバ','辛巴'],['chandu','チャンドゥ'],['abu','アブー','阿布'],
 ['aladdin','アラジン','阿拉丁'],['jasmine','ジャスミン','茉莉公主'],
 ['jafar','ジャファー','賈方','贾方'],['ursula','アースラ','烏蘇拉','乌苏拉'],
 ['maleficent','マレフィセント','黑魔女','malefique','malefica'],['hook','captain hook','フック船長','capitaine crochet','capitan garfio'],
 ['mystique','ミスティーク'],['popn live','ポップンライブ'],['tinker bell','tinkerbell','ティンカー ベル','ティンカーベル','小叮噹','小叮当','clochette','campanilla'],
 ['cinderella','シンデレラ','灰姑娘','仙履奇緣','仙履奇缘','cendrillon','cenicienta'],
 ['snow white','白雪姫','白雪公主','blanche neige','blancanieves'],
 ['beauty and the beast','beauty & the beast','美女と野獣','美女與野獸','美女与野兽','la belle et la bete','la bella y la bestia'],
 ['belle','ベル','贝儿公主','貝兒公主'],['rapunzel','ラプンツェル','長髮公主','长发公主','raiponce'],
 ['ariel','アリエル','愛麗兒','爱丽儿'],['frozen','アナと雪の女王','冰雪奇緣','冰雪奇缘','la reine des neiges'],
 ['elsa','エルサ','艾莎'],['olaf','オラフ','雪寶','雪宝'],
 ['toy story','トイ ストーリー','玩具總動員','玩具总动员'],['buzz','バズ','巴斯光年'],
 ['woody','ウッディ','胡迪'],['inside out','インサイド ヘッド','腦筋急轉彎','头脑特工队','vice versa','intensamente'],
 ['halloween','ハロウィーン','ハロウィン','萬聖節','万圣节'],
 ['christmas','クリスマス','聖誕節','圣诞节','聖誕','圣诞','noel','navidad'],
 ['easter','イースター','復活節','复活节','paques','pascua'],
 ['summer','夏祭り','サマー','夏季','verano'],['pirate','パイレーツ','海賊','海盗','海盜','pirata'],
 ['pumpkin lanterns','かぼランタン'],['ghost','こわがりおばけちゃん','ゴースト','おばけ','幽靈','幽灵','fantome','fantasma'],
 ['castle','お城','城堡','chateau','castillo'],['ornament','オーナメント'],['tiki room','魅惑のチキルーム'],
 ['rainy day','雨の日','雨天'],['starlight','スターライト'],['villain','ヴィランズ','反派','mechant','villano'],
 ['anniversary','周年','anniversaire','aniversario'],['balloon','バルーン','氣球','气球','globo'],
 ['popcorn','ポップコーン','爆米花','palomitas'],['soft serve','ソフトクリーム','軟雪糕','软冰淇淋'],
 ['lantern','ランタン','燈籠','灯笼'],['candy','キャンディー','糖果','bonbon','caramelo'],
 ['duffy bear','ダッフィー ベア'],['genie','ジーニー','精灵','genio'],
 ['year of wish','ザ イヤー オブ ウィッシュ'],['spring voyage','スプリングヴォヤッジ','スプリング ヴォヤッジ'],
 ['time to shine','タイム トゥ シャイン'],['fruit','フルーツ','水果','fruta'],
 ['watermelon','スイカ','西瓜','pastèque','sandía'],['banana','バナナ','香蕉','banane','plátano'],
 ['hades','ハデス','哈迪斯'],['evil queen','ウィックドウィッチ','王妃','reina malvada'],
 ['disney store uk','disney store united kingdom','disney store britain','英国迪士尼商店'],
 ['jars','bocaux','tarros'],['alice in wonderland','ふしぎの国のアリス','alice au pays des merveilles','alicia en el pais de las maravillas'],
 ['pumpkin','かぼちゃ','カボチャ','南瓜','citrouille','calabaza']
]
const pinSynonyms=new Map()
for(const [canonical,...terms] of pinVocabulary){
 for(const term of terms)pinSynonyms.set(foldPinText(term),canonical)
}
const aliasPattern=(()=>{
 const words=[],ideographs=[]
 for(const key of pinSynonyms.keys())(/^[a-z]/.test(key)?words:ideographs).push(key)
 const pattern=arr=>arr.sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')).join('|')
 return new RegExp('('+pattern(ideographs)+')|(^|[^a-z])('+pattern(words)+')(?![a-z])','gu')
})()
const normalizePinTerms=text=>text.replace(aliasPattern,(_,east,previous,west)=>
 (previous||'')+' '+pinSynonyms.get(east||west)+' ').replace(/\s+/g,' ').trim()
const pinTokens=input=>{
 const text=normalizePinTerms(foldPinText(String(input||'').replace(/(\d)[,，](?=\d{3}(?!\d))/gu,'$1')).replace(/(\d{4})年/gu,'$1 ').replace(/(?:\ble|\blimited edition|限量發行|限量发行|限量版|限量)\s*(\d+)(?:枚)?/gu,(_,size)=>' edition'+size+' '))
 const focused=text.replace(/ピンバッジ|ピンバッチ|徽章|胸針|胸针/gu,' ').replace(/\s+/g,' ').trim()
 return focused||text
}
function pinLookup(input){
 const raw=foldPinText(input),folded=normalizePinTerms(raw)
 const full=raw===folded?raw:raw+' '+folded
 return /tokyo disney(?:land|sea)/.test(full)?full+' tokyo disney resort':full
}
// The span names a checklist. Only actual release years belong to an item.
const seriesTerms=title=>title?.replace(/ \d{4}–\d{4}$/u,'')
const pinSearchMemo=new WeakMap()
function searchablePin(p){
 if(!pinSearchMemo.has(p)){
  const name=pinTokens(p.name)
  const local=pinLookup([p.name,seriesTerms(p.set),p.variant,p.board,...(previousNames.get(p.id)||[])].join(' '))
  const terms=marketTerms.get(p.id)?.map(r=>local+' '+r.terms)||[local+' '+p.year]
  pinSearchMemo.set(p,{name,terms,notes:p.notes?pinLookup(p.notes):''})
 }
 return pinSearchMemo.get(p)
}
function includesTerm(text,word){
 // #1 and 1月 should not also match #10 or 11月.
 if(/^edition\d+$/.test(word))return (' '+text+' ').includes(' '+word+' ')
 if(word[0]==='#'&&/^#\d+$/.test(word))return (text+' ').includes(word+' ')
 if(word.endsWith('月')&&/^\d+月$/.test(word))return (' '+text).includes(' '+word)
 return text.includes(word)
}
function pinMatch(p,words,notes=false){
 if(!words.length)return true
 const entry=searchablePin(p)
 return entry.terms.some(terms=>words.every(w=>includesTerm(terms,w)||notes&&includesTerm(entry.notes,w)))
}
const releaseNames={unconfirmed:'Release',game:'Game prize',trade:'Trading',mystery:'Mystery',event:'Event',retail:'Retail',booster:'Booster',starter:'Starter set',subscription:'Subscription',cast:'Cast',gift:'Gift',promotion:'Promotion',archive:'Museum record'}
for(const source of openIndex.sources)publicSources.set(source.key,{...source,ids:new Set(),places:new Set(),years:new Set(),details:new Map()})
for(const p of openIndex.records){
 const s=publicSources.get(p.series),d=detailsByRelease.get(p.release)
 s.ids.add(p.id)
 s.years.add(p.year)
 if(!openEntries.has(p.id))openEntries.set(p.id,p)
 if(!pinDates.has(p.id))pinDates.set(p.id,new Set())
 pinDates.get(p.id).add(String(p.year))
 if(!editions.has(p.id))editions.set(p.id,[])
 if(d){
  s.details.set(p.release,d)
  for(const v of venuesFor(d))s.places.add(v)
  editions.get(p.id).push(d)
 }else s.places.add(s.region)
 if(p.variantOf){
  if(!families.has(p.variantOf))families.set(p.variantOf,new Set())
  families.get(p.variantOf).add(p.id)
 }
 const terms=pinLookup([p.name,p.theme,p.variant,p.year,seriesTerms(s.title),d?.editionSize?'edition'+d.editionSize:'',...(p.aliases||[]),
  ...(d?[releaseNames[d.channel],d.issued,monthTerms(d.issued),...venuesFor(d),...(d.number?['#'+d.number,'#'+String(d.number).padStart(2,'0'),'series '+d.number]:[])]:[s.region])].join(' '))
 if(!marketTerms.has(p.id))marketTerms.set(p.id,[])
 marketTerms.get(p.id).push({terms,places:d?venuesFor(d):[s.region]})
 wordsForPin.set(p.id,((wordsForPin.get(p.id)||'')+' '+terms).trim())
}
// Only offer a finish shortcut when each constituent release is accounted for.
const releaseCounts=new Map()
for(const row of openIndex.records)releaseCounts.set(row.release,(releaseCounts.get(row.release)||0)+1)
for(const group of publicSources.values()){
 const details=[...group.details.values()]
 group.finishable=group.ids.size>1&&details.length>0&&details.every(d=>d.expected===releaseCounts.get(d.release))
}
const uncertainSets=new Set([...publicSources.values()].filter(s=>[...s.details.values()].some(d=>d.expected===null)).map(s=>s.title))
const setSizes=new Map([...publicSources.values()].map(s=>[baseById.get(s.ids.values().next().value)?.set,Math.max(s.ids.size,...[...s.details.values()].map(d=>d.expected||0))]))
function pinCardLabel(p){
 const wave=editions.get(p.id)?.[0]
 return (wave?.number?'#'+wave.number+' · ':'')+(year&&!year.endsWith('s')?year:p.year)
}
function galleryTheme(p){
 const s=publicSources.get(openEntries.get(p.id)?.series)
 const prefix=s&&s.region+' · '
 return prefix&&p.set.startsWith(prefix)?p.set.slice(prefix.length):p.set?.split(' · ').at(-1)
}
function gallerySet(p){
 const series=openEntries.get(p.id)?.series
 const label=series==='world-d23-resort21'||series==='world-wdw-blind21'?p.name.split(' · ')[0]:seriesTerms(galleryTheme(p))
 const yr=year&&!year.endsWith('s')?year:p.year
 return label.endsWith(' '+yr)?label.slice(0,-yr.length-1):label
}
const galleryName=p=>{
 if(p.id?.startsWith('w_hk-bday-'))return p.name.replace(/^\d{4} · /,'')
 const series=openEntries.get(p.id)?.series
 if(series==='world-d23-resort21'||series==='world-wdw-blind21')return p.name.split(' · ').slice(1).join(' · ')
 const prefix=galleryTheme(p)+' · '
 return wordsForPin.has(p.id)&&p.name.startsWith(prefix)?p.name.slice(prefix.length):p.name
}
const yearMatches=(p,chosen)=>!chosen||[...(pinDates.get(p.id)||[p.year])].some(y=>y===chosen||chosen.endsWith('s')&&y.startsWith(chosen.slice(0,3)))
const dateLabel=v=>v.length===4?v:new Intl.DateTimeFormat('en-US',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(v+'-01'))
const activeCoverage=()=>{
 if(collection!=='open'||!setName||query||year)return ''
 const source=[...publicSources.values()].find(s=>baseById.get(s.ids.values().next().value)?.set===setName)
 if(!source)return ''
 const d=source.details.values().next().value
 if(!d)return ''
 if(d.expected==null)return 'More designs possible'
 return d.expected>source.ids.size?source.ids.size+' of '+d.expected+' listed':''
}
const sourceLink=(url,label)=>`<a class="fd-ref" rel="noopener noreferrer" target="_blank" href="${esc(url)}">${esc(label)} ↗</a>`
function releaseHistory(p){
 const row=openEntries.get(p.id)
 if(!row)return ''
 const original=row.variantOf||row.id
 const siblings=[original,...(families.get(original)||[])].filter(id=>id!==p.id&&pins.has(id))
 const entries=editions.get(p.id)||[]
 if(!entries.length&&!siblings.length)return ''
 return `<section class="fd-releases"><strong>${esc(row.theme)}</strong>
 ${entries.map(d=>`<small>${d.number?'#'+d.number+' of '+d.of+' · ':''}${esc(dateLabel(d.issued))} · ${esc((d.locations||[d.venue]).join(' & '))} · ${esc(releaseNames[d.channel])}${d.editionSize?' · LE '+d.editionSize.toLocaleString('en-US'):''}</small>`).join('')}
 ${siblings.map(id=>btn('relative:'+id,'See '+esc(pins.get(id).name)+' ›','fd-link')).join('')}</section>`
}
// These links identify one published fact. Never serialize a case record,
// photo, other fragment, location parameter, note, count or editor draft.
function linkForDesign(id){
 if(!openEntries.has(id)||!baseById.has(id))return ''
 return 'https://plate-trip-roadbook.impostrophe.chatgpt.site/explore#pin='+encodeURIComponent(id)
}
function designActions(p){
 const url=linkForDesign(p.id)
 if(!url)return ''
 return `<details class="fd-origin fd-design-share"><summary>Share this design</summary>
  <p>Only the public design link. Your photos, notes and case stay here.</p>
  <input id="design-url" aria-label="Public design link" readonly value="${esc(url)}">
  <div class="fd-line">${btn('copyDesign:'+p.id,'Copy link','fd-alt')}${navigator.share?btn('sendDesign:'+p.id,'Share…','fd-main'):''}</div>
  <small role="status" id="design-status"></small></details>`
}
async function sendDesign(op,id){
 const url=linkForDesign(id)
 const status=$('design-status'),input=$('design-url')
 if(!status||!input||!url||input.value!==url)return
 status.textContent=''
 try{
  if(op==='sendDesign'){
   await navigator.share({title:openEntries.get(id).name,url})
   return
  }
  await navigator.clipboard.writeText(url)
  status.textContent='Link copied'
 }catch(e){
  if(e.name==='AbortError'||!input.isConnected)return
  input.focus();input.select()
  status.textContent='Select and copy this link.'
 }
}
function designView(fragment){
 let id
 try{if(fragment.length<240)id=decodeURIComponent(fragment)}catch{}
 const entry=openEntries.get(id),p=baseById.get(id)
 if(!entry||!p)return show('pins',`<h2>Design unavailable</h2>
  <p>This link may be incomplete or from a newer index. Try again online or look for the design by name.</p>
  ${btn('index','Browse the index','fd-main')}`)
 // Start in the matching set. Do not reuse stale filters or edit mode
 // when a link opens in an existing tab.
 prepareSeries(entry.series,id)
 const n=pins.get(id)?.count||0
 show('pins',`<div class="fd-feature fd-linked">${token(p)}
  <small>OPEN PIN INDEX</small><h2>${esc(entry.name)}</h2>
  <p>${esc(p.set)} · ${esc(p.year)}</p></div>
  ${btn('getDesign:'+id,n?'＋ One more · '+n+' in my case':'＋ Add to my case','fd-main')}
  <div class="fd-line">${btn('shelf','See this set','fd-link')}${btn('relative:'+id,'Edit or add a photo','fd-link')}</div>
  ${pinProvenance(p)}`)
}
function pinProvenance(p){
 const entry=openEntries.get(p.id)
 const source=entry?publicSources.get(entry.series):null
 const group=source?null:FieldData.pins.find(g=>g.ids.includes(p.id))
 const label=source?'Open metadata':baseById.has(p.id)?'Gallery checklist':'On this device'
 const refs=source?[...new Set([...(editions.get(p.id)||[]).flatMap(d=>d.references||[]),...source.references])]: (group?[group.source,...(group.links||[])]:[])
 return `${releaseHistory(p)}${designActions(p)}<details class="fd-origin"><summary>${label} · Sources</summary>
  <p>${source?esc(entry.release)+' · '+esc(entry.theme)+' · '+esc(entry.id)+'<br>Open facts only. Photos are separate.':group?'This entry stays outside the open data file.':'Your personal case stays on this device.'}</p>
  ${refs.map((url,i)=>sourceLink(url,(i+1)+' · '+new URL(url).hostname)).join('')}
  ${entry?btn('contribute:'+entry.id,'Suggest a name correction','fd-link')+
   btn('appearance:'+entry.id,'Report another release','fd-link')+
   btn('variant:'+(entry.variantOf||entry.id),'Suggest a different finish','fd-link')+
   (editions.get(p.id)||[]).filter(roomInRelease).map(d=>btn('extend:'+d.release,'Add missing pins · '+esc(d.issued),'fd-link')).join(''):''}
  ${btn('index','Browse the pin index','fd-link')}</details>`
}
function indexDownload(csv){
 const keys=['id','name','variant','release','year','theme','series','title','region','references','license','variantOf','issued','venue','channel','editionSize','expected','locations','checked','number','of']
 const quote=s=>'"'+String(s).replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"'
 const body=csv?[keys.join(','),...openIndex.records.map(p=>{
  const s=publicSources.get(p.series),d=detailsByRelease.get(p.release)
  const row={...p,...d,title:s.title,region:s.region,references:[...new Set([...(d?.references||[]),...s.references])].join(' '),license:openIndex.license,locations:d?.locations?.join(' | ')}
  return keys.map(k=>quote(row[k]??'')).join(',')
 })].join('\r\n'):JSON.stringify(openIndex,null,2)+'\n'
 const link=document.createElement('a')
 link.download='field-notes-pins.'+(csv?'csv':'json')
 link.href=URL.createObjectURL(new Blob([body],{type:csv?'text/csv;charset=utf-8':'application/json'}))
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

// Build proposals from an allowlist. Only an explicit user action copies
// names from custom pins. Nothing here writes to a collection or sends data.
function roomInRelease(d){
 const have=releaseCounts.get(d.release)||0
 return have>0&&have<=500&&(d.expected===null||d.expected>have)
}
function openCalls(){
 const choices=[]
 for(const [release,d] of detailsByRelease){
  if(!roomInRelease(d))continue
  const row=openIndex.records.find(e=>e.release===release)
  const s=publicSources.get(row.series)
  const n=releaseCounts.get(release)
  choices.push([release,s.title+' · '+row.year+' · '+n+(d.expected?' of '+d.expected:'')+' listed'])
 }
 return choices.length?`<label>Add to a partial checklist<select id="missing-set">${options(choices,choices[0][0])}</select></label>
 <button type="button" id="add-missing" class="fd-alt">Suggest missing pins</button>`:''
}
function contributeView(target='',action=''){
 const partial=action==='extend'?detailsByRelease.get(target):null
 const entry=partial?null:openEntries.get(target)
 const variation=action==='variant',related=action==='appearance'||variation
 if(action==='extend'&&(!partial||!roomInRelease(partial))||related&&!entry)return
 const known=partial?openIndex.records.filter(p=>p.release===target):[]
 const series=partial?publicSources.get(known[0].series):null
 const slots=partial?.expected?partial.expected-known.length:null
 const heading=partial?'Add missing pins':variation?'A different finish':related?'Another release':entry?'Suggest a correction':'Add a missing set'
 const intro=partial?'Help complete this checklist.':variation?'A distinct collectible gets its own count.':related?'Same design and finish, another place or year. One shared count.':entry?'Help fix a design name.':'One release at a time, anywhere in the world.'
 const base=entry?openEntries.get(entry.variantOf)||entry:null
 if(variation&&base!==entry)return
 const ownSets=new Map()
 if(!entry&&!partial)for(const p of pins.values()){
  if(!p.id.startsWith('u'))continue
  if(!ownSets.has(p.set))ownSets.set(p.set,[])
  ownSets.get(p.set).push(p.name)
 }
 const sets=[...ownSets]
 show('pins',`${btn('index','‹ Open index','fd-link')}
 <div class="fd-sky"><small>COLLECTOR NOTES</small><h2>${heading}</h2>
 <p>${intro}</p></div>
 <form id="pin-proposal">
 ${partial?`<div class="fd-saved"><strong>${esc(series.title)}</strong><br>${esc(partial.issued)} · ${slots?slots+' open spot'+(slots===1?'':'s'):known.length+' listed'}</div>
 <details class="fd-origin"><summary>Already listed · ${known.length}</summary><ul>${known.map(row=>'<li>'+esc(row.name)+'</li>').join('')}</ul></details>
 <label>Missing designs · one per line<textarea name="designs" required rows="4" maxlength="12100" placeholder="Use complete public names"></textarea></label>`:
 entry?`<div class="fd-saved"><strong>${esc(entry.name)}</strong><br>${esc(entry.theme)} · ${entry.year} · ${esc(entry.id)}</div>
 ${related?`${variation?'<label>Different finish or color<input name="variant" required maxlength="48" placeholder="For example, Rose gold"></label>':''}
 <label>Region or store<input name="venue" maxlength="80" required placeholder="Hong Kong Disneyland"></label>
 <div class="fd-line"><label>Release date<input name="issued" maxlength="7" placeholder="YYYY or YYYY-MM" required></label>
 <label>Source<select name="channel" required>${options(['retail','trade','cast','event','game','mystery','booster','promotion','gift','subscription'].map(k=>[k,releaseNames[k]]),'retail')}</select></label></div>
 <details class="fd-origin"><summary>Existing releases</summary>${releaseHistory(pins.get(entry.id))}</details>`:
 '<label>Corrected name<input name="proposed" required maxlength="120"></label>'}`:
 `<label>Public series name<input required name="title" maxlength="100" placeholder="Name on the package"></label>
 <div class="fd-line"><label>Release year<input name="year" type="number" min="1900" max="${new Date().getFullYear()+1}" inputmode="numeric" required></label>
 <label>Region or store<input required name="region" maxlength="80" placeholder="Tokyo"></label></div>
 <label>Release or theme<input name="theme" required maxlength="100" placeholder="Event, wave or collection"></label>
 ${sets.length?`<details id="proposal-copy"><summary>Start with my added pins</summary>
 <p>Choose a personal set. Only the design names will be added to the draft. Remove any private labels.</p>
 <select aria-label="Choose a personal set" id="proposal-set">${options(sets.map(([key,v],i)=>[i,key+' · '+v.length]),0)}</select>
 <button type="button" class="fd-alt" id="copy-names">Append names</button></details>`:''}
 <label>Designs · one per line<textarea name="designs" required rows="4" maxlength="12100" placeholder="Include color or edition in each name if needed"></textarea></label>`}
 <label>Public reference link<input type="url" required maxlength="650" name="link" autocapitalize="none" spellcheck="false" placeholder="https://"></label>
 <p>Use a public product or release page. Leave out personal information and third-party descriptions. We remove link parameters and fragments.</p>
 <button class="fd-main">Preview suggestion</button>
 <div id="draft-error" role="alert"></div></form>
 <section id="proposal-preview" hidden></section>`)
 const form=$('pin-proposal'),preview=$('proposal-preview'),error=$('draft-error')
 const input=name=>form.elements.namedItem(name)
 const value=name=>input(name).value.trim().normalize('NFC')
 const complain=(name,message)=>{error.textContent=message;input(name).focus()}
 const describe=s=>s.length>0&&s.length<=120&&!/[\p{Cc}\p{Cf}<>@]|^[=+\-]|https?:|www\.|\d{7}/iu.test(s)
 const canonical=s=>norm(s).replace(/[\s·'’_.-]+/g,' ').trim()
 const copy=$('copy-names')
 if(copy)copy.onclick=()=>{
  const text=input('designs'),names=sets[Number($('proposal-set').value)][1]
  if(names.length>100){error.textContent='More than 100 designs. Paste one release at a time.';return}
  text.value=[...new Set([...text.value.split(/\r?\n/),...names].map(n=>n.trim()).filter(Boolean))].join('\n')
  $('proposal-copy').open=false;text.focus()
 }
 form.onsubmit=e=>{
  e.preventDefault()
  error.textContent=''
  const link=value('link')
  let url
  try{
   url=new URL(link)
   if(url.protocol!=='https:'||url.username||url.password||url.port||!url.hostname.includes('.')||
    !/[a-z]/i.test(url.hostname.split('.').at(-1))||/\.(?:local|internal|localhost)$/i.test(url.hostname)||
    /[@<>\\\s\p{Cc}\p{Cf}]/u.test(decodeURIComponent(url.pathname)))throw Error()
   url.hash=url.search=''
   if(url.href.length>650)throw Error()
  }catch{return complain('link','Use a public HTTPS page without personal information.')}
  const proposal={format:'pin-suggestion-1',license:'CC0-1.0',kind:action||(entry?'rename':'release'),reference:url.href}
  if(related){
   const issued=value('issued'),venue=value('venue'),channel=value('channel'),year=Number(issued.slice(0,4))
   if(!describe(venue)||!canonical(venue))return complain('venue','Enter a public place or store name.')
   if(!/^(?:19|20)\d\d(?:-(?:0[1-9]|1[012]))?$/.test(issued)||issued>new Date().toISOString().slice(0,7))return complain('issued','Enter a past or current release year or month.')
   Object.assign(proposal,{id:entry.id,previous:entry.name,issued,venue,channel})
   const previous=editions.get(entry.id)||[]
   if(variation){
    const variant=value('variant')
    if(!describe(variant)||!canonical(variant)||variant.length+entry.name.length+3>160||variant.length+publicSources.get(entry.series).title.length+3>160)return complain('variant','Use a short, specific description of the finish.')
    if(year<Math.min(...previous.map(d=>Number(d.issued.slice(0,4))),entry.year))return complain('issued','This predates the original. Check the release.')
    if(openIndex.records.some(p=>(p.variantOf===entry.id||p.id===entry.id)&&p.variant&&canonical(p.variant)===canonical(variant)))return complain('variant','This finish is already listed.')
    proposal.variant=variant
   }else if(previous.some(d=>d.issued.startsWith(String(year))&&venuesFor(d).some(v=>canonical(v)===canonical(venue))))return complain('venue','Already listed for this year and place. Check the releases below.')
  }else if(entry){
   const name=value('proposed')
   if(!describe(name)||name===entry.name)return complain('proposed','Enter a different public name with no private details.')
   Object.assign(proposal,{id:entry.id,previous:entry.name,name})
  }else{
   if(!partial)for(const key of ['title','theme','region']){
    const s=value(key)
    if(!describe(s))return complain(key,'Check this field for a missing name or personal details.')
    proposal[key]=s
   }
   const year=partial?known[0].year:Number(value('year')),names=value('designs').split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
   if(!names.length||names.length>100)return complain('designs','Include 1 to 100 designs from one release.')
   const bad=names.findIndex(s=>!describe(s)||!canonical(s)||/^pin \d+$/i.test(s))
   if(bad>=0)return complain('designs','Check design '+(bad+1)+'. Use a public name up to 120 characters, without contact details or placeholder numbers.')
   const keys=names.map(canonical)
   if(new Set(keys).size!==keys.length)return complain('designs','Some names repeat. Distinguish variants or remove duplicates.')
   const match=openIndex.records.find(r=>r.year===year&&keys.includes(canonical(r.name)))
   if(match)return complain('designs',match.name+' already has an entry that year. Remove it or specify a distinct variant.')
   if(partial){
    if(slots&&names.length>slots)return complain('designs','Only '+slots+' open spot'+(slots===1?'':'s')+' in this release.')
    const short=name=>canonical(name.split(' · ').at(-1))
    const parts=new Set(known.flatMap(row=>[row.name,...(row.aliases||[])]).map(short))
    for(const name of names){
     if(parts.has(short(name)))return complain('designs','A matching name is already listed. Check the existing designs.')
     parts.add(short(name))
    }
    Object.assign(proposal,{series:series.key,release:target,known:known.map(p=>p.id).sort()})
   }
   Object.assign(proposal,{year,names})
  }
  const raw=JSON.stringify(proposal,null,2)+'\n'
  form.hidden=true;preview.hidden=false
  preview.innerHTML=`<h3>Review before sharing</h3>
   <p>Only the fields below go in the file. Check every name and the link for personal details.</p>
   <div class="fd-saved">${related?`<b>${esc(proposal.previous)}</b><br>${variation?'New finish · '+esc(proposal.variant):'Same pin'}<br>${esc(proposal.venue)} · ${esc(proposal.issued)} · ${esc(releaseNames[proposal.channel])}<br>`:entry?esc(proposal.previous)+' → '+esc(proposal.name)+'<br>':`<b>${esc(series?.title||proposal.title)} · ${proposal.year}</b><br>${partial?'Missing designs':esc(proposal.theme)+' · '+esc(proposal.region)}<ol>${proposal.names.map(n=>'<li>'+esc(n)+'</li>').join('')}</ol>`}
   <small>${esc(proposal.reference)}</small></div>
   <details><summary>Exact file contents</summary><pre id="proposal-json"></pre></details>
   <button class="fd-link" type="button" id="proposal-edit">‹ Edit details</button>
   <label class="fd-permit"><input id="proposal-consent" type="checkbox"><span>I can contribute these facts and agree to release them under <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a> for anyone to reuse. No photo rights are granted.</span></label>
   <button id="proposal-save" class="fd-main" type="button" disabled>Save suggestion file</button>
   <small>Nothing uploads. A saved file stays on your device.</small>
   <div id="proposal-next" hidden><h3>Share for review</h3>
   <p>The file is ready. You can send it yourself or paste its contents into a new public GitHub issue. Your GitHub account and anything you submit there will be public. Suggestions need review before they join the index.</p>
   <button id="proposal-clipboard" type="button" class="fd-alt">Copy suggestion</button>
   ${sourceLink('https://github.com/impostrophe/parking-lot-plate-hunt/issues/new','Open a blank public issue')}</div>
   <div id="proposal-state" role="status"></div>`
  $('proposal-json').textContent=raw
  const permission=$('proposal-consent'),save=$('proposal-save'),next=$('proposal-next')
  permission.onchange=()=>{
   save.disabled=!permission.checked
   if(!permission.checked)next.hidden=true
  }
  save.onclick=()=>{
   if(!permission.checked)return
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
   a.download='pin-suggestion.json'
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   next.hidden=false;fx()
  }
  $('proposal-clipboard').onclick=async()=>{
   if(!permission.checked)return
   const message=$('proposal-state')
   try{await navigator.clipboard.writeText(raw);message.textContent='Copied. Paste the text wherever you want to share it.'}
   catch{message.textContent='Copy the text under Exact file contents instead.';$('proposal-json').parentElement.open=true}
  }
  $('proposal-edit').onclick=()=>{
   preview.replaceChildren();preview.hidden=true;form.hidden=false;panel.scrollTop=0
  }
  panel.scrollTop=0
 }
}

const browse={q:'',place:'',limit:18}
function finishSuggestion(){
 const node=$('index-close')
 const picks=[]
 for(const group of publicSources.values()){
  if(!group.finishable)continue
  const missing=[...group.ids].filter(id=>!pins.get(id)?.count)
  const have=group.ids.size-missing.length
  if(have&&missing.length&&missing.length<=3&&have>=missing.length)picks.push({group,missing,have})
 }
 picks.sort((a,b)=>a.missing.length-b.missing.length||b.have-a.have)
 node.replaceChildren()
 if(!picks.length)return
 const {group,missing,have}=picks[0]
 const p=pins.get(missing[0])
 const label=missing.length===1?galleryName(p):galleryTheme(p)
 node.innerHTML=btn('finishSet:'+group.key,
  token(p)+'<span><small>'+missing.length+' left · '+have+' of '+group.ids.size+' found</small><strong>'+esc(label)+'</strong><b>Finish this set ›</b></span>','fd-finish')
}
function matchesBrowse(id,words){
 return marketTerms.get(id)?.some(row=>(!browse.place||row.places.includes(browse.place))&&words.every(word=>includesTerm(row.terms,word)))
}
function seriesResults(reset=false){
 if(reset)browse.limit=18
 const words=pinTokens(browse.q).split(' ').filter(Boolean)
 const items=[]
 for(const group of publicSources.values()){
  if(browse.place&&!group.places.has(browse.place))continue
  const ids=[...group.ids]
  const first=ids.find(id=>matchesBrowse(id,words))
  if(!first)continue
  const n=ids.length,have=ids.filter(id=>pins.get(id)?.count).length
  const info=group.details.values().next().value
  const years=[...group.years].sort()
  const date=years.length>1?years[0]+'–'+years.at(-1):years[0]
  const partial=info&&(info.expected===null||n<info.expected)
  const status=partial?(info.expected?n+' of '+info.expected+' listed':'Partial list'):n+(n===1?' design':' designs')
  const place=browse.place||group.region
  const header=group.title.startsWith(group.region+' · ')?group.title.slice(group.region.length+3):group.title
  const line=[place,date]
  const title=words.length&&n>1&&!words.every(w=>pinTokens(header+' '+line.join(' ')).includes(w))?galleryName(pins.get(first)):header
  const subtitle=title===header?[info&&releaseNames[info.channel],status].filter(Boolean).join(' · '):header+' · '+status
  const goal=Math.max(n,info?.expected||0)
  const active=!!have&&have<goal
  const done=have===n&&!partial
  const button=btn('series:'+group.key,token(pins.get(first))+`<span><small>${esc(line.join(' · '))}</small><strong>${esc(title)}</strong>
   <small>${esc(subtitle)}</small></span><b class="fd-tally${done?' full':''}" aria-label="${info?.expected===null?have+' found':have+' of '+goal+' found'}">${done?'✓ ':''}${info?.expected===null?have+' found':have+'/'+goal}</b>`,'fd-pick-row fd-world-row')
  items.push({button,active,done,date:years.at(-1),have})
 }
 items.sort((a,b)=>b.active-a.active||a.done-b.done||b.have-a.have||b.date-a.date)
 $('index-count').textContent=items.length+(items.length===1?' set':' sets')+(browse.q||browse.place?' matched':' · Tap a set to collect')
 $('index-results').innerHTML=items.slice(0,browse.limit).map(r=>r.button).join('')+
 (items.length>browse.limit?'<button type="button" class="fd-alt" id="index-more">More sets · '+(items.length-browse.limit)+' left</button>':items.length?'':'<p>No indexed sets here yet. Try another place or suggest a set.</p>')
 if($('index-more'))$('index-more').onclick=()=>{
  const marker=browse.limit
  browse.limit+=18
  seriesResults()
  $('index-results').querySelectorAll('button')[marker]?.focus({preventScroll:true})
 }
 $('index-reset').hidden=!(browse.q||browse.place)
 $('index-place').parentNode.classList.toggle('selected-place',!!browse.place)
 $('index-close').hidden=!!(browse.q||browse.place)
}
function museumSection(){
 const museum=openIndex.museum
 if(!museum?.entries?.length)return ''
 return `<details class="fd-origin" id="index-museum"><summary>From the Smithsonian · ${museum.entries.length} stories</summary>
 <p>Look back at Disney buttons and pins. Historical buttons stay out of your trading pin totals. Museum links open online.</p>
 ${museum.entries.map(item=>{
  const pin=openEntries.get(item.pin)
  return `<div class="fd-guide"><small>${esc(item.period)}</small>
  <strong>${esc(item.title)}</strong><p>${esc(item.note)}</p>
  ${item.objects.map((o,i)=>sourceLink(o.uri,'Museum record'+(item.objects.length>1?' '+(i+1):''))).join('')}
  ${pin?btn('series:'+pin.series,'Find this pin ›','fd-link'):''}</div>`
 }).join('')}</details>`
}
function indexView(){
 const locations=[...new Set([...publicSources.values()].flatMap(g=>[...g.places]))].sort()
 show('pins',`<div class="fd-line">${galleryBack()}${btn('contribute','＋ Suggest a set','fd-link')}</div>
 <div class="fd-sky fd-world"><small>FIELD NOTES</small><h2>Open pin index</h2>
 <p>${openIndex.designs.toLocaleString()} designs · ${openIndex.releases} releases</p></div>
 <div class="fd-index-search"><input type="search" id="index-query" aria-label="Search the open pin index" placeholder="Try TDS, ミッキー or 2017" autocomplete="off" value="${esc(browse.q)}">
 <select id="index-place" aria-label="Filter by place">${options([['','All places'],...locations.map(v=>[v,v])],browse.place)}</select></div>
 <div class="fd-line fd-index-count"><small role="status" id="index-count"></small><button type="button" id="index-reset" hidden>Reset</button></div>
 <div id="index-close"></div>
 <div id="index-results"></div>
 <details class="fd-origin" id="index-gaps"><summary>Help fill the gaps</summary>
 ${openCalls()}
 <p>These sets still need details. You can prepare a suggestion without sharing your personal collection.</p>
 ${(openIndex.gaps||[]).map((g,i)=>`<div class="fd-guide"><small>${esc(g.region)} · ${esc(g.issued)}${g.expected?' · '+g.expected+' designs':''}</small>
 ${sourceLink(g.reference,g.title)}<p>${esc(g.missing)}.</p>${btn('gap:'+i,'Add details','fd-link')}</div>`).join('')}</details>
 ${museumSection()}
 <details class="fd-origin"><summary>Fix an existing name</summary><p>Choose a design to suggest a correction. Your collection stays unchanged.</p>
 <input type="search" id="rename-search" aria-label="Find a design to correct" placeholder="Name, set or year" autocomplete="off">
 <select id="rename-design" aria-label="Design to correct"></select><small role="status" id="rename-help"></small></details>
 <div class="fd-line">${btn('jsonIndex','Save JSON','fd-alt')}${btn('csvIndex','Save CSV','fd-alt')}</div>
 <small>Only our original factual metadata is offered under <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0</a>. The files exclude photos, private records and other gallery checklists.</small>
 <details class="fd-origin"><summary>Reuse the open inventory</summary>
 <p>For one row per pin, open designs.csv. The ZIP also includes separate release records, source links and an offline SQLite database.</p>
 ${sourceLink('https://github.com/impostrophe/parking-lot-plate-hunt/releases/latest/download/field-notes-pins.zip','Get the public data ZIP')}</details>
 <h3>Release guides</h3><p>Check a detail against a published flyer. These PDFs open online and may be large.</p>
 <div class="fd-tabs" id="guide-regions">${[['US','US'],['HK','Hong Kong'],['FR','Paris']].map(([id,title])=>`<button data-guide="${id}">${title}</button>`).join('')}</div>
 <div id="guide-rows"></div>`)
 finishSuggestion()
 if($('add-missing'))$('add-missing').onclick=()=>contributeView($('missing-set').value,'extend')
 $('index-query').oninput=e=>{browse.q=e.target.value;seriesResults(true)}
 $('index-place').onchange=e=>{browse.place=e.target.value;seriesResults(true)}
 $('index-reset').onclick=()=>{browse.q=browse.place=$('index-place').value=$('index-query').value='';seriesResults(true)}
 seriesResults()
 const renameChoices=()=>{
  const q=pinTokens($('rename-search').value).split(' ').filter(Boolean)
  const rows=[]
  for(const p of openEntries.values()){
   if(marketTerms.get(p.id).some(row=>q.every(word=>includesTerm(row.terms,word)))){
    rows.push([p.id,p.name+' · '+p.year+' · '+publicSources.get(p.series).title])
    if(rows.length>50)break
   }
  }
  $('rename-design').innerHTML=options([['',rows.length?'Choose a design':'No matches'],...rows.slice(0,50)],'')
  $('rename-help').textContent=rows.length>50?'Showing the first 50. Type to narrow the list.':''
 }
 $('rename-search').oninput=renameChoices
 renameChoices()
 $('rename-design').onchange=e=>{if(e.target.value)contributeView(e.target.value)}
 const buttons=[...$('guide-regions').querySelectorAll('button')]
 for(const button of buttons)button.onclick=()=>{
  for(const b of buttons){b.classList.toggle('on',b===button);b.setAttribute('aria-pressed',String(b===button))}
  $('guide-rows').innerHTML=FieldData.releaseGuides.filter(g=>g.region===button.dataset.guide).map(g=>`<div class="fd-guide"><small>${esc(g.issuer)} · ${g.year||'Monthly'}</small>${sourceLink(g.url,g.title)}</div>`).join('')
 }
 buttons[0].click()
}
function seriesView(key){
 if(prepareSeries(key))pinShelf()
}
function prepareSeries(key,target){
 const entry=openIndex.records.find(p=>p.series===key)
 if(!entry)return
 tab='all';year=query='';collection='open';editMode=false;undoPin=null;pageSize=60
 setName=baseById.get(entry.id).set
 const words=pinTokens(browse.q).split(' ').filter(Boolean)
 const ids=target?new Set([target]):new Set([...publicSources.get(key).ids].filter(id=>matchesBrowse(id,words)))
 pinPriority=ids.size&&ids.size<publicSources.get(key).ids.size?{set:setName,ids}:null
 return true
}

// Private photo search. Downsample in memory and compare a spatial color grid
// to the user's own references. Distances rank options, never certify a pin.
async function pinImage(file,max=1050){
 const bmp=await createImageBitmap(file)
 try{return boardPhoto(bmp,max)}finally{bmp.close()}
}
async function photoCanvas(uri){
 const img=new Image()
 img.src=uri
 await img.decode()
 return boardPhoto(img,440)
}
function pinFeatures(canvas,fit=false){
 const preview=boardPhoto(canvas,180)
 const box=fit?null:pinWindow(preview)
 const patch=box?boardPhoto(preview,180,box):preview
 const c=document.createElement('canvas')
 c.width=c.height=14
 const ctx=c.getContext('2d')
 const scale=14/Math.max(patch.width,patch.height)
 if(fit)ctx.drawImage(patch,(14-patch.width*scale)/2,(14-patch.height*scale)/2,patch.width*scale,patch.height*scale)
 else ctx.drawImage(patch,0,0,14,14)
 const data=ctx.getImageData(0,0,14,14).data
 let sum=0,squares=0
 for(let i=0;i<data.length;i+=4){
  const l=(data[i]+data[i+1]+data[i+2])/3
  sum+=l;squares+=l*l
 }
 const profile=fit?null:pinProfile(canvas,box?{
  x:box.x*canvas.width/preview.width,y:box.y*canvas.height/preview.height,
  w:box.w*canvas.width/preview.width,h:box.h*canvas.height/preview.height
 }:null)
 return {data,flat:squares/196-(sum/196)**2<24,profile}
}
// Estimate the textured extent of one pin. Give weight to detail in
// both directions so straight borders on a backing card have less effect.
// This only sets the descriptor window. Saved pixels are untouched.
function pinWindow(c){
 const w=c.width,h=c.height
 if(w<24||h<24)return null
 const d=c.getContext('2d').getImageData(0,0,w,h).data
 const xs=new Float32Array(w),ys=new Float32Array(h)
 let weight=0
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const i=4*(w*y+x)
  let dx=0,dy=0
  for(let j=i;j<i+3;j++){
   dx+=Math.abs(d[j+4]-d[j-4])
   dy+=Math.abs(d[j+4*w]-d[j-4*w])
  }
  const v=Math.min(1,Math.max(0,(Math.min(dx,dy)-46)/115))
  xs[x]+=v;ys[y]+=v;weight+=v
 }
 if(weight<38)return null
 const trim=(a,back)=>{
  let n=0
  for(let k=0;k<a.length;k++){
   const i=back?a.length-1-k:k
   n+=a[i]
   if(n>=weight*.022)return i
  }
  return 0
 }
 const x=trim(xs,false),y=trim(ys,false)
 const width=trim(xs,true)+1-x,height=trim(ys,true)+1-y
 const long=Math.max(width,height)
 if(Math.min(width,height)<8||long<Math.min(w,h)*.2)return null
 const pad=Math.round(long*.11)
 const left=Math.max(0,x-pad),top=Math.max(0,y-pad)
 return {x:left,y:top,w:Math.min(w,x+width+pad)-left,h:Math.min(h,y+height+pad)-top}
}
// The central edge mass is less sensitive to the background than the
// outer frame. Recenter without clipping or altering the saved photograph.
function pinProfile(canvas,region){
 const size=96,c=document.createElement('canvas')
 c.width=c.height=size
 const ctx=c.getContext('2d',{willReadFrequently:true})
 const {x,y,w:width,h:height}=region||{x:0,y:0,w:canvas.width,h:canvas.height}
 const side=region?Math.max(width,height):Math.min(width,height)
 const left=x+(width-side)/2,top=y+(height-side)/2
 ctx.drawImage(canvas,left,top,side,side,0,0,size,size)
 const data=ctx.getImageData(0,0,size,size).data
 const edges=new Float32Array(size*size)
 let cx=0,cy=0,w=0
 for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
  const k=y*size+x,i=k*4
  let slope=0
  for(let ch=i;ch<i+3;ch++)
   slope+=Math.abs(data[ch+4]-data[ch-4])+Math.abs(data[ch+size*4]-data[ch-size*4])
  const r2=((x-47.5)**2+(y-47.5)**2)/2304
  const e=Math.min(1,Math.max(0,(slope-45)/180))*Math.max(0,1-r2*r2)
  edges[k]=e
  cx+=x*e;cy+=y*e;w+=e
 }
 cx=w?cx/w:47.5;cy=w?cy/w:47.5
 const radii=new Float32Array(100)
 for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
  const a=edges[y*size+x]
  if(a)radii[Math.floor(Math.hypot(x-cx,y-cy))]+=a
 }
 let radius=0,s=0
 while(radius<46&&s<.82*w)s+=radii[radius++]
 radius=Math.max(14,radius)
 // Sample concentric rings. Represent colors as opponent channels with
 // soft assignment to neighboring hue bins. Keep the original luminance.
 const bins=new Float32Array(24),values=new Float32Array(6*36*3)
 let luminance=0,mass=0
 for(let r=0;r<6;r++)for(let j=0;j<36;j++){
  const angle=j*Math.PI/18,d=(r+.6)*radius/6
  const x=Math.max(0,Math.min(94.99,cx+d*Math.cos(angle)))
  const y=Math.max(0,Math.min(94.99,cy+d*Math.sin(angle)))
  const i=4*(Math.floor(y)*size+Math.floor(x)),fx=x%1,fy=y%1
  const sample=k=>((1-fx)*data[i+k]+fx*data[i+4+k])*(1-fy)+((1-fx)*data[i+384+k]+fx*data[i+388+k])*fy
  const red=sample(0),green=sample(1),blue=sample(2)
  const l=(red+green*2+blue)*.25,gain=128/(l+48)
  const u=gain*(red-green),v=gain*(blue-.5*(red+green))
  const k=(r*36+j)*3
  values[k]=l;values[k+1]=u;values[k+2]=v
  luminance+=l
  const hue=(Math.atan2(v,u)*12/Math.PI+24)%24,n=Math.floor(hue)
  const chroma=Math.min(1,Math.hypot(u,v)/65)
  const weight=chroma*chroma*(r<1?.25:1)
  bins[n]+=weight*(1-hue+n);bins[(n+1)%24]+=weight*(hue-n)
  mass+=weight
 }
 for(let i=0;i<24;i++)bins[i]/=Math.max(mass,12)
 const gain=142/(luminance/216+24)
 const spectra=new Float32Array(6*12)
 for(let r=0;r<6;r++){
  const offset=r*12
  for(let j=0;j<36;j++){
   const i=3*(r*36+j)
   values[i]*=gain
   for(let k=0;k<3;k++)spectra[offset+k]+=values[i+k]/36
  }
  for(let n=1;n<=9;n++){
   let a=0,b=0
   for(let j=0;j<36;j++){
    const i=(r*36+j)*3,t=(n*j)%36
    a+=waveX[t]*values[i];b+=waveY[t]*values[i]
   }
   spectra[offset+2+n]=Math.hypot(a,b)/18
  }
 }
 return {values,bins,spectra,structure:pinStructure(data,cx,cy,radius),cx:left+(cx+.5)*side/size,cy:top+(cy+.5)*side/size,radius:radius*side/size}
}
const waveX=Float32Array.from({length:36},(_,i)=>Math.cos(i*Math.PI/18))
const waveY=Float32Array.from({length:36},(_,i)=>Math.sin(i*Math.PI/18))
// Pool local contrast by direction before taking Fourier magnitudes.
// Similar outer enamel can surround very different interior geometry.
function pinStructure(data,cx,cy,radius){
 const magnitudes=new Float32Array(3*11)
 const bands=new Float32Array(3*36)
 for(let j=0;j<36;j++){
  const ax=waveX[j]*radius/24,ay=waveY[j]*radius/24
  let prev=0
  for(let n=2;n<27;n++){
   const x=Math.round(cx+ax*n),y=Math.round(cy+ay*n)
   if(x<0||y<0||x>=96||y>=96)break
   const k=4*(96*y+x)
   const l=.275*data[k]+.55*data[k+1]+.175*data[k+2]
   if(n>2){
    const slope=Math.abs(l-prev)
    bands[(n<=11?0:n<=18?36:72)+j]+=slope
   }
   prev=l
  }
 }
 for(let r=0;r<3;r++)for(let harmonic=1;harmonic<=11;harmonic++){
  let sine=0,cosine=0,power=0
  for(let j=0;j<36;j++){
   const v=bands[r*36+j],k=harmonic*j%36
   sine+=waveY[k]*v
   cosine+=waveX[k]*v
   power+=v
  }
  magnitudes[r*11+harmonic-1]=Math.hypot(sine,cosine)/Math.max(1800,power)
 }
 return magnitudes
}
function profileDistance(a,b){
 let hue=0,spatial=0,pattern=0
 for(let i=0;i<24;i++)hue+=Math.abs(a.bins[i]-b.bins[i])
 for(let i=0;i<72;i++){
  const diff=Math.abs(a.spectra[i]-b.spectra[i])
  if(i%12<3)spatial+=diff
  else pattern+=diff
 }
 let geometry=0
 for(let i=0;i<33;i++)geometry+=(a.structure[i]-b.structure[i])**2
 return 18*hue+spatial/18+pattern/4.5+Math.sqrt(geometry)*65
}
// Compare rotated layouts. The shift also lets a collector line up two
// reverse sides or fronts without uploading either photograph.
function pinAngle(a,b){
 let best=Infinity,shift=0
 for(let delta=0;delta<36;delta++){
  let error=0
  for(let r=0;r<6&&error<best;r++){
   const start=r*108
   for(let j=0;j<36;j++){
    const i=start+j*3,k=start+((j+delta)%36)*3
    error+=Math.abs(a.values[i]-b.values[k])+
     .55*(Math.abs(a.values[i+1]-b.values[k+1])+Math.abs(a.values[i+2]-b.values[k+2]))
   }
  }
  if(error<best){best=error;shift=delta}
 }
 return {d:best/432,angle:(shift>18?36-shift:-shift)*10}
}
const photoWeights=Float32Array.from({length:196},(_,i)=>1/(1+((i%14-6.5)**2+(Math.floor(i/14)-6.5)**2)/14))
function pinDistance(a,b,limit=Infinity){
 let sum=0,w=0
 for(let k=0;k<196;k++){
  const i=4*k,weight=photoWeights[k]
  for(let j=0;j<3;j++)sum+=weight*Math.abs(a.data[i+j]-b.data[i+j])
  w+=weight
 }
 const raw=sum/(3*w)
 const shape=profileDistance(a.profile,b.profile)
 const combined=.06*raw+.28*shape
 if(combined>=limit)return Infinity
 if(combined>50)return combined+25
 return combined+.45*pinAngle(a.profile,b.profile).d
}
// Keep only features for explicitly saved gallery photos. A bounded prefix
// stays warm on repeated passes, even in a gallery larger than the cache.
// Never persist query photos, comparison images or feature vectors.
let referenceCache=new WeakMap(),cacheSize=0
async function decodeReference(uri){
 if(typeof createImageBitmap==='function'&&typeof Uint8Array.fromBase64==='function'&&
   uri.startsWith('data:image/jpeg;base64,')){
  try{
   const bytes=Uint8Array.fromBase64(uri.slice(uri.indexOf(',')+1))
   const image=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}))
   try{return boardPhoto(image,440)}finally{image.close()}
  }catch{}
 }
 return photoCanvas(uri)
}
function rememberReference(p,features){
 if(features&&cacheSize<1500){
  referenceCache.set(p,{features,photo:p.photo})
  cacheSize++
 }
}
async function referenceFeatures(p,stillHere){
 const saved=referenceCache.get(p)
 if(saved&&saved.photo===p.photo)return saved.features
 const canvas=await decodeReference(p.photo)
 if(!stillHere())return null
 const features=pinFeatures(canvas)
 rememberReference(p,features)
 return features
}
async function photoRanks(features,refs,stillHere,progress){
 const best=features.map(()=>[])
 let last=performance.now()
 for(let start=0;start<refs.length;start+=4){
  if(!stillHere())return null
  if(!start||performance.now()-last>=36){
   progress(start)
   if(start)await new Promise(resolve=>setTimeout(resolve,0))
   if(!stillHere())return null
   last=performance.now()
  }
  const slice=refs.slice(start,start+4)
  const frames=await Promise.all(slice.map(p=>referenceFeatures(p,stillHere).catch(()=>null)))
  if(!stillHere())return null
  // Rank in gallery order regardless of image decode order. Only skip the
  // expensive angle search when its lower bound already loses to third.
  for(const [i,g] of frames.entries()){
   if(!g||g.flat)continue
   for(const [k,f] of features.entries()){
    if(!f||f.flat)continue
    const list=best[k],limit=list.length===3?list[2].d:Infinity
    const d=pinDistance(f,g,limit)
    if(d>=limit)continue
    list.push({p:slice[i],d});list.sort((a,b)=>a.d-b.d)
    if(list.length>3)list.pop()
   }
  }
 }
 return stillHere()?best:null
}
// Alignment only changes the displayed canvases. The collector can always
// return to the unmodified sources, including on either side of a pin.
function alignedPinPair(left,right){
 const a=pinFeatures(left),b=pinFeatures(right)
 if(a.flat||b.flat)return null
 const {angle}=pinAngle(a.profile,b.profile)
 const canvases=[left,right].map((src,index)=>{
  const frame=document.createElement('canvas')
  frame.width=frame.height=640
  const ctx=frame.getContext('2d')
  ctx.fillStyle='#152450';ctx.fillRect(0,0,640,640)
  const f=index?b.profile:a.profile
  const scale=224/f.radius
  ctx.translate(320,320)
  if(index)ctx.rotate(angle*Math.PI/180)
  ctx.scale(scale,scale)
  ctx.drawImage(src,-f.cx,-f.cy)
  return frame
 })
 return {canvases,angle}
}
function nearPin(list){
 if(!list.length||!Number.isFinite(list[0].d))return false
 const d=list[0].d
 // Without a runner-up there is no score gap to rely on. Even a close
 // photograph can belong to a lookalike, so a tie never chooses a winner.
 if(list.length===1)return d<=18
 const gap=list[1].d-d
 return d<=8&&gap>=3||d<=28&&gap>=9
}
// Inspections are private, separate from ownership and from the public index.
// The list reads small records only. Images are retrieved one comparison at a time.
const reviewLabels=['Design and edition','Enamel and outlines','Back stamp and pattern','Post and edge finish']
const viewLabels=['Pin','Reference','Pin reverse','Reference reverse','Pin edge','Reference edge']
const reviewChoices={'':'Not checked',same:'Matches',different:'Differs'}
const journalTx=privatePhotoStore('field-pin-inspections')

function journalList(){
 return journalTx('readonly',s=>{
  const q=s.getAll()
  return ()=>q.result.sort((a,b)=>b.created-a.created)
 })
}
function journalGet(id){
 return journalTx('readonly',(s,i)=>{
  const a=s.get(id),b=i.get(id)
  return ()=>a.result?{entry:a.result,images:b.result||null}:null
 })
}
function journalAdd(items){
 return journalTx('readwrite',(s,i)=>{
  let n=0
  for(const {entry,images} of items){
   const q=s.getKey(entry.id)
   q.onsuccess=()=>{
    if(q.result!==undefined)return
    s.add({...entry,bytes:images?images.reduce((n,s)=>n+(s?.length||0),0):0})
    if(images)i.add(images,entry.id)
    n++
   }
  }
  return ()=>n
 })
}
const journalDelete=id=>journalTx('readwrite',(s,i)=>{s.delete(id);i.delete(id)})
const journalErr='Couldn’t open or save this inspection. Check browser storage and available space.'
function reviewText(entry){
 const changes=entry.checks.filter(k=>k==='different').length
 if(changes)return changes+(changes===1?' difference':' differences')+' marked'
 const done=entry.checks.filter(Boolean).length
 return done?done+' of 4 checked':'No details checked'
}
async function validInspection({entry:e,images}){
 const valid=(s,n)=>typeof s==='string'&&s.length<=n
 if(!e||!valid(e.id,36)||!/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.test(e.id)||
   !Number.isSafeInteger(e.created)||e.created<1||e.created>8640000000000000||
   !valid(e.title,160)||!e.title.trim()||!valid(e.notes,1200)||!valid(e.source,300)||
   !valid(e.design,96)||e.design&&!/^[\w-]+$/.test(e.design)||typeof e.known!=='boolean'||
   !Array.isArray(e.checks)||e.checks.length!==4||e.checks.some(x=>typeof x!=='string'||!Object.hasOwn(reviewChoices,x)))throw Error()
 if(images!==null){
  if(!Array.isArray(images)||images.length!==6||!images[0]||!images[1])throw Error()
  for(const data of images){
   if(data===null)continue
   if(!valid(data,2100000)||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(data))throw Error()
   const image=new Image()
   image.src=data;await image.decode()
   if(!image.naturalWidth||!image.naturalHeight||Math.max(image.naturalWidth,image.naturalHeight)>1024)throw Error()
  }
 }
 const {id,title,notes,source,created,design,known,checks}=e
 return {entry:{id,title,notes,source,created,design,known,checks,withPhotos:!!images},images}
}
async function journalExport(){
 const result=$('review-status'),links=$('journal-parts')
 if(!result)return
 try{
  const all=await journalList()
  if(!result.isConnected)return
  links.replaceChildren()
  if(!all.length){result.textContent='No saved inspections yet.';return}
  const pages=[[]]
  let bytes=0
  for(const e of all){
   const size=(e.bytes||0)+12000
   if(pages.at(-1).length>=2000||bytes+size>56*1024*1024){pages.push([]);bytes=0}
   pages.at(-1).push(e.id)
   bytes+=size
  }
  const download=async(page,i)=>{
   try{
    const items=await journalTx('readonly',(entries,photos)=>{
     const pairs=page.map(id=>[entries.get(id),photos.get(id)])
     return ()=>pairs.map(([a,b])=>({entry:a.result,images:b.result||null}))
    })
    if(!result.isConnected)return
    if(items.some(({entry})=>!entry)){result.textContent='The saved list changed. Prepare your backup again.';return}
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'pin-inspections-1',items})],{type:'application/json'}))
    a.download='private-pin-inspections-'+ParkTrips.today()+(pages.length>1?'-part-'+(i+1):'')+'.json'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    result.textContent=items.length+' inspections prepared with any saved photos. Keep this file private.'
   }catch{result.textContent=journalErr}
  }
  if(pages.length===1){await download(pages[0],0);return}
  result.textContent='Save every part. Open each file separately to restore your inspections.'
  pages.forEach((page,i)=>{
   const button=document.createElement('button')
   button.className='fd-alt';button.textContent='Save part '+(i+1)+' of '+pages.length
   button.onclick=()=>download(page,i);links.append(button)
  })
 }catch{result.textContent=journalErr}
}
async function journalImport(file){
 const result=$('review-status')
 if(!file||!result)return
 result.textContent='Checking your file…'
 let list=[]
 try{
  if(file.size>128*1024*1024)throw Error()
  const {format,items}=JSON.parse(await file.text())
  if(format!=='pin-inspections-1'||!Array.isArray(items)||items.length>2500)throw Error()
  const seen=new Set()
  for(const raw of items){
   if(!result.isConnected)return
   const item=await validInspection(raw)
   if(seen.has(item.entry.id))throw Error()
   seen.add(item.entry.id);list.push(item)
  }
 }catch{result.textContent='Use a valid inspection backup up to 128 MB and 2,500 entries. Nothing added.';return}
 if(!result.isConnected)return
 try{
  const n=await journalAdd(list)
  await inspectionsView('',n+' added · '+(list.length-n)+' already saved')
 }catch{result.textContent=journalErr}
}
async function inspectionsView(design='',message=''){
 show('pins',`<div class="fd-line">${btn('lens','‹ Lens','fd-link')}${galleryBack()}</div>
 <div class="fd-sky"><small>PRIVATE · THIS DEVICE</small><h2>Inspections</h2>
 <p>Your comparisons, separate from the collection. No verdicts or uploads.</p></div>
 <div id="journal-body"><p>Opening inspections…</p></div>
 <details class="fd-origin"><summary>Private backup</summary>
 <p>This separate file contains inspection notes and any photos you chose to keep. Opening one only adds missing inspections.</p>
 <button class="fd-alt" id="journal-export">Save inspection file</button>
 <div id="journal-parts"></div>
 <label>Open inspection file<input type="file" accept=".json" id="journal-import"></label></details>
 <small id="review-status" role="status">${esc(message)}</small>`)
 const body=$('journal-body')
 $('journal-export').onclick=journalExport
 $('journal-import').onchange=e=>{journalImport(e.target.files[0]);e.target.value=''}
 try{
  const all=await journalList()
  if(!body.isConnected||!panel.open)return
  if(!all.length){
   body.innerHTML=`<p>Compare a pin in Lens, then choose <b>Keep inspection</b> to save your observations here.</p>${btn('lens','Open Lens','fd-main')}`
   return
  }
  body.innerHTML=`<div class="fd-line"><input type="search" id="journal-search" autocomplete="off" aria-label="Search saved inspections" placeholder="Name, source or notes…"></div>
   <div class="fd-line"><small id="journal-count" role="status"></small>${design?btn('inspections','All inspections','fd-link'):''}</div>
   <div id="journal-cards"></div>`
  const field=$('journal-search'),cards=$('journal-cards')
  let limit=20
  const render=()=>{
   const terms=pinTokens(field.value).split(' ').filter(Boolean)
   const found=all.filter(e=>(!design||e.design===design)&&terms.every(q=>pinLookup([e.title,e.source,e.notes,pins.get(e.design)?.name].join(' ')).includes(q)))
   $('journal-count').textContent=found.length+(found.length===1?' inspection':' inspections')+(design?' for this design':'')
   cards.innerHTML=found.slice(0,limit).map(e=>btn('inspection:'+e.id,`<span><strong>${esc(e.title)}</strong><small>${esc(reviewDate(e))} · ${reviewText(e)}${e.withPhotos?' · Photos':''}</small></span>›`,'fd-pick-row')).join('')+(found.length>limit?'<button class="fd-alt" id="journal-more">More inspections</button>':'')
   if($('journal-more'))$('journal-more').onclick=()=>{limit+=20;render()}
  }
  field.oninput=()=>{limit=20;render()};render()
 }catch{body.textContent=journalErr}
}
const reviewDate=e=>new Date(e.created).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
// Only the three left-hand shots can enter a research proposal. Never read
// notes, reference images or collection IDs. Re-encode even imported photos.
function studyJpeg(canvas){
 // Canvas exports may attach color profiles. Work only on the new sRGB
 // encoder output and remove optional header segments before hashing.
 const uri=canvas.toDataURL('image/jpeg',.9)
 if(!uri.startsWith('data:image/jpeg;base64,'))throw Error('jpeg')
 const raw=atob(uri.split(',')[1])
 if(raw.slice(0,2)!=='\xff\xd8')throw Error('jpeg')
 let offset=2,out=raw.slice(0,2)
 while(offset+4<raw.length&&raw.charCodeAt(offset)===255){
  const tag=raw.charCodeAt(offset+1)
  if(tag===218)return btoa(out+raw.slice(offset))
  const length=raw.charCodeAt(offset+2)*256+raw.charCodeAt(offset+3)
  if(length<2||offset+2+length>raw.length)throw Error('jpeg')
  if((tag<224||tag>239)&&tag!==254)out+=raw.slice(offset,offset+2+length)
  offset+=2+length
 }
 throw Error('jpeg')
}
function studyCopy(images){
 const own=[images[0],images[2],images[4]]
 if(!own.every(Boolean))return
 const container=$('study')
 const labels=['Front','Back','Edge']
 container.innerHTML=`<details class="fd-origin"><summary>Prepare a research copy</summary>
  <p>Review your three photos. Only these pictures, your choices, file checksums and a new tracking code go in the file.</p>
  <div class="fd-study-views">${own.map((img,i)=>`<span><img src="${img}" alt="Your ${labels[i].toLowerCase()} view">${labels[i]}</span>`).join('')}</div>
  <small>Leave out faces, names and personal details. Notes, reference pictures, location tags and collection info stay out.</small>
  <fieldset><legend>What would you consider?</legend>
    <label><input type="checkbox" id="study-evaluation" autocomplete="off"> Testing an existing model</label>
    <label><input type="checkbox" id="study-training" autocomplete="off"> Training a model on these photos</label>
  </fieldset>
  <label><input type="checkbox" id="study-owner" autocomplete="off"> I took all three pictures of this one pin.</label>
  <label><input type="checkbox" id="study-private" autocomplete="off"> I checked the photos for personal details and removed any I found.</label>
  <p>This saves a private file on your device. Nothing is submitted or approved. Separate permission and a physical review would be needed before use.</p>
  <button class="fd-main" type="button" id="study-prepare" disabled>Prepare file</button>
  <small id="study-status" role="status"></small>
  <button class="fd-alt" type="button" id="study-download" hidden>Save private file</button>
 </details>`
 const pane=container.firstElementChild,prepare=$('study-prepare'),save=$('study-download'),status=$('study-status')
 const [evaluation,training,owner,privacy]=pane.querySelectorAll('input')
 let epoch=0,request=null
 const allowed=()=>pane.open&&owner.checked&&privacy.checked&&(evaluation.checked||training.checked)
 const reset=()=>{
  epoch++
  request=null;status.textContent=''
  save.hidden=true;prepare.hidden=false;prepare.disabled=!allowed()
 }
 const clear=()=>{
  for(const field of pane.querySelectorAll('input'))field.checked=false
  reset()
 }
 clear()
 pane.ontoggle=()=>{if(!pane.open)clear()}
 pane.onchange=reset
 prepare.onclick=async()=>{
  if(!allowed()||prepare.disabled)return
  const pending=++epoch
  prepare.disabled=true;status.textContent='Checking the three views…'
  try{
   const views=[]
   for(let i=0;i<own.length;i++){
    const img=new Image()
    img.src=own[i];await img.decode()
    if(!pane.isConnected||pending!==epoch||!allowed())return
    const canvas=boardPhoto(img,960)
    if(Math.min(canvas.width,canvas.height)<128)throw Error('small:'+i)
    const data=studyJpeg(canvas)
    if(!data||data.length>2100000)throw Error('size')
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
    const hash=await crypto.subtle.digest('SHA-256',bytes)
    const sha256=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
    if(views.some(row=>row.sha256===sha256))throw Error('repeat')
    views.push({side:labels[i].toLowerCase(),sha256,data})
   }
   if(!pane.isConnected||pending!==epoch||!allowed())return
   request={format:'field-notes-study-request-1',code:crypto.randomUUID(),
    purposes:{training:training.checked,evaluation:evaluation.checked},
    confirms:{photographer:true,oneCopy:true,privacy:true},views}
   status.textContent='Keep this code with your file for any future withdrawal request. Never post the file publicly. '+request.code
   prepare.hidden=true;save.hidden=false
   save.scrollIntoView({block:'nearest'})
  }catch(error){
   if(!pane.isConnected||pending!==epoch)return
   status.textContent=error.message==='repeat'?'Use a different photo for each view.':
    error.message?.startsWith('small:')?labels[Number(error.message.slice(-1))]+' view too small. Use at least 128 pixels on both sides.':
    'Couldn’t prepare your photos. Try a new comparison on a secure connection.'
   prepare.disabled=!allowed()
  }
 }
 save.onclick=()=>{
  if(!request||!allowed())return
  const a=document.createElement('a')
  a.download='private-study-'+request.code+'.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(request)],{type:'application/json'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
}
async function inspectionView(id){
 show('pins',`${btn('inspections','‹ Inspections','fd-link')}<div id="inspection-view"><p>Opening inspection…</p></div>`)
 const body=$('inspection-view')
 try{
  const data=await journalGet(id)
  if(!body.isConnected||!panel.open)return
  if(!data){body.textContent='This inspection is no longer saved.';return}
  const {entry:e,images}=data
  const pin=pins.get(e.design)
  const photos=images?[0,2,4].filter(n=>images[n]||images[n+1]).map(n=>`<div class="fd-compare fd-archive">
   ${[n,n+1].map(i=>`<div>${images[i]?`<button type="button" data-shot="${i}" aria-label="Enlarge ${viewLabels[i]}"><img alt="${viewLabels[i]}" src="${images[i]}"></button>`:'No photo'}</div>`).join('')}</div>`).join(''):''
  body.innerHTML=`<h2>${esc(e.title)}</h2><p>${esc(reviewDate(e))} · ${reviewText(e)}</p>
   ${images?'<small>Yours on the left · Reference on the right</small>'+photos+'<div id="review-large"></div>':'<small>Saved without photos</small>'}
   <small>${e.known?'You marked the reference origin as verified.':'Reference origin unchecked.'}</small>
   ${e.source?`<p class="fd-written">${esc(e.source)}</p>`:''}
   ${reviewLabels.map((label,i)=>`<div class="fd-line fd-check"><span>${label}</span><b>${reviewChoices[e.checks[i]]}</b></div>`).join('')}
   ${e.notes?`<p class="fd-written">${esc(e.notes)}</p>`:''}
   <small>These are your observations. They cannot confirm authenticity.</small>
   ${images?'<button class="fd-main" id="review-reuse">Use reference for another pin</button><button class="fd-alt" id="review-repeat">Reopen comparison</button>':''}
   ${pin?btn('relative:'+pin.id,'Open '+esc(pin.name),'fd-alt'):''}
   <div id="study"></div>
   <details class="fd-origin"><summary>Remove inspection</summary>
    <p>Remove this record and its private photos from this device. Your gallery stays as it is.</p>
    <button type="button" class="fd-alt" id="review-delete">Remove this inspection</button>
   </details><small id="review-delete-status" role="status"></small>`
  $('review-delete').onclick=async()=>{
   const status=$('review-delete-status')
   try{
    await journalDelete(id)
    if(body.isConnected)await inspectionsView('','Inspection removed')
   }catch{status.textContent=journalErr}
  }
  if(images){
   studyCopy(images)
   $('review-repeat').onclick=()=>lensView(null,data)
   $('review-reuse').onclick=()=>lensView(null,null,data)
   for(const button of body.querySelectorAll('[data-shot]'))button.onclick=()=>{
    const i=Number(button.dataset.shot),large=$('review-large')
    large.innerHTML=`<button class="fd-link">Close ${viewLabels[i].toLowerCase()} view</button><img src="${images[i]}" alt="${viewLabels[i]}">`
    large.firstElementChild.onclick=()=>{large.replaceChildren();button.focus()}
    large.scrollIntoView({block:'center'})
   }
  }
 }catch{body.textContent=journalErr}
}
const lensPicker=(id,title)=>`<label class="fd-pick">${title}<input type="file" accept="image/*" id="${id}"></label>`
// Two landmarks on each face define a uniform scale, a turn and a shift.
// The source photos and the inspection entries are never rewritten.
function matchLandmarks(points){
 if(points.length!==4||points.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null
 const [a,b,c,d]=points
 const dx=b.x-a.x,dy=b.y-a.y,u=d.x-c.x,v=d.y-c.y
 const len=Math.hypot(dx,dy),base=Math.hypot(u,v)
 if(Math.min(len,base)<.13||Math.max(len/base,base/len)>3.5)return null
 const norm=base*base
 const x=(dx*u+dy*v)/norm,y=(dy*u-dx*v)/norm
 return [x,y,-y,x,a.x-x*c.x+y*c.y,a.y-y*c.x-x*c.y]
}
function planeRect(c){
 const size=Math.max(c.width,c.height)
 const w=c.width/size,h=c.height/size
 return [(1-w)*.5,(1-h)*.5,w,h]
}
// Capture hints only. Scale all photos to the same preview size, ignore
// extreme borders and compare edges within the central part of the frame.
function captureHint(c){
 if(Math.min(c.width,c.height)<128)return 'small'
 const data=boardPhoto(c,224)
 const {width:w,height:h}=data
 if(Math.min(w,h)<56)return 'narrow'
 const rgba=data.getContext('2d').getImageData(0,0,w,h).data
 const gray=new Float32Array(w*h)
 for(let i=0;i<w*h;i++)gray[i]=(rgba[i*4]+2*rgba[i*4+1]+rgba[i*4+2])/4
 let sum=0,n=0,square=0,bright=0,dark=0,edges=0,sharp=0,lap=0
 const x0=Math.ceil(.16*w),y0=Math.ceil(.16*h)
 for(let y=y0;y<h-y0;y++)for(let x=x0;x<w-x0;x++){
  const k=y*w+x,l=gray[k]
  sum+=l;square+=l*l;n++
  if(l>=249)bright++
  if(l<7)dark++
  const g=Math.abs(gray[k+1]-gray[k-1])+Math.abs(gray[k+w]-gray[k-w])
  if(g>17)edges++
  if(g>74)sharp++
  lap+=Math.abs(4*l-gray[k-1]-gray[k+1]-gray[k-w]-gray[k+w])
 }
 const mean=sum/n
 if(mean<36||dark>n*.44)return 'dark'
 if(mean>237||bright>n*.53)return 'bright'
 if(square/n-mean*mean<28)return 'plain'
 if(edges/n<.006||sharp<4&&lap/n<2.1)return 'soft'
 return ''
}
const captureMessages={
 small:'Very small image. Try the original file for fine details.',
 narrow:'Narrow crop. Leave a little space around the pin.',
 dark:'Very dark. Try brighter, even light without flash.',
 bright:'Bright areas may hide detail. Tilt away from glare.',
 plain:'Little contrast. Fill more of the frame with the pin.',
 soft:'Fine detail may be soft. Tap to focus before retaking.'
}
const hintCache=new WeakMap()
function qualityNotes(originals){
 const messages=[]
 for(const [i,c] of originals.entries()){
  if(!c)continue
  if(!hintCache.has(c))hintCache.set(c,captureHint(c))
  const warning=hintCache.get(c)
  if(warning)messages.push([i,warning])
 }
 return messages
}
function lensWipe(frames,originals){
 const sides=['front','back','edge']
 const pane=document.createElement('div')
 pane.id='lens-wipe'
 pane.hidden=true
 pane.innerHTML=`<div class="fd-line"><strong id="wipe-title">Compare</strong><button id="wipe-close" type="button" class="fd-link">Done</button></div>
 <div id="wipe-stage" tabindex="0" aria-label="Tap a detail to magnify it or drag to compare" aria-describedby="wipe-tip">
 <canvas width="800" height="800" id="wipe-canvas" aria-label="Photo comparison"></canvas>
 <div id="wipe-rule" aria-hidden="true"><span>‹ ›</span></div>
 <div id="wipe-crosshair" hidden></div>
 </div>
 <div id="wipe-controls">
 <label><span><b>Your pin</b><b>Reference</b></span>
 <input type="range" id="wipe-range" aria-label="Reveal your pin over the reference" min="0" max="100" value="50"></label>
 <div class="fd-line fd-inspect"><button id="wipe-pair" type="button">Align by hand</button><button id="wipe-zoom" type="button">Zoom · 1×</button></div>
 </div>
 <div id="wipe-steps" hidden><div class="fd-line fd-inspect"><button id="wipe-prev" type="button">Cancel</button><button id="wipe-mark" type="button">Mark here</button></div></div>
 <small id="wipe-tip" role="status"></small>`
 const find=k=>pane.querySelector('#wipe-'+k)
 const range=find('range'),canvas=find('canvas'),ctx=canvas.getContext('2d')
 const stage=find('stage'),line=find('rule'),tip=find('tip'),cross=find('crosshair')
 let at=-1,align=null,picking=false,points=[],marker,zoom=1,center,drag=null
 const control=i=>$('swipe-'+sides[i/2])
 const holder=i=>frames[i].parentNode
 const inside=(c,p)=>{
  const [x,y,w,h]=planeRect(c)
  return p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h
 }
 function paint(){
  if(at<0)return
  const cut=Number(range.value)/100
  ctx.setTransform(canvas.width,0,0,canvas.height,0,0)
  ctx.fillStyle='#142044';ctx.fillRect(0,0,1,1)
  for(let i=0;i<2;i++){
   if(picking&&i!==Math.floor(points.length/2))continue
   ctx.save()
   if(!picking){
    ctx.beginPath()
    ctx.rect(i?cut:0,0,i?1-cut:cut,1)
    ctx.clip()
    ctx.translate(.5,.5);ctx.scale(zoom,zoom);ctx.translate(-center.x,-center.y)
    if(align&&i)ctx.transform(...align)
   }
   const c=picking||align?originals[at+i]:frames[at+i].firstElementChild
   ctx.drawImage(c,...planeRect(c))
   ctx.restore()
  }
  if(picking)points.slice(points.length<2?0:2).forEach((p,i)=>{
   ctx.fillStyle='#1674e5';ctx.strokeStyle='#fff';ctx.lineWidth=.006
   ctx.beginPath();ctx.arc(p.x,p.y,.035,0,2*Math.PI);ctx.fill();ctx.stroke()
   ctx.fillStyle='#fff';ctx.font='bold 36px sans-serif';ctx.textAlign='center'
   ctx.setTransform(1,0,0,1,0,0);ctx.fillText(i+1,p.x*800,p.y*800+12)
   ctx.setTransform(800,0,0,800,0,0)
  })
  line.style.left=(cut*100)+'%'
  line.hidden=picking||cut===0||cut===1
  cross.hidden=!picking
  if(picking){cross.style.left=marker.x*100+'%';cross.style.top=marker.y*100+'%'}
  range.setAttribute('aria-valuetext',range.value+'% your pin, '+(100-range.value)+'% reference')
 }
 function centerAll(){
  center={x:.5,y:.5};zoom=1
  find('zoom').textContent='Zoom · 1×'
 }
 function update(){
  find('steps').hidden=!picking;find('controls').hidden=picking
  const side=['Fronts','Backs','Edges'][at/2]
  stage.setAttribute('aria-label',picking?'Choose a point with the arrows, then press Enter':'Slide to compare. Tap to zoom.')
  if(picking){
   marker={x:.5,y:.5}
   find('title').textContent=(points.length<2?'Your pin':'Reference')+' · '+(points.length%2+1)+' of 2'
   tip.textContent=['Set the cross on a distinct detail on your pin.','Choose a second detail far from the first.','Mark the first detail again on the reference.','Mark the same second detail on the reference.'][points.length]
   find('prev').textContent=points.length?'Back':'Cancel'
  }else{
   find('title').textContent=side+(align?' · Aligned by hand':'')
   tip.textContent=(align?'Check that the details line up. ':'')+'Drag across the photo to compare. Tap a detail to zoom.'
   find('pair').textContent=align?'Reset alignment':'Align by hand'
  }
  paint()
 }
 function close(focus=false){
  if(at<0)return
  const button=control(at)
  holder(at).hidden=false
  button.setAttribute('aria-pressed','false')
  pane.hidden=true;pane.remove()
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,800,800)
  at=-1;align=null;points=[];drag=null;picking=false
  if(focus){button.focus({preventScroll:true});button.scrollIntoView({block:'nearest'})}
 }
 function sync(){
  close()
  for(let i=0;i<=4;i+=2)control(i).hidden=!(originals[i]&&originals[i+1])
 }
 for(let i=0;i<=4;i+=2){
  const button=control(i)
  button.onclick=()=>{
   if(at===i){close();return}
   if(!originals[i]||!originals[i+1])return
   close()
   at=i;range.value=50;centerAll()
   const pair=holder(i)
   pair.after(pane);pair.hidden=true;pane.hidden=false
   button.setAttribute('aria-pressed','true')
   update()
   pane.scrollIntoView({block:'center'})
   range.focus({preventScroll:true})
   fx()
  }
 }
 range.oninput=paint
 find('close').onclick=()=>close(true)
 find('pair').onclick=()=>{
  centerAll()
  if(align)align=null
  else{picking=true;points=[]}
  update()
  if(picking)stage.focus({preventScroll:true})
 }
 find('prev').onclick=()=>{
  if(points.length)points.pop()
  else picking=false
  update()
  if(picking)stage.focus({preventScroll:true})
 }
 function mark(){
  if(!picking||at<0)return
  const image=originals[at+(points.length>=2?1:0)]
  if(!inside(image,marker)){tip.textContent='Move the cross inside the photo.';return}
  const first=points.at(-1)
  if(points.length%2&&Math.hypot(marker.x-first.x,marker.y-first.y)<.13){
   tip.textContent='Choose two details farther apart.';return
  }
  points.push(marker)
  if(points.length===4){
   align=matchLandmarks(points)
   if(!align){points.pop();tip.textContent='Check the distance between the two details or take a closer photo.';return}
   picking=false;range.value=50;fx()
  }
  update()
  if(picking)stage.focus({preventScroll:true})
  else range.focus({preventScroll:true})
 }
 find('mark').onclick=mark
 const clamp=v=>Math.min(1,Math.max(0,v))
 function zoomAt(pos){
  const next=zoom===4?1:zoom*2
  if(next===1)centerAll()
  else{
   const safe=v=>Math.max(.5/next,Math.min(1-.5/next,v))
   center={x:safe(center.x+(pos.x-.5)/zoom),y:safe(center.y+(pos.y-.5)/zoom)}
   zoom=next
   find('zoom').textContent='Zoom · '+zoom+'×'
  }
  paint()
 }
 find('zoom').onclick=()=>zoomAt({x:.5,y:.5})
 function position(e){
  const rect=stage.getBoundingClientRect()
  return {x:clamp((e.clientX-rect.left)/rect.width),y:clamp((e.clientY-rect.top)/rect.height)}
 }
 stage.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  drag={id:e.pointerId,start:position(e)}
  stage.setPointerCapture(e.pointerId)
 }
 stage.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const pt=position(e)
  if(!drag.moved&&Math.hypot(pt.x-drag.start.x,pt.y-drag.start.y)<.02)return
  drag.moved=true
  if(picking)marker=pt
  else range.value=Math.round(pt.x*100)
  paint()
 }
 stage.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const pt=position(e)
  if(picking){marker=pt;paint()}
  else if(!drag.moved)zoomAt(pt)
  drag=null
 }
 stage.onpointercancel=stage.onlostpointercapture=()=>{drag=null}
 stage.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();close(true);return}
  if(['Enter',' '].includes(e.key)){
   e.preventDefault()
   if(picking)mark();else zoomAt({x:.5,y:.5})
   return
  }
  if(!['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.key))return
  e.preventDefault()
  const delta=(e.shiftKey?5:1)*(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)
  if(picking){
   const key=['ArrowLeft','ArrowRight'].includes(e.key)?'x':'y'
   marker[key]=clamp(marker[key]+delta/100)
  }else range.value=+range.value+delta
  paint()
 }
 return {sync,close}
}
// Search only the right-hand reference photos on explicit request.
// No copy of the inspection collection, notes or saved judgments is loaded
// into the gallery. Compare one front at a time and keep only three previews.
async function searchInspectionPhotos(query,valid,progress){
 const entries=(await journalList()).filter(e=>e.withPhotos)
 const results=[]
 let seen=0,usable=0
 for(const entry of entries){
  if(!valid())return
  if(seen%5===0)progress(seen,entries.length)
  seen++
  const item=await journalGet(entry.id)
  if(!item?.images?.[1])continue
  try{
   const c=await decodeReference(item.images[1])
   if(!valid())return
   const features=pinFeatures(c)
   if(features.flat)continue
   usable++
   const d=pinDistance(query,features,results.length===3?results[2].d:Infinity)
   if(!Number.isFinite(d)||results.length===3&&d>=results[2].d)continue
   const key=entry.design||'draft:'+entry.id
   const old=results.findIndex(r=>r.key===key)
   if(old>=0){
    if(results[old].d<=d)continue
    results.splice(old,1)
   }
   const thumb=boardPhoto(c,96).toDataURL('image/jpeg',.85)
   if(results.some(r=>r.thumb===thumb))continue
   results.push({key,thumb,id:entry.id,title:entry.title,stamp:entry.created,d,
     views:[1,3,5].filter(i=>item.images[i]).length})
   results.sort((a,b)=>a.d-b.d)
   if(results.length>3)results.pop()
  }catch{}
 }
 return {results,usable,seen}
}
// Keep the wider view in this Lens session only. Every crop starts from
// the same pixels, even after the user has already tried a tight frame.
function framePicker(isPaired,busy,commit){
 const trigger=$('frame-open'),editor=$('frame-editor'),area=$('frame-area'),range=$('frame-scale')
 const apply=$('frame-apply'),reset=$('frame-reset'),tip=$('frame-tip')
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
 let full,preview,w,h,chosen,box,drag
 const render=()=>{
  const ctx=area.getContext('2d')
  const x=box.x/w*area.width,y=box.y/h*area.height,bw=box.w/w*area.width,bh=box.h/h*area.height
  const line=Math.max(1,area.width/Math.max(area.clientWidth,1))
  ctx.drawImage(preview,0,0)
  ctx.save()
  ctx.fillStyle='rgba(5,16,49,.64)'
  ctx.beginPath();ctx.rect(0,0,area.width,area.height);ctx.rect(x,y,bw,bh);ctx.fill('evenodd')
  ctx.strokeStyle='#132c62';ctx.lineWidth=line*3;ctx.strokeRect(x,y,bw,bh)
  ctx.strokeStyle='#5ef5ed';ctx.lineWidth=line*1.8;ctx.strokeRect(x,y,bw,bh)
  ctx.fillStyle='#fff'
  for(const u of [x,x+bw])for(const v of [y,y+bh])ctx.fillRect(u-line*3,v-line*3,line*6,line*6)
  ctx.restore()
  $('frame-size').value=Math.round(box.w)+' × '+Math.round(box.h)+' px'
  range.value=100*Math.max(box.w/w,box.h/h)
  range.setAttribute('aria-valuetext',$('frame-size').value)
  tip.textContent=Math.min(box.w,box.h)<72?'A larger box or closer shot can reveal more detail.':isPaired()?'Keeps the reference and notes. Check the front details again.':'Search and save just this area. Your original file stays intact.'
 }
 const setBox=(cx,cy,bw,bh)=>{
  bw=clamp(bw,Math.min(32,w),w);bh=clamp(bh,Math.min(32,h),h)
  box={x:clamp(cx-bw/2,0,w-bw),y:clamp(cy-bh/2,0,h-bh),w:bw,h:bh}
  render()
 }
 const point=e=>{
  const r=area.getBoundingClientRect()
  return {x:w*clamp((e.clientX-r.left)/r.width,0,1),y:h*clamp((e.clientY-r.top)/r.height,0,1)}
 }
 area.onpointerdown=e=>{
  if(drag||e.button!==0)return
  e.preventDefault()
  area.setPointerCapture(e.pointerId)
  drag={...point(e),id:e.pointerId,original:box,sx:e.clientX,sy:e.clientY}
 }
 const move=(e,end)=>{
  if(drag?.id!==e.pointerId)return
  const {x,y}=point(e)
  if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>7)drag.draw=true
  if(drag.draw)setBox((x+drag.x)/2,(y+drag.y)/2,Math.abs(x-drag.x),Math.abs(y-drag.y))
  else if(end)setBox(x,y,box.w,box.h)
  if(end)drag=null
 }
 area.onpointermove=e=>move(e,false)
 area.onpointerup=e=>move(e,true)
 area.onlostpointercapture=area.onpointercancel=e=>{
  if(drag?.id===e.pointerId){box=drag.original;drag=null;render()}
 }
 area.onkeydown=e=>{
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(!d)return
  e.preventDefault()
  const step=e.shiftKey?1:Math.ceil(Math.min(w,h)/36)
  setBox(box.x+box.w/2+d[0]*step,box.y+box.h/2+d[1]*step,box.w,box.h)
 }
 range.oninput=()=>{
  const scale=(+range.value/100)/Math.max(box.w/w,box.h/h)
  setBox(box.x+box.w/2,box.y+box.h/2,box.w*scale,box.h*scale)
 }
 function close(focus=true){
  drag=null;preview=null
  editor.hidden=true;trigger.hidden=false
  trigger.setAttribute('aria-expanded','false')
  area.width=area.height=1
  if(focus){trigger.focus({preventScroll:true});trigger.scrollIntoView({block:'center'})}
 }
 function badge(c){
  const thumb=trigger.querySelector('canvas'),ctx=thumb.getContext('2d')
  const s=48/Math.max(c.width,c.height)
  ctx.clearRect(0,0,48,48)
  ctx.drawImage(c,(48-c.width*s)/2,(48-c.height*s)/2,c.width*s,c.height*s)
  trigger.querySelector('span').textContent=chosen?'Adjust crop':'Isolate one pin'
 }
 trigger.onclick=()=>{
  if(!full||busy())return
  preview=boardPhoto(full,880)
  area.width=preview.width;area.height=preview.height
  editor.hidden=false
  trigger.hidden=true;trigger.setAttribute('aria-expanded','true')
  reset.hidden=!chosen
  apply.textContent=isPaired()?'Update comparison':'Search this area'
  const side=Math.min(w,h)*.58
  box=chosen||{x:(w-side)/2,y:(h-side)/2,w:side,h:side}
  render()
  area.focus({preventScroll:true});editor.scrollIntoView({block:'start'})
 }
 $('frame-cancel').onclick=()=>close()
 editor.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}}
 const use=next=>{
  if(busy()||!full)return
  const canvas=boardPhoto(full,1050,next||undefined)
  if(next&&pinFeatures(canvas).flat){tip.textContent='Too little detail. Include more of the pin.';return}
  chosen=next
  badge(canvas);close();commit(canvas)
 }
 apply.onclick=()=>use(box)
 reset.onclick=()=>use(null)
 return (original,current)=>{
  full=original;w=full.width;h=full.height;chosen=null
  close(false);badge(current)
 }
}
// Similar pixels are a prompt to check for an accidental repeat. They cannot
// establish which physical specimen was in a photo or who took it.
const inspectionPixels=new WeakMap()
function proofPixels(c){
 if(inspectionPixels.has(c))return inspectionPixels.get(c)
 const tile=document.createElement('canvas')
 tile.width=tile.height=32
 const g=tile.getContext('2d')
 g.imageSmoothingQuality='high'
 g.drawImage(c,0,0,32,32)
 const data=g.getImageData(0,0,32,32).data
 inspectionPixels.set(c,data)
 return data
}
function repeatedView(a,b){
 if(Math.abs(Math.log((a.width/a.height)/(b.width/b.height)))>.02)return false
 const pa=proofPixels(a),pb=proofPixels(b)
 let sum=0,large=0
 for(let i=0;i<pa.length;i+=4){
  const diff=Math.abs(pa[i]-pb[i])+Math.abs(pa[i+1]-pb[i+1])+Math.abs(pa[i+2]-pb[i+2])
  sum+=diff
  if(diff>36)large++
 }
 return sum<1024*3*2.4&&large<18
}
function inspectionProof(originals,retain,changed){
 const target=$('proof-sheet'),omitted=new Set()
 const names=['Your front','Reference front','Your back','Reference back','Your edge','Reference edge']
 const kept=i=>originals[i]&&!omitted.has(i)
 function paint(active=-1){
  target.replaceChildren()
  target.hidden=!retain.checked
  if(target.hidden)return
  const selected=originals.filter((c,i)=>kept(i))
  const repeats=[]
  const grid=document.createElement('div')
  grid.className='fd-proof-grid'
  const note=document.createElement('small')
  note.setAttribute('role','status')
  const detail=document.createElement('div')
  detail.className='fd-proof-detail'
  const columns=['Your pin','Reference']
  for(const [n,name] of columns.entries()){
   const side=document.createElement('section')
   const title=document.createElement('strong')
   title.textContent=name
   side.append(title)
   for(const i of [n,n+2,n+4]){
    const c=originals[i]
    if(!c){
     if(originals[i^1]){
      const empty=document.createElement('div')
      empty.className='missing';empty.textContent=i<4?'No back':'No edge';side.append(empty)
     }
     continue
    }
    const el=document.createElement('button')
    el.type='button'
    el.dataset.proof=i
    el.setAttribute('aria-label','Review '+names[i].toLowerCase()+(kept(i)?'':' · left out'))
    el.setAttribute('aria-expanded',String(active===i))
    el.className=kept(i)?'':'excluded'
    el.append(boardPhoto(c,140),document.createTextNode(['Front','Back','Edge'][i>>1]+(kept(i)?'':' · Out')))
    el.onclick=()=>{
     if(active===i){paint();target.querySelector('[data-proof="'+i+'"]').focus();return}
     paint(i)
     const close=$('proof-close')
     close.focus({preventScroll:true})
     close.parentElement.scrollIntoView({block:'center'})
    }
    side.append(el)
    if(kept(i))for(let j=0;j<i;j++)if(kept(j)&&repeatedView(c,originals[j])){
     repeats.push(names[j]+' and '+names[i].toLowerCase())
     break
    }
   }
   grid.append(side)
  }
  note.textContent=selected.length+' photos selected. Review each side of the same pin. Both fronts stay together.'
  target.append(note,grid)
  if(repeats.length){
   const tip=document.createElement('small')
   tip.className='fd-proof-alert';tip.setAttribute('role','status')
   tip.textContent='Check for a repeated photo · '+repeats.join(' · ')
   target.append(tip)
  }
  if(active<0||!originals[active])return
  const name=document.createElement('strong')
  name.textContent=names[active]+(kept(active)?'':' · Left out')
  const preview=boardPhoto(originals[active],650)
  preview.setAttribute('aria-label',names[active])
  detail.append(name,preview)
  if(active>=2){
   const toggle=document.createElement('button')
   toggle.id='proof-change';toggle.type='button';toggle.className='fd-alt'
   toggle.textContent=kept(active)?'Leave out of saved copy':'Include in saved copy'
   toggle.onclick=()=>{
    if(omitted.has(active))omitted.delete(active);else omitted.add(active)
    changed();paint(active);$('proof-change').focus()
   }
   detail.append(toggle)
  }
  const close=document.createElement('button')
  close.className='fd-link';close.id='proof-close';close.type='button';close.textContent='Done'
  close.onclick=()=>{paint();target.querySelector('[data-proof="'+active+'"]').focus()}
  detail.append(close);target.append(detail)
 }
 retain.addEventListener('change',()=>paint())
 return {kept,reset:()=>{omitted.clear();paint()},paint:()=>paint()}
}
function lensView(startPin=null,resume=null,reference=null){
 const refs=allPins().filter(p=>p.photo)
 let seq=0
 show('pins',`<div class="fd-line">${galleryBack()}${btn('inspections','Inspections ›','fd-link')}</div>
 <div class="fd-sky"><small>PRIVATE · ON THIS DEVICE</small><h2>Pin lens</h2><p>${refs.length?refs.length+' gallery photos to compare':'Compare two pins side by side'}</p></div>
 <p>Fill the frame with one pin in even light. Photos stay on your device and disappear when you leave unless you save one.</p>
 ${reference?`<aside id="lens-reuse"><div class="fd-line"><img src="${reference.images[1]}" alt=""><span>Reference · ${esc(reference.entry.title)}</span>${btn('lens','Clear','fd-link')}</div><small>Take a new front photo to start. Recheck the origin before marking it verified.</small></aside>`:''}
 ${lensPicker('lens-front','Photograph or choose a pin')}
 <button id="frame-open" type="button" hidden aria-expanded="false" aria-controls="frame-editor"><canvas width="48" height="48" aria-hidden="true"></canvas><span>Isolate one pin</span><b aria-hidden="true">›</b></button>
 <section id="frame-editor" hidden aria-label="Isolate a pin">
  <small id="frame-help">Tap a pin or drag a box around it. Leave a little room at the edges.</small>
  <canvas id="frame-area" tabindex="0" aria-label="Photo area. Use arrow keys to move the box." aria-describedby="frame-help frame-size"></canvas>
  <label for="frame-scale" class="fd-line">Box size <output id="frame-size"></output></label>
  <input id="frame-scale" type="range" min="0" max="100" value="50">
  <small id="frame-tip"></small>
  <button id="frame-apply" type="button" class="fd-main">Search this area</button>
  <div class="fd-line"><button type="button" id="frame-cancel" class="fd-link">Cancel</button><button type="button" class="fd-link" id="frame-reset">Full photo</button></div>
 </section>
 <button class="fd-link" type="button" data-f="bulkPhotos" id="lens-bulk"${resume||reference?' hidden':''}>Link multiple gallery photos ›</button>
 <div id="capture-0" role="status" hidden></div>
 <div id="lens-note" role="status"></div>
 <div id="lens-work" hidden>
 <div id="lens-options"></div>
 <button type="button" id="inspect-search" class="fd-link" hidden>Look through saved references</button>
 <small id="inspect-status" role="status"></small>
 <div id="inspect-options"></div>
 <button type="button" id="lens-none" class="fd-link" hidden>None of these</button>
 <details id="lens-search"><summary>Find by name and save to an existing pin</summary>
 <input type="search" id="lens-term" autocomplete="off" aria-label="Search gallery by name" placeholder="Character, set or year">
 <div id="lens-choices" aria-live="polite"></div></details>
 <button class="fd-alt" id="lens-save">＋ Save as a new pin</button>
 <h3 id="lens-selection">Choose a reference</h3>
 <div id="lens-compare" class="fd-compare"><div>Your pin</div><div>Reference</div></div>
 ${lensPicker('lens-reference','Choose your own reference')}
 <div id="lens-tools" hidden>
 <div class="fd-line fd-inspect"><button id="align-fronts" type="button" aria-pressed="false">Line up fronts</button>
 <button id="swipe-front" type="button" aria-pressed="false" hidden>Slide</button>
 <button id="lens-detail" type="button">Find a detail</button></div>
 <small id="aligned-fronts" role="status"></small>
 <small id="lens-difference" role="status"></small>
 <label>Magnify both <input type="range" id="lens-zoom" min="1" max="4" step="0.25" value="1"></label>
 <small>Tap either photo to center both on the same detail.</small>
 <h3>Inspect this copy</h3>
 <p>Use a documented example from the same release. A close visual match alone cannot prove authenticity.</p>
 <label><input id="lens-known" type="checkbox"> Reference has a verified origin</label>
 <div class="fd-compare" id="lens-backs"><div>Pin back</div><div>Reference back</div></div>
 <div id="capture-2" role="status" hidden></div>
 <div class="fd-line">${lensPicker('lens-back','Add back')}${lensPicker('lens-refback','Add back reference')}</div>
 <div class="fd-line fd-inspect"><button type="button" id="align-backs" aria-pressed="false" hidden>Line up backs</button>
 <button type="button" id="swipe-back" aria-pressed="false" hidden>Slide backs</button></div>
 <small id="aligned-backs" role="status"></small>
 <details id="edge-tools" class="fd-origin"><summary>Compare edges</summary>
 <p>Photograph the same side at a low angle. Keep the edge in focus and match the orientation.</p>
 <div class="fd-compare" id="lens-edges"><div>Pin edge</div><div>Reference edge</div></div>
 <div id="capture-4" role="status" hidden></div>
 <div class="fd-line">${lensPicker('lens-edge','Add edge')}${lensPicker('lens-refedge','Add edge reference')}</div><button type="button" id="swipe-edge" class="fd-alt" aria-pressed="false" hidden>Slide edges</button></details>
 <div id="lens-checks"></div><div id="lens-result" class="fd-saved" role="status"></div>
 <details id="keep-review" class="fd-origin"><summary>Keep inspection</summary>
 <p>A private record on this device. It won’t count as a find. Nothing is sent or used to train a model.</p>
 <label>Title<input type="text" id="review-title" maxlength="160" autocomplete="off" placeholder="Pin name or description"></label>
 <label>Reference source<input type="text" id="review-source" maxlength="300" autocomplete="off" placeholder="Release, shop or receipt"></label>
 <label>Observations<textarea id="review-notes" maxlength="1200" rows="3" placeholder="What stood out?"></textarea></label>
 <label><input type="checkbox" id="review-photos"> Include photos in this inspection</label>
 <div id="proof-sheet" hidden></div>
 <small>Keep only photos you can save. With photos, you can reopen the comparison. Use the separate inspection backup to move these records.</small>
 <button type="button" id="review-save" class="fd-main">Save inspection</button>
 <div id="review-saved" role="status"></div></details></div>
 <div id="lens-actions"></div></div>
 ${btn('index','Open pin index & release guides','fd-link')}`)
 const work=$('lens-work'),status=$('lens-note'),tools=$('lens-tools'),optionsBox=$('lens-options')
 const info=$('lens-result'),checks=$('lens-checks'),zoom=$('lens-zoom'),known=$('lens-known')
 const frames=Array.from(panel.querySelectorAll('.fd-compare>div'))
 const originals=Array(6).fill(null),slotJobs=Array(6).fill(0)
 const wipe=lensWipe(frames,originals)
 function refreshHints(){
  const warnings=qualityNotes(originals)
  const targets=['lens-front','lens-reference','lens-back','lens-refback','lens-edge','lens-refedge']
  for(let n=0;n<=4;n+=2){
   const panel=$('capture-'+n)
   const shown=warnings.filter(([i])=>i===n||i===n+1)
   panel.replaceChildren()
   panel.hidden=!shown.length
   for(const [i,warning] of shown){
    const row=document.createElement('div')
    row.className='fd-capture-tip'
    row.innerHTML=`<span><b>${viewLabels[i]}</b> · ${captureMessages[warning]}</span><button type="button" class="fd-link" aria-label="Replace ${viewLabels[i].toLowerCase()} photo">Replace</button>`
    row.querySelector('button').onclick=()=>$(targets[i]).click()
    panel.append(row)
   }
  }
 }

 const recall=$('inspect-search'),recallResults=$('inspect-options'),recallNote=$('inspect-status')
 let searchJob=0,checking=false
 function clearRecall(){
  searchJob++
  checking=false
  recallResults.replaceChildren()
  recallNote.textContent=''
  recall.textContent='Look through saved references'
 }
 function offerRecall(){
  const job=++searchJob
  recall.hidden=true
  if(!originals[0]||reference||resume)return
  journalList().then(entries=>{
   if(job===searchJob&&work.isConnected&&entries.some(e=>e.withPhotos))recall.hidden=false
  }).catch(()=>{})
 }
 recall.onclick=async()=>{
  if(checking||recallResults.childNodes.length){clearRecall();return}
  const job=++searchJob
  const front=originals[0]
  if(!front)return
  const valid=()=>work.isConnected&&panel.open&&searchJob===job&&front===originals[0]
  checking=true
  recall.textContent='Stop search'
  recallNote.textContent='Checking reference fronts on this device…'
  try{
   const query=pinFeatures(front)
   if(query.flat){recallNote.textContent='Try a clearer front photo.';return}
   const found=await searchInspectionPhotos(query,valid,(i,total)=>{
    if(valid())recallNote.textContent='Checking saved references · '+i+' / '+total
   })
   if(!valid()||!found)return
   const {results,usable}=found
   if(!results.length){recallNote.textContent='No usable reference fronts saved.';return}
   recall.textContent='Hide saved references'
   recallNote.textContent=(nearPin(results)?'Similar reference fronts.':'No clear match. Closest reference fronts shown.')+
    ' Checked '+usable+'. A new reference clears observations and notes. Your own photos stay.'
   for(const match of results){
    const button=document.createElement('button')
    button.type='button'
    button.className='fd-pick-row'
    button.setAttribute('aria-pressed','false')
    button.innerHTML=`<img src="${match.thumb}" alt=""><span><strong>${esc(match.title)}</strong><small>${match.views} reference ${match.views===1?'view':'views'} · ${esc(new Date(match.stamp).toLocaleDateString())}</small></span>`
    button.onclick=async()=>{
     if(!valid()||loading||recording)return
     const revision=++seq
     button.disabled=true
     const current=()=>revision===seq&&valid()&&button.isConnected
     try{
      const item=await journalGet(match.id)
      if(!current())return
      if(!item?.images?.[1]||item.entry.created!==match.stamp){
       clearRecall()
       recallNote.textContent='That inspection has changed. Search again for current references.'
       return
      }
      const parts=await Promise.all([1,3,5].map(i=>item.images[i]?photoCanvas(item.images[i]):null))
      if(!current())return
      const back=originals[2],edge=originals[4]
      closeSearch()
      compare(parts[0],pins.get(item.entry.design))
      if(back)fill(2,back)
      if(parts[1])fill(3,parts[1])
      if(edge)fill(4,edge)
      if(parts[2])fill(5,parts[2])
      $('align-backs').hidden=!(back&&parts[1])
      $('edge-tools').open=!!(edge||parts[2])
      title.value=item.entry.title
      source.value=item.entry.source
      $('lens-selection').textContent=item.entry.title
      $('lens-none').hidden=false
      for(const el of panel.querySelectorAll('#inspect-options button,#lens-options button'))el.setAttribute('aria-pressed',String(el===button))
      status.textContent='Saved reference on the right. Recheck its origin before comparing.'
      verdict();zoom.oninput()
      $('lens-selection').scrollIntoView({block:'start'})
      fx()
     }catch{if(current())recallNote.textContent='Couldn’t open this inspection. Your saved record is unchanged.'}
     finally{button.disabled=false}
    }
    recallResults.append(button)
   }
  }catch{if(valid())recallNote.textContent='Couldn’t check saved references. Try again or choose your own.'}
  finally{
   if(valid()){
    checking=false
    if(!recallResults.childNodes.length)recall.textContent='Look through saved references'
   }
  }
 }
 const title=$('review-title'),source=$('review-source'),notes=$('review-notes'),retain=$('review-photos')
 const saveReview=$('review-save'),result=$('review-saved')
 let design='',recording=false,loading=0
 function reviewChanged(){
  if(!result.childNodes.length)return
  result.replaceChildren()
  saveReview.disabled=recording||loading
 }
 const proof=inspectionProof(originals,retain,reviewChanged)
 for(const el of [title,source,notes,retain,known,checks])el.addEventListener('input',reviewChanged)
 saveReview.onclick=async()=>{
  if(!originals[0]||!originals[1]||recording||loading)return
  if(!title.value.trim()){result.textContent='Give this inspection a title.';title.focus();return}
  const entry={id:crypto.randomUUID(),created:Date.now(),title:title.value.trim(),notes:notes.value.trim(),source:source.value.trim(),
   design,known:known.checked,checks:Array.from(checks.querySelectorAll('select'),x=>x.value),withPhotos:retain.checked}
  recording=saveReview.disabled=true;frameReady()
  const revision=seq
  try{
   const images=entry.withPhotos?originals.map((c,i)=>proof.kept(i)?boardPhoto(c,960).toDataURL('image/jpeg',.88):null):null
   await journalAdd([{entry,images}])
   if(!result.isConnected||revision!==seq)return
   fx(true,'copy')
   result.innerHTML=`<p>Saved on this device${images?' with photos':' without photos'}. Counts unchanged.</p>${btn('inspection:'+entry.id,'View inspection ›','fd-link')}`
  }catch{result.textContent=journalErr;saveReview.disabled=false}
  finally{recording=false;frameReady()}
 }
 const manual=$('lens-search'),field=$('lens-term'),matches=$('lens-choices')
 const closeSearch=()=>{
  manual.open=false
  field.value=''
  matches.replaceChildren()
 }
 const search=()=>{
  const words=pinTokens(field.value).split(' ').filter(Boolean)
  if(!words.length){matches.replaceChildren();return}
  const found=pinNameResults(words)
  matches.innerHTML=found.length?`<small>${found.length>12?'Showing 12 of '+found.length+'. Try a year or set name to narrow it down.':'Choose the design that you recognize.'}</small>`:'<p>No design found. Try fewer words or save a new pin below.</p>'
  for(const {p} of found.slice(0,12)){
   const button=document.createElement('button')
   button.type='button';button.className='fd-pick-row'
   button.innerHTML=token(p)+'<span>'+esc(p.name)+'<small>'+esc(p.set)+' · '+esc(p.year)+(p.photo?' · Photo saved':'')+'</small></span>›'
   button.onclick=()=>{
    matches.innerHTML=`<div class="fd-line fd-assign">${token(p)}<span><strong>${esc(p.name)}</strong><small>${esc(p.set)} · ${esc(p.year)}</small></span></div>
    <p>${p.photo?'Keep the current photo and add a sighting.':'Use your photo as the reference on this device.'}</p>
    <button type="button" id="lens-attach" class="fd-main">${p.photo?'Collect one more':'Save photo & collect'}</button>
    ${p.photo?'':'<button type="button" id="lens-photo-only" class="fd-alt">Save photo only</button>'}
    <button type="button" id="lens-back-list" class="fd-link">‹ Other designs</button>`
    $('lens-back-list').onclick=search
    const commit=async add=>{
     if(pending||!originals[0])return
     const extra=p.photo?{}:{photo:boardPhoto(originals[0],460).toDataURL('image/jpeg',.84)}
     seq++
     year=query=collection='';tab='all';editMode=false;pageSize=60;setName=p.set
     if(add){await countPin(p,1,extra);return}
     if(!await savePin({...p,...extra},false,p))return
     if(!matches.isConnected||!panel.open)return
     undoPin=null;fx();pinShelf()
     $('pin-grid').insertAdjacentHTML('beforebegin','<div id="reference-saved" class="fd-saved" role="status">Photo saved · Count unchanged</div>')
    }
    $('lens-attach').onclick=()=>commit(true)
    if(!p.photo)$('lens-photo-only').onclick=()=>commit(false)
    matches.scrollIntoView({block:'nearest'})
   }
   matches.append(button)
  }
 }
 field.oninput=search
 manual.ontoggle=()=>{if(manual.open&&manual.isConnected)field.focus({preventScroll:true})}
 const labels=reviewLabels
 $('lens-save').onclick=()=>{
  const image=originals[0]
  if(!image)return
  reviewBoard([{photo:boardPhoto(image,320).toDataURL('image/jpeg',.87)}],true)
 }
 $('lens-detail').onclick=()=>{
  wipe.close()
  const [a,b]=frames.slice(0,2).map(frame=>pinFeatures(frame.firstElementChild,true))
  const hint=$('lens-difference')
  if(a.flat||b.flat){hint.textContent='Too little detail. Check focus and light on both photos.';return}
  // Compare patches, allowing a one-cell alignment shift in the reference.
  // Locate an area for human inspection without inferring authenticity.
  let best=0,at=[7,7],total=0
  for(let y=2;y<12;y++)for(let x=2;x<12;x++){
   let min=Infinity
   for(let offsetY=-1;offsetY<=1;offsetY++)for(let offsetX=-1;offsetX<=1;offsetX++){
    let diff=0
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
     const i=((y+j)*14+x+k)*4,ref=i+(offsetY*14+offsetX)*4
     for(let ch=0;ch<3;ch++)diff+=Math.abs(a.data[i+ch]-b.data[ref+ch])
    }
    min=Math.min(min,diff/27)
   }
   total+=min
   if(min>best){best=min;at=[x,y]}
  }
  if(best<24){hint.textContent='No strong color difference stood out. Check fine details and the reverse.';return}
  if(total/100>55){hint.textContent='The photos differ widely. Check the design, angle and lighting before comparing details.';return}
  const pos=at.map(v=>(v+.5)/14*100+'%').join(' ')
  for(const frame of frames.slice(0,2))frame.firstElementChild.style.transformOrigin=pos
  zoom.value='2.5';zoom.oninput()
  hint.textContent='Zoomed to a color difference. Angle, wear and glare can change the result.'
 }
 const fill=(n,c,preview=false)=>{
  if(!preview){originals[n]=c;refreshHints();proof.paint()}
  c.setAttribute('aria-label',viewLabels[n])
  frames[n].replaceChildren(c)
  wipe.sync()
  frames[n].onclick=e=>{
   const r=frames[n].getBoundingClientRect()
   const x=100*(e.clientX-r.left)/r.width,y=100*(e.clientY-r.top)/r.height
   for(const frame of frames)if(frame.firstElementChild)frame.firstElementChild.style.transformOrigin=x+'% '+y+'%'
   if(+zoom.value===1)zoom.value='2'
   zoom.oninput()
  }
 }
 function resetAlignment(n,restore=true){
  const side=n?'backs':'fronts',button=$('align-'+side)
  button.textContent='Line up '+side
  button.setAttribute('aria-pressed','false')
  $('aligned-'+side).textContent=''
  if(restore)for(const i of [n,n+1])if(originals[i])fill(i,originals[i],true)
 }
 for(const [n,side] of [[0,'fronts'],[2,'backs']]){
  const button=$('align-'+side)
  button.onclick=()=>{
   const info=$('aligned-'+side)
   zoom.value='1'
   if(button.getAttribute('aria-pressed')==='true'){
    resetAlignment(n)
   }else{
    if(!originals[n]||!originals[n+1])return
    const pair=alignedPinPair(originals[n],originals[n+1])
    if(!pair){info.textContent='Too little detail to line these up. Try a clearer photo.';zoom.oninput();return}
    pair.canvases.forEach((c,i)=>fill(n+i,c,true))
    button.setAttribute('aria-pressed','true')
    button.textContent='Show originals'
    info.textContent='Approximate alignment'+(pair.angle?' · Reference turned '+Math.abs(pair.angle)+'°':'')+'. Check that the same features line up.'
   }
   $('lens-difference').textContent=''
   zoom.oninput();fx()
  }
 }
 $('lens-none').onclick=()=>{
  seq++
  startPin=reference=null
  clearRecall()
  $('lens-reuse')?.remove()
  compare(null,null)
  optionsBox.replaceChildren()
  $('lens-none').hidden=true
  status.textContent='Find it by name, save a new pin or compare with your own reference.'
 }
 function verdict(){
  const rows=Array.from(checks.querySelectorAll('select')).map(x=>x.value)
  const diff=labels.filter((v,i)=>rows[i]==='different')
  const missing=labels.filter((v,i)=>rows[i]!=='same')
  info.textContent=diff.length?'Review differences in '+diff.join(', ')+'. Check the release, wear and possible variants.':!known.checked?'Insufficient evidence. Confirm the reference origin first.':!frames[2].firstElementChild||!frames[3].firstElementChild?'Insufficient evidence. Add both reverse photos to inspect the marks.':missing.length?'Still to check · '+missing.join(', '):!originals[4]||!originals[5]?'Your notes agree. Add both edge photos to compare the finish. Origin remains unverified.':'Your observations agree on all four details. Origin remains unverified.'
 }
 zoom.oninput=()=>{for(const frame of frames)if(frame.firstElementChild)frame.firstElementChild.style.transform='scale('+zoom.value+')'}
 known.onchange=checks.onchange=verdict
 function resetReview(){
  known.checked=false;zoom.value='1'
  originals.fill(null,2)
  wipe.sync();refreshHints()
  $('edge-tools').open=false
  $('keep-review').open=false;retain.checked=false;proof.reset();source.value=notes.value='';result.replaceChildren()
  saveReview.disabled=recording||loading
  resetAlignment(2,false);$('align-backs').hidden=true
  $('lens-difference').textContent=''
  for(const i of [2,3,4,5]){frames[i].textContent=viewLabels[i];frames[i].onclick=null}
  checks.innerHTML=labels.map((name,i)=>`<label class="fd-question">${name}<select data-evidence="${i}"><option value="">Not checked</option><option value="same">Matches</option><option value="different">Differs</option></select></label>`).join('')
  verdict()
 }
 function compare(c,p){
  title.value=p?.name||'';design=p?.id||''
  $('lens-selection').textContent=p?p.name:c?'Your reference':'Choose a reference'
  resetAlignment(0,false)
  if(originals[0])fill(0,originals[0],true)
  if(c)fill(1,c);else{originals[1]=null;frames[1].textContent='Reference'}
  resetReview();zoom.oninput();tools.hidden=!c
  const actions=$('lens-actions')
  actions.innerHTML=p?`${pinProvenance(p)}<button class="fd-main" id="lens-tap">Collect ${esc(p.name)}</button>`:''
  if(p)$('lens-tap').onclick=()=>{
   year=query=collection='';tab='all';editMode=false;pageSize=60;setName=p.set
   countPin(p,1)
  }
 }
 async function match(canvas,job){
  closeSearch()
  $('lens-bulk').hidden=true
  work.hidden=false;fill(0,canvas)
  compare(null,null);optionsBox.replaceChildren();$('lens-none').hidden=true
  const f=pinFeatures(canvas)
  clearRecall()
  recall.hidden=true
  if(!f.flat)offerRecall()
  manual.hidden=f.flat
  $('lens-save').disabled=f.flat
  if(f.flat){status.textContent='Too little detail to match. Try a clearer photo.';return}
  if(reference){
   const {images,entry}=reference
   const parts=await Promise.all([1,3,5].map(i=>images[i]?photoCanvas(images[i]):null))
   if(job!==seq||!work.isConnected||!panel.open)return
   compare(parts[0],pins.get(entry.design))
   if(parts[1])fill(3,parts[1])
   if(parts[2]){$('edge-tools').open=true;fill(5,parts[2])}
   source.value=entry.source;title.value=entry.title
   $('lens-selection').textContent=entry.title
   $('lens-none').hidden=false
   status.textContent='Your new pin is on the left. Saved reference on the right.'
   $('lens-selection').scrollIntoView({block:'start'})
   return
  }
  if(!refs.length){status.textContent='No gallery photos yet. Find a design by name or choose a reference.';return}
  status.textContent='Looking through your gallery…'
  const best=(await photoRanks([f],refs,()=>job===seq&&work.isConnected&&panel.open,n=>{status.textContent='Looking through your gallery… '+n+' / '+refs.length}))?.[0]
  if(!best)return
  if(!best.length){status.textContent='No usable gallery photos yet.';return}
  $('lens-none').hidden=false
  status.textContent=nearPin(best)?'Similar photos from your gallery. Tap to compare.':'No clear match. Check these possibilities or choose your own reference.'
  optionsBox.innerHTML=best.map(({p})=>`<button class="fd-match">${token(p)}<span>${esc(p.name)}</span></button>`).join('')
  const buttons=[...optionsBox.querySelectorAll('button')]
  for(const [i,b] of buttons.entries())b.onclick=async()=>{
   const id=++seq,p=best[i].p
   try{
    const c=await photoCanvas(p.photo)
    if(id!==seq||!work.isConnected)return
    for(const el of [...buttons,...recallResults.querySelectorAll('button')])el.setAttribute('aria-pressed',String(el===b))
    closeSearch();compare(c,p);fx()
   }catch{status.textContent='This reference could not be opened.'}
  }
  if(startPin?.photo&&job===seq){const c=await photoCanvas(startPin.photo);if(job===seq&&work.isConnected)compare(c,startPin)}
 }
 const frameButton=$('frame-open')
 function frameReady(){
  frameButton.disabled=!!(loading||recording)
  saveReview.disabled=!!loading||recording||!!result.querySelector('button')
 }
 const framePhoto=framePicker(()=>!!originals[1],()=>loading||recording,async canvas=>{
  const job=++seq
  loading++;frameReady()
  try{
   if(!originals[1]){
    await match(canvas,job)
   }else{
    // Keep the pair, notes, back and edge evidence. Only the evaluated
    // front changed. Alignment, differences and search rankings are stale.
    wipe.close();reviewChanged();clearRecall();closeSearch()
    const flat=pinFeatures(canvas).flat
    manual.hidden=flat;$('lens-save').disabled=flat
    recall.hidden=true
    optionsBox.replaceChildren()
    resetAlignment(0)
    fill(0,canvas)
    if(!flat)offerRecall()
    $('lens-difference').textContent=''
    zoom.value='1';zoom.oninput()
    for(const box of checks.querySelectorAll('select'))if(+box.dataset.evidence<2)box.value=''
    verdict()
    if(!resume)$('lens-none').hidden=false
    status.textContent='Front updated. Check the front details again.'
    $('lens-selection').scrollIntoView({block:'start'})
   }
   if(job===seq&&work.isConnected)fx()
  }catch{if(job===seq&&work.isConnected)status.textContent='Couldn’t compare this area. Try a different crop.'}
  finally{loading--;frameReady()}
 })
 for(const [i,id] of ['lens-front','lens-reference','lens-back','lens-refback','lens-edge','lens-refedge'].entries()){
  $(id).onchange=async e=>{
   const file=e.target.files[0]
   if(!file)return
   e.target.value=''
   const job=i<2?++seq:seq,token=++slotJobs[i]
   loading++;frameReady()
   try{
    const c=await pinImage(file,i===0?2200:1050)
    if(job!==seq||token!==slotJobs[i]||!work.isConnected||!panel.open)return
    if(i===0){
     const current=boardPhoto(c,1050)
     framePhoto(c,current)
     await match(current,job)
    }
    else if(i===1){
     reference=null;$('lens-reuse')?.remove()
     panel.querySelectorAll('#lens-options button,#inspect-options button').forEach(b=>b.setAttribute('aria-pressed','false'))
     compare(c,null)
    }else{
     reviewChanged()
     if(i<4)resetAlignment(2)
     fill(i,c);zoom.oninput()
     $('align-backs').hidden=!(originals[2]&&originals[3])
     for(const box of checks.querySelectorAll('select'))if(+box.dataset.evidence>=(i<4?2:3))box.value=''
     verdict()
    }
   }catch{if(job===seq&&token===slotJobs[i])status.textContent='Couldn’t read that photo. Try a smaller JPEG or PNG.'}
   finally{loading--;frameReady()}
  }
 }
 if(resume){
  const {images,entry}=resume
  const job=++seq
  loading++;status.textContent='Opening private comparison…'
  Promise.all(images.map(image=>image?photoCanvas(image):null)).then(photos=>{
   if(seq!==job||!work.isConnected||!panel.open)return
   work.hidden=false
   fill(0,photos[0])
   compare(photos[1],pins.get(entry.design))
   for(let i=2;i<6;i++)if(photos[i])fill(i,photos[i])
   $('align-backs').hidden=!(photos[2]&&photos[3])
   $('edge-tools').open=!!(photos[4]||photos[5])
   known.checked=entry.known
   checks.querySelectorAll('select').forEach((box,i)=>box.value=entry.checks[i])
   title.value=entry.title;notes.value=entry.notes;source.value=entry.source
   $('keep-review').open=true
   status.textContent='Reopened from '+reviewDate(entry)+'. Saving makes a new inspection. Choose again to keep photos.'
   verdict();zoom.oninput()
   $('lens-selection').scrollIntoView({block:'start'})
  }).catch(()=>{if(seq===job)status.textContent='Couldn’t open every saved view. The inspection is unchanged.'})
  .finally(()=>{loading--;saveReview.disabled=!!loading||recording})
 }
}

// Preview artwork is drawn here so these small samples work offline too.
function previewArt(key){
 const sparkle=(x,y,r=1,color='#fff')=>`<path transform="translate(${x} ${y}) scale(${r})" fill="${color}" stroke="none" d="M0-11Q1-1 9 0Q1 1 0 11Q-1 1-9 0Q-1-1 0-11Z"/>`
 const star=`<path fill="#ffda74" stroke="#fff6d5" stroke-width="2" d="M0-13 4-5 13-4 6 2 8 11 0 7-8 11-6 2-13-4-4-5Z"/>`
 const design={
  bag:`<g transform="rotate(-8 60 58)">
   <path fill="#6a3ab1" d="M30 49Q30 19 56 20Q83 19 88 49L94 86Q87 99 37 95L25 84Z"/>
   <path fill="#fd6994" d="M31 50Q31 19 60 19Q89 19 89 51V85Q86 95 60 95T31 85Z"/>
   <path fill="none" stroke="#fff5dc" d="M48 20V15Q49 8 59 8T71 15V20M38 54Q35 26 60 26Q84 26 82 53"/>
   <rect x="36" y="59" width="49" height="29" rx="10" fill="#a488ff"/>
   <path d="M38 69H83M76 69V75" stroke="#fff"/>
   <g transform="translate(60 45) scale(.83)">${star}</g></g>`,
  shirt:`<path fill="#249d99" d="M19 38 9 67 28 73 32 61 31 95Q59 103 89 95L88 61 92 73 111 67 101 38 75 24H45Z"/>
   <path fill="#56e2bf" d="M22 31 9 58 29 66 33 53 32 88Q59 96 88 88L87 53 91 66 111 58 98 31 75 18Q60 31 45 18Z"/>
   <path fill="#f9f5db" d="M43 20Q60 49 77 20L73 17Q60 24 47 17ZM32 77H88V84H32Z"/>
   <path fill="#fc715b" d="M32 71H88V78H32Z"/>
   <g transform="translate(61 53)">${star}</g>`,
  mug:`<g transform="rotate(9 60 60)">
   <path d="M86 40C123 32 116 82 83 77" fill="none" stroke-width="12"/>
   <path d="M86 40C123 32 116 82 83 77" fill="none" stroke="#79e5ff" stroke-width="7"/>
   <path fill="#4666db" d="M20 31 26 84Q58 103 87 84L92 31Z"/>
   <path d="M27 44 32 78" stroke="#83bcff" stroke-width="5"/>
   <ellipse cx="56" cy="31" rx="36" ry="10" fill="#acdeff"/>
   <ellipse cx="56" cy="31" rx="28" ry="6" fill="#23418e" stroke="white" stroke-width="1.5"/>
   <path fill="#ffdf85" stroke="none" d="M59 47A17 17 0 1 0 73 70A18 18 0 0 1 59 47"/>
   ${sparkle(67,55,.8)}${sparkle(43,78,.5)}</g>`,
  bucket:`<path d="M32 45C12 7 96-6 95 45" stroke-width="5" fill="none"/>
   <path d="M25 47C9 38 17 20 32 26 29 15 47 12 54 20 63 7 82 15 80 26 100 16 105 44 90 47Z" fill="#fff2cb"/>
   <path fill="none" stroke="#eca650" d="M37 33Q36 27 43 29M57 27Q64 23 67 29M76 36Q82 31 85 37"/>
   <path fill="#ff5e61" d="M22 40H98L87 91Q58 102 33 91Z"/>
   <path fill="#fffcdf" stroke="none" d="M35 42H46L50 94 41 92ZM75 42H86L78 92 69 94Z"/>
   <rect x="19" y="39" width="82" height="9" rx="4" fill="#ffd173"/>
   <g transform="translate(60 69) rotate(8)">${star}</g>`,
  ears:`<g transform="rotate(-9 60 58)">
   <circle cx="30" cy="38" r="23" fill="#2b468e"/><circle cx="90" cy="38" r="23" fill="#2b468e"/>
   <path d="M32 93C9 29 109 25 88 93" fill="none" stroke-width="10"/>
   <path d="M32 91C10 28 109 25 88 91" fill="none" stroke="#9185ff" stroke-width="5"/>
   <path fill="#ff667e" d="M60 39Q26 8 32 45Q28 72 60 50Q94 72 88 44Q94 10 60 39Z"/>
   <rect x="52" y="34" width="16" height="20" rx="6" fill="#ffb49b"/>
   ${sparkle(18,32,.58)}${sparkle(93,27,.68)}${sparkle(100,42,.45)}</g>`,
  plush:`<path d="M38 50C-1 12 31-8 49 38L68 37C83-9 111 7 83 49Z" fill="#fff1df"/>
   <path d="M26 17 39 37M85 16 77 33" stroke="#ff9a9f" stroke-width="6"/>
   <ellipse cx="60" cy="74" rx="26" ry="24" fill="#ffc9aa"/>
   <ellipse cx="60" cy="48" rx="32" ry="25" fill="#fff1df"/>
   <ellipse cx="36" cy="88" rx="14" ry="12" fill="#fff1df"/><ellipse cx="84" cy="88" rx="14" ry="12" fill="#fff1df"/>
   <path d="M47 45V48M73 45V48" stroke-width="5"/>
   <path d="M53 57Q60 64 67 57" fill="none"/><path d="M57 51H63L60 54Z" fill="#253460"/>
   <path d="M33 53H40M80 53H87" stroke="#ffacaa" stroke-width="5"/>`,
  creator:`<g transform="rotate(10 60 54)"><rect x="29" y="16" width="63" height="79" rx="13" fill="#7b43b3"/>
   <rect x="23" y="11" width="63" height="79" rx="13" fill="#fff6ec"/>
   <rect x="30" y="18" width="49" height="47" rx="9" fill="#fc7285"/>
   <path d="M47 30 66 42 47 54Z" fill="white"/><path d="M35 76H64" stroke-width="5" stroke="#5678ed"/>
   <g transform="translate(85 75) rotate(6) scale(1.4)">${star}</g></g>`
 }
 return `<svg viewBox="0 0 120 110" class="fd-sample-art" aria-hidden="true" focusable="false">
 <ellipse cx="60" cy="97" rx="36" ry="6" fill="#223772" opacity=".13"/>
 <g stroke="#1a305e" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">${design[key]}</g>
 ${sparkle(16,80,.74,'#fff')}${sparkle(103,16,.9,'#fff')}</svg>`
}
const sampleHero=(key,title)=>`<div class="fd-preview-hero">
 <div><small>COMING SOON</small><h2>${title}</h2></div>${previewArt(key)}</div>`
function merchPreview(){
 const samples=[
  ['ears','Ear bands','Ears','#bbdfff'],['bag','Mini bags','Bags','#ffe4eb'],['plush','Plush toys','Plush','#c6f2eb'],
  ['shirt','Park apparel','Apparel','#d8defd'],['bucket','Popcorn buckets','Buckets','#ffe5d0'],['mug','Cups & mugs','Drinkware','#dce9ff']
 ]
 show('merch',`${sampleHero('bag','A shelf for your park finds')}
 <div class="fd-sample-top"><b>Try a collection</b><strong id="shelf-score" role="status">0 of 6</strong></div>
 <p class="fd-preview-words">Tap a sample to add it to your shelf. Tap again to take it off.</p>
 <div class="fd-samples">${samples.map(([key,name,label,color])=>
  `<button type="button" aria-label="${name}" aria-pressed="false" style="--sample:${color}">
    ${previewArt(key)}<span>${label}</span><i aria-hidden="true">✓</i></button>`).join('')}</div>
 <small class="fd-preview-hint">Preview only. Your sample shelf resets when you leave.</small>
 <button class="fd-preview-jump" data-f="pins">${icon('pins')}<span>Collecting pins?<small>Open your real pin case</small></span><b>›</b></button>`)
 const all=Array.from(panel.querySelectorAll('.fd-samples button'))
 for(const b of all)b.onclick=()=>{
  const add=b.getAttribute('aria-pressed')!=='true'
  b.setAttribute('aria-pressed',String(add))
  const n=all.filter(it=>it.getAttribute('aria-pressed')==='true').length
  $('shelf-score').textContent=n===all.length?'✦ Shelf complete!':n+' of '+all.length
  fx(add,n===all.length?'full':add?'find':'')
 }
}
const sampleCreators=[
 ['FN','Disney Trip Field Notes','Pin collecting','How I compare two pins','I start with the release year, then check the edges and back against a copy with a known history.','#234ebe'],
 ['Jo','Jo’s Snack Stops','Food','My festival snack draft','Each person picks one must-try snack. We put the booths in walking order and leave room for a surprise.','#b53559'],
 ['Lu','Loop with Lu','Running','A loop before breakfast','I sketch a short loop from the resort first. If we have time for another lap, we’re already close to our room.','#077968'],
 ['✦','Your creator card','Start with one tip','What would you tell a first-timer?','Pick one thing you know well. A favorite quiet corner, a great view or a small trick for a rainy day is enough to get started.','#763eb5']
]
function creatorsPreview(){
 const following=new Set()
 show('creators',`${sampleHero('creator','Find your park people')}
 <p class="fd-preview-words">Anyone can share a tip. Popular guides can put new voices in the spotlight.</p>
 <div class="fd-sample-picks" role="group" aria-label="Sample creator cards">
  ${sampleCreators.map(([face,name,,,,color],i)=>`<button type="button" aria-label="${name}" aria-pressed="false" style="--ink:${color}">
   <span>${face}</span>${['Field Notes','Jo','Lu','You'][i]}</button>`).join('')}
 </div>
 <div id="creator-card" aria-live="polite"></div>
 <small class="fd-preview-hint">Sample profiles only. Follows reset when you leave. Nothing is posted.</small>`)
 const picks=Array.from(panel.querySelectorAll('.fd-sample-picks button'))
 function draw(i){
  const [,name,topic,title,tip,color]=sampleCreators[i]
  for(const [j,b] of picks.entries())b.setAttribute('aria-pressed',String(j===i))
  $('creator-card').innerHTML=`<article style="--ink:${color}">
   <small>${['✦ Spotlight','Discover','Discover','Open to everyone'][i]} · ${topic}</small>
   <h2>${name}</h2><b>${title}</b><p>${tip}</p>
   ${i===3?'<strong>Preview only · No profile created</strong>':'<button id="creator-follow" class="fd-main" type="button"></button>'}
  </article>`
  const follow=$('creator-follow')
  if(follow){
   const sync=()=>{
    follow.setAttribute('aria-pressed',String(following.has(i)))
    follow.textContent=following.has(i)?'✓ Following in preview':'+ Try following'
   }
   sync()
   follow.onclick=()=>{
    if(following.has(i))following.delete(i)
    else following.add(i)
    sync();fx(following.has(i),following.has(i)?'find':'')
   }
  }
 }
 for(const [i,b] of picks.entries())b.onclick=()=>{draw(i);fx(true,'copy')}
 draw(0)
}
// Stable mnemonic keys keep returning magnet designs together across trips.
const magnets=`26-dapper|Dapper Mickey|Renewal|★
26-kermit|Kermit|Summer|♫
26-toys|Woody & Buzz|Passholder Days|✧
26-zoo|Nick & Judy|Animal Kingdom|♥
25-crush|Crush|Animal Kingdom|≈
25-mal|Maleficent|Passholder Days|♛
25-ray|Ray|Festival of the Arts|✧
24-duo|Timon & Pumbaa|Animal Kingdom|☀
24-stitch|Stitch|Passholder Days|✿
24-hei|Hei Hei|Festival of the Arts|☀
23-oswald|Oswald|Disney100|100
23-fig|Figment|Summer|✧
23-dumbo|Dumbo|Festival of the Arts|★
22-minnie|Minnie|Mail delivery|♥
22-orange|Orange Bird|Disney Springs|☀
22-fifty|Mickey & Minnie|50th anniversary|50
20-tink|Tinker Bell|Welcome back|✧
20-spike|Donald & Spike|Flower & Garden|✿
20-art|Mickey|Festival of the Arts|♫
19-dale|Dale|Festival of the Holidays|❄
19-chip|Chip|Festival of the Holidays|❄
19-remy|Remy|Food & Wine|♨
19-chef|Chef Minnie|Food & Wine|♨
19-simba|Simba|Animal Kingdom|☀
19-daisy|Daisy|Flower & Garden|✿
19-pluto|Pluto|Flower & Garden|✿
19-fig|Figment|Festival of the Arts|♫
18-goofy|Goofy|Holidays|❄
18-chef|Chef Mickey|Food & Wine|♨
18-donald|Donald|Summer|☀
18-minnie|Minnie|Flower & Garden|✿
18-mickey|Mickey|Flower & Garden|✿
17-mickey|Mickey|Holidays|❄`.split('\n').map(row=>row.split('|'))
const magRead=()=>get('magnets',{})
const validMag=r=>r&&Number.isSafeInteger(r.count)&&r.count>0&&r.count<=999999&&typeof r.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(r.day)&&Number.isFinite(Date.parse(r.day))
let magTab=2,magYear='',magUndo=null,magChoice=''
function magnetShelf(keep=false){
 const book=magRead(),today=ParkTrips.today()
 const group=magnets.filter(([k])=>k.startsWith(magYear))
 const have=group.filter(([k])=>validMag(book[k])).length
 const palette=['#0e806d','#086ab6','#7138bc','#ba306d','#c64931','#324ec0']
 const choice=magnets.find(([k])=>k===magChoice)
 const grid=group.filter(([k])=>magTab===2||Number(!!validMag(book[k]))===magTab)
 show('magnets',`<div class="mag-head"><small>WALT DISNEY WORLD</small><h2>Passholder magnets</h2>
 <div class="fd-line"><strong>${have} of ${group.length} collected</strong><select id="mag-year" aria-label="Magnet year">${options([['','All years'],...[...new Set(magnets.map(([k])=>k.slice(0,2)))].map(y=>[y,'20'+y])],magYear)}</select></div>
 <progress value="${have}" max="${group.length}"></progress></div>
 <div class="fd-tabs">${['To Collect','Collected','All'].map((s,i)=>btn('magTab:'+i,s,i===magTab?'on':'')).join('')}</div>
 <div class="mag-info" role="status">${choice?'<strong>'+esc(choice[1])+'</strong><div class="fd-line">'+btn('magPlus','＋ One more','fd-main')+btn('magMinus','− One','fd-alt')+btn('magCancel','Cancel','fd-link')+'</div>':magUndo?esc(magUndo.label)+' '+btn('magUndo','Undo','fd-link'):'Tap to collect · Saved across trips'}</div>
 <div class="mag-grid">${grid.map(([k,name,event,mark])=>{
  const r=validMag(book[k])?book[k]:null
  const age=r?Math.max(0,Math.round((Date.parse(today)-Date.parse(r.day))/86400000)):0
  const color=palette[magnets.findIndex(m=>m[0]===k)%palette.length]
  return `<button type="button" data-f="mag:${k}" class="${r?'has':''}" style="--ink:${color}">${r?'<em>✓ ×'+r.count+'</em><small>'+(age?age+'d':'Today')+'</small>':''}
  <span class="mag-disc" aria-hidden="true"><b>${mark}</b><i>AP · 20${k.slice(0,2)}</i></span>
  <strong>${esc(name)}</strong><small>20${k.slice(0,2)} · ${esc(event)}</small></button>`
 }).join('')}</div>
 ${grid.length?'':'<p>'+ (magTab?'Collect a magnet to see it here.':'All collected for this selection!')+'</p>'}
 <details class="fd-origin"><summary>Backup &amp; coverage</summary><p>Selected releases. Returning designs share a count. Symbols are illustrations. Back up separately from trips.</p>
 <button id="mag-copy" class="fd-alt">Save magnets</button><label class="fd-pick">Import magnets<input type="file" id="mag-file" accept=".json"></label>
 <small>Import keeps the higher count and latest date for each design.</small>
 <a target="_blank" rel="noreferrer" href="https://floridasunadventures.com/disney-passholder-magnets/">Release guide ↗</a></details>`,keep)
 $('mag-year').onchange=e=>{magYear=e.target.value;magChoice='';magnetShelf()}
 $('mag-copy').onclick=()=>collectorFile('collector-magnets.json',{format:'magnets-1',items:magRead()})
 $('mag-file').onchange=async e=>{
  try{
   const f=e.target.files[0]
   if(!f||f.size>100000)throw Error()
   const data=JSON.parse(await f.text()),next=magRead()
   if(data.format!=='magnets-1'||!data.items||typeof data.items!=='object'||Array.isArray(data.items))throw Error()
   for(const [key,r] of Object.entries(data.items)){
    if(!magnets.some(m=>m[0]===key)||!validMag(r))throw Error()
    next[key]={count:Math.max(r.count,next[key]?.count||0),day:next[key]?.day>r.day?next[key].day:r.day}
   }
   if(put('magnets',next)&&screen==='magnets'){magUndo=null;magChoice='';magnetShelf();fx()}
  }catch{alert('Choose an original Collector magnet backup.')}
 }
}
function collectorFile(name,data){
 const a=document.createElement('a')
 a.download=name;a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function magnetAction(op,id){
 if(op==='magnets'){magChoice='';magUndo=null;magnetShelf();return}
 if(op==='magTab'){magTab=Number(id);magChoice='';magnetShelf();return}
 if(op==='magCancel'){magChoice='';magnetShelf(true);return}
 const book=magRead(),k=op==='magUndo'?magUndo?.k:id||magChoice
 if(!k)return
 const old=book[k],name=magnets.find(r=>r[0]===k)[1]
 if(op==='mag'&&magTab===1){magChoice=k;magnetShelf(true);fx(true,'copy');panel.querySelector('.mag-info').scrollIntoView({block:'center'});return}
 if(op==='magUndo'){
  if(JSON.stringify(old)!==magUndo.after){alert('Collection changed. Check the current count.');magUndo=null;magnetShelf(true);return}
  if(magUndo.old)book[k]=magUndo.old;else delete book[k]
  if(put('magnets',book)){magUndo=null;fx(false);magnetShelf(true)}
  return
 }
 const up=op!=='magMinus',count=(old?.count||0)+(up?1:-1)
 if(count<0||count>999999)return
 if(count)book[k]={count,day:up?ParkTrips.today():old.day};else delete book[k]
 if(!put('magnets',book))return
 magChoice=''
 magUndo={k,old,after:JSON.stringify(book[k]),label:name+(count?' ×'+count:' removed')}
 fx(up,up?old?'copy':'find':'remove');magnetShelf(true)
 const disc=panel.querySelector('[data-f="mag:'+k+'"] .mag-disc')
 if(disc&&!matchMedia('(prefers-reduced-motion: reduce)').matches)disc.animate([{transform:'rotate(-18deg) scale(.72)'},{transform:'rotate(8deg) scale(1.13)'},{transform:'none'}],{duration:380})
}
window.addEventListener('storage',e=>{if(e.key==='field.magnets'&&screen==='magnets'&&panel.open){magChoice='';magUndo=null;magnetShelf(true)}})

const cupSets=[["Starbucks · Magic Kingdom 2025", [["Castle turrets", "2025", ""], ["Orange Bird", "2025", ""], ["Dumbo", "2025", ""], ["Space Mountain", "2025", ""], ["Monorail", "2025", ""], ["Small World", "2025", ""], ["Mansion bat post", "2025", ""], ["Big Thunder", "2025", ""]]], ["Starbucks · EPCOT 2025", [["Spaceship Earth", "2025", ""], ["Figment", "2025", ""], ["Showcase skyline", "2025", ""], ["Seas gull", "2025", ""], ["Mission SPACE rocket", "2025", ""], ["Test Track", "2025", ""], ["Remy", "2025", ""]]], ["Starbucks · Hollywood Studios 2025", [["Tower of Terror", "2025", ""], ["Mickey globe", "2025", ""], ["Coaster limo", "2025", ""], ["Gertie", "2025", ""], ["Falcon and saber", "2025", ""], ["Pizza Planet alien", "2025", ""], ["Lightning McQueen", "2025", ""], ["Liberty Piggy", "2025", ""]]], ["Starbucks · Animal Kingdom 2025", [["Tree of Life", "2025", ""], ["Everest", "2025", ""], ["Safari truck and giraffe", "2025", ""], ["Simba drawing", "2025", ""], ["Otter", "2025", ""], ["Meerkat and binoculars", "2025", ""], ["Carnotaurus", "2025", ""]]], ["Starbucks · Disneyland 2025", [["Sleeping Beauty Castle", "2025", ""], ["Small World", "2025", ""], ["José", "2025", ""], ["Tea cups", "2025", ""], ["Leota", "2025", ""], ["Matterhorn yeti", "2025", ""], ["Jungle Cruise", "2025", ""], ["Zurg target", "2025", ""]]], ["Starbucks · California Adventure 2025", [["Carthay Circle", "2025", ""], ["Pixar Pier", "2025", ""], ["Baymax gate", "2025", ""], ["Sebastian", "2025", ""], ["Cars Land", "2025", ""], ["Grizzly River", "2025", ""], ["Trolley", "2025", ""], ["Mike and Sulley", "2025", ""]]], ["Starbucks · Magic Kingdom 2026", [["Leota", "2026", ""], ["Jungle boat", "2026", ""], ["Tea cup", "2026", ""], ["Clock face", "2026", ""], ["Tiki bird", "2026", ""], ["TRON cycle", "2026", ""]]], ["Starbucks · EPCOT 2026", [["Five rings", "2026", ""], ["Soarin’", "2026", ""], ["Journey of Water", "2026", ""], ["The Seas", "2026", ""], ["Olaf", "2026", ""], ["World Showcase", "2026", ""]]], ["Starbucks · Animal Kingdom 2026", [["Elephants", "2026", ""], ["Safari gear", "2026", ""], ["Banshee and island", "2026", ""], ["Kevin", "2026", ""], ["Pride Lands", "2026", ""], ["Nemo", "2026", ""]]], ["Starbucks · Disneyland 2026", [["Dumbo", "2026", ""], ["Batuu night", "2026", ""], ["Space Mountain", "2026", ""], ["Small World", "2026", ""], ["Mansion gargoyle", "2026", ""], ["Mr. Toad", "2026", ""]]], ["Starbucks · California Adventure 2026", [["Soarin’", "2026", ""], ["Cozy Cone", "2026", ""], ["Raft", "2026", ""], ["Incredicoaster", "2026", ""], ["World of Color", "2026", ""], ["Waffle and churros", "2026", ""]]]]
function cupView(){
 show('pins',`${galleryBack()}<h2>Starbucks tumblers</h2>
 <p>76 mystery pins · Preview a set to add its designs to To Collect. Two 2025 checklists are partial.</p>
 ${cupSets.map(([set,items],i)=>btn('cup:'+i,esc(set.replace('Starbucks · ',''))+' · '+items.length+' ›','fd-alt')).join('')}
 <p>Based on release reporting from <a href="https://wdwnt.com/2025/04/walt-disney-world-and-disneyland-resort-starbucks-tumblers-with-mystery-pin-packs-available-online/" rel="noreferrer" target="_blank">WDW News Today</a>. No photos included.</p>`)
}
function photoOffer(node,designs){
 const photos=designs.filter(p=>p.photo)
 if(!photos.length)return
 node.insertAdjacentHTML('beforeend',`<details id="photo-offer" class="fd-origin"><summary>Offer photos for the catalog</summary><p>Choose your own photos. Check each for private details. Only the selected photos, names, sets, years and public design IDs go in this review file.</p>
 <div class="offer-grid">${photos.map((p,i)=>`<label>${token(p)}<input type="checkbox" value="${i}">${esc(p.name)}</label>`).join('')}</div>
 <label><input type="checkbox" id="offer-owner"> I took these photos and want them reviewed for public display.</label>
 <small>No upload, publication or training. Separate permission is required before use.</small>
 <button type="button" class="fd-alt" disabled>Save private offer</button></details>`)
 const wrap=$('photo-offer'),b=wrap.querySelector('button')
 const selected=()=>[...wrap.querySelectorAll('.offer-grid input:checked')].map(el=>photos[+el.value])
 wrap.onchange=()=>{b.disabled=!$('offer-owner').checked||!selected().length;b.textContent='Save private offer · '+selected().length}
 wrap.ontoggle=()=>{if(!wrap.open){wrap.querySelectorAll('input').forEach(el=>el.checked=false);wrap.onchange()}}
 b.onclick=()=>{
  if(!wrap.open||!$('offer-owner').checked||!selected().length)return
  const items=selected().map(p=>({name:p.name,set:p.set,year:p.year,design:openEntries.has(p.id)?p.id:null,photo:p.photo}))
  if(items.reduce((n,p)=>n+p.photo.length,0)>23000000)return alert('Select fewer photos per file.')
  collectorFile('private-photo-offer.json',{format:'photo-offer-1',code:crypto.randomUUID(),purpose:'display-review-only',training:false,items})
 }
}

function action(key){
 const [op,id]=key.split(':')
 switch(op){
  case 'menu':panel.close();place.click();break
  case 'exit':panel.close();break
  case 'merch':merchPreview();break
  case 'creators':creatorsPreview();break
  case 'magnets':case 'mag':case 'magTab':case 'magPlus':case 'magMinus':case 'magUndo':case 'magCancel':magnetAction(op,id);break
  case 'cups':cupView();break
  case 'cup':{const [set,items]=cupSets[+id];receiveBoard({format:'pin-list-1',set,items},false);break}
  case 'pins':openPins();break
  case 'settings':settings();break
  case 'default':case 'ry':customize(op==='ry',op==='default');break
  case 'apply':panel.close();follow();break
  case 'parking':parking();break
  case 'locate':locate('car');break
  case 'forget':put('car',null);updateDock();parking();break
  case 'pinTab':tab=id;pageSize=60;pinGrid();break
  case 'more':pageSize+=60;pinGrid();break
  case 'index':indexView();break
  case 'extend':case 'appearance':case 'variant':contributeView(id,op);break
  case 'contribute':contributeView(id);break
  case 'jsonIndex':indexDownload(false);break
  case 'csvIndex':indexDownload(true);break
  case 'copyDesign':case 'sendDesign':sendDesign(op,id);break
  case 'getDesign':if(openEntries.has(id))countPin(pins.get(id),1);break
  case 'finishSet':
   if(publicSources.get(id)?.finishable&&prepareSeries(id)){tab='todo';pinPriority=null;pinShelf()}
   break
  case 'series':seriesView(id);break
  case 'relative':if(pins.has(id))pinEditor(pins.get(id));break
  case 'gap':{
   const gap=openIndex.gaps[Number(id)]
   if(gap){
    contributeView()
    const fields=$('pin-proposal').elements
    for(const [k,v] of Object.entries({title:gap.title,year:gap.issued.slice(0,4),region:gap.region,link:gap.reference}))fields.namedItem(k).value=v
    fields.namedItem('theme').focus({preventScroll:true})
   }
   break
  }
  case 'inspections':inspectionsView(id);break
  case 'inspection':inspectionView(id);break
  case 'lens':lensView();break
  case 'checkPin':lensView(selectedPin);break
  case 'scan':boardStudio();break
  case 'shareSet':shareBoard();break
  case 'newpin':pinEditor(null);break
  case 'shelf':pinShelf();break
  case 'pin':{
   const p=pins.get(id)
   if(editMode||tab==='case'||p.count&&tab!=='all')pinEditor(p)
   else countPin(p,1)
   break
  }
  case 'again':countPin(selectedPin,1);break
  case 'minus':countPin(selectedPin,-1);break
  case 'pinRewind':case 'undoPin':undoOne();break
  case 'deletePin':if(confirm('Delete this pin, photo and count?'))savePin(selectedPin,true,selectedPin).then(ok=>{if(ok){undoPin=null;pinShelf()}});break
  case 'files':files();break
  case 'bulkPhotos':bulkPhotos();break
  case 'clearPins':clearPins();break
  case 'manage':editMode=!editMode;undoPin=null;pinShelf(true);break
  case 'mySheet':exportPinSheet();break
  case 'template':{
   const a=document.createElement('a')
   a.download='pin-template.csv'
   a.href='data:text/csv;charset=utf-8,'+encodeURIComponent('name,set,year,count,case,variant,wish,trade,notes\nGarden frog,Pond life,2001,1,Favorites,Green,no,no,First find')
   a.click();break
  }
  case 'export':exportPins();break
  case 'profile':case 'dropProfile':chooseProfile(+id,op==='dropProfile');break
  case 'run':training();break
  case 'skip':nextPhase();break
  case 'detach':booked='';training();break
  case 'program':racePlan();break
  case 'paths':paths();break
  case 'starPath':{
   const saved=new Set(get('paths',[]))
   if(saved.has(+id))saved.delete(+id);else saved.add(+id)
   put('paths',[...saved]);paths();break
  }
  case 'usePath':plans.trail=+id;put('training',plans);training();break
  case 'weekBack':case 'weekNext':weekShown+=op==='weekBack'?-1:1;racePlan();$('race-week').scrollIntoView({block:'center'});break
  case 'schedule':schedule(id);break
  case 'log':runLog();break
  case 'manualLog':editLog(-1);break
  case 'editLog':editLog(+id);break
  case 'removeLog':if(confirm('Remove this workout from your log?')){const logs=get('runs',[]);logs.splice(+id,1);put('runs',logs);runLog()}break
  case 'race':if($('run-form').reportValidity()){training();fx()}break
  case 'pause':{
   if(workout.start){workout.elapsed+=Date.now()-workout.start;workout.start=0;lock?.release()}
   else workout.start=Date.now()
   put('session',workout);timerView();break
  }
  case 'discard':case 'finish':end(op==='finish');break
 }
}
coming.onclick=dock.onclick=panel.onclick=e=>{
 if(e.target.closest('[data-plates]'))override(true)
 const b=e.target.closest('[data-f]')
 if(b)action(b.dataset.f)
}
panel.onchange=e=>{
 const i=e.target
 if(i.id==='fd-voice'){prefs.voice=i.checked;put('settings',prefs);if(prefs.voice)playCue('Walk')}
 if(i.id==='fd-auto')customize(i.checked,prefs.types)
 if(i.id==='fd-types')customize(prefs.auto,i.checked)
 if(i.id==='fd-sound'){
  try{localStorage.setItem('plate-trip.sound.v1',i.checked?'on':'off');window.dispatchEvent(new Event('fieldsettings'));fx()}
  catch{alert('Couldn’t save sound settings.')}
 }
}
panel.addEventListener('close',()=>{if(!panel.open){if($('lens-work')||$('inspection-view')||$('journal-body')||$('pin-bulk')||$('board-form')||$('board-stage'))panel.replaceChildren();screen=''}})
updateDock()
window.addEventListener('hashchange',()=>{
 if(location.pathname!=='/explore')return
 if(['#creators','#merch','#magnets'].includes(location.hash))return action(location.hash.slice(1))
 if(location.hash.startsWith('#pin=')||location.hash.startsWith('#list=')||['#pins','#lens','#index','#contribute','#inspections'].includes(location.hash))openPins(location.hash.slice(1))
})
window.addEventListener('load',()=>{
 if(location.pathname==='/explore'||location.hash==='#menu'){
  const target=location.hash.slice(1)
  if(target.startsWith('pin=')||target==='lens'||target==='index'||target==='contribute'||target==='inspections')openPins(target)
  else if(target.startsWith('list='))openPins()
  else if(Object.hasOwn(titles,target))action(target)
  else place.click()
  return
 }
 if(workout){timerView();return}
 if(location.hash==='#parking'){history.replaceState(null,'','/');parking();locate('car');return}
 if(!location.hash&&!location.search&&!window.areaEntry)follow()
})
})()
