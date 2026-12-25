// Metros desde Ricardo Molina. U sube hacia Madreselva, V hacia la residencia.
const parcelasCyca=[18941,18942,18985,18986,18990,18991,18992,18993,18996,18997,18998,19032,19033,19034,19044,19045,19046,19047,...Array.from({length:34},(_,i)=>20376+i),...Array.from({length:15},(_,i)=>20361+i)]
const sueloCyca=`
 if(p.x>160.&&p.x<340.&&p.y>270.&&p.y<510.){
  vec2 q=mat2(1.,1.,-1.,1.)*(p-vec2(243.5,477.5))*.70710678;
  float u=q.x,v=q.y;
  vec3 grain=texture2D(roadC,p/3.).rgb;
  float island=length(p-vec2(303.85,428.95));
  bool garden=u>78.&&u<91.-.36*(v+22.)&&v> -32.&&v< -8.;
  bool median=abs(u-3.25)<1.02&&v< -6.&&v> -91.;
  if((u>51.&&u<64.&&v< -147.&&v> -187.)||garden||median||island<6.35){
   float patches=texture2D(roadC,p/8.).r;
   albedo=mix(vec3(.22,.32,.11),vec3(.59,.65,.27),patches)*(.52+grain);
   if(garden){
    float mottling=texture2D(roadC,p*.87).g;
    float shade=smoothstep(1.3,5.,length(q-vec2(81.,-18.))+mottling*2.);
    albedo=vec3(.39,.5,.195)*(.64+grain)*(.62+.52*shade);
   }
   if(island>6.1&&island<6.35)albedo=.49+grain*.32;
  }else if(island<7.45||(u>10.&&u<62.&&v> -3.1&&v< -1.55)||(u>62.&&u<65.&&v> -36.&&v< -3.)){
   vec2 st=q*vec2(4.,8.);
   st.x+=mod(floor(st.y),2.)*.5;
   vec2 joint=abs(fract(st)-.5);
   float shade=fract(sin(dot(floor(st),vec2(19.2,31.7)))*3456.);
   albedo=vec3(.65,.44,.37)*(.65+.16*shade+.58*grain)*(1.-.24*smoothstep(.43,.5,max(joint.x,joint.y)));
  }else if(u>12.&&u<55.&&v>5.3&&v<8.4){
   vec2 line=abs(fract((q-vec2(0.,5.55))/1.85)-.5);
   albedo=vec3(.49,.46,.41)*(.55+grain)+.17*step(.43,max(line.x,line.y));
  }else if(abs(v+40.)<3.65&&u>9.&&u<103.||abs(u-71.)<5.24&&v< -10.&&v> -175.){
   albedo=vec3(.46,.45,.44)*(.85+.52*grain);
   if(abs(u-71.)<5.24&&abs(v+10.)<1.6&&mod(u,.95)<.49)albedo=.68+.28*grain;
   if(abs(u-71.)<.061&&v< -14.&&v> -93.)albedo=.65+.23*grain;
  }else if(u>8.6&&u<10.&&v< -3.&&v> -92.){
   albedo=vec3(.65,.44,.37)*(.62+.62*grain);
  }else if(u>9.&&u<64.&&v> -1.55&&v<5.3){
   albedo=vec3(.5,.495,.49)*(.86+.48*grain);
   if((abs(u-13.)<1.6&&mod(v,.96)<.48)||abs(u-61.)<.16||abs(v-1.9)<.052)albedo=.68+.28*grain;
   if(abs(v+1.42)<.06)albedo=vec3(.82,.62,.28);
  }
 }`
