// Only the destination's public ID goes to the provider. No trip or location data.
window.ParkWaits=(()=>{
 'use strict'
 const parks={
  kingdom:'75ea578a-adc8-4116-a54d-dccb60765ef9',
  epcot:'47f90d2c-e191-4239-a466-5892ef59a88b',
  animal:'1c84a229-8862-4648-9c71-378ddd2c7693',
  studios:'288747d1-8b4f-4a64-867e-ea7c9b27bad8',
  blizzard:'ead53ea5-22e5-4095-9a83-8c29300d7c63',
  typhoon:'b070cbc5-feaa-4b87-a8c1-f94cca037a18'
 }
 // IDs verified against the park-specific live directories. Never match by substring.
 const ids={
  "kingdom": {
    "astro": "d9d12438-d999-4482-894b-8955fdb20ccf",
    "barnstormer": "924a3b2c-6b4b-49e5-99d3-e9dc3f2e8a48",
    "thunder": "de3309ca-97d5-4211-bffe-739fed47e92f",
    "buzz": "72c7343a-f7fb-4f66-95df-c91016de7338",
    "pianist": "a0613b70-293f-4a5b-8169-357be1777c62",
    "bears": "0f57cecf-5502-4503-8bc3-ba84d3708ace",
    "dans": "1eee22e8-1d0a-4809-a42b-df3ae55c69d5",
    "cavalcade": "f819079e-644e-4fce-bda3-26b899ac7027",
    "fantasyparade": "ee56b2f3-fd49-4a29-ae1a-2d321549a633",
    "starlight": "d69261dc-62b8-434c-83bd-93649b43c408",
    "dumbo": "890fa430-89c0-4a3f-96c9-11597888005e",
    "belle": "e76c93df-31af-49a5-8e2f-752c76c937c9",
    "frozen": "46a67154-8d90-427a-ad5c-700b41d90966",
    "presidents": "2ebfb38c-5cb5-4de1-86c0-f7af14188022",
    "happily": "22b78ed9-a692-47cb-b6a4-6d1224ff67e3",
    "mansion": "2551a77d-023f-4ab1-9a19-8afec0190f39",
    "smallworld": "f5aad2d4-a419-4384-bd9a-42f86385c750",
    "jingle": "796b0a25-c51e-456e-9bb8-50a324e301b3",
    "tea": "0aae716c-af13-4439-b638-d75fb1649df3",
    "carpet": "96455de6-f4f1-403c-9391-bf8396979149",
    "vehicles": "888fb4a4-7adf-47a1-8ba2-c258cc64fd75",
    "pooh": "0d94ad60-72f0-4551-83a6-ebaecdd89737",
    "ariel": "012a211b-4c91-451c-8a0e-5e3ab398eda8",
    "princesses": "cf4b2ba4-3626-4de7-9d07-abe8a65b1665",
    "mickey": "a2d92647-634d-4eb4-886b-9da858e871f1",
    "visiting": "40737d3d-0ff6-4a9e-a050-beb87bf90120",
    "faire": "4c31b3ad-5dc9-437f-ac1a-0fdff36a2818",
    "merriest": "b036a7e0-07bf-4544-aee0-4fd2d44a670e",
    "christmasparade": "1a6e4b4a-fdf4-4379-83e4-741c9f5c343e",
    "philharmagic": "7c5e1e02-3a44-4151-9005-44066d5ba1da",
    "christmasfireworks": "42054821-053b-4994-aec5-da4de9c68aba",
    "laugh": "e8f0b426-7645-4ea3-8b41-b94ae7091a41",
    "pan": "86a41273-5f15-4b54-93b6-829f140e5161",
    "pirates": "352feb94-e52e-45eb-9c92-e4b44c6b1a9d",
    "carousel": "273ddb8d-e7b5-4e34-8657-1113f49262a5",
    "mine": "9d4d5229-7142-44b6-b4fb-528920969a2c",
    "space": "b2260923-9315-40fd-9c6b-44dd811dbe64",
    "tree": "30fe3c64-af71-4c66-a54b-aa61fd7af177",
    "bayou": "73cb9445-0695-47a3-87ce-d08ae36b5f3c",
    "speedway": "f163ddcd-43e1-488d-8276-2381c1db0a39",
    "peoplemover": "ffcfeaa2-1416-4920-a1ed-543c1a1695c4",
    "tron": "5a43d1a7-ad53-4d25-abfe-25625f0da304",
    "mermaid": "3cba0cb4-e2a6-402c-93ee-c11ffcb127ef",
    "railfantasy": "e40ac396-cbac-43f4-8752-764ed60ccceb",
    "railfrontier": "06c599f9-1ddf-4d47-9157-a992acafc96b",
    "railmain": "e39b831b-7731-49bb-815b-289b4f49a9fd",
    "tiki": "6fd1e225-53a0-4a80-a577-4bbc9a471075",
    "flag": "1c708beb-41e1-43ae-8dd8-1e85075aeb38",
    "progress": "8183f3f2-1b59-4b9c-b634-6a863bdf8d84",
    "circusdaring": "166f2985-7b27-4eff-a8b3-29c3448ba198",
    "circusdashing": "b5d6d1d1-e960-4c8f-a8a4-b9748b386b64"
  },
  "epcot": {
    "eearth": "480fde8f-fe58-4bfb-b3ab-052a39d4db7c",
    "etest": "37ae57c5-feaf-4e47-8f27-4b385be200f0",
    "ecosmic": "e3549451-b284-453d-9c31-e3b1207abd79",
    "emission": "5b6475ad-4e9a-4793-b841-501aa382c9c0",
    "enemo": "fb076275-0570-4d62-b2a9-4d6515130fa3",
    "eamerica": "81b15dfd-cf6a-466f-be59-3dd65d2a2807",
    "efigment": "75449e85-c410-4cef-a368-9d2ea5d52b58",
    "efiesta": "22f48b73-01df-460e-8969-9eb2b4ae836c",
    "efrozen": "8d7ccdb1-a22b-4e26-8dc8-65b1938ed5f0",
    "eremy": "1e735ffb-4868-47f1-b2cd-2ac1156cd5f0",
    "eglimmer": "8f353879-d6ac-4211-9352-4029efb47c18",
    "eluminous": "3dbf1ff2-eee0-44a9-8cd9-22bf920e81e9",
    "eadventure": "1f542745-cda1-4786-a536-5fff373e5964",
    "eplanet": "482169b9-2889-4747-8aef-f9d13a37d940",
    "esingalong": "8c8cd77d-97f6-4309-b285-42aad90e9f15",
    "ecanada": "61fb49f8-e62f-4e1c-ae0e-8ab9929037bc",
    "ecommand": "e48629ab-939f-4fe0-9e6a-6ad29b8added",
    "eshorts": "35ed719b-f7f0-488f-8346-4fbf8055d373",
    "emill": "6e70f3fb-faab-41b1-8d26-b85d1c5cfa26",
    "egazebo": "8e1a9a60-9311-4f79-b6a8-1b5172e4f7c9",
    "efrance": "00666fe9-7774-4b53-9fb7-3d333f8aa503",
    "ejam": "3beaa9a5-6404-4446-bfd1-e0d0eea65e85",
    "ematsu": "296d164a-8b9a-49d3-a285-637b86731260",
    "echina": "ee070d46-6a64-41c0-9f12-69dcfcca10a0",
    "epubmusic": "41aba635-48e4-43bf-9bb1-3b811b5705d0",
    "esergio": "83fed9d1-c25f-497c-ab8e-21e4dd7ce655",
    "eturtle": "57acb522-a6fc-4aa4-a80e-21f21f317250",
    "eacro": "fb1e45fc-a2bb-4e3c-951d-3a4e2130b79d",
    "ejoyful": "60cd5f33-55a5-42f2-9f54-541db58149b8",
    "esisters": "33bd3bad-6803-4c5e-97ac-f7e31261a604",
    "easha": "99087d9a-4380-4ab6-b088-20816e233c6f",
    "epals": "67612787-fbd3-44b7-869f-123f55d78584",
    "eimagine": "a70b81bf-2934-433c-9723-afb2f24112bf",
    "ecaballero": "5d3bdec3-8484-4aca-b192-e9735a41a316",
    "epluto": "2ebce841-be26-42e3-a552-393dc995cfe8",
    "eaurora": "e9c1bff6-c9c1-4275-8f3d-44226f0fdfbb",
    "emulan": "7b79e739-c540-4ea5-a4c8-f8d8bac5719b"
  },
  "studios": {
    "saucers": "d56506e2-6ad3-443a-8065-fea37987248d",
    "railway": "6e118e37-5002-408d-9d88-0b5d9cdb5d14",
    "falcon": "34c4916b-989b-4ff1-a7e3-a6a846a3484f",
    "roller": "e516f303-e82d-4fd3-8fbf-8e6ab624cf89",
    "slinky": "399aa0a1-98e2-4d2b-b297-2b451e9665e1",
    "stars": "3b290419-8ca2-44bc-a710-a6c83fca76ec",
    "rise": "1a2e70d9-50d5-4140-b69e-799e950f7d18",
    "mania": "20b5daa8-e1ea-436f-830c-2d7d18d929b5",
    "beauty": "375197ac-27ac-41f7-bd93-f4e9b9fc4d5d",
    "holiday": "e7ace92d-8b4a-41e2-b865-cee1ed883b6b",
    "clubhouse": "1bbce25c-36eb-4d16-9216-4a1bbd46932b",
    "movie": "90ab2c64-e05c-4783-bde5-fddf41f78402",
    "villains": "69cb35f2-c58e-4b44-88c9-ea0cc720e075",
    "fantasmic": "42328c39-76ab-4f03-b862-4206c8d9f7bb",
    "firstorder": "343de9f4-e100-4a52-9285-0fcc3a486603",
    "frozen": "d91a0e9a-8652-4036-822f-e7b12b381273",
    "drums": "bc2c2ffe-3cf0-4e75-a408-bf5e86515c4c",
    "hollygroove": "d07a17c2-7720-4db7-b12a-a68ecdb51108",
    "indiana": "7357772c-6b11-4a8d-af97-05a1bb45f001",
    "mermaid": "a7763ca6-bca3-4e78-b75c-22886aa06bec",
    "studiofilm": "632af5e9-b40c-419a-af93-2ea3c9e21107",
    "records": "847ab726-3672-42fd-a232-df7a3fb2baf7",
    "vacation": "9211adc9-b296-4667-8e97-b40cf76108e4",
    "wonderful": "b1ed574f-40f2-4132-a1ee-893a276633c8",
    "carpet": "02861a9b-584d-47d5-a8d0-98e05c3b5dce",
    "edna": "79860074-658f-49bc-8c1b-624af8b4718e",
    "joy": "0e7426d1-7406-4e7c-9da6-ac6c126211c6",
    "olaf": "27f9fc86-2341-4bf4-8cbf-67fc16a841f1",
    "toys": "eea07a8d-30e0-42d8-9c47-58cc038801e8",
    "tower": "6f6998e8-a629-412c-b964-2cb06af8e26b"
  },
  "animal": {
    "safari": "32e01181-9a5f-4936-8a77-0dace1de836c",
    "everest": "64a6915f-a835-4226-ba5c-8389fc4cade3",
    "kali": "d58d9262-ec95-4161-80a0-07ca43b2f5f3",
    "flight": "24cf863c-b6ba-4826-a056-0b698989cbf7",
    "navi": "7a5af3b7-9bc1-4962-92d0-3ea9c9ce35f0",
    "train": "4f391f0e-52be-4f9d-99d6-b3ae0373b43c",
    "feather": "d8214ba6-22a7-4a92-8977-bae3779d5c4c",
    "lionking": "3a4e0f49-f9ff-4481-a95b-d4952cdf6097",
    "nemo": "95712b31-ceed-4f7d-be3e-3d5e6badac5c",
    "band": "a8781403-1344-4c06-89ef-b7a39b99ae59",
    "drums": "d8497541-53a2-4206-b95f-39cb238ae511",
    "viva": "a349429a-5ef8-41c4-9a28-84ed4f7a0465",
    "awake": "2a55aee6-c87a-4bda-a3d4-b022693a62a3",
    "zoo": "1b15c77b-0311-4171-8e59-7f38e6d60754",
    "kevin": "b81bf8f4-3d43-47eb-8e27-9e6156112167",
    "bluey": "d5dfc051-f951-40ac-8774-3e9961331ab9",
    "outpost": "13d7c9d1-a785-403d-9ba8-71fee2f02d55",
    "moana": "f526f3ab-190b-4576-8c79-e2968d171b4e",
    "gather": "fdf62904-8125-4735-81ae-8648dd607399",
    "menagerie": "54bacde1-f379-4baa-a01d-3484db5f24fb",
    "twilight": "1ab682a3-c6ce-46bb-b306-0689168b8266"
  },
  "typhoon": {
    "surf": "7e4402eb-0f0b-41d3-8713-3e57b7b58af8",
    "creek": "5327448f-463d-4567-8c5d-f1a169f4c14f",
    "bay": "1b39b2bc-8bf3-4482-b0cf-9ad7329dc42f",
    "kids": "185c53bc-7153-4bf1-a582-5c03d18c90ee",
    "mayday": "0164bf43-29ab-4528-8052-98befbe81bcb",
    "gangplank": "f8f36470-ca60-4072-ba2c-9d186a337cac",
    "keelhaul": "a3886522-e19f-4154-8cdf-1ca7160e4e2b",
    "humunga": "7dec8e5f-e082-4453-8fb3-f2f1da8b8aca",
    "storm": "f61c4451-d0d6-440a-bdc7-cf059b5ffbc3",
    "gusher": "9fd9c4e3-2fbc-4705-975e-67abe45c4281",
    "adventure": "d298e9e5-cb62-40f7-803a-5e8500023474"
  },
  "blizzard": {
    "chair": "97011c19-a864-4922-b63b-6519ca9e6ed0",
    "summit": "b9516054-a8b4-4d4c-aa0b-a60f3c3dc360",
    "slush": "161f82e8-eaf8-4401-811b-fe2b45cccd0e",
    "team": "6f427ef0-9c56-4041-8f78-357ad2fcf390",
    "snow": "896053f3-55e7-40f9-9473-208d4bc43d33",
    "toboggan": "849728c7-0043-4bbe-af64-e65679679e09",
    "dipper": "fdc8e386-4fc9-4d0f-ba0d-d3df695df071",
    "runoff": "ada6a611-31ef-426a-a1f4-bfce8503f4a6",
    "bay": "310d5c7e-433c-46bb-91ee-da8bc39edf32",
    "creek": "2b3e5eeb-0cbc-4d19-a46e-07b5ddf8a700",
    "tikes": "bd408ea5-efba-47da-84cc-e304ac0ee974",
    "patrol": "b218c3de-0f7f-436c-be44-2f5112d5d139"
  }
}
 const {park,catalogs}=ParkTrips
 const parkID=parks[park]
 if(!parkID)return {paint(){}}
 const byID=new Map(Object.entries(ids[park]).map(([id,uuid])=>[uuid,id]))
 const normalize=name=>name.normalize('NFC').toLowerCase().replace(/[’]/g,"'").replace(/[™®]/g,'').trim()
 const names=new Map()
 for(const [id,item] of Object.entries(catalogs[park])){
  if(!['ride','meet','show'].includes(item.kind))continue
  const name=normalize(item.name)
  names.set(name,names.has(name)?null:id)
 }
 const interval=300000
 const key='plate-trip.waits.v1.'+park
 const valid=n=>Number.isInteger(n)&&n>=0&&n<=600
 let network=false,timer,controller,entry=null,retry=0
 const current=()=>entry&&Date.now()>=entry.at&&Date.now()-entry.at<interval
 function paint(){
  const bar=document.getElementById('standby')
  const now=document.querySelector('[data-now]')
  if(now){
   const minutes=current()&&navigator.onLine&&document.getElementById('body')?.dataset.day===ParkTrips.today()?entry.waits[now.dataset.now]:null
   now.hidden=!valid(minutes)
   now.textContent=now.hidden?'':'Standby now · '+minutes+' min'
  }
  if(!bar)return
  const live=current()&&navigator.onLine
  let relevant=!!now&&!now.hidden,shown=relevant
  for(const button of document.querySelectorAll('.ticket[data-act^="collect:"]')){
   const id=button.dataset.act.slice(8)
   const item=catalogs[park][id]
   if(item&&['ride','meet','show'].includes(item.kind))relevant=true
   const minutes=live?entry.waits[id]:null
   const badge=button.querySelector('.standby-min')
   if(!badge)continue
   badge.hidden=!valid(minutes)
   badge.textContent=badge.hidden?'':minutes+' min'
   if(!badge.hidden)shown=true
   button.setAttribute('aria-label',button.dataset.baseName+(badge.hidden?'':', standby wait '+minutes+' minutes'))
  }
  bar.hidden=!relevant||(!shown&&(park==='typhoon'||park==='blizzard'))
  const clock=live?new Date(entry.at).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}):''
  const message=shown?'Standby · '+clock:!navigator.onLine?'Waits offline':network?'Checking waits…':live?'No posted waits':'Waits unavailable'
  bar.firstElementChild.textContent=message
 }
 function restore(){
  try{
   const data=JSON.parse(sessionStorage.getItem(key))
   if(Number.isSafeInteger(data?.at)&&data.waits&&typeof data.waits==='object'&&(!entry||data.at>entry.at))entry=data
  }catch{}
 }
 async function poll(){
  clearTimeout(timer)
  if(document.hidden||!navigator.onLine){paint();return}
  if(network)return
  restore()
  if(!current()&&Date.now()>=retry){
   network=true
   paint()
   controller=new AbortController()
   const stop=setTimeout(()=>controller.abort(),9500)
   try{
    const response=await fetch('https://api.themeparks.wiki/v1/entity/'+parkID+'/live',{
     credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal
    })
    if(response.status===429){
     const seconds=Number(response.headers.get('Retry-After'))
     retry=Date.now()+Math.max(interval,Number.isFinite(seconds)?seconds*1000:0)
    }
    if(!response.ok)throw Error()
    const data=await response.json()
    if(data.id!==parkID||!Array.isArray(data.liveData))throw Error()
    const waits={}
    for(const ride of data.liveData){
     if(ride?.status!=='OPERATING'||typeof ride.name!=='string')continue
     const id=names.get(normalize(ride.name))||byID.get(ride.id)
     const minutes=ride.queue?.STANDBY?.waitTime
     if(id&&valid(minutes))waits[id]=minutes
    }
    entry={at:Date.now(),waits}
    try{sessionStorage.setItem(key,JSON.stringify(entry))}catch{}
   }catch{
    if(!controller.signal.aborted||navigator.onLine&&!document.hidden)retry=Math.max(retry,Date.now()+60000)
   }finally{clearTimeout(stop);network=false;controller=null}
  }
  paint()
  if(!document.hidden&&navigator.onLine)timer=setTimeout(poll,Math.max(1000,(current()?entry.at+interval:retry)-Date.now()+30))
 }
 function resume(){
  if(document.hidden||!navigator.onLine)controller?.abort()
  poll()
 }
 document.addEventListener('visibilitychange',resume)
 for(const event of ['online','offline','pageshow'])window.addEventListener(event,resume)
 window.addEventListener('pagehide',()=>{clearTimeout(timer);controller?.abort()})
 const ready=poll()
 return {paint,ready,minutes:id=>current()&&navigator.onLine&&valid(entry.waits[id])?entry.waits[id]:null}
})()
