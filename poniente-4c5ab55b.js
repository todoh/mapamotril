// Avenida de Salobreña. Metros locales, +Z sur. Huellas del Catastro y ejes de ciudad.js.
const ponienteIds=new Set([16695,16696,16697,14778,14792,14798,14320])
const ponienteSolids=[]
function cotaPoniente(x,z,h){
 if(x<-175||x>65||z<1400||z>1575)return h
 const a=(x+23.55)*.697-(z-1451.85)*.717,b=(x+23.55)*.717+(z-1451.85)*.697
 const k=T.MathUtils.smoothstep(Math.min(a+38,26-a,b+17,88-b),0,10)
 return h+k*(28.65-.019*Math.max(0,b-10)-h)
}
function crearPoniente(){
 const root=new T.Group(),batches=new Map(),mats=new Map(),obj=new T.Object3D()
 root.name='La Puchilla · Avenida de Salobreña'
 scene.add(root)
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,24),ball=new T.SphereGeometry(.5,14,9),leaf=window.hojaMotril
 const PI=Math.PI,cos=Math.cos,sin=Math.sin
 let seed=602,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function material(key,paint,repeat=false){
  if(mats.has(key))return key
  const c=document.createElement('canvas');c.width=512;c.height=repeat?512:128
  const ctx=c.getContext('2d');paint(ctx)
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=8
  if(repeat){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(...repeat)}
  mats.set(key,new T.MeshStandardMaterial({map,roughness:key==='vidrio'?.24:.86,side:T.DoubleSide}))
  return key
 }
 const base=inicioMotril.acabados||acabadosPoniente()
 seed=base.seed
 for(const {key,repeat,cv} of base.capas){
  const map=new T.CanvasTexture(cv);map.encoding=T.sRGBEncoding;map.anisotropy=8
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(...repeat)
  mats.set(key,new T.MeshStandardMaterial({map,roughness:.86,side:T.DoubleSide}))
 }
 inicioMotril.acabados=null
 material('vidrio',c=>{
  const g=c.createLinearGradient(0,0,0,128)
  ;['#648494','#91a3a2','#394b42','#162a29','#4c5550'].forEach((v,i)=>g.addColorStop(i/4,v))
  c.fillStyle=g;c.fillRect(0,0,512,128)
  for(let i=0;i<80;i++){c.fillStyle='#192e2a55';c.beginPath();c.arc(rand()*512,57+rand()*22,rand()*17,0,7);c.fill()}
  for(let x=0;x<512;x+=64){c.fillStyle='#1b2527';c.fillRect(x,0,3,128);c.fillStyle='#cbe8ff16';c.fillRect(x+4,0,11,128)}
 })
 const white=0xf5f2e7,steel=0x383c3e,gold=0xffb600,green=0x183c31
 function frame(X,Z,A=0,Y=height(X,Z)){
  const world=(x,z)=>[X+x*cos(A)+z*sin(A),Z-x*sin(A)+z*cos(A)]
  function draw(g,col,x,y,z,w,h,d,a=0,tilt=0,roll=0){
   const [u,v]=world(x,z)
   obj.position.set(u,Y+y,v);obj.rotation.set(tilt,A+a,roll,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix()
   const key=g.id+':'+(typeof col==='string'?col:'color')
   if(!batches.has(key))batches.set(key,{g,mat:mats.get(col),items:[]})
   batches.get(key).items.push([obj.matrix.clone(),col])
  }
  const box=(...args)=>draw(cube,...args),post=(...args)=>draw(tube,...args)
  function sign(label,x,y,z,w,h,bg='#20382f',fg='#ffffff',a=0){
   const key=material(label+bg,c=>{
    c.fillStyle=bg;c.fillRect(0,0,512,128);c.font='bold 92px Arial';c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
    if(label==='ALDI'){c.strokeStyle='white';c.lineWidth=4;c.strokeText(label,256,57,478);c.fillStyle='red';c.fillRect(62,110,388,9);c.fillStyle='#184493'}
    c.fillText(label,256,label==='ALDI'?57:66,478)
   })
   box(key,x,y,z,w,h,.09,a)
  }
  function beam(col,x,y,z,u,v,t,r){
   const dx=u-x,dy=v-y,dz=t-z
   box(col,(x+u)/2,(y+v)/2,(z+t)/2,r,r,Math.hypot(dx,dy,dz),Math.atan2(dx,dz),-Math.atan2(dy,Math.hypot(dx,dz)))
  }
  function arch(x,y,z,w,h,r,col=gold){
   for(let i=0;i<28;i++){
    const p=t=>[x-w*.5*cos(t*PI/28),y+h*sin(t*PI/28),z]
    beam(col,...p(i),...p(i+1),r)
   }
  }
  function solid(x,z,r){ponienteSolids.push([...world(x,z),r])}
  function palm(x,z,h){
   const [u,v]=world(x,z),y=height(u,v)-Y
   post(0x805b40,x,y+h/2,z,.41,h,.41)
   for(let i=0;i<h;i+=.42)post(0x95745a,x,y+i,z,.45,.12,.45)
   draw(ball,0x684930,x,y+h-.3,z,1.3,1.75,1.3)
   for(let i=0;i<22;i++)draw(leaf,[0x485e21,0x6a872e,0x2d531e][i%3],x,y+h,z,.86,.92,.86,i*2.4,-1+i*.086)
   solid(x,z,.38)
  }
  function lamp(x,z){
   const [u,v]=world(x,z),y=height(u,v)-Y
   post(steel,x,y+3.1,z,.115,6.2,.115);box(steel,x+.46,y+6.15,z,1.1,.12,.32);box(white,x+.62,y+6.08,z,.71,.04,.27)
  }
  return {draw,box,post,sign,beam,arch,world,palm,lamp,solid}
 }
 {
  const {box,post,sign,arch,beam,draw,solid}=frame(-23.55,1451.85,.799)
  box('madera',0,2.52,0,26.4,5.55,10.88)
  box(steel,0,5.34,0,26.55,.14,11)
  box('losas',-8,-.25,1.1,34,1.01,15.8)
  box('piedra',-8,-.11,9.01,34,.7,.13)
  box('piedra',0,-.17,-6.8,27,.81,.19)
  for(let i=0;i<13;i++){
   const x=-12+i*2
   for(const y of [.48,1.21])box(steel,x,y,-7.12,2.01,.04,.05)
   box(steel,x,.79,-7.12,.06,1,.06)
   for(let j=0;j<10;j++)box(steel,x+j*.2-.95,.8,-7.12,.012,.7,.017)
  }
  for(const s of [-1,1]){
   for(let i=0;i<4;i++)box(0xbab8ad,0,1.25+i*1.14,5.46*s,26.4,.045,.045)
   box('vidrio',-7,2.03,5.51*s,10,2.18,.1)
   box('vidrio',1,1.63,5.51*s,2.15,2.86,.13)
   box(white,1,3.09,5.53*s,2.4,.11,.21)
   for(const x of [-.1,1,2.1])box(white,x,1.63,5.59*s,.066,2.9,.12)
   for(let i=0;i<=42;i++){
    const x=-15+i*.54,y=3.36+2.18*((42-i)/42)**2
    box(white,x,y,s*6.37,.19,.15,2.4)
    box(white,x,y,s*7.53,.57,.24,.21,0,0,-.19*(1-i/42))
   }
   arch(-8,.28,s*6,7.85,7.13,.37)
   sign("McDonald's",7,4.21,s*5.56,6.6,1.18,'#8e402e','white',s===1?0:PI)
   for(const x of [3.1,11]){box(white,x,4.58,s*5.54,1.2,2,.19);box('vidrio',x,1.91,s*5.54,1.1,3.3,.14)}
  }
  box('vidrio',-13.25,2,0,.15,3.5,10.4);box(white,-14.2,5.58,0,2.8,.22,15.25)
  box(0xc9c9c6,-12.88,2.9,5.79,1.62,5.42,1.32)
  material('vertical',c=>{
   c.fillStyle='#b9babc';c.fillRect(0,0,512,128);c.fillStyle='white';c.font='bold 82px Arial';c.fillText("McDonald's",25,90,462)
  })
  box('vertical',-12.87,2.92,6.49,4.92,1.04,.1,0,0,PI/2)
  for(const s of [-1,1]){
   for(let j=0;j<20;j++)box(0xd0b491,-8.2,1.18+j*.09,5.575*s,1.63,.036,.035)
   for(let j=0;j<4;j++)box(steel,-11+j*2.7,2.06,5.579*s,.055,2.17,.07)
  }
  for(const x of [-23,-21,-19,-17]){
   post(0xb89363,x,1.08,8.15,1.23,.085,1.23)
   post(steel,x,.64,8.15,.095,.85,.095)
   for(const i of [-1,1]){post(steel,x+i*.71,.51,8.15,.06,.55,.06);post(0xb38456,x+i*.71,.81,8.15,.43,.09,.43)}
  }
  // Pabellón y terraza
  box('vidrio',-20.4,1.91,2.61,9.3,3.38,9.5)
  draw(ball,white,-20.4,3.46,2.61,9,4.25,9)
  for(const s of [-1,1]){
   box(green,-20.4,3.67,2.61+s*4.8,9.66,1,.21)
   box(green,-20.4+s*4.8,3.67,2.61,.21,1,9.66)
   for(let j=0;j<6;j++){
    box(0xb88857,-20.4,2.66+j*.11,2.61+s*4.84,9.7,.06,.09)
    box(0xb88857,-20.4+s*4.84,2.66+j*.11,2.61,.09,.06,9.7)
   }
  }
  for(let i=0;i<5;i++){
   const x=-10+i*2.32
   box(0xc08c52,x,1.05,7.37,1.65,.085,.69)
   for(const s of [-1,1]){box(0x98603f,x,.69,7.37+s*.57,1.68,.09,.28);post(steel,x+s*.53,.63,7.37,.1,.79,.1)}
  }
  for(let i=0;i<19;i++){box(steel,-24+i*.8,.79,8.94,.04,1.1,.04);if(i%2===0)solid(-24+i*.8,8.94,.31)}
  for(let i=0;i<7;i++)box(steel,-16.8,.42+i*.14,8.94,14.4,.025,.03)
  post(steel,-24,5,9.7,.39,10,.39)
  for(const side of [-1,1])arch(-24+side*1.12,10.23,9.7,2.25,3,.32)
  sign("McDonald's",-24,9.61,9.7,5.3,1.43);sign('←   McAuto',-24,8.04,9.7,3.7,.76)
  for(const x of [5,10])box('madera',x,1.58,10,.45,3.16,.45)
  sign('McAuto     ▨ ▨ ▨    2.60 ▼',7.5,3.04,10,5.6,.65)
  for(let j=0;j<6;j++){post(j<4?0x165ca1:0xb12b1b,-11+j, .51,14,.18,.65,.18);post(white,-11+j,.7,14,.185,.09,.185)}
 }

 {
  const {box,sign,post,world,draw,lamp,palm,solid}=frame(-36,1489,-.766,28.18)
  box(white,33,1.76,11.3,66,5.5,22.6);box('chapa',33,5.01,11.3,66.1,1.64,22.7)
  box(0xc3bdb0,40.5,5.86,11.3,50.75,.11,22.25)
  for(let i=0;i<4;i++)box(0xb1aaa1,25+i*9,6.15,16,2.62,.65,2.1)
  box('chapa',7.4,5.77,11.3,15,2.77,22.85)
  box('vidrio',-.09,2.2,11.3,.16,4.49,22.6);box('vidrio',4.5,2.2,-.08,9,4.45,.16)
  for(const s of [-1,1])for(let i=0;i<9;i++)box('vidrio',12+i*6.3,3.98,11.3+11.36*s,5.9,.76,.11)
  sign('ALDI',6,5.78,-.19,7.33,2.35,'#364049','white',PI)
  sign('ALDI',-.24,5.78,11,8,2.45,'#364049','white',-PI/2)
  post(steel,-3,2.9,-1,.29,5.8,.29);sign('ALDI',-3,5.18,-1,1.9,1.68,'#eeeeef','white',PI)
  for(let j=0;j<2;j++){
   box(steel,4.5+j*1.83,1.75,-.24,1.81,3.25,.12)
   box('vidrio',4.5+j*1.83,1.75,-.32,1.67,3.13,.09)
   box(white,4.5+j*1.83,1.56,-.39,1.68,.09,.07)
  }
  for(let j=0;j<7;j++)box(steel,-.22,2.17,1.55+j*3.22,.13,4.46,.105)
  for(let i=0;i<6;i++)palm(20+i*7,25,4.1+rand()*2)
  for(let i=0;i<7;i++){
   const [u,v]=world(13+i*6,-21)
   const {box:b,post:p}=frame(u,v,-.766)
   b(steel,0,2.73,0,6.04,.26,9.7);b(white,0,2.56,0,6,.1,9.6)
   p(steel,0,1.3,0,.24,2.7,.24);solid(13+i*6,-21,.33)
  }
  for(const z of [-4,-18,-24,-34]){
   for(let j=0;j<15;j++){
    const [u,v]=world(11+j*2.83,z)
    const {box:b,post:p,solid:s}=frame(u,v,-.766)
    b(white,1.41,.225,0,.1,.016,4.6)
    if(rand()<.4||z===-34&&j<5)continue
    const paint=[0xd4d8d9,0x434b54,0x8c2924,0x364c67,white][j%5]
    b(paint,0,.69,0,1.78,.65,4.04);b('vidrio',0,1.18,0,1.64,.61,2.61);b(paint,0,1.49,0,1.64,.1,2.58)
    for(const i of [-1,1])for(const k of [-1,1]){
     p(0x171719,i*.84,.51,k*1.28,.6,.21,.6,0,0,PI/2);b(k>0?white:0xb52718,i*.63,.82,k*2.04,.4,.16,.05)
    }
    s(0,1,.92);s(0,-1,.92);s(0,0,.92)
   }
  }
  for(let i=0;i<4;i++)lamp(10+13*i,-12)
  for(let j=0;j<2;j++){
   const [x,z]=world(8+j*3,-19)
   const {box:b}=frame(x,z,-.766)
   b(0x447cb5,0,.238,0,2.84,.04,4.7)
   for(const t of [-1,1])b(white,t*1.39,.264,0,.09,.02,4.7)
  }
  for(let i=0;i<4;i++){
   const [u,v]=world(8+i*12,-10)
   const {box:b}=frame(u,v,-.766)
   b(white,0,.224,0,2.5,.018,.17)
   for(const k of [-1,1])b(white,.87,.224,k*.3,1.06,.018,.17,k*.63)
  }
  for(let i=0;i<5;i++){
   for(const k of [0,.83])post(steel,6+i*1.2+k,1,-7,.055,1,.055)
   box(steel,6.42+i*1.2,1.5,-7,.88,.06,.06)
  }
 }
 // Glorieta alargada. Las bandas siguen el relieve en los dos semicírculos.
 {
  const {world,palm}=frame(-103,1496,.39)
  for(let i=0;i<96;i++){
   const a=PI*2*i/96,s=cos(a)>0?1:-1
   for(const [r,w,col,y] of [[22,.21,0xaaa79c,.26],[21.1,1.62,'ladrillo',.255],[19.4,1.8,0xe4c38f,.25]]){
    const [x,z]=world(23*s+r*cos(a),r*sin(a))
    frame(x,z,.39-a).box(col,0,y-.31,0,w,.62,r*.068)
   }
  }
  for(let i=-22;i<=22;i+=2)for(const s of [-1,1]){
   const [x,z]=world(i,0)
   for(const [r,w,col] of [[22,.21,0xaaa79c],[21.1,1.62,'ladrillo'],[19.4,1.8,0xe4c38f]]){
    const [u,v]=world(i,r*s);frame(u,v,.39).box(col,0,-.05,0,2.04,.6,w)
   }
  }
  for(let i=-41;i<=41;i+=2){
   const half=Math.sqrt(18.9**2-Math.max(0,Math.abs(i)-23)**2)
   for(let j=0;j<8;j++){
    const [x,z]=world(i,half*((j+.5)/4-1))
    frame(x,z,.39).box('hierba',0,-.11,0,2.08,.72,half/4+.06)
   }
  }
  for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++)palm(i*5.1,j*6.3,7.2+rand()*4)
  for(const s of [-1,1]){
   const [x,z]=world(25*s,0)
   const {box,post,beam,draw,solid}=frame(x,z,.39+s*PI/2)
   box('piedra',0,.57,0,32,1.68,1.7);box(white,0,1.46,0,32.2,.13,1.82)
   for(let i=-15;i<=15;i++)solid(i,0,1)
   for(let j=0;j<3;j++)for(let k=0;k<4;k++)beam(steel,-12+j*2.24+k*.16,1.5,0,-10.65+j*2.24+k*.16,10.6-j*.48,0,.142)
   // Letras corpóreas inclinadas
   for(const [u,h] of [[-5,3.9],[-3.65,3.55],[-2.3,3.9],[2.5,3.55],[4.4,2.65],[6.15,2.65],[7.95,3.9]])beam(white,u,1.5,0,u+.61,h+1.5,0,.48)
   for(let i=0;i<24;i++)beam(white,.27+1.05*cos(i*PI/12),2.82+1.22*sin(i*PI/12),0,.27+1.05*cos((i+1)*PI/12),2.82+1.22*sin((i+1)*PI/12),0,.4)
   box(white,3,4,0,1.45,.4,.47);box(white,5.39,3.94,0,1.28,.4,.47);post(white,6.95,4.81,0,.55,.49,.55)
   for(let i=-2;i<=2;i++){
    draw(ball,0x456127,i*4,.42,8,3.8,.62,1.48)
    for(let j=0;j<32;j++)draw(ball,j%2?0xdf4138:0xee8594,i*4+rand()*2.9-1.45,.68+rand()*.1,7.55+rand()*.9,.16,.16,.17)
   }
  }
  const {post,box}=frame(-103,1496);post(steel,0,8,0,.13,16,.13)
  for(let i=0;i<3;i++)box(i===1?white:0x168552,2,15.5-i*.84,0,4,.85,.045)
 }
 {
  const {post,box,draw,solid}=frame(2.4,1399.5)
  post('suelo',0,.12,0,8.7,.34,8.7);solid(0,0,3.8)
  for(let i=0;i<8;i++){
   const a=i*PI/4
   box(white,1.65*sin(a),.58,1.65*cos(a),2.06,.77,3.74,a)
   box('seto',2.92*sin(a),1.08,2.92*cos(a),1.92,.49,.88,a)
   for(let j=0;j<9;j++)draw(ball,j%2?0x729344:0x95aa62,1.8*sin(a)+rand()*.46,1.95,1.8*cos(a)+rand()*.46,.11,2+rand()*1.85,.13,a,.24)
  }
  for(let i=0;i<64;i++){
   const a=i*PI/32
   draw(ball,i%2?0x517431:0x355423,2.95*sin(a),1.26,2.95*cos(a),.62,.49,.7)
   draw(ball,0xdd6847,2.95*sin(a),1.49,2.95*cos(a),.11,.11,.11)
  }
  post(0x5c635b,0,2,0,.69,2.8,.69);draw(ball,0x565749,0,3.6,0,.82,1,.88)
 }

 // Galería curva de Pilar Grau, sobre la línea de fachada catastral.
 for(let i=0;i<41;i++){
  const [[x,z],[u,v]]=casas[16817][1][0].slice(i,i+2),w=Math.hypot(u-x,v-z)
  if(w<.15)continue
  const {box}=frame((x+u)/2,(z+v)/2,Math.atan2(v-z,x-u),33.8)
  box('vidrio',0,1.3,.42,w+.08,4.7,.3)
  for(let f=0;f<5;f++){
   const h=3.65+f*3.04
   box(0x865f56,0,h+1,.32,w+.12,3.06,.53)
   box('vidrio',0,h+1,.62,w*.86,2.1,.12)
   box(white,0,h,1.12,w+.27,1.04,1.66)
   box(steel,0,h+.66,1.83,w+.24,.05,.06)
   if(rand()>.46)box(0xdac29a,0,h+2.21,1.34,w+.1,.1,1.32,0,.33)
  }
  box(white,0,18.79,1.12,w+.28,1.12,1.7)
 }
 frame(28,1418,-.72,33.8).sign('MUEBLES   PILAR GRAU',0,2.59,2.27,10,1.31,'#282321')
 frame(45,1424,0,33.8).sign('NATURA Descanso',0,2.59,1.04,11,1.08,'#2f2922')
 {
  const {box}=frame(-30,1410,.84)
  box('madera',0,4,.9,21,6,2.2)
  for(let i=0;i<3;i++){
   box(i?white:steel,0,1.84+i*3.29,1.82,21.4,3.33,1.2)
   for(let j=-1;j<2;j++)box(i?'vidrio':steel,j*6.86,1.95+i*3.29,2.49,6.13,i?1.86:2.9,.13)
  }
  box(white,0,10.05,1.24,21.6,.59,3.3)
 }
 for(const [x,z,a,tower] of [[-76,1426,.43,true],[-92,1428,-.39,false]]){
  const {box,arch}=frame(x,z,a)
  box(0xf6e5c4,0,2.57,0,10.7,8.35,10.3)
  for(let i=0;i<4;i++){
   const u=i*2.52-3.78
   box('vidrio',u,1.98,5.19,1.65,2.36,.1)
   box(white,u-1.26,1.94,6.54,.26,3.86,.31)
   if(tower)arch(u,3.23,6.54,2.5,.51,.22,white)
   box(0x77412e,u,5.57,5.21,1.55,1.97,.13)
  }
  box(white,5.04,1.94,6.54,.26,3.86,.31);box(white,0,3.93,6,10.52,.38,2.45)
  for(let i=0;i<32;i++)box(white,i*.32-5,4.52,6.94,.09,.96,.11)
  box(white,0,5,6.94,10.4,.13,.19)
  box('ladrillo',0,6.86,0,11,.33,10.65)
  if(tower){
   box('ladrillo',0,8.34,1,4.6,3.11,4.6);box(white,0,10,1,5.2,.36,5.2)
   for(const u of [-.97,.97]){box('vidrio',u,8.34,3.35,1.4,1.52,.16);arch(u,9,3.4,1.52,.55,.13,steel)}
  }
  for(let j=-6;j<=6;j++){
   const X=x+j*cos(a)+8*sin(a),Z=z-j*sin(a)+8*cos(a)
   frame(X,Z,a).box('seto',0,1.13,0,1.15,4.3,1.1)
  }
 }
 {
  const {box,sign}=frame(-62,1572,-.76)
  box(0xe4ddca,0,3,0,49,9,28);box(0x999e9c,0,7.63,0,50,.44,29)
  box('vidrio',0,2,-14.1,43,4,.19)
  sign('LIDL',-11,6.1,-14.29,4.9,3.5,'#16428a','#ffdf10',PI)
  sign('pepco',7,6.1,-14.29,10.3,2.63,'#194790','white',PI)
 }
 {
  const {box,sign}=frame(-155,1436,-1.23)
  box(white,0,2.63,0,49,8.4,14);box('ladrillo',-14,5.52,7,18,3,.25)
  box(0x387233,0,3.66,7,49,.24,.31)
  for(let i=-2;i<3;i++)box(0x31642b,i*9,1.6,7.1,5.3,3.8,.22)
  sign('Frutas y Verduras',-14,4.53,7.24,12,1,'#eeeada','#348126')
 }
 {
  const {box,sign}=frame(-111,1554,.39)
  box(0x174294,0,5.2,0,19,.89,9)
  sign('Plenergy',0,5.22,-4.59,6,1.3,'#16448e','#ffb125',PI)
  for(const x of [-7,0,7]){box(0xe67221,x,2.25,0,.6,5,.6);box(white,x,1,1,1.2,2,.65);box(steel,x,1.47,.65,1,.65,.1)}
 }
 // Marcas viales, mobiliario y accesos
 for(const [x,z,a] of [[-48,1449,.8],[-14,1410,.8],[-53,1528,-.77],[-52,1477,-.46]]){
  for(let i=-4;i<=4;i++){
   const X=x+i*.81*sin(a),Z=z+i*.81*cos(a)
   frame(X,Z,a).box(white,0,.09,0,3.1,.028,.43)
  }
  const {post,sign}=frame(x+5*sin(a),z+5*cos(a),a)
  post(steel,0,1.6,0,.073,3.2,.073);sign('▲',0,2.91,0,.72,.72,'#195296')
 }
 for(let i=0;i<6;i++){
  const {lamp,palm,box}=frame(-46+i*5.4,1454-i*5.56,.799)
  lamp(0,0);palm(2.45,0,5.3+rand()*2)
  box(0xccc6b7,0,.63,1.21,2.2,.16,.51)
  for(const t of [-.84,.84])box(0xccc6b7,t,.36,1.21,.19,.54,.51)
 }
 for(const [x,z,a] of [[-60,1445,.42],[-92,1532,-1.34],[-156,1487,1.89],[6,1412,.18]]){
  const {post,sign}=frame(x,z,a)
  post(steel,0,1.52,0,.082,3.04,.082)
  sign('↻',0,2.88,0,.76,.76,'#1846a3')
  sign('▽',0,2.07,0,.82,.75,'#ebe9dc','#ca3422')
 }
 {
  const {sign,post}=frame(-65,1439,.39)
  post(steel,0,1.78,0,.095,3.56,.095)
  sign('Avenida Salobreña  →',0,3.4,0,2.53,.52,'#ede7d3','#212126')
  sign('Museo del Azúcar  →',0,2.8,0,2.53,.52,'#a3546b')
  sign('Casa de la Palma  →',0,2.2,0,2.53,.52,'#a3546b')
 }
 for(const {g,mat,items} of batches.values()){
  const m=new T.InstancedMesh(g,mat||new T.MeshStandardMaterial({roughness:.79,side:T.DoubleSide}),items.length)
  items.forEach(([matrix,col],i)=>{m.setMatrixAt(i,matrix);if(!mat)m.setColorAt(i,new T.Color(col))})
  m.castShadow=m.receiveShadow=true;m.frustumCulled=false;root.add(m)
 }
 dirty=changed=true
 return root
}


