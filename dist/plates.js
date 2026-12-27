(() => {
  const designs = [
    // Code, state, plate inscription, stock, lettering, trim, illustration, type.
    ['AL','Alabama','Heart of Dixie','#fff4f8','#b32242','#26796a','cotton','slab'],
    ['AK','Alaska','The Last Frontier','#a9dfff','#172e46','#194e84','north','block'],
    ['AZ','Arizona','Grand Canyon State','#ffc1ad','#762449','#f36968','desert','slab'],
    ['AR','Arkansas','The Natural State','#e4fff9','#9b1940','#508e82','diamond','slab'],
    ['CA','California','The Golden State','#ffffff','#d22243','#243f61','coast','script'],
    ['CO','Colorado','Centennial State','#056451','#ffffff','#ffffff','rockies','block'],
    ['CT','Connecticut','Constitution State','#d0f1ff','#23496c','#7ba5b1','tide','classic'],
    ['DE','Delaware','The First State','#133c78','#bcefff','#bcefff','first','block'],
    ['FL','Florida','Sunshine State','#edfff6','#205b45','#df8041','citrus','slab'],
    ['GA','Georgia','Peach State','#ffe7de','#263f39','#ce7950','peach','classic'],
    ['HI','Hawaii','Aloha State','#effcff','#36585c','#659dad','rainbow','block'],
    ['ID','Idaho','Famous Potatoes','#f0f4ff','#383e57','#ac4240','redPeak','block'],
    ['IL','Illinois','Land of Lincoln','#e5edf1','#2d4871','#b14b43','city','classic'],
    ['IN','Indiana','Crossroads of America','#ffedef','#303f49','#b25a3a','race','block'],
    ['IA','Iowa','The Hawkeye State','#e7edda','#39533d','#8da064','farm','slab'],
    ['KS','Kansas','The Sunflower State','#edf2e1','#344e66','#c99a37','flower','block'],
    ['KY','Kentucky','Bluegrass State','#ddebf1','#2a5274','#529087','pasture','classic'],
    ['LA','Louisiana','Sportsman’s Paradise','#f2eaff','#614373','#b9974e','lily','classic'],
    ['ME','Maine','Vacationland','#eaf4ff','#334a35','#4f705e','woods','slab'],
    ['MD','Maryland','Old Line State','#fff3e9','#252d30','#cba343','flag','classic'],
    ['MA','Massachusetts','The Spirit of America','#f8faff','#9b363b','#304d78','patriot','classic'],
    ['MI','Michigan','Great Lakes State','#234c6a','#f6e8bd','#e7bf69','lakes','block'],
    ['MN','Minnesota','Land of 10,000 Lakes','#e4f1f1','#294f71','#5e8d81','lakePine','block'],
    ['MS','Mississippi','The Magnolia State','#e5eeeb','#285777','#f9f0d7','magnolia','script'],
    ['MO','Missouri','Show-Me State','#eff0dd','#345477','#b85140','arch','slab'],
    ['MT','Montana','Big Sky Country','#d9ebea','#294e59','#729180','mountain','slab'],
    ['NE','Nebraska','The Cornhusker State','#eaffed','#77512c','#a4aa61','farm','classic'],
    ['NV','Nevada','The Silver State','#cfe5ed','#314d72','#927fa6','silverPeak','block'],
    ['NH','New Hampshire','Live Free or Die','#ebfff5','#365c43','#7e9a6e','woods','classic'],
    ['NJ','New Jersey','Garden State','#f8de83','#36433a','#a5ae6e','garden','block'],
    ['NM','New Mexico','Land of Enchantment','#36cabe','#a13d2d','#a13d2d','zia','slab'],
    ['NY','New York','The Empire State','#ebf6ff','#243a56','#243a56','city','block'],
    ['NC','North Carolina','First in Flight','#fffaff','#294e77','#bb5146','flight','block'],
    ['ND','North Dakota','Peace Garden State','#e7eddb','#394f53','#89a27a','prairie','slab'],
    ['OH','Ohio','Birthplace of Aviation','#eef1e5','#324b70','#a33e3e','flight','slab'],
    ['OK','Oklahoma','Native America','#a3d8d6','#275664','#b65a40','prairie','block'],
    ['OR','Oregon','Pacific Wonderland','#e1f6fa','#244c43','#679180','fir','slab'],
    ['PA','Pennsylvania','Keystone State','#edf3ff','#25446a','#d6a642','keystone','block'],
    ['RI','Rhode Island','Ocean State','#edf4ec','#2e597b','#86b6c3','anchor','script'],
    ['SC','South Carolina','Palmetto State','#f5e3cf','#344763','#bd7c6d','palmetto','classic'],
    ['SD','South Dakota','Great Faces • Great Places','#eceddb','#3f5550','#988c71','badlands','slab'],
    ['TN','Tennessee','The Volunteer State','#31584a','#f3e9cb','#cccdb4','triStar','script'],
    ['TX','Texas','The Lone Star State','#f4faff','#2b414e','#ab4a43','loneStar','slab'],
    ['UT','Utah','Life Elevated','#f8d5a0','#754731','#bc6a47','mesa','block'],
    ['VT','Vermont','Green Mountain State','#235942','#f8f1da','#c7d5ad','greenPeak','classic'],
    ['VA','Virginia','Old Dominion','#f4f8ff','#2f4670','#a74b3e','patriot','classic'],
    ['WA','Washington','Evergreen State','#e6eeea','#365778','#618d8a','mountain','block'],
    ['WV','West Virginia','Wild and Wonderful','#e5ecff','#355171','#c59a43','bridge','classic'],
    ['WI','Wisconsin','America’s Dairyland','#fff6f7','#a63a36','#589074','barn','block'],
    ['WY','Wyoming','The Equality State','#ffe2b4','#573c28','#9c7546','butte','slab']
  ];

  const canadianDesigns = [
    ['AB','Alberta','Wild Rose Country','#fff2f3','#91384f','#c67889','wildRose','slab'],
    ['BC','British Columbia','Pacific Coast','#deeefc','#164660','#477b74','pacific','classic'],
    ['MB','Manitoba','Prairie Canada','#e8f5ea','#244e43','#69955f','bison','block'],
    ['NB','New Brunswick','Bay of Fundy','#f6f2df','#643b37','#9f4c40','coveredBridge','classic'],
    ['NL','Newfoundland and Labrador','Atlantic Canada','#e8f4f6','#214e67','#b74e45','beacon','block'],
    ['NT','Northwest Territories','Northern Canada','#153855','#f5ffff','#7ad9bd','aurora','block'],
    ['NS','Nova Scotia','Atlantic Canada','#edf4ff','#204773','#648eaa','schooner','classic'],
    ['NU','Nunavut','Arctic Canada','#edf8fc','#2c4e60','#7ba3af','inuksuk','slab'],
    ['ON','Ontario','Great Lakes','#edf4ff','#21477a','#718bac','trillium','classic'],
    ['PE','Prince Edward Island','Atlantic Canada','#edfadf','#355947','#bb664c','redShore','classic'],
    ['QC','Québec','Je me souviens','#fafcff','#164781','#1a57a2','fleurDeLis','classic'],
    ['SK','Saskatchewan','Prairie Canada','#f5f3d6','#235e42','#c69844','wheat','block'],
    ['YT','Yukon','Northern Canada','#f7e7bd','#533a5d','#98709f','fireweed','slab']
  ];
  const districtDesign = ['DC','Washington, D.C.','District of Columbia','#fbf5f4','#223f62','#b33547','district','classic'];

  const font = {
    block: "'Arial Narrow',Impact,'Arial Black',Arial,sans-serif",
    slab: "Rockwell,'Clarendon',Georgia,serif",
    classic: "Georgia,'Times New Roman',serif",
    script: "'Brush Script MT','Segoe Script','Snell Roundhand',cursive"
  };
  const star = (x,y,size,color) => `<path fill="${color}" transform="translate(${x} ${y}) scale(${size})" d="m0-10 2.4 7.2H10L3.9 1.7l2.3 7.5L0 4.7l-6.2 4.5 2.3-7.5L-10-2.8h7.6Z"/>`;
  const pine = (x,y,h,color) => `<path fill="${color}" transform="translate(${x} ${y}) scale(${h/32})" d="M0 0-6 11h3l-6 8h4l-7 9h10v4h4v-4h10l-7-9h4l-6-8h3Z"/>`;
  const line = (d,color,width=2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const fill = (d,color) => `<path d="${d}" fill="${color}"/>`;
  const circle = (x,y,r,color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  const ridge = 'M6 93 24 85 43 87 68 79 89 85 106 83 128 91 157 85 186 89 206 80 228 85 252 77 277 86 294 82V109H6Z';
  const peaks = 'M6 92 29 73 40 78 68 49 88 66 104 59 125 77 143 70 160 78 180 64 195 68 220 48 240 65 254 58 283 82 294 73V110H6Z';
  const mountainInk = (color) => fill(peaks,color) + line('m44 74 24-25 20 17m-36 0 8-2 7-9 4 8 8-2m117 11 24-24 20 17m-34-2 6-1 7-9 3 8 7-2', '#faf2da',2);
  const hills = (color) => fill(ridge,color);
  const blossom = (x,y,color) => Array.from({length:5},(_,i)=>`<ellipse cx="${x}" cy="${y-5}" rx="3.5" ry="5.5" fill="${color}" transform="rotate(${72*i} ${x} ${y})"/>`).join('')+circle(x,y,2.3,'#d3a547');
  const diamonds = (x,y,s,color) => `<g transform="translate(${x} ${y}) scale(${s})">${line('m-18-5 6-7h24l6 7L0 12Zm0 0h36m-22-7-3 7 7 17 7-17-3-7',color,1.8)}</g>`;
  const stars = (ink) => star(137,20,.33,ink)+star(150,18,.5,ink)+star(163,20,.33,ink);
  const archShape = 'M6 109V92l19-5 8-15 11 2 6-19 5 1 4 29 17 2 22 10 23-1 22 5 27-4 22-2 13-8 11-18 13-8 8-11 12 2 7 6 4 21 12 6 16 3 6 6v14Zm222-20h19l-4-14-4-2-5 4Z';
  const flagBand = (ink,trim) => fill('M7 98H293v11H7Z',ink)+Array.from({length:18},(_,i)=>fill(`M${8+i*16} 98h9l-6 11h-9Z`,trim)).join('');
  const wave = (y,c) => line(`M9 ${y}q18-6 36 0t36 0 36 0 36 0 36 0 36 0 36 0 36 0`,c,1.6);
  const top = (w) => `<g opacity=".8">${w}</g>`;
  function art(kind, ink, trim, stock) {
    let scene = '', crest = '', footer = ink, panel = '';
    switch(kind){
      case 'wildRose':
        crest=blossom(150,21,trim);
        scene=hills('#adc4ae')+pine(28,73,27,'#649080')+pine(271,72,28,'#649080');break;
      case 'pacific':
        scene='<g transform="translate(0 47) scale(1 .55)">'+mountainInk(trim)+'</g>'+pine(28,70,35,ink)+pine(272,67,39,ink);
        footer=stock;crest=circle(150,20,7,'#dba452')+line('m131 21h8m22 0h8','#dba452',1.5);break;
      case 'bison':
        crest=fill('m128 22 4-4 7-1 6-4 10 1 4 3 6 2 5-1-1 3-4 2-2 5-4 1-2-3-2 4h-3l1-6-11 1-2 5h-3l1-6-5-1-2 5h-3l2-8-2 1Z',ink);
        scene=hills('#a0bd91')+line('m16 99 6-11 2 10 6-7m237 8 6-13 2 12 6-9',trim,2);break;
      case 'coveredBridge':
        crest=fill('m125 21 6-6h39l6 6-4 1v8h-44v-9Z',trim)+line('m131 27 7-6 7 6 7-6 7 6 8-6',stock,1.5);
        scene=wave(88,'#88aca5')+wave(93,'#88aca5');break;
      case 'beacon':
        scene=wave(89,'#85aebe')+wave(93,'#85aebe')+fill('m20 90 5-24h8l5 24Zm3-25 6-6 6 6Z',trim)+fill('m25 70 0-4h8v4Zm-2 13 1-5h11l1 5Z',stock)+line('m23 66h12',ink,1.5);break;
      case 'aurora':
        scene=['#418f94','#65b8ab',trim].map((c,i)=>line(`M8 ${25+i*3}Q47 ${-3+i*2} 92 ${16+i*3}T180 ${15+i*3}T290 ${19+i*3}`,c,2.4)).join('')+hills('#29576b');
        break;
      case 'schooner':
        crest=fill('m129 25 39-2-6 6-24 1Zm10-3 7-12v12Zm10 0V9l13 12Z',ink)+line('m147 24V10',ink,1);
        scene=wave(88,trim)+wave(92,trim);break;
      case 'inuksuk':
        scene=hills('#b0cbd0')+fill('m245 98 4-11 9 1-4 11Zm16 0-2-11 7-2 5 13Zm-12-13 1-8 15-1 1 9Zm-8-10 2-6 31-1 2 7Zm11-9 1-8 11-1 1 8Z',ink);
        crest=circle(150,21,6,'#d09e59');break;
      case 'trillium':
        crest=Array.from({length:3},(_,i)=>`<path transform="rotate(${120*i} 150 21)" d="M150 22q-6-1-4-8l4-5 4 6q1 6-4 7Z" fill="white" stroke="${ink}" stroke-width="1.15"/>`).join('')+circle(150,21,2.5,'#d19e3e');
        scene=wave(88,trim);break;
      case 'redShore':
        scene=fill('M6 90q21-12 40-10l15 5 29 1 13 4-42 7-55 2Zm288 3-28-11-26 2-19 8 18 5 55 3Z',trim)+wave(98,'#8fb0ad');break;
      case 'fleurDeLis':
        crest=fill('M150 8q-7 9-3 15l2 3h-3q-1-11-8-10-7 2-2 9-1-6 4-5 3 0 4 6h-3v3h6q-1 4-5 3 3 4 7 0l1 4 2-4q4 4 7 0-5 1-6-3h6v-3h-3q1-6 4-6 5-1 4 5 5-7-2-9-7-1-8 10h-3l2-3q4-6-3-15Z',trim);
        scene=line('M17 88h266',trim,2)+line('M35 91h230',trim,.8);break;
      case 'wheat':
        crest=line('m136 27 19-14m-13 9-1-7m5 3 1-7m0 10 7 1m-13 3 8 1m3-10 7-1',trim,2.8);
        scene=hills('#b8bc70')+line('M8 104q29-14 59-15m-38 17q22-11 51-13m156 8q34-2 55-10',stock,1.6);break;
      case 'fireweed':
        crest=line('m139 29 18-19',ink,1.5)+blossom(147,20,trim)+circle(155,13,3,trim);
        scene='<g transform="translate(0 45) scale(1 .58)">'+mountainInk('#957f86')+'</g>';footer=stock;break;
      case 'district':
        crest=star(136,17,.38,trim)+star(150,17,.38,trim)+star(164,17,.38,trim)+line('m130 24h40m-40 4h40',trim,2);
        scene=line('M14 88h272',trim,1.8)+line('M33 92h234',trim,1);break;
      case 'cotton':
        scene = hills('#8cc3ac') + fill('M6 100q33-15 66-9t67 6q42 1 75-7t80 3v17H6Z',trim); footer=stock;
        crest=star(150,20,.55,ink)+line('m119 20h19m24 0h19',ink,1);break;
      case 'north':
        scene='<g transform="translate(0 46) scale(1 .58)">'+mountainInk(trim)+'</g>';footer=stock;
        crest=[[136,20],[141,18],[145,20],[151,22],[156,18],[162,17],[165,13]].map(([x,y])=>star(x,y,.19,ink)).join('');break;
      case 'desert':
        scene=circle(244,71,22,'#ec9e4f')+fill('M6 85h19l7-15h25l6 13 26 6 31-1 18 4 42-6 29 1 12-13h13l4 10 24 1 10-11 9 3 6 12 17 2v19H6Z','#d58c59')+hills('#ba6551')+fill('M28 104V76q0-3 3-3t3 3v12q6 1 6-6v-5q0-2 2-2t2 2v7q0 10-10 10v10Zm2-15q-10 0-10-9v-4q0-4 3-4t3 4v4q0 5 4 4Z',ink);footer='#fff0cd';crest=line('m130 20h40m-34-3h28m-19-3h10',trim,1.8);break;
      case 'diamond':
        crest=diamonds(150,20,.72,trim);scene=line('m9 100h72m138 0h72',trim,2)+diamonds(39,83,.35,trim)+diamonds(261,83,.35,trim);break;
      case 'coast':
        crest=line('M62 22h176',trim,1.5)+line('M73 25h154',trim,.8);
        scene=line('M14 90h272',ink,1.2)+line('m33 93h234',ink,.65);break;
      case 'rockies':
        scene=fill('M6 14h288v31l-21-13-9 4-20-15-21 16-11-6-16 12-21-17-14 7-19-14-17 17-11-7-24 15-15-12-13 8-22-18-19 15-15-10Z','#f7fbff')+line('m8 27 18 11 20-17 20 16m61-3 15-16 18 15m63 3 21-16 20 15', '#a7b9a5',1.25);
        scene+=line('M29 90h242','#e8e8d7',1);break;
      case 'tide':case 'lakes':case 'lakePine':case 'anchor':
        scene=wave(84,trim)+wave(89,trim);crest=stars(ink);
        if(kind==='lakePine')scene+=pine(26,63,29,trim)+pine(276,68,24,trim);
        if(kind==='anchor')crest=line('M150 16v12m-7-8h14m-16 2q2 7 9 7t9-7',ink,2)+circle(150,13,2.5,ink);
        break;
      case 'first': crest=stars(trim);scene=line('m25 83h250',trim,1);break;
      case 'citrus': case 'peach': {
        const fruit=(x,y)=>circle(x,y,7.5,trim)+fill(`M${x} ${y-6}q1-9 10-8-1 7-10 8Z`,'#557a49');
        crest=fruit(150,22);scene=line('M25 92q45-12 72-3m106 0q32-8 72 3','#98ab79',1.4);
        break;
      }
      case 'rainbow':
        scene=['#ed4768','#f89252','#f8d35f','#46be85','#559fe3'].map((c,i)=>line(`M7 ${80+i*4}Q70 ${-17+i*4} 153 ${42+i*4}`,c,4)).join('');
        scene+=hills('#96bfb3');footer='#294f58';break;
      case 'redPeak':case 'silverPeak':case 'mountain':case 'greenPeak':
        if(kind==='redPeak')scene=fill('M6 12h288v12l-25-3-26 6-46-3-27 5-33-2-37 3-35-5-32 1-33-4Z',trim)+hills('#80979c');
        else scene=mountainInk(trim);
        footer=kind==='greenPeak'?ink:'#243c47';if(kind==='greenPeak')footer='#243c36';break;
      case 'city':
        scene=fill('M6 109V89h11V78h8v6h8V71h8v15h7v-6h11v8h9v-5h10v8h15v-4h23v7h50v-4h12v-5h10v5h13V76h10v9h10V66h4v-6h2v6h4v17h11V72h12v11h8v-9h10v14h9v-8h10v29Z',trim);footer=stock;crest=stars(ink);break;
      case 'race':case 'flag':
        scene=flagBand(ink,trim);panel=stock;crest=kind==='race'?stars(trim):line('m132 20h36',ink,2);break;
      case 'barn':case 'farm':case 'pasture':case 'prairie':case 'garden':
        scene=fill('M6 95q43-22 90-7t91 4q44-18 107-2v20H6Z',trim);
        scene+=line('M11 104q30-14 57-14m-40 17q24-12 54-14m169 10 37-9',stock,1);footer=stock;
        if(kind==='barn'||kind==='farm')scene+=fill('M27 94V82l9-7 10 7v12Z',ink)+fill('M34 94v-6h5v6Z',stock);
        crest=kind==='garden'?blossom(150,20,trim):stars(ink);break;
      case 'flower':case 'magnolia':case 'lily':
        crest=blossom(150,20,trim);
        scene=line('M10 102q24-21 44-14m191 0q25-6 45 14',ink,1.5)+blossom(38,89,trim)+blossom(261,89,trim);break;
      case 'woods':case 'fir':
        scene=hills('#b3bb94')+pine(24,62,43,trim)+pine(41,77,28,trim)+pine(259,75,30,trim)+pine(275,54,51,trim);
        crest=kind==='fir'?pine(150,12,18,ink):stars(ink);break;
      case 'patriot':case 'loneStar':case 'triStar':
        crest=kind==='loneStar'?star(150,21,.95,trim):stars(trim);
        scene=line('m18 89h264',trim,2)+line('m31 93h238',trim,.8);break;
      case 'arch':scene=line('M217 98q31-88 62 0',trim,4)+hills('#a4ad8e');crest=stars(ink);break;
      case 'zia':
        crest=circle(150,21,5,trim)+[0,90,180,270].map(a=>`<g transform="rotate(${a} 150 21)">${line('m147 17v-7m3 7V8m3 9v-7',trim,1.5)}</g>`).join('');scene=hills('#cf9345');break;
      case 'flight':
        crest=fill('m132 20 14-2 5-8 2 1-1 7h12l5 2-7 2h-10l2 6-2 1-7-7-13-1Z',trim);scene=line('m16 94q32-14 71-7m124 0q35-9 73 4','#a1b5ae',1.4);break;
      case 'keystone':
        crest=fill('m141 14 18 0-3 13h-12Z',trim);scene=fill('M6 86h288v5H6Z',trim)+fill('M6 91h288v18H6Z',ink);footer=stock;break;
      case 'palmetto':
        scene=fill('M254 99q6-16 6-31l4-1q-1 24-2 32Zm7-31q-8-7-17-2 3-9 15-6-4-8-13-8 8-5 16 5 0-8 5-13 4 4-1 13 10-9 18-4-10 0-16 9 12-4 17 5-11-4-22 2Z',ink)+hills(trim);footer=stock;break;
      case 'badlands':case 'mesa':case 'butte':
        scene=fill(archShape,trim);footer=stock;crest=stars(ink);break;
      case 'bridge':
        scene=line('M11 96h278m-268 0q126-52 256 0m-238 0v-7m22 7V83m22 13V77m22 19V73m23 23V71m23 25V70m23 26V71m23 25V74m21 22V79m22 17V84m23 12v-6',trim,2);panel=stock;break;
    }
    return {scene,crest:top(crest),footer,panel};
  }
  const groups = [['state',designs],['canada',canadianDesigns],['dc',[districtDesign]]];
  const byCode = new Map(groups.flatMap(([,rows])=>rows.map(d=>[d[0],d])));
  window.PLATES = groups.flatMap(([group,rows])=>rows.map(([code,name])=>({code,name,group})));
  const splitNames = {
    NL:['NEWFOUNDLAND','AND LABRADOR'],
    NT:['NORTHWEST','TERRITORIES'],
    PE:['PRINCE EDWARD','ISLAND']
  };
  window.renderPlate = code => {
    const d=byCode.get(code);
    if(!d) return '';
    const [,name,motto,stock,ink,trim,kind,face]=d;
    const {scene,crest,footer,panel}=art(kind,ink,trim,stock);
    const script=face==='script', classic=face==='classic';
    const label=script ? name : name.toUpperCase();
    const width=Math.min(257,Math.max(94,label.length*(script?24:24.5)));
    const size=script?50:label.length>12?39:label.length>9?43:48;
    const lines=splitNames[code];
    const lettering = lines ? lines.map((word,i)=>
      `<tspan x="150" y="${i?83:52}" font-size="32" textLength="${Math.min(228,word.length*20)}" lengthAdjust="spacingAndGlyphs">${word}</tspan>`
    ).join('') : label;
    const hardware=[[26,15],[274,15],[26,105],[274,105]].map(([x,y])=>`<rect x="${x-5}" y="${y-2}" width="10" height="4.5" rx="2.25" fill="#fff" opacity=".63"/><rect x="${x-5}" y="${y-3}" width="10" height="4.5" rx="2.25" fill="#282b27" opacity=".78"/>`).join('');
    return `<svg class="souvenir-plate" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 120" aria-hidden="true" focusable="false"><defs><clipPath id="pt-clip-${code}"><rect x="6" y="6" width="288" height="108" rx="7"/></clipPath></defs><rect x="1" y="1" width="298" height="118" rx="11" fill="${stock}" stroke="#707d91" stroke-width="1.3"/><g clip-path="url(#pt-clip-${code})">${scene}${crest}</g><rect x="5" y="5" width="290" height="110" rx="8" fill="none" stroke="${ink}" stroke-opacity=".67" stroke-width="1.45"/><rect x="8" y="8" width="284" height="104" rx="6" fill="none" stroke="${ink}" stroke-opacity=".21" stroke-width=".7"/><text x="150" y="${script?77:75}" text-anchor="middle" ${lines ? "" : `textLength="${width}" lengthAdjust="spacingAndGlyphs"`} font-family="${font[face]}" font-weight="${classic?700:script?700:900}" font-style="${script?'italic':'normal'}" font-size="${size}" fill="${ink}" stroke="${stock}" stroke-opacity=".67" stroke-width="1.7" paint-order="stroke">${lettering}</text>${panel?`<rect x="${150-motto.length*3.6-7}" y="96" width="${motto.length*7.2+14}" height="12" rx="2" fill="${panel}"/>`:''}<text x="150" y="105" text-anchor="middle" font-family="Arial,sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.55" fill="${footer}">${motto.toUpperCase()}</text>${hardware}</svg>`;
  };
})();
