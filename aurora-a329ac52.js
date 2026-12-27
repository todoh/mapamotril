function crearAurora(T,scene,height,casas,profiles){
 const root=new T.Group(),hits=[],ids=new Set([29217,29221,29222,29323,27837,27838]),batches=new Map()
 scene.add(root)
 const plaza=[[851,1204],[873,1209],[954,1285],[930,1303],[916,1303],[924,1280],[875,1273]]
 const box=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,10,7),tube=new T.CylinderGeometry(.5,.5,1,10)
 const iron=0x30363c, ivory=0xefe3ca,white=0xfaf8ef,glass=0x395561,blue=0x153d89,brick=0xb34c40
 let seed=1977
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function frame(X,Z,a=0,floorY){
  const c=Math.cos(a),s=Math.sin(a),pos=(u,v)=>[X+c*u+s*v,Z-s*u+c*v],base=floorY??(height(X,Z)+.175)
  function part(color,u,y,v,w,h,d,g=box,rz=0,rx=0,mat=null){
   const [x,z]=pos(u,v),o=new T.Object3D()
   o.position.set(x,base+y,z);o.rotation.set(rx,a,rz,'YXZ');o.scale.set(w,h,d);o.updateMatrix()
   if(mat){const m=new T.Mesh(g,mat);m.applyMatrix4(o.matrix);root.add(m);return}
   if(!batches.has(g))batches.set(g,[])
   batches.get(g).push([o.matrix,color])
  }
  function sign(name,bg,u,y,v,w,h=.64){
   const cv=document.createElement('canvas');cv.width=512;cv.height=128
   const ctx=cv.getContext('2d');ctx.fillStyle='#'+bg.toString(16).padStart(6,'0');ctx.fillRect(0,0,512,128)
   ctx.fillStyle=bg===white?'#202433':'white';ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font=(/Fenicia|Gourmet/.test(name)?'italic 89px Georgia':/santalucía|MrPeople|TAVOLE/.test(name)?'bold 84px Georgia':'bold 84px Arial')
   ctx.translate(256,66);ctx.scale(4*h/w,1);ctx.fillText(name,0,0,118*w/h)
   const tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;tex.anisotropy=4
   part(bg,u,y,v,w,h,.12)
   part(bg,u,y,v+.063,w,h,1,new T.PlaneGeometry(),0,0,new T.MeshStandardMaterial({map:tex}))
  }
  function hit(u,v,r){hits.push([...pos(u,v),r])}
  return {part,sign,hit,base,pos}
 }
 // Escaparates dibujados a escala, con reflejos y fondo independiente por local.
 function comercio(b,sign,name,paint,m,W,style){
  const bank=style==='bank',orange=name==='bankinter.',clinic=name==='Clínica Dental'
  const dark=/MrPeople|Lowi|Gourmet|Aurora|tacones|Monerris|CaixaBank/.test(name)
  const base=bank?0xb9a893:orange?0xc6380b:clinic?0x885034:dark?0x252328:white
  const sill=bank?1.12:clinic?.52:.16,top=bank?3.29:2.79
  b(base,m,1.47,.16,W,3.98,.15)
  if(bank){
   for(let j=0;j<5;j++)for(let q=0;q<Math.floor(W/.42);q++)
    b([0xb59a78,0x927c62,0xc0a37c,0xa88b6d][(j*7+q*3)%4],m-W/2+.21+q*.42,j*.214+.05,.25,.414,.208,.068)
   b(ivory,m,1.14,.28,W,.22,.21)
  }
  if(clinic)b(white,m,.29,.26,W,.8,.08)
  const garage=name==='Garaje',portal=/^Portal/.test(name)
  if(garage||portal){
   b(portal?0x7d685e:iron,m,1.54,.26,W,3.55,.16)
   const w=portal?W*.61:W-.13
   b(portal?0x263336:0x494941,m,1.36,.37,w,2.96,.07)
   for(let j=-w/2;j<=w/2;j+=portal?.23:.078)b(portal?iron:0x65655e,m+j,1.39,.42,.025,2.91,.042)
   if(name==='Portal CUEVAS 1'){
    for(let i=0;i<6;i++){
     b(0xa73529,m+.61,.075+i*.15,1.23-i*.15,1.14,.15,.16)
     b(white,m+.61,.15+i*.15,1.23-i*.15,1.15,.025,.17)
    }
    b(glass,m-.68,1.28,.49,1.13,2.54,.08)
   }
   if(portal){
    for(let j=0;j<9;j++)b(iron,m,.26+j*.31,.44,w,.035,.04)
    sign(name.slice(6),iron,m,3.05,.41,Math.min(W,2.5),.31)
   }
   return
  }
  const N=Math.max(1,Math.round(W/(bank?3.25:2.65))),step=W/N
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  canvas.width=Math.min(2048,Math.ceil(W*130));canvas.height=384
  ctx.scale(canvas.width/W,384/(top-sill))
  function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  const sky=ctx.createLinearGradient(0,0,0,top-sill)
  sky.addColorStop(0,'#243339');sky.addColorStop(.58,orange?'#932804':clinic?'#285652':'#50585a');sky.addColorStop(1,'#968e80')
  rect(sky,0,0,W,top-sill)
  for(let i=0;i<W;i+=.91){
   rect('#fce9c7',i,.16,.58,.026)
   rect('#222323',i,.65,.045,1.5)
   rect('#323a3d',i,1.37,.72,.47)
  }
  const goods=/tacones|Librería|kiuy|MrPeople|farmacia|Moda/.test(name)
  if(goods)for(let y=.62;y<2.31;y+=.37){
   rect('#dbcbb0',0,y,W,.036)
   for(let x=.12;x<W;x+=.29){
    const color=['#dec596','#944333','#eee6d0','#282932','#4a8693'][Math.floor(rand()*5)]
    if(name==='MrPeople'){
     ctx.strokeStyle=color;ctx.lineWidth=.014
     for(let q of [0,.105]){ctx.beginPath();ctx.ellipse(x+q,y-.06,.045,.034,0,0,7);ctx.stroke()}
    }else if(name==='tacones'){
     rect(color,x,y-.06,.21,.057);rect(color,x,y-.11,.07,.07)
    }else rect(color,x,y-.21,.19,.21)
   }
  }
  ctx.globalAlpha=bank?.39:orange?.08:goods?.115:.17
  ctx.save();ctx.transform(1,-.022,0,1,0,0)
  for(let x=-1;x<W;x+=1.9)for(let y=-1;y<2;y+=.95){
   rect('#d8b799',x,y,1.87,.94);rect('#364653',x+.19,y+.08,1.49,.62)
   rect('#e3d3bd',x+.19,y+.08,1.49,.12+rand()*.32)
   for(let k=0;k<12;k++)rect('#222533',x+.16+k*.14,y+.54,.018,.21)
   rect('#262a2d',x,y+.52,1.87,.032)
  }
  ctx.restore();ctx.globalAlpha=1
  for(let j=0;j<N;j++){
   const t=m-W/2+step*(j+.5),door=!bank&&j===0
   if(!door&&!clinic&&!goods&&j%2===1){
    const x=(j+.5)*step-.35
    rect('#eae8db',x,.53,.73,1.07);rect('#'+paint.toString(16).padStart(6,'0'),x,.53,.73,.19)
    rect('#819eac',x+.05,.81,.63,.41)
    for(let l=0;l<4;l++)rect('#45505b',x+.05,1.29+l*.056,.55-l*.056,.017)
   }
   b(base,t-step/2+.07,1.45,.39,bank?.4:clinic?.47:.14,3.19,.24)
   if(bank)b(iron,t-step/2+.07,1.99,.53,.095,1.7,.04)
   if(door){
    b(iron,t,1.39,.405,.055,2.78,.075)
    for(let q of [-1,1])b(0xd0cdc4,t+q*.108,1.15,.496,.033,.52,.06,tube)
    b(iron,t,2.37,.405,step,.057,.07)
   }
   if(/Auditivo/.test(name))b(blue,t-step/2+.09,1.45,.54,.19,3.14,.13)
  }
  const tex=new T.CanvasTexture(canvas);tex.encoding=T.sRGBEncoding;tex.anisotropy=4
  b(white,m,(sill+top)/2,.348,W-.12,top-sill,1,new T.PlaneGeometry(),0,0,new T.MeshStandardMaterial({map:tex,roughness:.27}))
  b(base,m+W/2-.055,1.48,.395,.115,3.19,.22)
  const y=bank?3.55:3.1,h=bank?.57:.64
  b(paint,m,y,.615,W,h+.12,.19)
  sign(name,paint,m,y,.699,Math.min(W-.04,Math.max(1.7,name.length*.35)),h)
  if(/Caixa|BBVA/.test(name)){
   b(name==='BBVA'?blue:0xd19b44,m+W*.28,1.24,.54,.89,1.23,.27)
   b(iron,m+W*.28,1.4,.69,.65,.45,.05)
   b(0x749eac,m+W*.28,1.42,.73,.47,.3,.04)
   b(iron,m+W*.28,1,.75,.49,.055,.15)
  }
  if(/Aurora|Monerris|tacones|Gourmet/.test(name)){
   b(iron,m,2.79,.94,W,.072,1.23,box,0,.19)
   b(iron,m,2.56,1.53,W,.24,.055)
   b(0xb89c6d,m,2.45,1.57,W,.026,.026)
  }
 }
 // Piezas curvas compartidas entre plantas.
 const curva=new T.Shape()
 curva.moveTo(-.5,0);curva.lineTo(-.5,-1);curva.bezierCurveTo(-.45,.04,.45,.04,.5,-1);curva.lineTo(.5,0);curva.closePath()
 const arco=new T.ExtrudeGeometry(curva,{depth:1,bevelEnabled:false,curveSegments:18})
 const ventilador=new T.CylinderGeometry(.5,.5,1,16)
 function aire(b,x,y){
  b(0xd9d3be,x,y,.54,.75,.49,.39)
  b(0x51534d,x-.1,y,.75,.38,.04,.38,ventilador,0,Math.PI/2)
  for(let i=-3;i<=3;i++)b(0xadaea3,x-.1,y+i*.047,.78,.35,.013,.013)
  b(0x366979,x+.22,y+.11,.747,.115,.045,.02)
 }
 function galeria(b,style,t,w,f,F,y,dy){
  if(style==='bank'){
   if(f===2){
    b(0x675349,t,y+dy/2,.16,w,dy,.11)
    for(const dx of [-.23,.23])b(0xd2a680,t-w/2+dx,y+dy/2,.46,.25,dy,.25,tube)
    b(ivory,t,y+dy-.08,.38,w,.18,.77)
   }else if(!f){
    b(0xa32a35,t,y+.71,.29,w*.7,.42,.055)
    for(let i=0;i<8;i++)b(0xc0beba,t,y+.11+.052*i,.31,w*.72,.038,.06)
   }
  }
  if(style==='honey'){
   b(0xdec291,t,y+.18,.44,w,.36,.78)
   b(0xd8bd8c,t,y+dy-.23,.48,w,.46,.87)
   b(0xa9885f,t+w/2-.16,y+dy*.5,.46,.18,dy,.82)
   if(!f){
    b(0x445652,t,y+dy*.5,.66,w-.2,dy-.18,.11)
    for(let i=-1;i<=1;i++)b(white,t-w/2+i*.13,y+dy*.5,.87,.14,dy+.13,.34)
    for(let i=0;i<3;i++)b(ivory,t-w/2,y+dy-.28+.105*i,.86,.54+i*.12,.11,.45+i*.08)
   }
  }
  if(style==='bal'&&(f===1||f===2)){
   b(0x0e6556,t,y+dy-.48,.95,w-.07,.82,.08,box,0,-.17)
   for(let p=-w/2+.1;p<w/2;p+=.19)b(0x115e51,t+p,y+dy-.87,1.03,.22,.11,.06,ball)
  }
  if(style==='law'&&!f){
   b(0x30414a,t,y+1.25,.33,w*.62,2.1,.09)
   b(0xab7859,t,y+2.42,.39,w*.64,.65,.12,arco)
   for(let j=-2;j<=2;j++)b(white,t+j*w*.15,y+1.14,.55,.045,2.02-.1*j*j,.05)
   for(let j=0;j<7;j++)b(white,t,y+.17+j*.29,.55,w*.61,.045,.06)
   for(let j=-10;j<=10;j++)b(white,t+w*.3*Math.sin(j*.157),y+1.87+.42*Math.cos(j*.157),.56,w*.05,.058,.07,box,-j*.07)
  }
  if(style==='office'||style==='olive')b(style==='olive'?0x485743:iron,t,y+.1,.34,w,style==='olive'?.42:.12,.26)
  if(style==='peach'){
   b(ivory,t,y+dy-.23,.4,w*.91,.15,.46)
   for(const dx of [-1,1])b(ivory,t+dx*w*.41,y+dy/2,.41,.13,dy-.4,.31)
  }
  if(f>0&&style!=='bank'&&style!=='ocean'&&rand()<.105)aire(b,t+w*.31,y+.51)
 }

 // Extremos en sentido horario sobre el perímetro catastral.
 function face(id,i,j,style,names,bg,levels){
  ids.add(id)
  const r=casas[id][1][0],[x,z]=r[i],[u,v]=r[j],L=Math.hypot(u-x,v-z)
  const angle=Math.atan2(v-z,x-u),offset=id===29224?1.06:id===29162&&i===5?1.28:0
  const fixed=style==='bank'?profiles[27834].roof-13.25:undefined
  const {part:b,sign,base,pos,hit}=frame((x+u)/2+offset*Math.sin(angle),(z+v)/2+offset*Math.cos(angle),angle,fixed)
  if(offset>.5)for(let t=.28;t<L;t+=.58)hit(t-L/2,.08,.51)
  const H=profiles[id].roof-base,F=levels||Math.max(1,Math.round((H-3.5)/3)),dy=(H-3.45)/F
  const wall=({arc:brick,law:0xab7859,olive:0xc2b59b,bank:0xe1d6c4,office:0xbbbdbb,ocean:0x245397,honey:0xc9a376,bal:0xb68b6b,peach:0xe2ac87})[style]||0xe6cfaa
  b(wall,0,H/2-2,.045,L+.04,H+4,.14)
  b(ivory,0,H,.15,L+.15,.23,.47)
  const shops=names.split('|'),W=L/shops.length
  shops.forEach((name,k)=>{
   const center=-L/2+W*(k+.5)
   const grade=height(...pos(center,.48))+.175-base
   const scale=1-Math.max(-2.6,Math.min(.83,grade))/3.45
   // El dintel queda horizontal aunque el umbral siga la pendiente.
   const local=(col,t,y,d,w,h,...rest)=>b(col,t,3.45+(y-3.45)*scale,d,w,h*scale,...rest)
   b(0x80766b,center,-2.14,.18,W,3.2,.19)
   comercio(local,sign,name,Array.isArray(bg)?bg[k]:bg,center,W,style)
  })
  const n=Math.max(1,Math.round(L/(style==='arc'?3.6:3.05))),w=L/n
  for(let f=0;f<F;f++){
   const y=3.45+f*dy
   for(let k=0;k<n;k++){
    const t=(k+.5)*w-L/2,bal=style==='bal'||style==='arc'||style==='law'&&f>0||style==='peach'||style==='plain'&&k%3===1
    const width=w*(bal||style==='ocean'?.93:style==='bank'&&f===1?.49:.71)
    if(style==='bank'&&f===2){galeria(b,style,t,w,f,F,y,dy);continue}
    b(0x514842,t,y+dy*.53,.15,width,dy*.74,.1)
    b(rand()<.5?glass:0x78949e,t,y+dy*.53,.21,width-.14,dy*.68,.04)
    b(ivory,t,y+dy*.53,.25,.056,dy*.7,.07)
    if(style!=='ocean'&&style!=='bank'&&rand()<.66){
     const sh=dy*(.11+.53*rand())
     b(0xdcd5c6,t,y+dy*.89-sh/2,.27,width-.12,sh,.06)
     for(let h=.12;h<sh;h+=.12)b(0xbcb7aa,t,y+dy*.89-h,.31,width-.12,.012,.02)
    }
    galeria(b,style,t,w,f,F,y,dy)
    if(['office','honey','bank'].includes(style)&&!(style==='bank'&&f===2))b(style==='office'?iron:ivory,t-w/2,y+dy/2,.32,.19,dy,.56)
    if(bal){
     const band=style==='bal'||style==='law'
     b(ivory,t,y+.08,.62,w,.18,1.24)
     if(band)b(ivory,t,y+.47,1.15,w,.72,.18)
     for(let h=0;h<w;h+=.17)b(band?white:iron,t-w/2+h,y+.6,1.19,.027,1,.03)
     b(band?white:iron,t,y+1.1,1.19,w,.052,.065)
     if(band&&rand()<.24)b(0x137961,t,y+dy-.4,.77,w-.09,.06,1.52,box,0,.39)
    }
    if(style==='arc'){
     if((k+f*3)%5<2){
      const sh=.66+rand()*1.08
      b(0xe4d8c0,t,y+dy-.32-sh/2,1.08,w-.32,sh,.075)
      b(white,t,y+dy-.32-sh,1.12,w-.32,.045,.095)
     }
     b(brick,t-w/2,y+dy/2,.83,.31,dy,1.04)
     b(ivory,t-w/2,y+dy/2,1.36,.13,dy,.08)
     b(brick,t,y+dy,.92,w,.76,.39,arco)
    }
    if(style==='honey'||style==='ocean')b(style==='ocean'?0xcbd1d4:ivory,t,y+.24,.34,w,.53,.61)
   }
  }
  if(names.includes('bankinter')&&L>9){sign('Colegio de Abogados de Granada',blue,0,3.98,.762,Math.min(7,L));sign('AXA',blue,0,7,1.28,3)}
  if(names.includes('santalucía'))sign('SERGIO DORIZZI',iron,0,6.45,.73,4)
  if(names.includes('kiuy')){sign('TAVOLE',iron,0,4.2,.72,2.3);sign('Occident',brick,0,7,.72,4)}
 }

 face(27761,5,6,'bal','Fernández Abarca Infantil',0x27664b)
 face(27761,6,7,'bal','MANGO',iron)
 face(27820,3,4,'plain','Tu casa',iron)
 face(29250,9,0,'bal','Unicaja',0x167654)
 face(29248,1,2,'plain','Helados Monerris',iron)
 face(29240,14,0,'bal','Essentia',0x1b7862)
 face(29231,8,1,'bal','Sánchez',white)
 face(29224,8,19,'arc','CaixaBank|CaixaBank|tacones',[iron,iron,iron],4)
 face(29218,4,7,'arc','tacones',iron)
 face(29292,2,4,'peach','tacones',iron)
 face(29292,14,2,'peach','Moda',iron)
 face(29290,5,6,'plain','Cafetería',brick)
 face(29320,11,12,'ocean','Benetton',0x207754)
 face(29319,17,18,'ocean','Benetton',0x207754)
 face(30674,15,0,'bal','Heladería Félix|Cafetería Aurora Plaza',[blue,white])
 face(30674,0,1,'bal','Aurora Plaza',white)
 face(27834,6,7,'bank','MANGO',iron,3)
 face(27834,8,9,'bank','Santander',0xcf1726,3)
 face(27835,5,0,'bank','Santander',0xcf1726,3)
 face(27834,14,16,'bank','Santander',0xcf1726,3)
 face(27839,6,7,'office','santalucía|Los Ángeles',[blue,iron],6)
 face(27839,8,0,'office','santalucía',blue,6)
 face(27706,3,4,'plain','Lowi',iron)
 face(27706,4,5,'plain','vodafone',0xcd1422)
 face(27706,5,6,'plain','Garaje|B travel',[iron,blue])
 face(27706,6,7,'plain','Loterías y Apuestas|Portal 2',[white,iron])
 face(27714,20,21,'bal','Clínica Dental',0x875338)
 face(27714,6,7,'bal','Clínica Dental',0x875338)
 face(27621,0,1,'peach','Librería Fenicia|Óptica Milán',[0x971720,iron])
 face(29151,1,3,'law','bankinter.',0xd44012)
 face(29151,3,4,'bal','BBVA|BBVA',0x102e71)
 face(29151,0,1,'law','bankinter.',0xd44012)
 face(29144,0,1,'bal','4',white)
 face(29150,2,3,'law','bankinter.',0xd44012)
 face(29158,0,1,'honey','farmacia',iron)
 face(29155,2,3,'honey','6',white)
 face(29155,10,0,'honey','Portal CUEVAS 1',white)
 face(29157,11,13,'honey','Mucho Deporte',0x316a58)
 face(29156,0,1,'honey','C&C',blue)
 face(29160,0,1,'honey','Inmobiliaria',blue)
 face(29162,15,16,'honey','C&C',blue)
 face(29162,5,10,'honey','Centro Auditivo Motril',blue)
 face(29144,4,6,'honey','Centro Auditivo Motril',blue)
 face(29136,4,6,'office','kiuy',white)
 face(29136,6,7,'office','kiuy',white)
 face(29167,1,2,'olive','ÓPTICA Y AUDIOLOGÍA',iron)
 face(29167,2,4,'olive','MrPeople',iron)
 face(29170,0,2,'peach','El Gourmet del Ibérico',0x603829)
 face(29172,7,8,'plain','Factor solar|Tavole Servicios',white)
 // Galerías y bandas continuas siguiendo los chaflanes reales.
 function esquina(id,indices,color,plantas){
  const ring=casas[id][1][0],roof=profiles[id].roof
  for(let i=1;i<indices.length;i++){
   const [x,z]=ring[indices[i-1]],[u,v]=ring[indices[i]]
   const {part:b,base}=frame((x+u)/2,(z+v)/2,Math.atan2(v-z,x-u))
   const w=Math.hypot(u-x,v-z),h=(roof-base-3.45)/plantas
   b(color,0,1.51,.19,w+.11,4,.34)
   b(glass,0,1.44,.38,w*.92,2.1,.09)
   b(iron,0,3.21,.38,w+.17,.37,.31)
   for(let j=0;j<plantas;j++){
    const y=3.45+j*h
    b(ivory,0,y+h/2,.12,w+.07,h,.25)
    b(glass,0,y+h*.54,.28,w,.71*h,.1)
    b(iron,w/2,y+h*.54,.35,.052,.73*h,.065)
    b(ivory,0,y+.42,.56,w+.49,.84,1.18)
    for(let k=0;k<3;k++)b(iron,0,y+.88+k*.13,1.14,w+.55,.038,.045)
    b(ivory,0,y+h-.09,.52,w+.53,.18,1.16)
   }
  }
 }
 esquina(27714,[21,0,1,2,3,4,5,6],0x835338,3)
 esquina(29172,[8,9,10,11,12,13,14,15,16,17,18,19,20,21,22],white,2)
 esquina(27839,[7,8],blue,6)
 // Antenas, chimeneas y casetones sobre las cubiertas.
 for(const [id,x,z] of [[29224,880,1226],[29151,886,1275],[29150,898,1287],[27839,855,1264],[29155,885,1309],[27706,853,1283],[30674,949,1266],[29172,916,1321],[27714,851,1311],[27621,842,1336]]){
  const {part:b,base}=frame(x,z,.21),y=profiles[id].roof-base
  b(0xdac6a7,0,y+.88,0,3.1,1.78,2.2);b(ivory,0,y+1.83,0,3.4,.15,2.51)
  b(iron,0,y+2,0,.044,4.76,.044,tube)
  for(const h of [3.65,4.26]){
   b(iron,0,y+h,0,1.3,.035,.035)
   for(let j=-3;j<=3;j++)b(iron,j*.19,y+h,0,.026,.026,.56)
  }
  for(const q of [-1,1]){
   b(brick,q*2,y+.46,0,.45,.95,.46)
   b(ivory,q*2,y+.99,0,.59,.14,.59)
  }
 }

 function street(x,z,a,type){
  const {part:b,sign,hit}=frame(x,z,a)
  if(type==='light'){
   b(iron,0,2.38,0,.16,4.8,.19);b(iron,.26,5.08,0,.16,.89,.19,box,-.68)
   b(iron,1.52,5.75,0,2.18,.15,.19,box,.37);b(white,1.65,5.7,0,1.65,.045,.15,box,.37);hit(0,0,.32)
  }else if(type==='seat'){
   for(let j=-2;j<=2;j++)b(0x47413c,0,.47,j*.113,1.85,.075,.096)
   for(let u of [-.68,.68]){b(iron,u,.22,0,.09,.46,.39);hit(u,0,.44)}hit(0,0,.43)
  }else if(type==='bin'){
   b(iron,0,.51,0,.46,1.04,.46,tube);b(0x111315,0,.87,.19,.3,.14,.08);hit(0,0,.4)
  }else if(type==='pot'||type==='palm'){
   const palm=type==='palm',w=palm?2.45:.73
   b(palm?ivory:0x75463b,0,.23,0,w,.49,w);b(0x486136,0,.49,0,w-.12,.06,w-.12);hit(0,0,w*.51)
   for(let j=0;j<28;j++)b(palm?0x739141:j%2?0xd34568:0xf58a94,(rand()-.5)*w,.55+rand()*.12,(rand()-.5)*w,.13,.14,.13,ball)
   b(0x795437,0,palm?1.67:.89,0,palm?.36:.1,palm?2.4:.78,palm?.36:.1,tube)
   if(palm)for(let j=0;j<19;j++){
    const t=j*2.4,leaf=frame(x,z,t),r=rand()
    leaf.part(j%2?0x527534:0x769648,.62,3+r*.5,0,1.7,.15,.42,ball,.22+r*.6)
    leaf.part(0x507332,1.68,3+r*.72,0,1.25,.12,.34,ball,-.7+r*.38)
   }else for(let j=0;j<14;j++)b(j%3?0x455b2e:0x805039,rand()*.42-.21,1.13+rand()*.42,rand()*.42-.21,.47,.47,.46,ball)
  }else if(type==='ramp'){
   b(0x303233,0,.06,0,3.8,.13,15)
   for(let i=-1;i<=1;i+=2){
    b(0xdac292,i*2,.41,0,.25,.91,15);b(0xbfc4c1,i*2,1.18,0,.06,.06,15)
    for(let k=-7;k<=7;k+=2){b(iron,i*2,1,k,.05,.38,.05);hit(i*1.65,k,1.1);hit(0,k,1.1)}
   }
   for(let k=0;k<60;k++)b(0x555552,0,.135,k*.25-7.4,3.75,.016,.045)
   b(ivory,0,.45,-7.4,4,.94,.25);b(iron,2,1.54,7,.095,3.15,.095)
   sign('P',blue,2,2.98,7,.87,.91);sign('EYSA   LIBRE',0x216045,2,2.39,7,1,.28)
  }
 }
 street(868,1241,.38,'ramp');street(927,1290,-.31,'ramp')
 for(let j=0;j<5;j++){
  const z=1234+j*7.7,x=843.5+j*3.35
  street(x,z,-.42,'light');street(x+1.6,z+3,-1.16,j%2?'seat':'bin');street(x+2.9,z+4,0,'pot')
 }
 for(let j=0;j<6;j++){
  street(861.3,1284+j*5.7,0,'pot')
  street(877+j*10,1238+j*6.28,0,'light')
  street(880+j*9,1243+j*5.5,-.51,'seat')
 }
 for(const [x,z] of [[884,1249],[899,1258],[914,1267],[931,1288],[874,1312]])street(x,z,0,'palm')
 for(let i=0;i<19;i++){const f=frame(870+i*3.3,1265+i*.61);f.part(iron,0,.4,0,.11,.84,.11,tube);f.hit(0,0,.25)}
 {
  const {part:b,hit}=frame(889,1260,-.18)
  const gold=0xf6ae26,teal=0x218b91
  for(let i=-5;i<=5;i++)for(let j=-3;j<=3;j++)b((i+2)**2+j*j<8?teal:0xc77949,i,.038,j,1,.08,1)
  for(const u of [-4,-.2])for(const v of [-.8,.8]){b(gold,u,1.29,v,.13,2.97,.13,box,0,-v*.39);hit(u,v,.34)}
  b(teal,-2.1,2.67,0,4.25,.16,.17)
  for(const u of [-3,-1.25]){
   b(iron,u,.57,0,.63,.1,.33)
   for(let i of [-.3,.3])b(iron,u+i,1.63,0,.024,2.1,.024,tube)
  }
  for(const u of [1.4,2.8])for(const v of [-.69,.69])b(teal,u,1.22,v,.12,2.45,.12)
  b(gold,2.1,1.23,0,1.51,.13,1.5);hit(2.1,0,1)
  b(brick,2.1,2.76,0,1.43,.88,1.43,new T.ConeGeometry(1,1,4))
  b(gold,3.87,.74,0,2.56,.14,.84,box,-.48);hit(4,0,.69)
  for(let j=0;j<5;j++)b(white,1.4,.28+j*.21,0,.1,.07,1.35)
 }
 {
  const {part:b,hit,sign}=frame(939,1277,-.57)
  b(iron,0,2.95,0,9,.17,4.5);sign('AURORA PLAZA   ·   CAFETERÍA',iron,0,2.81,2.27,8.94,.5)
  for(let u of [-4.3,0,4.3])for(let v of [-2,2]){b(iron,u,1.48,v,.13,3,.13);hit(u,v,.3)}
  for(let u=-3;u<=3;u+=2)for(let v of [-1,1]){
   b(ivory,u,.78,v,.83,.07,.83,tube);b(iron,u,.39,v,.09,.78,.09,tube);hit(u,v,.73)
   for(let d of [-1,1]){
    b(iron,u,.44,v+d*.57,.41,.07,.4);b(iron,u,.68,v+d*.76,.41,.44,.05)
    for(let i of [-.17,.17])b(iron,u+i,.22,v+d*.57,.045,.44,.27)
   }
  }
 }

 {
  const {part:b,sign,hit}=frame(875,1300,-Math.PI/2)
  b(0x35d85d,0,3.8,0,.32,1,.29);b(0x35d85d,0,3.8,0,1,.32,.29)
  b(iron,0,2.1,0,.065,3.8,.07);hit(0,0,.3)
  b(0x999c97,7,1.3,1,1.5,2.6,1.2);b(glass,7,1.54,1.62,1.29,1.16,.06)
  sign('ONCE',0x339143,7,2.35,1.67,1.44,.38);hit(7,1,.95)
 }
 {
  const {part:b,hit}=frame(887,1314,.24)
  for(let i=-6;i<=6;i+=2){
   for(let v of [0,1])b(0xab2126,i,1.62,v,.055,3.24,.055,tube)
   hit(i,1,.27)
   if(i<6)b(0xa6a7a4,i+1,1.58,1,.04,3.39,.04,box,.63)
  }
  b(0xb22d2d,0,3.17,.5,12,.09,1.1)
 }
 // Señalización de Nueva y panel de información junto al parque
 for(const [x,z,a] of [[866.8,1274,0],[865.5,1319,0],[845,1211,.43]]){
  for(let i=-3;i<=3;i++){
   const X=x+i*Math.cos(a),Z=z-i*Math.sin(a)
   frame(X,Z,a).part(white,0,-.106,0,.49,.014,2.7)
  }
 }
 {
  const {part:b,sign,hit}=frame(878,1255,-.87)
  b(iron,0,1.18,0,1.53,2.36,.13)
  b(ivory,0,1.29,.08,1.39,1.54,.04)
  for(let i=0;i<8;i++)for(let j=0;j<6;j++)
   b(rand()<.18?0x659169:0xc29d79,(j-2.5)*.212,.69+i*.17,.11,.17,.13,.012,box,.18)
  sign('MUNICIPIO DE MOTRIL',blue,0,2.2,.09,1.46,.28);hit(0,0,.69)
 }
 for(let i=0;i<5;i++){
  const {part:b,hit}=frame(874+i*2.35,1234+i*1.72,-.63)
  b(iron,0,1.24,0,.08,2.48,.08,tube);b(white,0,2.55,0,2.1,.38,2.1,new T.ConeGeometry(.5,1,12))
  b(iron,0,.69,0,.78,.07,.78,tube);hit(0,0,.58)
 }
 const mat=new T.MeshStandardMaterial({roughness:.72})
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 aurPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\naurPos=(instanceMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec3 aurPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 grid=floor(aurPos*95.);
   float grain=fract(dot(fract(grid*.1031),fract(grid.yzx*.1031)+33.33));
   float seam=1.-smoothstep(.005,.022,mod(aurPos.y,.33));
   diffuseColor.rgb*=1.+(.5-grain)*.105-.065*seam;`)
 }
 for(const [g,list] of batches){
  const m=new T.InstancedMesh(g,mat,list.length)
  list.forEach(([matrix,col],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(col))})
  m.castShadow=m.receiveShadow=true;m.frustumCulled=false;root.add(m)
 }
 return {ids,plaza,blocked:(x,z)=>x>830&&x<960&&z>1200&&z<1340&&hits.some(([u,v,r])=>(x-u)**2+(z-v)**2<r*r),
 update:p=>{root.visible=Math.hypot(p.x-893,p.z-1266)<430}}
}