function acabadosPoniente(){
 const capas=[]
 let seed=602,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function finish(key,color,w,h,repeat){
  const cv=document.createElement('canvas')
  cv.width=cv.height=512
  const c=cv.getContext('2d')
   c.fillStyle=color;c.fillRect(0,0,512,512)
   for(let j=0;j<512;j+=h)for(let i=0;i<512;i+=w){
    c.fillStyle='rgba(0,0,0,'+rand()*.12+')';c.fillRect(i,j,w,h)
    c.strokeStyle='#19150955';c.lineWidth=1.5;c.strokeRect(i,j,w,h)
   }
   for(let i=0;i<42000;i++){c.fillStyle=i%2?'#ffffff17':'#0000001a';c.fillRect(rand()*512,rand()*512,2,2)}
  capas.push({key,repeat,cv})
 }
 finish('madera','#a34b33',128,16,[4,1]);finish('losas','#ce8b66',64,64,[6,4])
 finish('hierba','#76963d',512,512,[7,7]);finish('piedra','#e2c7a2',128,64,[3,1])
 finish('ladrillo','#bc7653',64,20,[2,2]);finish('chapa','#37414a',128,256,[4,1])
 finish('seto','#416328',512,512,[3,1]);finish('suelo','#99958c',256,256,[6,6])
 return {capas,seed}
}

async function anticiparPoniente(){
 const deps=/^poniente-/
 const saved=await inicioMotril.read('poniente',deps)
 if(saved?.capas?.length===8&&saved.capas.every(c=>c.pixels?.length===1048576)){
  const capas=saved.capas.map(({key,repeat,pixels})=>{
   const cv=document.createElement('canvas')
   cv.width=cv.height=512
   cv.getContext('2d').putImageData(new ImageData(pixels,512,512),0,0)
   return {key,repeat,cv}
  })
  return {capas,seed:saved.seed}
 }
 const base=acabadosPoniente()
 const capas=base.capas.map(({key,repeat,cv})=>({key,repeat,pixels:cv.getContext('2d').getImageData(0,0,512,512).data}))
 inicioMotril.save('poniente',deps,{capas,seed:base.seed})
 return base
}

inicioMotril.acabadosListos=anticiparPoniente()