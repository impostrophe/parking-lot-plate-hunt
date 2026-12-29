const prefix = 'parking-lot-plate-hunt-shell-';
// Bump the shell version when any precached file changes so a whole release activates together.
const cacheName = prefix + 'v62';
const plates = 'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AB BC MB NB NL NT NS NU ON PE QC SK YT DC'.split(' ').map(code => '/vanity/' + code + '.webp');
const sheets = {"kingdom":8,"epcot":11,"studios":6,"animal":7,"typhoon":2,"blizzard":2,"springs":11,"resorts":5};
const shell = [
  ...plates, '/explore', '/inventory.json', '/catalog.js', '/field.css', '/field.js', '/resorts.js', '/day.js', '/day.css', '/art/plates.webp', '/parks.js', '/places.css', '/places.js', '/waits.js', '/park.css', '/park.js', '/sources', '/park-day',
  ...Object.entries(sheets).flatMap(([park,count]) => [
    '/art/'+park+'.webp', ...Array.from({length:count},(_,i)=>'/art/'+park+i+'.webp')
  ]),
  '/', '/app.css', '/plates.css', '/app.js', '/plates.js', '/icon.svg',
  '/park-hunt.webp', '/app.webmanifest', '/app-icon-192.png',
  '/app-icon-512.png', '/app-icon-maskable.png'
];

// During publication, an edge can briefly serve files from two builds.
// Keep the installed version until the two pages and their scripts agree.
const required = {
  '/':'resorts.js?v=62',
  '/park-day':'/day.js?v=62',
  '/resorts.js':'window.PARKS.resorts',
  '/day.css':'.trayMain',
  '/day.js':'function agendaAdvice',
  '/app.js':'const emptyBackup =',
  '/places.js':'parkTrip,key,selected,select,today,empty,merge,validate,parkURL,park,catalogs,storage',
  '/park.js':'const actionLabel=planning',
  '/waits.js':'Standby now ·',
  '/park.css':'.markers:has(> .standby-min:not([hidden])) .flag'
};
// Used both by the release rehearsal and, as a classic script, in its worker.
// This checks app version consistency. It cannot authenticate a host script.
// Never rewrite a cached response or execute any text to compare it.
async function inspectAsset(path,response,expected){
  if(!response||response.status!==200||response.redirected)return 'status or redirect'
  const types={json:['application/json'],js:['application/javascript','text/javascript'],css:['text/css'],html:['text/html'],svg:['image/svg+xml'],webmanifest:['application/json','application/manifest+json'],webp:['image/webp'],png:['image/png']}
  const kind=['/','/park-day','/sources','/explore'].includes(path)?'html':path.split('.').pop()
  const mime=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()
  if(!types[kind]?.includes(mime))return 'wrong media type'
  const raw=new Uint8Array(await response.arrayBuffer())
  const [length,sha,boundary]=expected
  const extra=raw.length-length
  const digest=async bytes=>{
    const result=await crypto.subtle.digest('SHA-256',bytes)
    return Array.from(new Uint8Array(result),b=>b.toString(16).padStart(2,'0')).join('')
  }
  if(extra===0)return (await digest(raw))===sha?'exact':'different'
  if(['/sw.js','/icon.svg'].includes(path)&&extra===1&&raw.at(-2)===13&&raw.at(-1)===10){
    const comparison=raw.slice(0,length)
    comparison[length-1]=10
    if(await digest(comparison)===sha)return 'final CRLF'
  }
  // The public HTML receives one host-managed inline script immediately
  // before </body> or after the document. Hash every app byte around it.
  if(kind==='html'&&Number.isInteger(boundary)&&extra>0&&extra<=8192){
    const slot=new TextDecoder().decode(raw.subarray(boundary,boundary+extra))
    if(slot.startsWith('<script>(function(){')&&slot.endsWith('})();</script>')&&!/<\/?script\b/i.test(slot.slice(8,-9))){
      const comparison=new Uint8Array(length)
      comparison.set(raw.subarray(0,boundary))
      comparison.set(raw.subarray(boundary+extra),boundary)
      if(await digest(comparison)===sha)return 'host script'
    }
  }
  return 'different'
}
const acceptedAsset=result=>['exact','final CRLF','host script'].includes(result)

