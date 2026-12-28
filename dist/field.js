// Activities share the destination switcher. No tracking code runs in the background.
;(()=>{
'use strict'
const $=id=>document.getElementById(id)
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const get=(key,def)=>{try{return JSON.parse(localStorage.getItem('field.'+key))??def}catch{return def}}
const put=(key,v)=>{try{localStorage.setItem('field.'+key,JSON.stringify(v));return true}catch{alert('This browser could not save the change. Check storage space.');return false}}
const defaults={auto:false,types:true}
let prefs={...defaults,...get('settings',{})}
const menu=$('places'),place=$('place')
const panel=document.createElement('dialog')
panel.id='field'
panel.setAttribute('aria-labelledby','field-name')
document.body.append(panel)
let screen='',beeper
const fx=(up=true)=>{
 try{
  if(localStorage.getItem('plate-trip.sound.v1')==='off')return
  beeper??=new (window.AudioContext||window.webkitAudioContext)()
  beeper.resume().catch(()=>{})
  const ctx=beeper
  for(const [i,f] of (up?[659,988,1318]:[587,440]).entries()){
   const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.072
   o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.09,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+.27)
   o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.3)
  }
 }catch{}
}
const btn=(key,title,cls='')=>`<button type="button" data-f="${key}" class="${cls}">${title}</button>`
const options=(data,active)=>data.map(([v,label])=>`<option value="${esc(v)}" ${String(v)===String(active)?'selected':''}>${esc(label)}</option>`).join('')
const icons={
 pins:'M12 22 2 9l4-6h12l4 6zM2 9h20M8 9l4 13 4-13-4-6z',
 run:'M9 2h6m-3 0v3m7 1 2-2M12 9v5l3 1M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0Z',
 parking:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2Zm5 14V7h3a3 3 0 1 1 0 6h-3',
 settings:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z'
}
const icon=id=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[id]}"/></svg>`
const titles={pins:'Pins',run:'Training',parking:'Parking',settings:'Settings'}
menu.querySelector('#where').textContent='Explore'
const dock=document.createElement('div')
dock.className='field-dock'
dock.innerHTML=Object.keys(titles).map(k=>btn(k,icon(k)+titles[k])).join('')
menu.querySelector('.nearby-park').before(dock)
const updateDock=()=>{
 dock.querySelector('[data-f=parking]').classList.toggle('active',!!get('car',null))
 dock.querySelector('[data-f=run]').classList.toggle('active',!!workout)
}
function show(key,html,keep=false){
 const top=panel.scrollTop
 menu.close()
 screen=key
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
function settings(){
 let audible=true
 try{audible=localStorage.getItem('plate-trip.sound.v1')!=='off'}catch{}
 const toggle=(id,label,checked,desc)=>`<label class="fd-check"><span>${label}<small>${desc}</small></span><input type="checkbox" id="${id}" ${checked?'checked':''}></label>`
 const bundle=prefs.auto&&!prefs.types?'ry':!prefs.auto&&prefs.types?'default':''
 show('settings',`<h2>Make it yours</h2><p>Choose a starting point or adjust one setting at a time.</p>
 <div class="fd-tabs">${btn('default','Default',bundle==='default'?'on':'') }${btn('ry','Ry',bundle==='ry'?'on':'')}<button disabled>Kel · TBD</button></div>
 ${toggle('fd-auto','Follow current location',prefs.auto,'Check when opening the hunt or returning to it. A manual choice pauses following until you tap Current location.')}
 ${toggle('fd-types','Show All types',prefs.types,'Off starts parks on rides, resorts on finds and Disney Springs on shops.')}
 ${toggle('fd-sound','Sound effects',audible,'Includes timer cues, stamps and plate celebrations.')}
 <p>Ry turns on location and hides All types. Sound stays as you set it. Settings are local to this browser.</p>
 <button class="fd-main" data-f="apply">Done</button>`)
}
function customize(auto,types){
 if(!put('settings',{auto,types}))return
 if(auto!==prefs.auto)override(false)
 prefs={auto,types}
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
const hint='On-device check · choose a place below anytime.'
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
let hiddenAt=0
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hiddenAt=Date.now();request++}
 else if(Date.now()-hiddenAt>30000)follow()
})
document.addEventListener('pointerdown',e=>{if(!menu.open&&!panel.open||e.target.closest('#fd-car'))request++},true)

