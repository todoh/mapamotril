// Referencias de calle 2023-26. Coordenadas del catastro local.
const parcelasPalma=[18006,18007,18110,18127,18126,18112,18113,18116,17991,17992,17995,17996,17997,16870,16871,16872,16873,16820,16821,16822,16868,16869]
const sueloPalma=`
if(p.x>24.&&p.x<220.&&p.y>1165.&&p.y<1360.){
 float x=p.x,z=p.y;
 vec3 g=texture2D(roadC,p/3.).rgb;
 if((x>56.&&z>1317.+.025*(x-56.)&&z<1344.-.345*(x-56.))||
 (x>63.&&x<104.&&z<1308.&&z>1285.&&abs(x-84.)>1.8)||
 (z>1284.&&z<1307.&&x>44.+.5*(z-1284.)&&x<59.))
 albedo=vec3(.34,.48,.16)*(.55+g);
 float d=x-(z<1199.?172.5+.12*(z-1199.):z<1238.?172.5+.34*(z-1199.):185.7+.60*(z-1238.));
 if(z<1264.&&abs(d)<2.65){
 vec2 f=abs(fract(vec2(d*3.+mod(floor(z*5.),2.)*.5,z*5.))-.5);
 albedo=(abs(d)>1.65?vec3(.7,.67,.61):vec3(.47,.46,.44))*(.56+g)*(1.-.24*smoothstep(.43,.5,max(f.x,f.y)));
 }
}`
function construirPalma({tramo,coche,ladrillo,marco,ventana,aire,farola,arbol,pared,stone,vidrio,persiana,reja,txt,noise,oct}){
 const R=seeded(835),pi=Math.PI,white=0xf8f2e5,iron=0x262727,cream=0xe3c9a3,brick=0xb36a48
 ;[[84,1312,83,1286,.28],[168,1320,161.5,1320,.06],[122,1315,132,1308,.27],[209,1266,208,1274,.23],[193,1250,180,1220,.14],[34,1346,21,1344,.23],[152,1326,147,1334,.24]].forEach(([x,z,u,v,h],i)=>$('lp'+i).onclick=()=>{enter(x,z,Math.atan2(x-u,z-v));pitch=h})
 function sign(b,name,u,y,v,w,h,bg,fg='#fff'){
  b.pl(label('palma-'+name,c=>{c.fillStyle=bg;c.fillRect(0,0,512,128);txt(c,name,256,91,79,fg,482);noise(c,600)}),u,y,v,w,h)
 }
 const disk=new T.CylinderGeometry(.5,.5,1,80)
 function round(b,c,y,w,h,m=stone){b(c,0,y,0,w,h,w,m,0,disk)}
 const m=marco(161.45,1320.29,pi/2),bronze=new T.MeshStandardMaterial({emissive:0x090704,metalness:.13,roughness:.71})
 const patina=0x544e40
 function ball(x,y,z,w,h,d,r=0,c=patina){m(c,x,y+.83,z,w,h,d,bronze,1,sphere,0,r)}
 function rod(a,b,d,c=patina,g=oct){
  const [x,y,z]=a,[X,Y,Z]=b,L=Math.hypot(X-x,Y-y,Z-z)
  m(c,(x+X)/2,.83+(y+Y)/2,(z+Z)/2,d,L,d,bronze,1,g,Math.atan2(Z-z,Y-y),-Math.asin((X-x)/L))
 }
 const marble=label('piedra-verde',c=>{
 c.fillStyle='#213831';c.fillRect(0,0,512,512)
 for(let i=0;i<190;i++){c.strokeStyle=i%6?'#91b49b42':'#ece9caab';c.beginPath();let x=R()*512,y=R()*512
 for(let j=0;j<28;j++)c.lineTo(x+=R()*7-2,y+=R()*9);c.stroke()}noise(c,15000,512)
 },true)
 marble.map.wrapS=T.RepeatWrapping;marble.map.repeat.x=12
 round(m,0xd7c5aa,-.15,11.65,.58);round(m,0xffffff,.44,9.9,.68,marble);round(m,0x353c24,.76,9.49,.065)
 m(0xdbc7af,0,.78,0,7,.1,2.1,pared,0)
 for(let i=0;i<420;i++){
  const a=R()*6.28,r=Math.sqrt(R())*4.55,x=r*Math.cos(a),z=r*Math.sin(a)
  if(Math.abs(z)<1.17&&Math.abs(x)<3.54)continue
  m(i%2?0x637528:0x455821,x,.85,z,.5,.32,.54,stone,1,sphere)
  m(i%3?0xcb425d:0xf58a68,x,.99,z,.11,.11,.13,stone,2,sphere)
 }
 for(let s of [-1,1])for(let i=0;i<54;i++)m(0x809939,s*(3.74+R()*.38),1.39,R()*1.8-.9,.066,1+R()*1.62,.035,stone,1,box,R()-.5,R()-.5)
 // Caballería, arreos y haces
 ball(-.94,1.05,0,1.54,.79,.62);ball(-1.43,1,0,.72,.82,.67)
 ball(-.29,1.36,0,.59,1.08,.51,-.47);ball(.025,1.59,0,.45,.69,.38,.45)
 ball(.16,1.36,0,.32,.35,.34,.43)
 for(const s of [-1,1]){
  ball(-.055,1.99,.105*s,.114,.48,.098,-.34*s)
  ball(.08,1.65,.18*s,.078,.073,.04,0,iron)
  rod([-.18,1.84,.16*s],[.25,1.39,.16*s],.032,0x39362b)
  for(const x of [-1.46,-.44]){
   const k=x+s*(x<-1?.14:-.1),f=x+s*.245,z=s*.197
   ball(x,.8,z,.334,.636,.24,s*.21)
   rod([x,.85,z],[k,.46,z],.166);ball(k,.46,z,.173,.19,.16)
   rod([k,.46,z],[f,.106,z],.113);ball(f+.022,.075,z,.217,.165,.173)
  }
  for(let i=0;i<17;i++){
   let z=s*(.33+i%3*.061),y=1.13+Math.floor(i/3)*.06
   rod([-2.14-R()*.13,y,z],[.02+R()*.11,y+.52,z],.061,i%3?0x998365:patina)
  }
  for(let x of [-1.62,-.69])rod([x,1.17+(x+2)*.24,.52*s],[x-.1,1.58+(x+2)*.24,.52*s],.045)
 }
 rod([-1.69,1.23,0],[-1.95,.49,.07],.069)
 // Arriero
 ball(1.37,1.25,0,.56,.81,.56,-.1);ball(1.39,1.64,0,.23,.33,.23)
 ball(1.43,1.82,0,.324,.41,.32,.13);ball(1.584,1.8,0,.102,.091,.092)
 ball(1.396,1.93,0,.335,.245,.33,0,0x393a32)
 for(let s of [-1,1]){
  let x=1.34+.23*s,z=-s*.131
  rod([1.37,1,z],[1.44+s*.09,.53,z],.245);ball(1.44+s*.09,.53,z,.24,.25,.24)
  rod([1.44+s*.09,.53,z],[x,.13,z],.214);ball(x+.076,.078,z,.38,.179,.217)
  ball(1.37,1.43,z*1.58,.26,.314,.253)
  const E=[1.36+s*.26,1.21,z*2],F=s>0?[1.83,1.58,-.26]:[1.18,.92,.35]
  rod([1.37,1.47,z*1.58],E,.194);ball(...E,.19,.215,.19);rod(E,F,.16);ball(...F,.163,.189,.147)
 }
 rod([.85,1.61,-.22],[2.07,1.55,-.26],.039)
 const lead=t=>[.19+.99*t,1.32-.4*t-.27*Math.sin(pi*t),.16+.19*t]
 for(let i=0;i<18;i++)rod(lead(i/18),lead((i+1)/18),.019)
 m.solid(-.2,0,4.1,1)
 const o=marco(42.7,1342.7,0)
 round(o,white,-.16,11.6,.68);round(o,0x819443,.178,11,.05)
 arbol(42.7,1342.7,4.8)
 for(let i=0;i<65;i++)o(i%2?0xa82f36:0x466722,2*Math.sin(i),.42,2*Math.cos(i),.49,.44,.44,stone,1,sphere)
 // Casa de la Palma
 const f=tramo([63.6,1287],[103.7,1284.7])
 function mass(b,u,v,w,d,h,c){
  b(c,u,h/2-1,v,w,h+2,d,pared,0);b.solid(u,v,w,d)
  b(0xa05639,u,h,v,w+.38,.24,d+.38,stone,0)
 }
 mass(f,0,-4,40,8,11.3,white)
 for(let s of [-1,1]){
  mass(f,s*15,-14,10,12,10,white)
  f(0xa65f44,0,11.91,-4+s*2.08,40.5,.18,4.52,stone,0,box,s*.31)
 }
 mass(f,0,-21,40,5,10,white)
 const museum=tramo([62,1263],[101,1261])
 mass(museum,0,-17,39,34,8.5,cream);mass(museum,-3,-18,19,29,10.6,brick)
 sign(museum,'Museo Preindustrial de la Caña de Azúcar',0,4,.1,12,1,'#763c2a')
 for(let j=-3;j<=3;j++){
  const u=j*5.26
  f(0xdac6a0,u+2.55,5.6,.02,.15,11,.14)
  for(const y of [1.86,5.72,9.34]){
   const h=y>9?1.18:2.24,w=j||y>2?1.51:2.53
   f(0xd6ae71,u,y,.09,w+.35,h+.34,.23)
   f(0x523123,u,y,.222,w,h,.14)
   for(let i=-3;i<=3;i++)f(0x785038,u+i*w/8,y,.302,.027,h,.028,stone,2)
   if(y===5.72){
    f(0xd3be9d,u,4.55,.37,2.1,.15,.8)
    f(iron,u,5.47,.72,2,.048,.045)
    for(let i=-7;i<=7;i++)f(iron,u+i*.137,5,.72,.035,.92,.035)
   }
  }
 }
 f(brick,0,12.42,0,3.35,2.67,.75,ladrillo,0)
 f(brick,0,13.63,0,3.36,.74,3.36,stone,0,disk,pi/2)
 f.pl(label('relojPalma',c=>{
 c.translate(256,256);c.fillStyle='#ffedc8';c.beginPath();c.arc(0,0,250,0,7);c.fill()
 for(let i=0;i<12;i++){c.rotate(pi/6);txt(c,String(i+1),0,-169,59,'#30241c')}
 c.fillRect(-6,-192,12,200);c.rotate(-1);c.fillRect(-9,-153,18,161)
 },true),0,13.64,.397,1.67,1.67)
 for(let i=0;i<=24;i++)f(iron,.71*Math.cos(i*pi/24),15.18+.86*Math.sin(i*pi/24),0,.14,.15,.14)
 f(iron,0,15.46,0,.49,.59,.49,stone,1,oct)
 sign(f,'LA PALMA',0,11.69,.41,3.08,.7,'#9b4935')
 sign(f,'UNED   ·   MOTRIL',0,3.52,.38,3.16,.52,'#195946')
 const rubble=label('piedraPalma',c=>{
 c.fillStyle='#ccb99a';c.fillRect(0,0,512,512)
 for(let j=0;j<12;j++)for(let i=-1;i<8;i++){
 c.fillStyle=['#7b6959','#554e46','#9d8b73','#6e6052'][Math.floor(R()*4)];c.beginPath()
 for(let k=0;k<8;k++)c.lineTo(66*i+32+j%2*32+(25+R()*10)*Math.cos(k*pi/4),j*43+22+(14+R()*9)*Math.sin(k*pi/4));c.fill()
 }noise(c,30000,512)
 },true)
 function fence(A,B,n){
  for(let i=0;i<n;i++){
   const point=j=>A.map((v,k)=>v+(B[k]-v)*j/n),b=tramo(point(i),point(i+1)),w=b.L
   b.solid(0,0,w,.35);b(0x9b826b,0,.31,0,w,2,.36,stone,0)
   b.pl(rubble,0,.63,.19,w,1.42);b(cream,0,1.39,0,w,.13,.48)
   for(let y of [1.57,2.69])b(iron,0,y,0,w,.044,.055)
   for(let u=-w/2;u<w/2;u+=.136)b(iron,u,2.13,0,.031,1.42,.032)
   for(let u of i? [w/2]:[-w/2,w/2]){
    b(0xbc7954,u,1.24,0,.48,3.64,.49,ladrillo,0);b(cream,u,3.07,0,.61,.16,.61);b(cream,u,3.31,0,.34,.34,.34,stone,1,sphere)
   }
  }
 }
 fence([63,1307],[82.4,1307.7],5);fence([85.55,1307.7],[104,1307.98],5);fence([63,1287],[63,1307],5)
 for(let s of [-1,1]){
  const b=marco(84+s*1.52,1306.96,pi/2)
  for(let i=-5;i<=5;i++)b(iron,i*.14,1.55,0,.04,3.1,.05)
  for(let y of [.22,2.8,3])b(iron,0,y,0,1.5,.06,.076)
  for(let i=0;i<20;i++)f(0x40632d,s*(4+R()*14),1.2,4+R()*15,3.25,2.9,3.28,stone,1,sphere)
 }
 for(let [x,z,h,t] of [[66,1304,14,1],[69,1303,13,1],[94,1302,14,1],[97,1299,13,2],[77,1297,9,2],[93,1294,10,2],[72,1294,8],[77,1303,7],[90,1303,8],[99,1304,7],[51,1290,7,1],[54,1294,9,1],[56,1303,8,1],[62,1324,6],[76,1322,10],[82,1328,10],[93,1321,9],[104,1321,7],[114,1320,4,1],[155,1303,11,1],[176,1310,10,1],[179,1313,10,1]])arbol(x,z,h,['copa','palma','cipres'][t||0])
 for(let [A,B] of [[[56,1317],[126,1318.8]],[[126,1318.8],[56,1344]],[[56,1344],[56,1317]]]){
 const b=tramo(A,B),n=Math.ceil(b.L/2)
 for(let i=0;i<n;i++){let u=b.L*((i+.5)/n-.5);b(white,u,b.suelo(u,0)+.07,0,b.L/n+.01,.6,.23,stone,0)}
 }
 // Frentes comerciales y galerías
 const display=label('palmaVidriera',c=>{
  let grad=c.createLinearGradient(0,0,0,512);grad.addColorStop(0,'#1b2c31');grad.addColorStop(1,'#6a5951');c.fillStyle=grad;c.fillRect(0,0,512,512)
  for(let y of [216,333,450]){
   for(let x=14;x<480;x+=51){
    let h=30+R()*56;c.fillStyle=['#a58672','#d2b686','#b4aca0','#844d41','#427577'][Math.floor(R()*5)];c.fillRect(x,y-h,42,h)
   }
   c.fillStyle='#25262a';c.fillRect(0,y,512,14)
  }
  c.fillStyle='#adbcc32e';c.beginPath();c.moveTo(0,0);c.lineTo(512,0);c.lineTo(0,345);c.fill();noise(c,2000,512)
 },true)
 function front(A,B,name,style='arena',floors=5,depth=0){
  const b=tramo(A,B),w=b.L,ph=name.includes('PALMA')||name==='✚',ak=style==='ak',pink=style==='rosa',mint=style==='menta',v=depth?0:.46
  const wall=ph?0x9b3733:ak?0xe5a188:pink?0xd88b86:mint?0xffefd7:0x815747
  if(depth)mass(b,0,-depth/2,w,depth,3.8+3*floors,wall)
  let [bg,fg]=({'Pinturas COPINGRA':['#16376e'],'Superdescanso':['#79212e','#ffca51'],'ASOCIACIÓN BETEL':['#eee','#16365f'],'KEBAB AKRAM DE LARACHE':['#fff5cd','#c52318'],'SUPERMERCADOS DANI':['#075e34','#ffdf25'],'CASH ORIENTAL':['#cc3024'],'MISTER HOME':['#171519','#ef4549'],'FARMACIA LA PALMA':['#edeeda','#008451'],'La Academia':['#721d30']})[name]||['#23272a']
  b(ph?white:name==='Pinturas COPINGRA'?0xef5718:ak?0x393739:0x69625b,0,1.34,v-.19,w,4.92,.55,pared,0)
  const n=Math.max(1,Math.round(w/3))
  for(let j=0;j<n;j++){
   const u=w*((j+.5)/n-.5)
   b(0xacc5cf,u,1.37,v+.13,w/n-.25,2.77,.12,vidrio)
   if(j===Math.floor(n/2)){
    for(let s of [-1,1])b(0xc8bc9c,u+s*.13,1.24,v+.27,.04,.68,.054)
    b(white,u,.06,v+.25,w/n,.1,.16)
   }else if(name.includes('BETEL')||name==='GARAJE'||name==='Pinturas COPINGRA'&&j===0){
    b.pl(persiana,u,1.39,v+.21,w/n-.23,2.73,1,name.includes('BETEL')?0x425477:0xbeb9ad)
   }else b.pl(display,u,1.41,v+.206,w/n-.28,2.58)
   b(white,u,1.39,v+.22,.046,2.78,.06)
   b(cream,u,2.68,v+.23,w/n,.068,.07)
  }
  sign(b,name,0,3.22,v+.27,w-.14,.82,bg,fg)
  if(name.startsWith("KEBAB"))b.pl(label('menuAkram',c=>{
   c.fillStyle='#871b12';c.fillRect(0,0,512,512);txt(c,'AKRAM',256,78,78,'#ffd768')
   for(let j=0;j<6;j++){let x=129+j%2*254,y=156+Math.floor(j/2)*139;c.fillStyle='#f6d79d';c.beginPath();c.ellipse(x,y,95,41,-.25,0,7);c.fill()
   for(let i=0;i<80;i++){c.fillStyle=['#a54924','#6ea239','#ffda7c'][i%3];c.fillRect(x+R()*125-69,y+R()*39-25,12,10)}
   txt(c,['DÖNER','DÜRÜM','FALAFEL','PIZZA','KEBAB','MENÚ'][j],x,y+72,26,'#fff')}
  },true),-w*.32,1.55,v+.29,1.24,1.96)
  const count=Math.max(1,Math.round(w/(mint||pink?3.5:6.5))),l=w/count
  for(let k=0;k<floors;k++){
   let y=3.79+k*3
   b(wall,0,y+1.5,v-.23,w,3,.72,pared,0)
   for(let j=0;j<count;j++){
    const u=(j+.5)*l-w/2
    if(pink||mint){
     b(white,u,y+1.38,v+.17,1.94,2.42,.22)
     b(pink?0x50342b:0x77b29e,u,y+1.38,v+.3,1.65,2.11,.1)
     if(mint)for(let s of [-1,1])b(wall,u+s*.71,y+2.42,v+.39,.95,.62,.1,stone,1,box,0,-s*.55)
     b(white,u,y+.21,v+.52,2.22,.19,1)
     b(white,u,y+1.04,v+.94,2.16,.11,.14)
     for(let i=-5;i<=5;i++)b(white,u+i*.19,y+.61,v+.94,.079,.81,.083)
    }else{
     b(ph?0x922f2f:0x44332f,u,y+1.44,v+.18,l-.19,2.75,.18,stone,0)
     ventana(b,u,y+1.42,v+.29,l*.66,2)
     b(ak?white:cream,u,y+.29,v+.82,l+.08,ph?1.39:.82,1.85,pared,0)
     b(white,u,y+1.14,v+1.66,l,.059,.06)
     for(let i=.1;i<l;i+=.17)b(white,u-l/2+i,y+.92,v+1.66,.038,.46,.038,stone,2)
     b(0xb28161,u-l/2,y+1.54,v+1.56,.35,3.1,.38,ladrillo)
     if(!ak&&R()<.68){
      let drop=.38+R()*.98
      b(0x157c61,u,y+2.86-drop*.5,v+1.64,l-.4,drop,.074,stone,0,box,-.31)
      b(0x136851,u,y+2.86-drop,v+1.64+.15*drop,l-.39,.12,.08)
     }
    }
   }
  }
  b(pink||ak?white:cream,0,3.8+3*floors,v+.8,w+.09,.38,1.96,stone,0)
 }
 const pts=[[104,1307],[111,1307.5],[124,1308.4],[137,1308.8],[147,1308.1],[156,1305],[163,1301],[169.9,1295.8]]
 ;['PORTAL 2','Pinturas COPINGRA','ASOCIACIÓN BETEL','Antigüedades BETEL','CLÍNICA DENTAL','ESCUDERO TRAINING','GARAJE'].forEach((name,i)=>front(pts[i],pts[i+1],name,'arena',5,17))
 mass(marco(132,1293,0),0,0,53,13,18,0xd4bea0)
 front([209.35,1271.6],[197,1282.7],'KEBAB AKRAM DE LARACHE','ak',3,10)
 front([220,1281.3],[209.35,1271.6],'KEBAB AKRAM DE LARACHE','ak',3,9)
 front([197,1282.7],[183.5,1295.8],'La Academia','ak',3,12)
 front([174.71,1304.03],[181,1310.9],'Superdescanso','rosa',2)
 front([181.27,1297.9],[174.71,1304.03],'Superdescanso','rosa',2)
 front([110,1343.5],[75,1357.4],'SUPERMERCADOS DANI','menta',4)
 front([147,1333.7],[134,1335.75],'HIPER TOYS','menta',4)
 front([134,1335.75],[121,1340.6],'FIESTA','menta',4)
 front([157,1336],[147,1333.7],'MASCOTA','menta',4)
 front([163.8,1341],[157,1336],'MISTER HOME','menta',4)
 front([55,1364.8],[39,1372.6],'PILAR GRAU','ak',4)
 front([70,1360],[56,1365],'CASH ORIENTAL','rosa',0)
 front([24.7,1342.9],[12,1338.4],'FARMACIA LA PALMA','ak',2)
 front([17,1359],[26.5,1348.6],'FARMACIA LA PALMA','ak',2)
 front([26.5,1348.6],[26.1,1344],'LA PALMA','ak',2)
 front([26.1,1344],[24.7,1342.9],'✚','ak',2)
 const cross=marco(27.5,1346,1.5)
 for(let s of [1,-1])cross(0x16b956,0,2.5,0,s===1?1.26:.41,s===1?.41:1.26,.24)
 const shelter=marco(12,1359,1.94)
 for(let u of [-2,2])shelter(iron,u,1.28,0,.1,2.6,.12)
 shelter(iron,0,2.62,0,4.5,.14,1.7);shelter(0xa6c2ce,0,1.44,-.13,4,2,.08,vidrio)
 shelter(0x8b8880,0,.56,.27,3,.12,.5);sign(shelter,'MOTRIL   BUS',0,1.55,.03,4,.27,'#195896')
 const lot=tramo([170,1295.8],[189,1277.8])
 lot(0xa9a399,0,.62,0,lot.L,2.56,.24,pared);lot.solid(0,0,lot.L,.25)
 for(let i=0;i<8;i++)lot(0x726f68,0,i*.24,0,lot.L,.016,.26)
 for(let i=0;i<6;i++)lot(0xb75579,-3+i*1.04,1.13,.14,.71,.99,.04)
 for(let i=0;i<3;i++)arbol(173+i*5,1295-i*5,4)
 for(let x of [63,101,132])farola(x,1316,7,true)
 // Cenicero. Cada tramo conserva la alineación de su parcela.
 for(const [id,index,num,c,base] of [[18006,1,3,brick,cream],[18007,2,5,cream,0x897566],[18110,7,8,0xb5b0a7,0x8d8982],[18127,2,9,0xe7b467,0x974f35],[18126,3,11,white,0x909392],[18112,4,12,white,0x173157],[18113,-1,14,0xe39778,0x98735c],[18116,-1,16,white,cream]]){
  const [n,[r]]=casas[id],e=index<0?r.findIndex(([x,z])=>Math.abs(z-(num===14?1228.66:1219.1))<.06):index
  if(e<0)continue
  const b=tramo(r[(e+1)%r.length],r[e]),w=b.L,H=3.12*n+.32
  mass(b,0,-2.62,w,5.24,H,c)
  b(base,0,.33,.043,w,1.59,.094,pared)
  for(let i=0;i<w;i+=.19)b(0xaf5838,i-w/2,H,.09,.19,.56,.18,stone,1,oct,1.31)
  let garage=num===8||num===3,u=-w*.24,d=garage?2.54:1.04
  b(cream,u,1.21,.09,d+.27,2.64,.15)
  b(garage?0x777978:num===11?white:0x493429,u,1.18,.19,d,2.39,.13,garage?persiana:stone)
  for(let j=0;j<7;j++)b(iron,u-d*.42+j*d*.14,2.04,.28,.024,.52,.025)
  ventana(b,w*.235,1.65,.12,Math.min(w*.33,2),1.49,true)
  for(let j=1;j<n;j++)for(let s of [-1,1])ventana(b,s*w*.24,1.55+j*3,.11,1.4,1.68,true)
  if(num%2)aire(b,w*.41,H-.65,.22)
  sign(b,String(num),u+d/2+.24,1.91,.23,.26,.23,'#214473')
  if(num===11||num===14)for(let i=0;i<4;i++){
   let x=w*.16+i*.43
   b(brick,x,.19,.39,.33,.39,.33,stone,1,oct);b(0x527329,x,.49,.39,.45,.47,.44,stone,1,sphere)
  }
  if(num===11){
   for(let x of [-2,2])b(iron,x,H+1,0,.056,2,.06)
   b(0xa6a7a5,0,H+2,-1.3,w,.11,3.3,stone,1,box,.1)
  }
  b(iron,0,H-.23,.22,w,.037,.036)
  if(n>1){b(iron,0,H+1,-1,.043,2.7,.04);for(let j=0;j<5;j++)b(iron,0,H+2.35,-1+j*.21,.92,.026,.032)}
 }
 const bust=marco(202,1268,2)
 bust(cream,0,.75,0,.71,1.65,.71,pared);bust.solid(0,0,.72,.72)
 bust(patina,0,1.81,0,.68,.53,.42,bronze,1,sphere);bust(patina,0,2.22,0,.37,.5,.38,bronze,1,sphere)
 farola(200.9,1267.9,4)
 for(let [x,z,a] of [[201,1269,.73],[177,1312,-.8],[163,1302,.6]]){
  const b=marco(x,z,a)
  for(let u of [-.78,.78])b(iron,u,.22,0,.083,.46,.54)
  for(let i=0;i<5;i++){b(0x52382b,0,.48,i*.105-.22,1.99,.062,.093);b(0x52382b,0,.59+i*.104,-.26,1.99,.087,.055)}
  b.solid(0,0,2,.5)
 }
}