function construirCyca({coche,ladrillo,marco,ventana,aire,farola,arbol,pared,stone,vidrio,persiana,reja,txt,noise,oct}){
 const angle=Math.PI/4, random=seeded(19126)
 const point=(u,v)=>[243.5+(u+v)*Math.SQRT1_2,477.5+(v-u)*Math.SQRT1_2]
 const frame=(u,v,turn=0,y)=>marco(...point(u,v),angle+turn,y)
 const cream=0xead8bc, iron=0x242426, sand=0xc39f78
 // Acabados locales. Los reflejos se dibujan por capas sobre el vidrio.
 const detail=seeded(8261)
 const glass=label('cyCristal',c=>{
  const sky=c.createLinearGradient(0,0,0,512)
  for(const [t,col] of [[0,'#263742'],[.4,'#70858d'],[.68,'#abb8ae'],[.7,'#525e59'],[1,'#202e30']])sky.addColorStop(t,col)
  c.fillStyle=sky;c.fillRect(0,0,512,512)
  for(let i=0;i<6;i++){
   const y=95+detail()*125
   c.fillStyle='#958879';c.fillRect(i*89,y,89,181)
   c.fillStyle='#c2b6a1';c.fillRect(i*89,y,89,5)
   for(let j=0;j<3;j++)for(let k=0;k<2;k++){
    c.fillStyle='#384544';c.fillRect(i*89+11+k*38,y+16+j*51,21,32)
    c.fillStyle='#c6bba7';c.fillRect(i*89+8+k*38,y+43+j*51,29,4)
   }
  }
  for(let i=0;i<1100;i++){
   c.fillStyle=i%3?'#27382685':'#78815c72'
   c.beginPath();c.arc(105+detail()*120*Math.sin(i),245+detail()*125*Math.cos(i),detail()*10,0,7);c.fill()
  }
  c.fillStyle='#18344278';c.fillRect(0,0,512,512)
  for(let i=0;i<512;i+=4){
   c.fillStyle='rgba(232,222,193,'+(.045+.024*Math.sin(i*.12))+')'
   c.fillRect(i,0,4,512)
  }
  const shade=c.createLinearGradient(0,0,0,512)
  shade.addColorStop(0,'#081015de');shade.addColorStop(.24,'#0b141900');shade.addColorStop(1,'#06101365')
  c.fillStyle=shade;c.fillRect(0,0,512,512);noise(c,5300,512)
 },true)
 const blind=label('cyLamas',c=>{
  for(let y=0;y<512;y+=12){
   const g=c.createLinearGradient(0,y,0,y+12)
   g.addColorStop(0,'#1d2023');g.addColorStop(.23,'#666765');g.addColorStop(1,'#393b3e')
   c.fillStyle=g;c.fillRect(0,y,512,12)
  }
  const shadow=c.createLinearGradient(0,0,512,0)
  shadow.addColorStop(0,'#12100dbb');shadow.addColorStop(.15,'#201e1800')
  shadow.addColorStop(.92,'#201e1800');shadow.addColorStop(1,'#12100da1')
  c.fillStyle=shadow;c.fillRect(0,0,512,512);noise(c,13500,512)
 },true)
 const wrought=label('cyForja',c=>{
  c.lineWidth=7;c.strokeStyle='#282527'
  for(let i=0;i<8;i++){
   c.beginPath();c.ellipse(32+i*64,64,28,51,0,0,7);c.stroke()
  }
 })
 function balconyWindow(b,x,y,w,grille){
  b(0x775f4c,x,y,.048,w+.16,2.24,.11,pared)
  b.pl(glass,x,y,.111,w,2.12)
  for(const side of [-1,0,1])b(0xf1ecdf,x+side*w*.49,y,.14,.047,2.16,.06)
  const drop=[.16,.54,1.14,1.98,2.11][Math.floor(detail()*5)]
  b.pl(persiana,x,y+1.06-drop/2,.176,w,drop)
  if(grille)b.pl(reja,x,y,.21,w,2.16,2,0xffffff)
  for(const side of [-1,1])b(cream,x+side*(w/2+.06),y,.1,.11,2.29,.21,pared)
  b(cream,x,y+1.13,.14,w+.23,.12,.29,pared)
 }
 const canvas=label('cycaLona',c=>{
  for(let i=0;i<20;i++){
   c.fillStyle=i%2?'#405938':'#efdbab'
   c.fillRect(i*25.6,0,26,512)
   c.beginPath();c.arc(i*25.6+12.8,490,13,0,Math.PI);c.fill()
  }
  const shade=c.createLinearGradient(0,0,0,512)
  shade.addColorStop(0,'#1a120956');shade.addColorStop(.7,'#fffada22');shade.addColorStop(1,'#29180533')
  c.fillStyle=shade;c.fillRect(0,0,512,512);noise(c,18000,512)
 },true)
 function sign(b,x,y,z,w,name,bg,fg='#fff8e4'){
  const mat=label('cyca'+name,c=>{
   c.fillStyle=bg;c.fillRect(0,0,512,128)
   c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(6,6,500,116)
   const lines=name.split('|')
   lines.forEach((line,i)=>txt(c,line,256,lines.length===1?88:63+i*42,i?30:57,fg,470))
   noise(c,2000)
  })
  b(cream,x,y,z,w,.66,.085)
  b.pl(mat,x,y,z+.05,w,.65)
 }
 const curve=new T.Shape()
 curve.moveTo(-.5,0);curve.bezierCurveTo(-.5,.76,.5,.76,.5,0)
 curve.lineTo(.5,.75);curve.lineTo(-.5,.75);curve.closePath()
 const arch=new T.ExtrudeGeometry(curve,{depth:1,bevelEnabled:false,curveSegments:18})
 function arc(b,x,y,w,z){
  b(cream,x,y,z,w,.97,.22,pared,1,arch)
  for(const side of [-1,1]){
   const edge=x+side*(w/2-.08)
   const base=Math.min(0,b.suelo(edge,z+.11)-.18)
   b(cream,edge,(y+base)/2,z+.11,.19,y-base,.29,pared)
   for(let i=0;i<3;i++)b(cream,edge,y-.16+i*.081,z+.11,.24+i*.055,.08,.32+i*.045)
  }
 }
 function upper(b,count,span,base){
  const step=span/count
  for(const [h,d] of [[3.52,.46],[3.68,.54],[9.91,.73],[10.06,.81]])
   b(cream,0,base+h,0,span,.14,d*2,pared,0)
  for(let i=0;i<count;i++){
   const x=(i+.5)*step-span/2,wide=i%3===2||i===Math.floor(count/2)
   const depth=wide?1.18:.39,w=wide?step-.21:1.64
   for(let floor=0;floor<2;floor++){
    const y=base+3.89+floor*3.06
    balconyWindow(b,x,y+1.16,wide?w-.38:1.24,!wide&&floor===0&&i%4===1)
    b.pl(wrought,x,y+.158,depth+.019,w,.135,2)
    b(0xf1dfc4,x,y-.021,depth/2,w+.14,.053,depth+.08)
    if(wide)for(const side of [-1,1])b(sand,x+side*(w/2+.011),y+1.43,.2,.11,2.89,.42,pared)
    b(cream,x,y-.12,depth/2,w+.1,.22,depth,pared,0)
    b(0xdac6a7,x,y-.24,depth/2,w,.09,depth+.07)
    for(const dy of [.09,.22,.97])b(iron,x,y+dy,depth,w,.04,.04)
    const bars=Math.ceil(w/.135)
    for(let k=0;k<=bars;k++)b(iron,x-w/2+w*k/bars,y+.5,depth,.021,.95,.021)
    for(const side of [-1,1]){
     b(iron,x+side*w/2,y+.97,depth/2,.036,.04,depth)
     for(let j=.16;j<depth;j+=.15)b(iron,x+side*w/2,y+.49,j,.022,.94,.022,stone,2)
    }
    if(wide&&random()<.79){
     const drop=.57+random()*.91
     b.pl(canvas,x,y+2.67-drop/2,.76,w,Math.hypot(drop,1.3),1,0xffffff,-Math.atan2(1.3,drop))
     b.pl(canvas,x,y+2.58-drop,1.41,w,.2)
    }else if(!wide&&random()<.26)aire(b,x+1.18,y+2.22,.02)
    if(random()<.29){
     b(0x964f32,x,y+.17,depth-.14,1.12,.19,.23)
     for(let k=0;k<8;k++)b(k%3?0x47612a:0xb84152,x-.46+k*.13,y+.31+random()*.1,depth-.14,.22,.21,.23,stone,2,sphere)
    }
   }
  }
  for(let x=-span/2+.1;x<span/2;x+=.21)b(0xb87550,x,base+10.18,.54,.205,.18,.64,stone,1,oct,1.34)
 }
 const block=frame(36,-18.6)
 block(sand,0,3.05,0,52.4,14.04,31.2,pared,0)
 block.solid(0,0,52.4,31.2)
 const front=frame(36,-3,0,block.y)
 const streetBase=front.suelo(0,.6)+.25
 upper(front,16,52.4,streetBase)
 front(sand,0,9.98+streetBase/2,-.18,52.4,.22-streetBase,.43,pared,0)
 for(const x of [-24.45,24.45]){
  front(sand,x,streetBase+10.48,-1.62,3.54,1.45,3.64,pared,0)
  front(cream,x,streetBase+11.22,-1.62,3.91,.19,4.02,pared,0)
  front(cream,x,streetBase+10.31,.24,3.53,1,.21,pared,1,arch)
  for(const side of [-1,1])front(cream,x+side*1.67,streetBase+7,.28,.18,6.69,.2)
 }
 const shops=[
  [0,3,0x71915d,'La Pera Limonera|L U D O T E C A','#48643b'],
  [3,4,sand],[4,6,0xb49675],[6,8,0xda497d,'El Rincón|de Silvia','#c53568'],
  [8,10,0xeeeae3],[10,12,sand],[12,15,0xcab08c],[15,16,sand,'Frutería Melaza','#422615']
 ]
 for(const [start,end,color,name,bg] of shops){
  const step=52.4/16,x=(start+end)*step/2-26.2
  front(color,x,.04+streetBase/2,.045,(end-start)*step,6.95+streetBase,.12,pared,0)
  for(let i=start;i<end;i++){
   const u=(i+.5)*step-26.2,ground=front.suelo(u,.6)
   const door=[0,3,5,6,9,10,11,15].includes(i),bottom=ground+(door?.06:.83)
   const top=Math.min(2.47+streetBase,ground+2.86),mid=(bottom+top)/2
   front(iron,u,mid,.14,2.43,top-bottom,.09)
   const shutter=[6,9,11].includes(i)

   front.pl(shutter?(i===6?blind:persiana):glass,u,mid,.201,2.29,top-bottom-.08)
   for(const side of [-1,1])front(color,u+side*1.24,mid,.184,.14,top-bottom+.17,.35,pared)
   front(color,u,top+.076,.184,2.6,.15,.35,pared)
   if(door&&!shutter){
    front(iron,u,mid,.25,.063,top-bottom,.093)
    front(iron,u,top-.46,.25,2.36,.06,.09)
    for(const dx of [-.14,.14])front(0xb7a276,u+dx,bottom+1,.32,.034,.49,.063)
    front(cream,u,bottom,.27,2.48,.105,.51,pared)
   }
   if(i===6||i===7)front(0x302c30,u,ground+.34,.127,3.26,.68,.039)
   if(i===1||i===7||i===15){
    const motif=label('cyLocal'+i,c=>{
     if(i<3){
      c.fillStyle='#9fb65a';c.beginPath();c.arc(256,209,59,0,7);c.arc(256,146,36,0,7);c.fill()
      c.fillStyle='#85a145';c.beginPath();c.ellipse(281,96,31,11,-.5,0,7);c.fill()
      txt(c,'La Pera Limonera',256,335,48,'#ede5cd',442)
      txt(c,'L U D O T E C A',256,385,24,'#ede5cd',380)
     }else{
      for(let j=0;j<90;j++){
       c.fillStyle=['#da7623','#b13129','#a4b53c','#eebc3a'][j%4]
       c.beginPath();c.arc(18+detail()*480,395+detail()*110,9+detail()*13,0,7);c.fill()
      }
      txt(c,i===7?'Silvia':'Melaza',256,235,84,'#f8ead2',440,'italic bold')
     }
    },true)
    front.pl(motif,u,mid,.22,2.23,Math.min(2.23,top-bottom-.1))
   }
   if(!door)front(cream,u,bottom,.27,2.54,.1,.38)
   if(i<4||i>=8)arc(front,u,2.76+streetBase,step,.2)
  }
  if(name)sign(front,x,Math.min(2.95+streetBase,front.suelo(x,.6)+3.28),.49,Math.min(4.4,(end-start)*step-.1),name,bg)
 }

 for(const [u,v,turn,len] of [[9.8,-18.6,-Math.PI/2,31.2],[62.2,-18.6,Math.PI/2,31.2],[36,-34.2,Math.PI,52.4]]){
  const b=frame(u,v,turn,block.y)
  upper(b,Math.round(len/3.3),len,0)
  for(let i=0;i<Math.round(len/3.3);i++){
   const x=(i+.5)*len/Math.round(len/3.3)-len/2
   if(u===9.8&&i<4){
    b(0x71915d,x,1.3,.04,3.47,4.4,.09,pared)
    b.pl(vidrio,x,1.35,.12,2.4,1.86)
    arc(b,x,2.76,3.47,.14)
   }else if(u===9.8&&i===8){
    b(0xe4aa51,x,2,.05,3.48,3,.12,pared)
    b.pl(vidrio,x,1.69,.13,2.2,1.55)
    sign(b,x,2.98,.2,2.64,'Panadería|Molino','#285884')
   }else ventana(b,x,2.13,.02,1.66,1.26,true)
  }
 }
 // Fachada escalonada de Nueva Vida, con vestíbulo retranqueado.
 const home=frame(33.5,7.85,Math.PI-.018)
 for(const [x,w,h,z] of [[-12.5,17,7.65,0],[10.5,21,5.1,0],[-2,4,7.65,-1.7]]){
  home(0xe2ceb6,x,h/2-.65,z-2.85,w,h+1.3,5.7,pared,0)
  home(0x555357,x,.04,z,w,1.94,.09,pared,0)
  home(0xc8b79e,x,h,z-2.85,w,.11,5.91,stone,0)
  home.solid(x,z-2.85,w,5.7)
 }
 home(0xe2ceb6,-2,5.4,-.83,4,4.5,1.8,pared,0)
 // El pórtico tiene un fondo de 1,70 m, con jambas de piedra y puerta acristalada.
 home.pl(glass,-2,1.52,-1.62,3.8,3)
 for(const x of [-3.88,-3.05,-2,-.95,-.12])home(0x23312f,x,1.52,-1.56,.075,3.04,.12)
 for(const y of [.11,1.02,2.42,3.02])home(0x243633,-2,y,-1.55,3.88,.078,.11)
 for(const x of [-2.13,-1.87])home(0xc0b29a,x,1.13,-1.44,.032,.51,.054)
 home(0xdacdb9,-2,.025,-.75,4,.09,1.91,pared)
 for(const x of [-3.97,-.03]){
  home(0xb9a892,x,1.56,-.78,.09,3.12,1.68,pared)
  for(let i=1;i<=5;i++)home(0x96846f,x, i*.51,-.78,.098,.014,1.68)
 }
 const letters=label('cyNuevaVida',c=>{
  c.textAlign='left';c.font='bold 83px Arial'
  c.fillStyle='#0a3267';c.fillText('Nueva Vida',5,78,496)
  c.font='bold 36px Arial';c.fillText('Residencia de Mayores',8,119,490)
 })
 home.pl(letters,-1.61,3.83,.112,2.94,.83)
 for(const x of [-.04,.27])home(x<0?0x284568:0xa23e35,x,3.71,.105,.29,.26,.08)
 for(const y of [2.28,2.75]){
  home(iron,.45,y,.09,.58,.41,.09)
  home(0xefe9d8,.45,y,.15,.52,.36,.043)
  for(let i=0;i<5;i++)home(0x847968,.45,y+.085-.04*i,.177,.34,.009,.01)
 }
 for(const [x,w,h] of [[-12.5,17,7.65],[-2,4,7.65],[10.5,21,5.1]]){
  for(const y of [3.41,h-.64])home(0xbeab94,x,y,.085,w,.019,.016)
  home(0xe4d6c1,x,h,.09,w,.09,.23)
 }
 function reveal(x,y,w,h){
  home(0x594a40,x,y,.045,w+.14,h+.13,.1)
  home.pl(glass,x,y,.108,w,h)
  for(const side of [-1,1]){
   home(0xd1bda2,x+side*(w/2+.065),y,.15,.12,h+.18,.32,pared)
   home(iron,x+side*w*.49,y,.129,.038,h,.06)
  }
  home(0xe5d5ba,x,y-h/2-.05,.18,w+.28,.08,.42)
  home(0xc9b49b,x,y+h/2+.063,.135,w+.26,.12,.31,pared)
 }
 for(const x of [-18,-15.4,-12,-9.6,-5.7]){
  for(const y of [1.94,5.29]){
   const h=y>3?2.16:1.75
   reveal(x,y,1.03,h)
   const drop=h*(.46+detail()*.54)
   home.pl(blind,x,y+(h-drop)/2,.153,1.02,drop)
   home(iron,x,y+(h/2-drop),.17,1.04,.048,.057)
   if(y>3)for(let k=0;k<3;k++)home(iron,x,y-.82+k*.26,.27,1.09,.043,.05)
  }
 }
 for(const [x,w] of [[2,2.12],[5.2,2.16],[11.3,6.99],[16.8,2.23],[19.65,2.15]]){
  reveal(x,1.71,w,.57)
  const panes=Math.round(w/1.14)
  for(let i=1;i<panes;i++)home(iron,x-w/2+i*w/panes,1.71,.172,.051,.59,.08)
 }
 const bench=frame(31.6,7.23,Math.PI)
 for(let i=0;i<6;i++){
  bench(0x594334,0,.47,i*.085,1.82,.05,.077)
  bench(0x594334,0,.55+i*.085,-i*.018,1.82,.076,.05)
 }
 for(const x of [-.68,.68]){
  bench(iron,x,.42,.22,.066,.059,.52)
  for(const z of [.02,.4])bench(iron,x,.21,z,.052,.47,.055,stone,1,box,z>.1?-.22:.22)
  bench(iron,x,.76,-.07,.05,.68,.043,stone,1,box,-.21)
 }
 bench.solid(0,.22,1.85,.48)
 for(const u of [14,35,58])farola(...point(u,-1.9))
 for(let i=0;i<9;i++)arbol(...point(3.2,-10-i*9.5),4.8+random()*2,'palma')
 for(const v of [-17,-47,-76])farola(...point(3.25,v),6,true)
 for(const [u,v,h] of [[80,-28,13],[84,-29,11],[87,-27,14],[90,-26,13]]){
  arbol(...point(u,v),h,'palma')
  const trunk=frame(u,v)
  for(let i=0;i<h-.24;i+=.19){
   const w=.43+.19*Math.exp(-i)+detail()*.045
   trunk(detail()<.5?0x926b46:0x755539,0,i,0,w,.135,w,pared,1,oct,.06,0,i*3)
  }
  for(let i=0;i<26;i++){
   const a=i*2.4
   trunk(i%2?0x907247:0x735232,.38*Math.sin(a),h-.54,.38*Math.cos(a),.18,1.05+detail(),.14,stone,1,oct,-.25,0,a)
  }
 }
 // Strelitzias. Se curva la lámina desde el pecíolo y se recorta cada borde.
 const blade=new T.PlaneGeometry(1,1,8,16)
 const pos=blade.attributes.position
 for(let i=0;i<pos.count;i++){
  const t=pos.getY(i)+.5,x=pos.getX(i)
  pos.setXYZ(i,x,t-.25*t*t*t,.57*t*t+Math.abs(x)*.105)
 }
 blade.computeVertexNormals()
 const leaf=label('cyStrelitzia',c=>{
  for(const side of [-1,1]){
   let cut=0
   for(let y=0;y<510;y+=2){
    if(detail()<.036)cut=detail()*.82
    const width=235*Math.pow(Math.sin(Math.PI*y/512),.58)*(1-cut)
    cut*=.73
    const g=c.createLinearGradient(256,y,256+side*width,y-46)
    const light=side===1?6:0
    const tone=24+light+detail()*9
    g.addColorStop(0,'hsl(80,43%,'+(tone+9)+'%)')
    g.addColorStop(.21,'hsl(96,42%,'+tone+'%)')
    g.addColorStop(1,'hsl(93,39%,'+(tone-6)+'%)')
    c.strokeStyle=g;c.lineWidth=3.5;c.beginPath();c.moveTo(256,y)
    c.quadraticCurveTo(256+side*width*.66,y-13,256+side*width,y-width*.21);c.stroke()
   }
  }
  c.fillStyle='#adc06b';c.beginPath();c.moveTo(256,0);c.lineTo(263,512);c.lineTo(249,512);c.fill()
 },true)
 const foliage=label('cyFicus',c=>{
  for(let i=0;i<1250;i++){
   const a=detail()*Math.PI*2,r=(185+29*Math.sin(a*7)+16*Math.cos(a*11))*Math.sqrt(detail())
   const x=256+Math.cos(a)*r,y=254+Math.sin(a)*r
   c.fillStyle='hsl('+(74+detail()*39)+',42%,'+(19+detail()*26+(260-y)*.036)+'%)'
   c.beginPath();c.ellipse(x,y,3+detail()*6,6+detail()*10,a,0,7);c.fill()
  }
 },true)
 const ficus=frame(81,-18)
 ficus(0x75543a,0,1.58,0,.91,3.38,.85,pared,0,oct)
 ficus.solid(0,0,.85,.85)
 for(let i=0;i<12;i++){
  const a=i*2.4,x=Math.sin(a),z=Math.cos(a)
  ficus(0x745139,x,3.73,z,.29,3.9,.31,pared,1,oct,.63,0,a)
  ficus(0x886141,x*.58,.19,z*.58,.22,1.54,.26,pared,1,oct,1.27,0,a)
  for(let j=0;j<7;j++){
   const d=1.1+detail()*2.7
   ficus(0xffffff,x*d,4.5+detail()*3.71,z*d,3.21,3.05,1,foliage,1,leafPlane,detail()*1.9-.94,.18,a+j)
  }
 }
 const pine=frame(88,-20)
 pine(0x664c39,0,6.65,0,.29,13.4,.29,pared,0,oct)
 pine.solid(0,0,.29,.29)
 for(let j=0;j<17;j++){
  const radius=2.35-j*.123
  for(let k=0;k<8;k++){
   const a=k*.785+j
   pine(0x829e77,Math.sin(a)*radius*.57,3.74+j*.62,Math.cos(a)*radius*.57,radius*.98,.73,1,foliage,1,leafPlane,.46,.13,a+Math.PI/2)
  }
 }
 arbol(...point(88,-13),6.4)
 for(let i=0;i<18;i++){
  const a=i*2.4,r=Math.sqrt(i)*.63
  const b=frame(82+Math.cos(a)*r,-11+Math.sin(a)*r,a)
  const h=1.1+detail()*2.87
  for(let j=0;j<13;j++){
   const az=j*2.4,tilt=.015+j*.074+detail()*.25
   const stem=h*(1-j*.057)
   const offset=.17*stem
   const x=Math.sin(az)*offset,z=Math.cos(az)*offset
   b(0x757543,x/2,stem/2,z/2,.078,stem*1.03,.078,stone,1,oct,.17,0,az)
   b(j>9&&detail()<.65?0xed8843:j%3===0?0xc1cf9f:0xffffff,x,stem,z,.54+detail()*.42,2.1+detail(),1.82,leaf,1,blade,tilt,0,az)
  }
 }
 // Franja de césped irregular y plantas jóvenes al pie de las palmeras.
 const turf=label('cyHierba',c=>{
  for(let i=0;i<850;i++){
   const x=detail()*512
   c.fillStyle='hsl('+(64+detail()*34)+',39%,'+(23+detail()*29)+'%)'
   c.beginPath();c.moveTo(x,512);c.lineTo(x+detail()*90-45,detail()*430)
   c.lineTo(x+8,512);c.fill()
  }
 },true)
 for(let i=0;i<510;i++){
  const u=78.2+detail()*9,v=-31.8+detail()*23
  if(u>90.5-.36*(v+22))continue
  const grass=frame(u,v,detail()*Math.PI)
  grass.pl(turf,0,.035,0,.87,.12+detail()*.1,2,0xa7ac79)
 }
 for(let i=0;i<4;i++){
  const b=frame(75.4,-23+i*1.86,-Math.PI/2)
  const color=i===3?0x38895d:0x214591
  b(color,0,.57,0,1.55,1.14,1.27,stone,1,i===3?oct:box)
  b(color,0,1.12,0,1.57,i===3?1.39:.62,1.31,stone,1,sphere)
  b(iron,0,1.29,.53,.42,.18,.12)
  if(i<3)b(0xd4d3c6,0,1.06,0,1.57,.056,1.3)
  b.solid(0,0,1.55,1.27)
 }
 for(const [x,z,h] of [[304,429,3.9],[301,430,1.4],[307,427,1.5]])arbol(x,z,h,'palma')
 for(const [id,u,v,targetU,targetV] of [['cyC',25,2,36,-3],['cyR',39,1.5,35,8],['cyJ',68,-6,84,-20],['cyP',12,-40,40,-40],['cyM',70,-34,71,-80],['cyA',6,-8,6,-40],['cyJac',115,-49,130,-66]]){
  $(id)?.addEventListener('click',()=>{
   const [x,z]=point(u,v),[tx,tz]=point(targetU,targetV)
   enter(x,z,Math.atan2(x-tx,z-tz));pitch=.19
  })
 }

 // Galerías y pasamanos de la residencia en el lateral que baja desde la glorieta.
 const wing=marco(...point(52.9,16.3),angle+Math.PI/2+.29,home.y)
 for(const y of [2.4,5.55]){
  for(let i=-2;i<=2;i++)wing.pl(glass,i*1.98,y,.08,1.9,1.96)
  wing(0xe4cfb2,0,y-.81,.62,10.6,1.03,.22,pared,0)
  wing(cream,0,y+.99,.32,10.6,.18,1.38)
  for(const x of [-5,0,5])wing(cream,x,y,.54,.22,2.4,.22)
 }
 const emblem=label('cySol',c=>{
  c.beginPath();c.arc(256,256,247,0,7);c.clip()
  const g=c.createLinearGradient(0,0,0,310)
  g.addColorStop(0,'#ffde40');g.addColorStop(1,'#ed5b25')
  c.fillStyle=g;c.fillRect(0,0,512,512)
  c.fillStyle='#459adb';c.beginPath();c.moveTo(0,234)
  for(let x=0;x<=512;x++)c.lineTo(x,264+53*Math.sin(x*.038))
  c.lineTo(512,512);c.lineTo(0,512);c.fill()
 },true)
 home.pl(emblem,-3.59,3.8,.24,.77,.77)
 for(const x of [-14.45,-7.12]){
  home(cream,x,5.69,.13,.076,3.8,.08)
  home(cream,x+.61,3.82,.13,1.29,.073,.08)
 }
 for(const x of [-4.47,.5])home(0xba9a60,x,1.68,.1,.51,.39,.07)
 function building(u,v,width,depth,h,color){
  const b=frame(u,v)
  b(color,0,h/2-2.6,0,width,h+5.2,depth,pared,0)
  b.solid(0,0,width,depth)
  b(cream,0,h,0,width+.44,.23,depth+.44,stone,0)
  b(0xa8593a,0,h+.16,0,width+.28,.14,depth+.28,stone,0)
  return b
 }
 function row(b,len,groundWindows=true){
  const n=Math.round(len/3.45)
  upper(b,n,len,0)
  if(groundWindows)for(let i=0;i<n;i++){
   const x=(i+.5)*len/n-len/2
   ventana(b,x,1.99,0,1.48,1.28,true)
   b(0x9e5437,x,2.8,.18,1.85,.1,.46,stone,1,box,.29)
   b.pl(reja,x,.54,.09,1.45,.32)
  }
 }
 for(const [u,w] of [[21.75,22.5],[51.1,22.2]]){
  const b=building(u,-69,w,48,10.1,sand)
  row(frame(u,-45,0,b.y),w)
  row(frame(u,-93,Math.PI,b.y),w)
  for(const v of [-81,-57]){
   const side=frame(u+(u>30?1:-1)*w/2,v,u>30?Math.PI/2:-Math.PI/2,b.y)
   row(side,24,u<30)
   if(u>30){
    for(let i=-2;i<=2;i++){
     side.pl(i%2?persiana:vidrio,i*4.6,1.39,.12,3.68,2.58)
     side(cream,i*4.6,2.89,.12,4,.65,.14)
    }
    if(v===-57)sign(side,8.7,2.9,.26,4.2,'CARNICERÍA IBÁÑEZ','#313138')
    else sign(side,0,2.9,.26,4.2,'GESTORÍA LOURDES DÍAZ|ASESORÍA FISCAL, LABORAL Y CONTABLE','#362b47')
   }
  }
 }
 const gate=frame(36,-45)
 gate(sand,0,1.54,-.48,7.6,3.81,.94,pared,0)
 gate(0xaa6347,0,3.56,-.39,8,.21,1.49)
 gate.solid(0,-.48,7.6,.94)
 for(const x of [-2.5,0,2.5]){
  gate(0x4c3b31,x,1.32,.04,2.27,2.62,.08)
  gate.pl(reja,x,1.31,.1,2.24,2.61)
  arc(gate,x,2.64,2.51,.13)
 }
 const white=building(48,-124.5,28,39,10.2,0xf2e5cf)
 const facade=frame(62,-124.5,Math.PI/2,white.y)
 for(let i=-5;i<=5;i++)for(let floor=0;floor<3;floor++){
  const y=1.81+floor*3.1
  if(Math.abs(i)===4)facade(iron,i*3.3,y,.06,.91,.91,.12,stone,1,oct,Math.PI/2)
  else ventana(facade,i*3.3,y,.06,1.37,1.42,floor===0||Math.abs(i)===3)
 }
 for(const x of [-3,-1,1,3])facade(cream,x,1.53,.61,.31,3.16,.33)
 facade(cream,0,3.14,.36,7,.32,1.46)
 facade.pl(vidrio,0,1.52,.23,2,2.96)
 // Viviendas adosadas con escalera exterior y torreones de ladrillo.
 for(const v of [-51.5,-62.5,-76.5,-88.5]){
  const house=building(93.5,v,29,8.6,9.34,v===-51.5?0xf9f4e9:0xe9c78e)
  const end=frame(79,v,-Math.PI/2,house.y)
  end(0x807566,0,.03,.05,8.6,1.85,.13,pared)
  for(const x of [-2.89,2.89])for(let j=0;j<3;j++)ventana(end,x,1.82+3*j,.08,1,1.29,true)
  end(0xba835b,0,6.51,.19,3.42,8.29,.49,pared,0)
  for(let j=0;j<4;j++)end.pl(ladrillo,0,3.44+j*2.06,.45,3.41,2.07)
  for(const x of [-.67,0,.67])end(iron,x,9.86,.47,.29,.88,.14)
  end(0xad6039,0,10.69,.2,3.88,.21,1.13)
  for(const side of [-1,1]){
   const face=frame(side===1?108:93.5,side===1?v:v+4.3,side===1?Math.PI/2:0,house.y)
   if(side<0&&v!==-51.5)continue
   const count=side===1?1:4
   for(let i=0;i<count;i++){
    const x=(i+.5-count/2)*7.2
    face.pl(persiana,x-1.14,1.22,.08,3.48,2.4)
    ventana(face,x-1,4.48,0,2.39,1.49,true)
    ventana(face,x,7.61,0,1.63,1.86)
    face(cream,x,6.64,.42,3.7,.17,1)
    face.pl(reja,x,7.12,.96,3.66,.93)
    for(let j=0;j<12;j++){
     const y=.18*(j+1),z=3.12-j*.24
     face(cream,x+2,y/2-.2,z,1.29,y+.4,.25)
     face(0x9e593c,x+2,y,z,1.34,.05,.27)
     face(iron,x+1.39,y+.45,z,.033,.91,.033)
    }
    face(iron,x+1.39,2.08,1.8,.05,.05,3.59,stone,1,box,.644)
   }
  }
 }
 // Torres de Madreselva junto a Tamarindos.
 for(const [v,levels,width] of [[-162,5,34],[-189.5,6,37]]){
  const tower=building(97.5,v,width,10.7,3.6+levels*3,0xbd7958)
  for(const side of [-1,1]){
   const face=frame(97.5,v+side*5.35,side===1?0:Math.PI,tower.y)
   face(0xd0a995,0,.42,.05,width,6.24,.15,pared)
   for(let j=0;j<levels;j++){
    const y=5+j*3
    for(let i=0;i<12;i++){
     const x=(i-5.5)*width/12
     if(i%6===1||i%6===2)face(0xd9ba8d,x,y,.13,width/12,3,.32,pared,0)
     else face.pl(ladrillo,x,y,.04,width/12,3)
     ventana(face,x,y,.32,i%6===2?.62:1.28,1.26)
    }
    face(cream,0,y-1.43,.09,width,.23,.21)
   }
  }
  const end=frame(97.5-width/2,v,-Math.PI/2,tower.y)
  end(0xd6ac91,0,.39,.06,10.7,6.3,.16,pared)
  end.pl(persiana,0,1.31,.19,3.51,2.7)
  for(let j=0;j<levels;j++){
   for(let i=-2;i<=2;i++)end.pl(ladrillo,i*2.14,5+3*j,.05,2.14,3)
   for(const h of [3.52,4.39])end(cream,0,h+3*j,.08,10.7,.22,.16)
   ventana(end,0,5.32+j*3,.16,.51,.98)
  }
 }


 const rear=building(26.5,-115,15,20,10.2,0xf0dfc8)
 row(frame(26.5,-105,0,rear.y),15)
 const wallStart=point(94,-4),wallEnd=point(111,-40)
 const wallAngle=Math.atan2(wallStart[1]-wallEnd[1],wallEnd[0]-wallStart[0])
 for(let i=0;i<20;i++){
  const t=(i+.5)/20
  const b=marco(wallStart[0]+t*(wallEnd[0]-wallStart[0]),wallStart[1]+t*(wallEnd[1]-wallStart[1]),wallAngle)
  b(0xc38d71,0,.24,0,2.13,1.56,.54,pared,0)
  b(cream,0,1.07,0,2.15,.14,.67)
  b.solid(0,0,2.1,.54)
  if(i<16)b(0x687538,0,1.39,-.42,2.45,1.42,1.42,stone,1,sphere)
 }
 for(let i=0;i<12;i++){
  const b=i<7?frame(116+2.81*i,-42.25-3.23*i,-Math.PI/2-.716):frame(134.7,-65-4*(i-7),-Math.PI/2)
  b(0x947b5a,0,-1.14,0,4.33,3.8,.98,pared,0)
  b(0xc5a378,0,1.31,-.23,4.33,1.44,.52,pared,0)
  b.pl(reja,0,2.48,-.16,4.12,1.12)
  b.solid(0,0,4.1,.91)
 }
 for(let i=0;i<7;i++){
  const v=-151-i*5.45
  arbol(...point(60,v),5.9+random()*2)
  for(let j=0;j<4;j++)frame(54+random(),v-j*1.35)(0x9a8467,0,.19,0,1.63,1.15,1.52,stone,1,sphere)
 }
 for(let i=0;i<5;i++){
  const b=frame(65,-158-i*1.91,Math.PI/2)
  const color=i<3?0x253e85:i===3?0x387a59:0x343638
  b(color,0,.65,0,1.63,1.21,1.41,stone,1,i===3?oct:box)
  b(color,0,1.23,0,1.64,i===3?1.39:.67,1.42,stone,1,sphere)
  b.solid(0,0,1.63,1.41)
 }
 const signs={}
 function traffic(u,v,turn,type){
  const b=frame(u,v,turn)
  b(0x929699,0,1.36,0,.073,2.72,.073,stone,1,oct)
  if(!signs[type])signs[type]=label('cyTraffic'+type,c=>{
   c.fillStyle=type==='paso'||type==='giro'?'#18539e':'#bf2d21'
   c.beginPath()
   if(type==='paso')c.rect(0,0,512,512)
   else c.arc(256,256,254,0,7)
   c.fill();c.fillStyle='white'
   if(type==='paso'){
    c.beginPath();c.moveTo(256,22);c.lineTo(480,463);c.lineTo(32,463);c.fill()
    c.fillStyle='#19202e';c.lineWidth=23;c.strokeStyle='#19202e'
    c.beginPath();c.arc(259,203,26,0,7);c.fill()
    c.beginPath();c.moveTo(204,389);c.lineTo(277,304);c.lineTo(251,241);c.lineTo(191,304);c.moveTo(250,322);c.lineTo(332,392);c.stroke()
    for(let i=0;i<5;i++)c.fillRect(112+i*62,411,39,22)
   }else if(type==='giro')txt(c,'⟳',256,400,410,'white')
   else if(type==='no')c.fillRect(69,211,374,90)
   else{
    c.beginPath();c.arc(256,256,201,0,7);c.fill()
    txt(c,type,256,340,248,'#222')
   }
  },true)
  b.pl(signs[type],0,2.52,.05,.69,.69)
 }
 traffic(13,-1.89,Math.PI/2,'paso')
 traffic(79,-6,-Math.PI/2,'40')
 traffic(81,-32,-Math.PI/2,'no')
 traffic(3,-5,0,'no')
 traffic(4,-5,0,'paso')
 traffic(70,1.4,-Math.PI/2,'giro')
 traffic(74,-88,0,'20')
 for(let i=0;i<7;i++)coche(...point(78+i*2.71,-34.9),angle+Math.PI/2)
 for(let i=0;i<8;i++){
  coche(...point(15+i*5.77,-37.4),angle)
  coche(...point(15+i*5.77,-42.25),angle+Math.PI)
  coche(...point(66.1,-48-i*5.76),angle+Math.PI/2)
  coche(...point(75.43,-48-i*5.76),angle-Math.PI/2)
 }
 for(let i=0;i<5;i++)coche(...point(111.6+3.7*i,-47.9-i*4.29),angle+Math.PI/2-.713)
 for(const v of [-27,-54,-83,-111,-145,-170]){
  farola(...point(64,v))
  farola(...point(77,v))
 }
}