// The built-in index is intentionally small. Each personal record has its own
// IndexedDB key, so a new find doesn't rewrite anyone's photo collection.
const library=[
 ['2025','Hidden Disney · Castles','Balloons|Walt & Mickey|Candy Apple|Haunted Mansion|Sorcerer Mickey|EPCOT · Chaser','🎈,✦,🍎,👻,☽,🌐'],
 ['2024','Hidden Disney · Stitch Holidays','Valentine’s Day|St. Patrick’s Day|Easter|Fourth of July|Halloween|Christmas · Chaser','♥,☘,🥚,🎆,🎃,🎄'],
 ['2022','Mickey · The Main Attraction','Space Mountain|Pirates of the Caribbean|Mad Tea Party|It’s a Small World|Enchanted Tiki Room|Peter Pan’s Flight|Regal Carrousel|Dumbo|Big Thunder Mountain|Haunted Mansion|Jungle Cruise|Castle Fireworks','🚀,⚓,☕,🌏,🪶,⭐,🎠,🐘,🚂,👻,🛶,🎆'],
 ['2019','Hidden Mickey · Ribbons','Mickey Mouse|Donald Duck|Elliot|Cheshire Cat|Flower|Ursula','✦,⚓,🐉,☾,✿,🐚'],
 ['2019','Hidden Mickey · 8-Bit','Simba|Young Simba|Pumbaa|Baymax · Chaser','☀,🐾,🌿,♥']
]
const basePins=library.flatMap(([year,set,names,marks],i)=>names.split('|').map((name,j)=>({year,set,name,id:'p'+i+'_'+j,mark:marks.split(',')[j]})))
const pins=new Map(basePins.map(x=>[x.id,x]))
let db,tab='all',year='',setName='',query='',undoPin,pageSize=60,pending=false,selectedPin
const colors=['#9754ec','#00a2ba','#fa7354','#e33d8b','#287de0','#22b78d']
const shade=s=>colors[Array.from(s).reduce((a,b)=>a+b.charCodeAt(0),0)%colors.length]
function token(p){
 const id=['space','pirates','tea','smallworld','tiki','pan','carousel','dumbo','thunder','mansion','cruise','christmasfireworks'][Number(p.id?.split('_')[1])]
 const n=p.id?.startsWith('p2_')?PARKS.kingdom.items[id]?.art:null
 const art=n==null?esc(p.mark||'✧'):`<i style="background-image:url(/art/kingdom${Math.floor(n/16)}.webp);background-position:${n%4*100/3}% ${Math.floor(n/4)%4*100/3}%"></i>`
 return `<span class="fd-jewel" style="--gem:${shade(p.name)}" aria-hidden="true">${p.photo?'<img alt="" src="'+p.photo+'">':art}</span>`
}
function transact(mode,fn){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('pins',mode),req=fn(tx.objectStore('pins'))
  tx.oncomplete=()=>resolve(req?.result)
  tx.onabort=()=>reject(tx.error)
 })
}
async function openPins(){
 show('pins','<p>Opening your case…</p>')
 try{
  if(!db)db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('field-pin-case',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('pins',{keyPath:'id'})
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
  })
  const records=await transact('readonly',s=>s.getAll())
  pins.clear()
  for(const p of [...basePins,...records])pins.set(p.id,p)
  if(panel.open&&screen==='pins')pinShelf()
 }catch{show('pins','<p>Couldn’t open this device’s pin case. Allow browser storage and try again.</p>')}
}
const allPins=()=>Array.from(pins.values())
function pinShelf(keep=false){
 const items=allPins()
 const unique=key=>[...new Set(items.map(x=>x[key]))].sort()
 const sets=unique('set')
 if(!sets.includes(setName))setName=''
 if(!unique('year').includes(year)&&!year.endsWith('s'))year=''
 const eras=[...new Set(unique('year').filter(x=>/^\d{4}$/.test(x)).map(x=>x.slice(0,3)+'0s'))].reverse()
 show('pins',`<div class="fd-cosmos"><div class="fd-line"><h2>My pin gallery</h2>${btn('newpin','＋ Add')}</div>
 <div class="fd-orbs">${['',...sets].map((s,i)=>{
  const group=items.filter(p=>!s||p.set===s)
  const p=s?group.find(x=>x.count)||group[0]:{name:'Sky',mark:'✧'}
  return btn('orb:'+i,token(p)+'<b>'+esc(s?s.split(' · ').at(-1):'Every set')+'</b><small>'+group.filter(x=>x.count).length+' / '+group.length+'</small>',s===setName?'chosen':'')
 }).join('')}</div></div>
 <div class="fd-line fd-filter"><input type="search" aria-label="Search pins" id="pin-search" value="${esc(query)}" placeholder="Find a pin or set"><select aria-label="Release year or decade" id="pin-year">${options([['','Any year'],...[...eras,...unique('year').reverse()].map(y=>[y,y])],year)}</select></div>
 <div id="pin-grid"></div>
 <p>Starter index · themed symbols stand in for pins. Tap a design to count it. Open My case to add your photo or change a count.</p>
 <details><summary>Pin files &amp; references</summary><p>Saved in this browser, separate from trips. Save a pin file before switching devices. It includes your photos. Opening a file adds new pins and skips existing records.</p>
 ${btn('export','Save pin file','fd-alt')}<label>Open pin file<input id="pin-open" type="file" accept=".json"></label>
 <p><a href="https://disneypinsblog.com/pages/hidden-disney-pin-series" target="_blank" rel="noopener">Series guide</a> · <a href="https://www.pintradingdb.com/" target="_blank" rel="noopener">Pin Trading Database</a></p></details>`,keep)
 panel.querySelectorAll('.fd-orbs button').forEach((b,i)=>b.onclick=()=>{
  setName=sets[i-1]||'';query='';year='';pageSize=60;pinShelf(true)
 })
 $('pin-search').oninput=e=>{query=e.target.value;pageSize=60;pinGrid()}
 $('pin-year').onchange=e=>{year=e.target.value;pageSize=60;pinGrid()}
 $('pin-open').onchange=e=>importPins(e.target.files[0])
 const strip=panel.querySelector('.fd-orbs')
 strip.scrollLeft=strip.querySelector('.chosen').offsetLeft-strip.offsetLeft-40
 pinGrid()
}
function pinGrid(){
 const filtered=allPins().filter(p=>(!setName||p.set===setName)&&(!year||year===p.year||year.endsWith('s')&&p.year.startsWith(year.slice(0,3)))&&[p.name,p.year,p.set].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const found=filtered.filter(p=>p.count).length
 const list=filtered.filter(p=>tab==='all'||!!p.count===(tab==='case'))
 $('pin-grid').innerHTML=`<div class="fd-tabs">${[['todo','To find',filtered.length-found],['case','My case',found],['all','All',filtered.length]].map(([k,label,n])=>btn('pinTab:'+k,label+' '+n,k===tab?'on':'')).join('')}</div>
 <div class="fd-note" role="status">${undoPin?esc(undoPin.name)+' added '+btn('undoPin','Undo'):esc(setName||'Every collection')+' · '+found+' found'}</div>
 <div class="fd-grid ${tab==='case'?'fd-display':''}">${list.slice(0,pageSize).map(p=>btn('pin:'+p.id,`${token(p)}<strong>${esc(p.name)}</strong><small>${esc(p.year)} · ${esc(p.set.split(' · ').at(-1))}</small>${p.count?'<em>✓ ×'+p.count+'</em>':''}`,p.count?'owned':'')).join('')}</div>
 ${list.length>pageSize?btn('more','Show more','fd-alt'):!list.length?'<p>No pins here yet. Try All or add a pin.</p>':''}`
}
async function savePin(p,remove=false){
 if(pending)return false
 pending=true
 try{
  await transact('readwrite',s=>remove?s.delete(p.id):s.put(p))
  if(remove)pins.delete(p.id)
  else pins.set(p.id,p)
  return true
 }catch{alert('Could not save this pin. Check browser storage.');return false}
 finally{pending=false}
}
async function countPin(p,n){
 fx(n>0)
 if(!await savePin({...p,count:Math.max(0,(p.count||0)+n),last:n>0?ParkTrips.today():p.last}))return
 undoPin=n>0?p:null
 if(screen!=='pins')return
 if(!$('pin-grid'))pinShelf()
 else pinGrid()
 const jewel=panel.querySelector('[data-f="pin:'+p.id+'"] .fd-jewel')
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)jewel?.animate([{transform:'scale(.8) rotate(-16deg)'},{transform:'scale(1.13) rotate(8deg)'},{transform:'none'}],{duration:340})
}
function pinEditor(p){
 selectedPin=p
 const custom=!p||p.id.startsWith('u')
 show('pins',`${btn('shelf','‹ Gallery','fd-link')}
 ${p?`<div class="fd-feature">${token(p)}<h2>${esc(p.name)}</h2><p>${esc(p.set)} · ${esc(p.year)}<br>${p.count||0} collected ${p.count?' · Last added '+esc(p.last):''}</p></div>
 <div class="fd-line">${btn('again','＋ One more','fd-main')}${p.count?btn('minus','− One','fd-alt'):''}</div>`:'<h2>Add a pin</h2>'}
 <form id="pin-form">${custom?`<label>Name<input name="title" required maxlength="70" value="${esc(p?.name)}"></label>
 <label>Set or theme<input name="group" maxlength="60" placeholder="My finds" value="${esc(p?.set)}"></label>
 <label>Release year<input name="year" type="number" min="1900" max="2100" placeholder="Unknown" value="${p?.year==='Unknown'?'':esc(p?.year)}"></label>`:''}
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
  if(await savePin(item)){setName=item.set;year=query='';undoPin=null;tab='all';fx();pinShelf()}
 }
}
function exportPins(){
 const data=allPins().filter(x=>x.count||x.photo||x.id.startsWith('u'))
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
  const add=[]
  for(const p of data){
   const base=basePins.find(x=>x.id===p.id)
   if(!base&&!/^u[0-9a-f-]{36}$/.test(p.id)||![p.name,p.year,p.set].every(x=>typeof x==='string'&&x.length>0&&x.length<=70)||!Number.isSafeInteger(p.count)||p.count<0||p.photo!=null&&(typeof p.photo!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.photo)))throw Error()
   const old=pins.get(p.id)
   if(old?.count||old?.photo||old&&!base)continue
   add.push({...(base||{name:p.name,id:p.id,year:p.year,set:p.set}),count:p.count,photo:p.photo,last:String(p.last||'').slice(0,10)})
  }
  await transact('readwrite',s=>{for(const x of add)s.put(x)})
  for(const p of add)pins.set(p.id,p)
  undoPin=null;tab='all';setName=year=query='';pinShelf();alert(add.length+' records added.')
 }catch{alert('Could not open that pin file. Check the file and available storage.')}
}

const trails=[
 ['Anywhere','Choose your own route','Use a familiar route or a treadmill.'],
 ['All-Star Resorts','1 mi','Follow the paved path linking Sports, Music and Movies.'],
 ['Art of Animation','1.38 mi','Follow Hourglass Lake toward Pop Century.'],
 ['Caribbean Beach','1.25 mi','Take the Barefoot Bay paths. Check your resort map for shorter options.'],
 ['Contemporary','Under 1 mi','Follow the path around Bay Lake Tower and the South Garden Wing.'],
 ['Coronado Springs','0.75 mi','Loop around Lago Dorado.'],
 ['Crescent Lake','0.8 mi loop','Follow the waterfront past BoardWalk and Yacht & Beach Club. Ask about the longer Swan and Dolphin routes.'],
 ['Fort Wilderness','3.1 mi','Look for the wooded jogging route on the campground map.'],
 ['Grand Floridian & Polynesian','1 mi','Follow Seven Seas Lagoon past the Wedding Pavilion between the resorts.'],
 ['Old Key West','1.37 mi','Start at Conch Flats and follow the canal.'],
 ['Pop Century','1.1 or 1.38 mi','Follow the Hourglass Lake paths.'],
 ['Port Orleans','1.7 mi','Follow the Sassagoula River between Riverside and French Quarter.'],
 ['Riviera','1.4 mi','Look for the Barefoot Bay route.'],
 ['Saratoga Springs','0.8 or 1.44 mi','Ask for the two paved loops at the front desk.']
]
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
 show('run',`<div class="fd-scene" style="background-image:url(/art/resorts.webp)"><h2>${esc(lead)}</h2></div>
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
  workout={...plans,warm,work:m==='jeff'?plans.ratio:plans.work,rest:m==='jeff'?60-plans.ratio:plans.rest,
   total:m==='watch'?0:warm+plans.length*60+(m==='jeff'?300:0),start:Date.now(),elapsed:0,id:crypto.randomUUID()}
  put('session',workout);phaseKey='';timerView()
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
 if(key!==phaseKey){if(workout.start)fx(phase==='Run'||done);phaseKey=key}
 if(done){clearInterval(ticker);lock?.release()}
 if(screen!=='run'||!$('fd-dial'))return
 $('fd-clock').textContent=time(remaining)
 const name=workout.start||done?phase:'Paused'
 if($('fd-phase').textContent!==name)$('fd-phase').textContent=name
 $('fd-dial').style.setProperty('--progress',(workout.total?elapsed/workout.total*360:elapsed%60*6)+'deg')
 $('fd-dial').classList.toggle('running',phase==='Run')
 $('fd-elapsed').textContent=time(elapsed)+' elapsed'+(workout.total?' of '+time(workout.total):'')
 $('fd-pause').hidden=!!done
}
function timerView(){
 show('run',`<h2>${trails[workout.trail][0]}</h2><p>${modeName(workout.mode)} · ${routeText(workout.trail)}</p>
 <div id="fd-dial"><div><b role="status" id="fd-phase"></b><strong id="fd-clock"></strong><small id="fd-elapsed"></small></div></div>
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
  const elapsed=state(workout)[2]
  if(!elapsed){alert('Give the timer one second before saving.');return}
  const logs=get('runs',[]).filter(l=>l.id!==workout.id)
  logs.unshift({id:workout.id,elapsed,title:modeName(workout.mode),route:trails[workout.trail][0],day:ParkTrips.today()})
  if(!put('runs',logs))return
 }
 clearInterval(ticker);lock?.release();workout=null;put('session',null);fx();updateDock();training()
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()})

function action(key){
 const [op,id]=key.split(':')
 switch(op){
  case 'menu':panel.close();place.click();break
  case 'exit':panel.close();break
  case 'pins':openPins();break
  case 'settings':settings();break
  case 'default':case 'ry':customize(op==='ry',op==='default');break
  case 'apply':panel.close();follow();break
  case 'parking':parking();break
  case 'locate':locate('car');break
  case 'forget':put('car',null);updateDock();parking();break
  case 'pinTab':tab=id;pageSize=60;pinGrid();break
  case 'more':pageSize+=60;pinGrid();break
  case 'newpin':pinEditor(null);break
  case 'shelf':pinShelf();break
  case 'pin':{
   const p=pins.get(id)
   if(tab==='case'||p.count&&tab!=='all')pinEditor(p)
   else countPin(p,1)
   break
  }
  case 'again':countPin(selectedPin,1);break
  case 'minus':countPin(selectedPin,-1);break
  case 'undoPin':if(undoPin)savePin(undoPin).then(ok=>{if(ok){undoPin=null;if($('pin-grid'))pinGrid();fx(false)}});break
  case 'deletePin':if(confirm('Delete this pin, photo and count?'))savePin(selectedPin,true).then(ok=>{if(ok){undoPin=null;pinShelf()}});break
  case 'export':exportPins();break
  case 'run':training();break
  case 'race':if($('run-form').reportValidity()){training();fx()}break
  case 'pause':{
   if(workout.start){workout.elapsed+=Date.now()-workout.start;workout.start=0;lock?.release()}
   else workout.start=Date.now()
   put('session',workout);timerView();break
  }
  case 'discard':case 'finish':end(op==='finish');break
 }
}
dock.onclick=panel.onclick=e=>{
 if(e.target.closest('[data-plates]'))override(true)
 const b=e.target.closest('[data-f]')
 if(b)action(b.dataset.f)
}
panel.onchange=e=>{
 const i=e.target
 if(i.id==='fd-auto')customize(i.checked,prefs.types)
 if(i.id==='fd-types')customize(prefs.auto,i.checked)
 if(i.id==='fd-sound'){
  try{localStorage.setItem('plate-trip.sound.v1',i.checked?'on':'off');window.dispatchEvent(new Event('fieldsettings'));fx()}
  catch{alert('Couldn’t save sound settings.')}
 }
}
panel.addEventListener('close',()=>{if(!panel.open)screen=''})
updateDock()
window.addEventListener('load',()=>{
 if(workout){timerView();return}
 if(location.hash==='#parking'){history.replaceState(null,'','/');parking();locate('car');return}
 if(!location.hash&&!location.search&&!window.areaEntry)follow()
})
})()