// Build-time template for the three host-compatible workers. Each stage
// must have a unique name so a failed install cannot erase an active cache.
const expected = {"/":[6444,"446a7f24db07680f3320cd10a14f2e0184e6313f69c38405668fdd30830f2ad5",6428],"/app-icon-192.png":[6530,"1d7d46ef918687cdb87c3ac32acf5ae199666fd9b249d28de4d3b55d417246a2"],"/app-icon-512.png":[18928,"23361efc323ad87d9c0ed0c21a2544b47c5ebf0cec6e5961f489d1596619749b"],"/app-icon-maskable.png":[15549,"83a412c1f9f5631b7db97b25c518919a06bc15d54913c90a09d31d0c79b1f76e"],"/app.css":[20728,"dcf50cd83407faf2b8c986cb0a0b05b84b2dc620292bb7b9fa6abce85af835d7"],"/app.js":[55854,"72b92fb3a0ea69d5a58a7d1d5d5977e79564da1c28cba5e51dc9307300f64b98"],"/app.webmanifest":[617,"0c100ef63c020d9aad97674625bc90ec9a5fdfef4fa2e517a940072bd5d6629c"],"/art/animal.webp":[124140,"85630e60846cb0949d706225c2690bc677d63adfb665e4fd9c057f2665b1f4b1"],"/art/animal0.webp":[330372,"8cd8ce12d71536d3c74548513f95bf2667e40af68580af1d5142ae8783bd0bdc"],"/art/animal1.webp":[313518,"d846dcc9ba6e0659d8f2d029943cb12229d9c4871b2e034eecc9c966a830db44"],"/art/animal2.webp":[289480,"5748a3a8442bbbebaa54f1678a37ae872f8d10fdaff41d8ef773558b72b89556"],"/art/animal3.webp":[283976,"12641e47c847b401d15fb7ce0ba6f951ecfdbd390bea5c8249fb956661c3c5f9"],"/art/animal4.webp":[308846,"20a2bafe23b20a31fb507e222b7ea94302fe0ffd0c6929034a05726365d03d5a"],"/art/animal5.webp":[279312,"4a41074c6a3a2be80953349bf2d5f92b8199bf4bde2a67aa87c58e41d3529e9e"],"/art/animal6.webp":[269792,"b56efc18a58f7060dad9ee11bbb8e0ba94c057c4da7ddd9ed59a1bb6b1258544"],"/art/blizzard.webp":[105308,"f371e5eab28b7803e910bd3a870ee9f7349a584b86b7687277b093f082bd933d"],"/art/blizzard0.webp":[302402,"4742491fc24f3dbc0454714137e60bd542358324c75aa0d71466700f00f9a3b9"],"/art/blizzard1.webp":[296744,"6c45c5502f8af6735355dbdfed8766f8bb1caec1a372b31179055a22818314e5"],"/art/epcot.webp":[110528,"0701f3569dad79c7a77155c8656c21ac27e45a91f860cffcdc888a15380e61a6"],"/art/epcot0.webp":[302242,"26f23313cbbf32564da3e48474e12cc9e645c5afc27d3999499f87d9370c9b94"],"/art/epcot1.webp":[292662,"51deb47711ad1712c04b94cee5abaf5ab9687f97d2b97616c729bf1ebb5255c3"],"/art/epcot10.webp":[292050,"f6b3268b53509fcd6e8987ddf61b3dff3889ffd53d4c91058c51e21006efb816"],"/art/epcot2.webp":[275860,"ab13b4f2440dfcec27674e550930b8d36809949db720a93018b585cb9496e7e4"],"/art/epcot3.webp":[296566,"e86119608116bb77c9c6b682618206e4a3896b216cebb226b9c4232ec1f2e40d"],"/art/epcot4.webp":[282532,"f10e6a9779fea294f958bd62018f8de55acdf866200986deadc2a22a129e7d84"],"/art/epcot5.webp":[309892,"ee05c98b2f085ca61115bf2e0e153d0ddbe2349b3afc039ad1a8f37930458d17"],"/art/epcot6.webp":[290534,"c97429e20a0d86e8b46b0c7e75a39837f96895b3bd20888687564909f5199142"],"/art/epcot7.webp":[309304,"71e77f53bd092588b58afa9d5106106c3d6c7de5f25c5cde36f2d4b7f8e1efd6"],"/art/epcot8.webp":[288946,"c12de66e18a5d10c579948fbc212fe4d23c69190cc6c616d4a6125809f192af8"],"/art/epcot9.webp":[296308,"f472bc865a0386963130a2f8768f136f3df527021454c5cd4ff799b3c931665c"],"/art/kingdom.webp":[111526,"6b3467fcb104f74e524da0f6c12b548b34c47e5d31b3bc0b43b796cb8d287eeb"],"/art/kingdom0.webp":[307944,"d62a8234d6169ad5b5f6442607d8371db240f695aee70fc561305a3dbd438182"],"/art/kingdom1.webp":[275744,"629bc47e0c8acc11deac858d6f489bc42a06ec9e30e30be329b14739051c3b42"],"/art/kingdom2.webp":[269128,"db0465d00473a4080a4105b1a1bd3abbdc41c3597a341715e84af31e2344bad6"],"/art/kingdom3.webp":[309338,"0d6888d2c874c75d022335c30274d7302a19175578ee4db64bb5c8e51a77b836"],"/art/kingdom4.webp":[271056,"5dc3c2e16cba4a9f814fa54ff97a6b30822cd277c69f9e91c28bcdc32454f7bc"],"/art/kingdom5.webp":[297904,"22b19a2df970ab0d5644c6bbd37bf148a28c19eaca73b49ccd9481ee76ccba75"],"/art/kingdom6.webp":[286302,"536bd694c013c6ac0b2958a8ccea4b32635eaf5da9efcc83de460ef6bacdeea0"],"/art/kingdom7.webp":[292682,"d9eb0b00abe58d4d079a5bbd52b680c226396cd317cb8a7e915578d2b9d155c2"],"/art/plates.webp":[121794,"803df9487256ec55833ff186a58b07c15657e6d36e58ca33fd24822c038b995b"],"/art/resorts.webp":[48538,"a6bc08a81d6fd37038d1045594c323624571253ebca5f720de2cfc4a1e255995"],"/art/resorts0.webp":[691702,"339711c3982d472aa42066133a486962ab860b1a87c3b28ab6d5cd3271cfbcf1"],"/art/resorts1.webp":[655178,"ccb09bd5f888065e1e81b5bf8cfe923697191b7411609d18f47aa78a241cc971"],"/art/resorts2.webp":[678558,"f1774bf5ac7472503fe5c8b2c0bcf15df91527d1b222c5f6f02c7a03e90e7140"],"/art/resorts3.webp":[674760,"f854fa8e2d6f6ec8991c19715c96c669e71afcbcc9245708d8d11ae11a27e3b7"],"/art/resorts4.webp":[654908,"28d6431dcf28c778712c0de7e4388e6caa35a0c8ae994977cbe7eb2765b69dd7"],"/art/springs.webp":[107978,"376f3632e8aa35eb0a1fabe58dffe059220242f9d6f51efb89f15ac56a3756be"],"/art/springs0.webp":[291970,"f9290b2bdf96e84652e1a87eaafad4434329f6687adeb0b3de289fc2aa04d755"],"/art/springs1.webp":[245506,"8fab537f380dd4b761f34a989f88a8e21ce3b54c802f1038eae630213bd61668"],"/art/springs10.webp":[233086,"aba525c7bb1b398f3a7b12a4ea351d18500fa0750c3bc31b4b5fb83deeb30f51"],"/art/springs2.webp":[294396,"637841697c31dd380ab0070fd42a790da4d601606b7849378463226b19174257"],"/art/springs3.webp":[281690,"f5e52decc950c383bf7cbbbabd806d61593aa4a11f15f3717a3611ce238d0b34"],"/art/springs4.webp":[277682,"09d86076c5df56f94b46c1c72c35c14cdc1f773b192df2320dde5adcd11f3323"],"/art/springs5.webp":[275856,"e72061e983efc7accb163358c132dc7f81fd5dc62c37d8f70e4ab07db324a6da"],"/art/springs6.webp":[238648,"6e45a08ca4ea49b44fc4acd8355be3024a8031232f64146554f7e0359336c186"],"/art/springs7.webp":[238798,"268706b769fb34590641ea6316d25abc06ba06e830e2cc923f0b18667c906d15"],"/art/springs8.webp":[235216,"b3eddae167631e81f2d4fcf9ebd4a34301627f3210b74752fb17a400d2fa4414"],"/art/springs9.webp":[255010,"5fbed4c24eb54415af572a0a026acdb1a7d2a6de3b15ee31753d492a5ffd5fed"],"/art/studios.webp":[117670,"d1d8e586a6127c13d619bc5bf4c63892a1e3667af407da7a28d77418e416ced2"],"/art/studios0.webp":[303034,"fb1a0f73040a00a7ddd3ff2e415684e0b5eb6fc4aa3436a2b50030881a8da306"],"/art/studios1.webp":[263944,"d0ee699d22285d8a512db4b2c471920f6a9cc4e1dbb04a367f04552f465ba5dc"],"/art/studios2.webp":[258362,"f3d1cdf2507d240cafdc4b500e8c779f0ef0e322201df20966b4040c30d8bbf2"],"/art/studios3.webp":[280478,"7552212e58c24d0d9fb72745863a39747cf535f77b04b7d8ffe4f3afb04c694f"],"/art/studios4.webp":[224308,"648b19eeec9a5185c3268e204e4dda8218d7dae19da82664870defe7822777fb"],"/art/studios5.webp":[298730,"5e5d04b7ef79fe0bd35d674fb46e2c43759a9d72f65d301ca13bf3e1779a4590"],"/art/typhoon.webp":[115718,"19a7ad59fad93f63e7ce583432b1286600d93f239d228fcafa9977ebb64999a8"],"/art/typhoon0.webp":[320334,"6a300fd5983ac5f1098f0a8e1c078948bad0a5667d047b83086bf714c6708d8a"],"/art/typhoon1.webp":[280414,"56bb04f6cf652e3f89097855723e5225affe8ecc35324b8b4713a5d8dbd96c18"],"/catalog.js":[424584,"41c0b920e47d87ce32fe39dfaa1e277b2d171f96aa984a166f00ecc5b2e37b0d"],"/day.css":[6103,"971d3851bf6d3b267e15ee795e639672ec18e7cf28f43bb0997c42cfcca7c972"],"/day.js":[9622,"549e397bc05bd263e6de1a21c16dc07a2415ef7f8e31fbb15a390c917d0ba537"],"/explore":[1012237,"76e92d127d71511bf8300828dc6e95518a6e605bf7d3cd90df4f101392b88aa1",1012221],"/field.css":[45979,"ff8c17fbe8ae3f329540bf05e4ca03eea4ed64252e55b0619873a55d35874b1b"],"/field.js":[305470,"e7b6584b2f223f5ee397c6786f15f5705f7803917da150e89b6f41dc77676cd8"],"/icon.svg":[717,"17ff356b8a247a5f8396c04b7a3339c3d1844bc8e9c2a0f95f45944170653f7a"],"/inventory.json":[342382,"052f1e085a47a5ec8c1940ed72f44f2ec6fcf4980c58c914a7c02c69cf1a7ee5"],"/park-day":[2120,"e414b36af74358b6f45cb26165a36bf7aee96db93851ab159c1cfb8c9b2e802f",-1],"/park-hunt.webp":[232360,"957eeaaa00e5d6df4223bef3c3a60dc59e572aab8e54be44ebc6eb0c0800bc9e"],"/park.css":[22452,"9deb1b82cce5054277c8b4a80a003785195c89a2da3ef0bcc7fee863815289aa"],"/park.js":[43947,"6c2d7545497045fdd6bf3ab5fcca2e772d7a4e484818b8de6d9df29609431a5c"],"/parks.js":[107222,"9d38db060778e31d745ca0274d5365178f82df7f89feed2a02806a330fcd70cd"],"/places.css":[3203,"240f2bdfbb3cf09a0b417b525fa590e9f4d6d4cb35dbb82b6435560aebef51a8"],"/places.js":[15647,"cc295bb96cf96cbf0611112c5483af78dd3b3163f7c4df502becb602faabbe7a"],"/plates.css":[428,"ad41bd35e51df1ff2d2df9335a00d07da934ec7870ddf4173514b64ef762a041"],"/plates.js":[19402,"a4510e8a6248f9a12bbc3cf092514457180c00c9a36f1adf80ce9f690756451d"],"/resorts.js":[7558,"9658bd14f8480fcb4b02b973c3ce41813c96c7da82ad50255d23ccb916271d8c"],"/sources":[12051,"0ecddbde47970280cd330b443dea76bcd489a9c228f2e26914446bb472a9879f",-1],"/vanity/AB.webp":[35954,"6d327235b20d3f1b73f6b1350308d82ebde54606226fab6cbf915943da38f79f"],"/vanity/AK.webp":[31846,"5dbfda723ec3295c736a38bacd63957c6ffa6619e2ff020fd177fdc1ba0a2a23"],"/vanity/AL.webp":[32614,"871fa03dedaa49e44f0e930d475280d28151ebca14c74d37f6ee7746a17a362e"],"/vanity/AR.webp":[29306,"12f52c0fed0e971b714dde34dd4975625a694709b2972d0a9391044fbfb14dac"],"/vanity/AZ.webp":[28548,"41cb2cf49679954d09d2bd8a659be9e501136332df851813c090801d68dea862"],"/vanity/BC.webp":[28452,"0a448925e7625c94dd474951a96169ca91f9759d8a60c689efe9444a5168edd3"],"/vanity/CA.webp":[30584,"de6a55222496d871066365950ae660ed24e219f4a1390acc3f6007db5108485a"],"/vanity/CO.webp":[29164,"7ea309757988630525d9b5610e69028070d97279e5e158487bd32f624f8f81fc"],"/vanity/CT.webp":[32160,"66e64af46ab2483241fba5083dcace38b5cf8b76f17b866b469d34a423bc51d6"],"/vanity/DC.webp":[40022,"012e10f56a48953198e174da7b8c0c0b3de570a68619a9f45800924746d8539b"],"/vanity/DE.webp":[26552,"4d84f392c33fa841f85eeabd3b02ecd04bc105099ef0778642a75ac23fa1ba42"],"/vanity/FL.webp":[23648,"741a4d5d5ab635d79d9351349dd57828d444136f698324eca57dd9340d5a2392"],"/vanity/GA.webp":[37606,"a953cf3acb5efc30e9c9ea14a26a43cf406a82fb2f24f6887cf47fa330cd1222"],"/vanity/HI.webp":[23534,"1c970ce567d81183e1bf6e37443367615412b8a3036a9f643e84ea9ad94393dd"],"/vanity/IA.webp":[25838,"2c858cb473e117cbef3c17bdb3359155b78572216c82833350aad5b6d25eae0c"],"/vanity/ID.webp":[30782,"065eb625a88f8d724f0fc6edd707985349f42201543744188510e841af9c5d4d"],"/vanity/IL.webp":[25978,"43f006099614cf49064274901984d4f2de1723f183f21753794d636672c59c59"],"/vanity/IN.webp":[29392,"9d912bef0bf9d1e8e01ddf9230f055830c2f619f083d90a9922b2d1344fec9cf"],"/vanity/KS.webp":[37618,"7c23d93e7e80c890ae21681a1564f16d410b680f0b1b78dbe0ab451315f76d79"],"/vanity/KY.webp":[30966,"ff5c68c18c093c8ef08b24dfcd0806c6fb58f606e35b4fac8dbf04409b52ccb6"],"/vanity/LA.webp":[35892,"b6c36a557535380c7361354f0e4a84bd82e2fa8a652f851077cf249a06477e25"],"/vanity/MA.webp":[30942,"09aebf2b6a54d5b989ac13d9dea2e97b12e0a877aa6361ea1f61bddcc4e21b4b"],"/vanity/MB.webp":[31490,"456dda8d51167404875688f8e171f6f1303a3979e53314f16a4c8cebcae1b194"],"/vanity/MD.webp":[30426,"a2a036c31518c967a8c7f0a766fc3c5a41d4b0a5c643aebb27538bc6efd86ed5"],"/vanity/ME.webp":[31012,"0757b7ed380087f11c568c7f6b1a4d2a7739f986b1f77285cc50c8ed13ae6639"],"/vanity/MI.webp":[24158,"fcf93255c9f42057a4b633333933b8cd1c22d3e192f8516f166478d8a6414fa6"],"/vanity/MN.webp":[24486,"b30b08f7812ecd0742298dd3ce6baa4d2ee10fc327aeeee7af9e511bdb2a7ee0"],"/vanity/MO.webp":[39276,"5c9ed8707be420ccd882920d03a64c7d90c5a6520f71c2a5aefda3d56eb01ce6"],"/vanity/MS.webp":[28508,"dc5138ede8dded4c4494001e9effb3d7834d41306a6c640a1633ebac67244e0c"],"/vanity/MT.webp":[30244,"b21aaca4381e0b4300b89b43f9060bf2f25e71b0f18e255497e3b16cf5c62710"],"/vanity/NB.webp":[31266,"f53496c0a1a3b5ed64a52086d3c11cad31dba1db4c881afa014b3a917472a38e"],"/vanity/NC.webp":[34308,"b170f435ec34632b20b472a08e9f1ff46c23de1ddc0599f637bb0b445b6eb738"],"/vanity/ND.webp":[37614,"c96836863acba88cdb162bc3887eb284bb734fec6eb1c3397c4dbe5a30c23f8b"],"/vanity/NE.webp":[36086,"d4e9bd8764e4711573c498ba56c57ac8a81ab544e1be4a0f27d2cf5e1548439c"],"/vanity/NH.webp":[29988,"ebc570e8d16a0710d44957f5bf05965ea855b9d9432c9c757128fdbe3959d3ba"],"/vanity/NJ.webp":[28038,"81f8444c5b3f9c988b6e79d9bc92573db8591a505e8577b765343bf4234046b8"],"/vanity/NL.webp":[31020,"482e1477fe03a9115b4dc206dee1c694660a254abd5f57ccfb586847e3191c29"],"/vanity/NM.webp":[23704,"56b15c69f76a97999ee6a79ddf49e26af875965ceed4b6a6bdb6d72359a19a51"],"/vanity/NS.webp":[29268,"6112bc1a06c935c396f7b875910178fc27443d188e437bc734b7f7e81eede1b4"],"/vanity/NT.webp":[39860,"244e22f81fa54890514740c50e9dc98b0beea5245c0e83e095e2b8ca29b33222"],"/vanity/NU.webp":[37414,"a0b49d5dd968c99169242e6ecdfda9a08effa8349933915dfe07fb5f5961ecfa"],"/vanity/NV.webp":[28194,"d4c0ee6f045b5cd8e8e416591ad28d458b5913c7ed43df12eb25390a57fb0597"],"/vanity/NY.webp":[31572,"805f37ea4b9e84e27806705697c23497eecf21a3d4d3b0ec80b10828972f2f76"],"/vanity/OH.webp":[48508,"8e23ee5d196fefb17dc7b8334a4404c3aa8c45810da6305265c700fb92bf0b28"],"/vanity/OK.webp":[26300,"382dd0e1011d8ac181868927d418c49bc3889f4147eff06e3bea874d93ee6170"],"/vanity/ON.webp":[27394,"069889f654c6d0a86b4dcf6468e513ea48dcc68458f0b08e0991da91b103b9e3"],"/vanity/OR.webp":[31034,"5899177445e75ba335e0cca2ad65304349a0ecd21737c09f133769c120df471d"],"/vanity/PA.webp":[26536,"210c12b8b4d28d78c19d8bd0ed62e342a378be370622c6c39e9576f1552112e8"],"/vanity/PE.webp":[46346,"7a5daa91a4b854db094a5b90a7bff830891a584f2c13247a7540254c5beaf80f"],"/vanity/QC.webp":[35742,"0ec6897045bf3f2c570c79224d9460b77c25fcb6523de213524f762c5a6ce3f6"],"/vanity/RI.webp":[23918,"84c2f2114f93a9b1eb56e8ed4995db4072dcbe063ff55334559df57ecea4ced3"],"/vanity/SC.webp":[25576,"f6cccfec766747c8c5d07507f9899d11eb07b63b6cb2e67784f1bb8abebcaae0"],"/vanity/SD.webp":[45170,"380e78c3d9b0b6d6a0f258f90e8259fd7d54e367e40e8a9992e5c1d81c0c7563"],"/vanity/SK.webp":[25868,"930b9c27b6c734b2e2d2fb4b0dd4faedb5538d61d408f3bbacba1b20a25b8176"],"/vanity/TN.webp":[24068,"21d0576f03b436a0035f094c4d4e2c6107a91f009a3eb6989b0943ec30be1751"],"/vanity/TX.webp":[16786,"d5f1c075552cc793468e114641e4563c3d8b5ea241d5aaecacfbc444dcbcecdc"],"/vanity/UT.webp":[30194,"9162f2cf184cf121540928108da0f8825d8cafef50349835b85f55f4ed0ff82b"],"/vanity/VA.webp":[25050,"b918bbb504f1df1d6f6de0b8e71c6906736ca4d652e692116711c4c6b056552f"],"/vanity/VT.webp":[28740,"a02ffaab7a3cde064d444c82837b9fc637461f012fe22d3c55dd5862ff46f0a6"],"/vanity/WA.webp":[34230,"e52603140176ccecf8b60ac14782dcec7370720edd3b1f9edf1c414f173d25bf"],"/vanity/WI.webp":[25600,"3dc038a3561b2a83ab6d47f51e176c94d4405c923e02f71b96c2d4b14c368479"],"/vanity/WV.webp":[28576,"dd97bf102657d71424a0af50d5ecc05727c4ce0da2a8274c818b110d2b27c0e0"],"/vanity/WY.webp":[29536,"0c785c6a0839ee1e089570fd6cdf425e6f8e4fbbe6bf859141d8345f22a4a6cd"],"/vanity/YT.webp":[32658,"86ee86db266ccda32494e14e5c9489361d6cd3a784e29a3b381fc7117032a7e8"],"/waits.js":[13863,"4349b40b9d56a1387b61652d608f64555a460d37488a4269ecbf1d5d75885e64"]};
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    if(shell.length!==Object.keys(expected).length||shell.some(path=>!expected[path]))
      throw Error('Review offline inventory')
    const store=await caches.open(cacheName)
    try{
      // A temporary network failure or one stale edge response must not
      // discard every other download. Never expose a mixed offline build.
      const pending=[...shell]
      async function stage(){
        while(pending.length){
          const path=pending.shift()
          for(let n=0;n<3;n++){
            try{
              const url=n?path+'?retry='+encodeURIComponent(cacheName)+'-'+n:path
              const response=await fetch(url,{cache:'reload'})
              const result=await inspectAsset(path,response.clone(),expected[path])
              if(!acceptedAsset(result))throw Error('Incomplete release at '+path+' ('+result+')')
              await store.put(path,response)
              break
            }catch(error){
              if(n===2){pending.length=0;throw error}
              await new Promise(resolve=>setTimeout(resolve,350*(n+1)))
            }
          }
        }
      }
      const tasks=await Promise.allSettled(Array.from({length:8},stage))
      const failed=tasks.find(x=>x.status==='rejected')
      if(failed)throw failed.reason
      if((await store.keys()).length!==shell.length)throw Error('Unexpected cached routes')
    }catch(error){
      await caches.delete(cacheName)
      throw error
    }
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Status is requested only by our own windows. On the hosted build the
// expected asset index also lets a user replace an evicted response safely.
let pendingRepair
async function offlineSummary(repair) {
  const store=await caches.open(cacheName)
  const missing=async()=>{
    const keys=new Set((await store.keys()).map(r=>r.url))
    return shell.filter(path=>!keys.has(new URL(path,self.location.origin).href))
  }
  let absent=await missing()
  if(repair&&absent.length&&typeof expected==='object'){
    if(!pendingRepair)pendingRepair=(async()=>{
      const todo=[...absent]
      async function fill(){
        while(todo.length){
          const path=todo.shift()
          try{
            const response=await fetch(path,{cache:'reload',signal:AbortSignal.timeout(12000)})
            if(acceptedAsset(await inspectAsset(path,response.clone(),expected[path])))
              await store.put(path,response)
          }catch{}
        }
      }
      await Promise.all(Array.from({length:4},fill))
    })().finally(()=>{pendingRepair=null})
    await pendingRepair
    absent=await missing()
  }
  return {version:cacheName.slice(prefix.length),present:shell.length-absent.length,total:shell.length}
}
self.addEventListener('message', event => {
  if(event.data?.kind!=='offline-state'||!event.ports[0]||!event.source?.url||
      new URL(event.source.url).origin!==self.location.origin)return
  event.waitUntil(offlineSummary(event.data.repair===true&&event.data.version===cacheName.slice(prefix.length))
    .then(status=>event.ports[0].postMessage(status),()=>event.ports[0].postMessage(null)))
})

self.addEventListener('fetch', event => {
  const {request} = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const entry = request.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname);
  // Sites redirects secondary HTML pages to extensionless URLs. Navigation
  // requests cannot use a redirected response from the offline cache.
  const path = entry ? '/' : url.pathname.replace(/^\/(park-day|sources)\.html$/, '/$1');
  if (!shell.includes(path)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(path);
    if(path==='/explore' && request.mode==='navigate'){
      try{
        const next=await fetch(request,{cache:'no-store',signal:AbortSignal.timeout(6500)})
        if(next.ok)return next
      }catch{}
    }
    return cached || fetch(request);
  })());
});
