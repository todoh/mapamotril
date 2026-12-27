// Centro de Desarrollo Turístico y entorno de la carretera de la Celulosa
function crearGarvayo(T,scene,height,casas){
 const ids=new Set(),solids=[],zones=[],pavement=[],pi=Math.PI
 const white=0xf5f4ec,silver=0xbfc4c3,stone=0xe6d7be,coal=0x323d44,blue=0x154e98
 const range=(a,b)=>{for(let i=a;i<=b;i++)ids.add(i)}
 range(5890,5894);ids.add(5896)
 function sector(name,x,z,r){
  const kit=tallerUrbano(T,scene,height,name)
  zones.push({kit,x,z,r})
  return kit
 }
 const {root,frame,box,ball,tube,leaf,surface,rnd}=sector('080 Formación · Auditorio Juan Carlos Garvayo',-840,3437,575)
 function side(make,x,z,u,v,y=3.17){
  return make((x+u)/2,(z+v)/2,Math.atan2(z-v,u-x),y)
 }
 function prism(kit,ring,h,c,y=3.17){
  const f=kit.frame(0,0,0,y)
  kit.surface(f,ring.map(([x,z])=>[x,h,z]),T.ShapeUtils.triangulateShape(ring.map(q=>new T.Vector2(...q)),[]).flat(),0xbdb9ad)
  ring.forEach(([x,z],i)=>{
   const [u,v]=ring[(i+1)%ring.length],w=Math.hypot(u-x,v-z)
   if(w<.03)return
   const p=side(kit.frame,x,z,u,v,y).b
   p(c,0,h/2-.75,0,w+.03,h+1.5,.1)
   p(white,0,h,0,w+.09,.22,.21)
  })
 }
 function volume(f,w,d,h,c){
  f.b(c,0,h/2-.6,-d/2,w,h+1.2,d)
  const [x,z]=f.pos(0,-d/2),[u,v]=f.pos(1,-d/2)
  solids.push([x,z,u-x,v-z,w/2+.24,d/2+.24])
 }
 // Segunda piel de vidrio. Cada planta conserva su forjado detrás del reflejo.
 const skin=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec3 wp;varying vec3 wn;
  void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;wn=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying vec3 wp;varying vec3 wn;
  void main(){
   vec3 e=normalize(wp-cameraPosition),n=normalize(wn),r=reflect(e,n);
   float rim=pow(1.-abs(dot(e,n)),3.);
   float cloud=smoothstep(.45,1.4,sin(r.x*19.+sin(r.z*23.))+sin(r.y*28.+r.x*7.));
   vec3 sky=mix(vec3(.86,.95,.97),vec3(.27,.57,.79),smoothstep(.0,.56,r.y));
   sky=mix(sky,vec3(.94,.98,1.),cloud*.53);
   vec3 col=mix(vec3(.14,.29,.28),sky,smoothstep(-.13,.19,r.y)*.86);
   gl_FragColor=vec4(col,.31+.46*rim+.13*smoothstep(.0,.4,r.y));
  }`
 })
 function curtain(f,w,h,floors,cols,start=0){
  const p=f.b,dx=w/cols,dy=h/floors
  for(let j=0;j<floors;j++){
   const y=start+j*dy
   p(silver,0,y+.08,.28,w,.16,.6)
   for(let i=0;i<cols;i++){
    const x=(i+.5)*dx-w/2
    p([0x244550,0x3f636b,0x416273,0x31535c][Math.floor(rnd()*4)],x,y+dy*.5,.06,dx-.03,dy-.11,.085)
    if(j&&rnd()<.51){
     const t=.4+rnd()*1.85
     p(0x9eaead,x,y+dy-t/2,.13,dx-.12,t,.04)
    }
    p(coal,x,y+dy*.76,.2,dx,.05,.08)
    p(silver,x,y+dy*.5,.52,dx,.038,.06)
    for(const k of [-1,1])p(white,x+k*(dx*.5-.09),y+dy*.5,.59,.071,.071,.083,ball)
   }
  }
  for(let i=0;i<=cols;i++){
   const x=i*dx-w/2
   p(coal,x,start+h*.5,.23,.095,h,.24)
   p(silver,x,start+h*.5,.56,.052,h,.068)
  }
  p(silver,0,start+h,.31,w,.11,.63)
  const pane=new T.Mesh(new T.PlaneGeometry(w,h),skin)
  const [x,z]=f.pos(0,.49),[u,v]=f.pos(1,.49)
  pane.rotation.y=Math.atan2(z-v,u-x);pane.position.set(x,f.Y+start+h/2,z)
  pane.castShadow=false;root.add(pane)
 }
 function doors(f,x,w){
  const p=f.b
  p(0x132d34,x,1.5,.63,w,3,.14)
  for(const s of [-1,0,1])p(silver,x+s*w/2,1.5,.74,.071,3,.09)
  for(const s of [-1,1])p(white,x+s*.16,1.24,.81,.04,.68,.054)
  p(silver,x,2.95,.74,w,.09,.13)
 }
 function panels(f,w,h,base=3.5){
  const p=f.b,n=Math.ceil(w/1.26)
  p(stone,0,base/2-.56,.1,w,base+1.12,.21)
  p(0xe4e5e3,0,(h+base)/2,.1,w,h-base,.2)
  for(let i=0;i<=n;i++)p(silver,i*w/n-w/2,h/2,.21,.019,h,.023)
  for(let y=base;y<h;y+=3.53)p(0x929893,0,y,.218,w,.048,.03)
 }
 const low=side(frame,-867.66,3459.61,-850.81,3461.76),high=side(frame,-834.44,3463.5,-818.56,3465.82)
 volume(low,17,13,13.4,0x414f55)
 curtain(low,17,12.46,3,10)
 curtain(low.sub(8.5,-6.5,pi/2),13,12.46,3,8)
 panels(low.sub(-8.5,-6.5,-pi/2),13,13.4)
 low.b(white,0,12.97,.28,17.13,1.02,.68)
 low.b(white,0,13.47,-6.5,17.12,.17,13.7)
 doors(low,-2.5,2.75)
 // Cifras de trazo continuo montadas en la fachada exterior.
 function logo(f,x,y,z,s,c){
  for(let i=-1;i<=1;i++){
   const X=x+i*2.61*s,p=f.b
   for(let k of [-1,1]){
    p(c,X,y+k*.92*s,z,1.61*s,.28*s,.09)
    p(c,X+k*1.04*s,y,z,.28*s,1.43*s,.09)
    for(let d of [-1,1])for(let t=0;t<=6;t++){
     const a=t*pi/12
     p(c,X+k*(.78+.26*Math.cos(a))*s,y+d*(.66+.26*Math.sin(a))*s,z,.277*s,.277*s,.1,ball)
    }
   }
   if(!i)p(c,X,y,z,1.93*s,.26*s,.09)
  }
 }
 logo(low,3.55,10.48,.78,1.13,white)
 low.sub(8.5,-4,pi/2).text('080',0,1.8,.82,3.3,1.39,'#202728','white')
 volume(high,16,17,22.4,0x858d91)
 curtain(high,16,22.4,6,9)
 curtain(high.sub(8,-8.5,pi/2),17,22.4,6,10)
 doors(high,1.9,3.15)
 const flank=high.sub(-8,-8.5,-pi/2)
 panels(flank,17,22.5,4.2)
 flank.b(0x898c8b,0,13.3,.27,17,18.3,.09)
 for(let j=0;j<5;j++)for(const x of [-6,-3.3,2.6,6])flank.b(coal,x,5.5+j*3.65,.351,.48,1.31,.1)
 high.b(white,0,22.43,-8.5,16.3,.27,17.4)
 // Pórtico superior con hueco abierto hacia el cielo
 for(const x of [-7.8,7.8])high.b(white,x,24.03,-8.5,.51,3.24,17.2)
 for(const z of [-17,.45])high.b(white,0,25.46,z,16.4,1.09,1.16)
 high.b(white,0,25.46,-12.86,16.4,1.08,7.6)
 high.b(white,0,25.46,-4.4,1.2,1.08,9.2)
 high.b(0x859499,-2,23.36,-12,7,2.2,6)
 const hall=side(frame,-888.03,3432.46,-856.76,3415.73)
 prism(zones[0].kit,[[-888.03,3432.46],[-856.76,3415.73],[-848.31,3429.65],[-859.46,3434.19],[-852,3449],[-866.5,3448.71],[-872.21,3438.74],[-883.41,3442.95]],8.1,white)
 panels(hall.sub(0,0,pi),35.45,8.1)
 const bridge=side(frame,-854,3445,-830,3436)
 bridge.b(white,0,6.45,-4.4,24.7,4.6,9)
 bridge.b(0x8caaad,0,6.26,.19,23.3,1.24,.1)
 for(let i=-11;i<12;i+=2)bridge.b(silver,i,6.26,.28,.044,1.32,.075)
 const foyer=side(frame,-821.92,3446.51,-834.68,3424.37)
 foyer.b(white,0,6.39,-6.5,25.55,5.2,13)
 curtain(foyer,25.5,7.56,2,14)
 doors(foyer,-7,3.54)
 const inner=side(frame,-850,3431,-836,3425)
 curtain(inner,14,4.2,1,7)
 doors(inner,3,2.4)
 for(let i=0;i<6;i++)inner.b(white,i*2.35-6.1,5.2,.28,2.27,1.81,.46)
 const court=frame(-842,3450,-.145,3.17)
 for(let i=-5;i<=5;i++){
  court.b(0xe4dbcd,0,.011,i*2.23,5.35,.037,2.185)
  if(i%3===0)for(const d of [-1,1])court.b(stone,d*2.16,.27,i*2.23,.56,.45,1.89)
 }
 for(let i=0;i<14;i++){
  const g=high.sub((i-6.5)*1.8,1.85)
  g.b(0xadaba0,0,.24,0,.43,.48,.41)
 }
 for(let i=-3;i<=3;i++)high.b(white,i*2.1,24.83,-5,.083,.15,9.5)
 for(let i=0;i<6;i++)high.sub(0,-17,pi).b(0x687877,0,2.1+3.46*i,.11,15,2.73,.11)
 
 for(let i=-10;i<=10;i+=5)foyer.b(white,i,2,-1,.49,4,.49,tube)
 const aud=side(frame,-834.68,3424.37,-817.09,3412.67)
 prism(zones[0].kit,casas[5894][1][0],10.7,white)
 panels(aud,21.14,10.7)
 panels(side(frame,-821.01,3396.61,-817.09,3412.67),16.54,10.7)
 const back=side(frame,-856.76,3415.73,-821.01,3396.61).sub(0,0,pi)
 panels(back,40.56,10.7)
 for(let j=0;j<5;j++)back.b(coal,-16+j*2.45,4.65,.26,2.26,1.17,.145)
 doors(back,10,2.4)
 const stage=aud.sub(3,-.25)
 stage.b(white,0,13.08,-6.34,13.8,5.18,12.67)
 panels(stage,13.8,15.71,10.7)
 for(const [str,y,w,h] of [['AUDITORIO',14.62,5.5,.87],['JUAN CARLOS',13.69,5.56,.81],['GARVAYO',12.46,6.39,1.38]])stage.text(str,1.8,y,.46,w*1.24,h*1.09,'#465053','#e4e5e3')
 const school=side(frame,-904.8,3455,-884,3457)
 prism(zones[0].kit,casas[5890][1][0],4.8,white)
 panels(school,20.8,4.9,2.8)
 for(let j=0;j<9;j++)school.b([0xe5ac25,blue,0xc93232][j%3],j*2-8,1.66,.25,.23,3.4,.15)
 school.text('Centro Infantil Chupetes',0,3.96,.32,10,.65,'#304d82')

 // Plaza y jardines entre los dos cuerpos
 pavement.push([[-926,3452],[-924,3441],[-820,3393],[-779,3400],[-788,3478],[-817,3474],[-818,3468]])
 function palm(f,h){
  const p=f.b,r=h>4?.37:.23
  p(0x806344,0,h/2,0,r,h,r,tube)
  for(let i=0;i<h*4;i++)p(0x604735,0,i*.25,0,r*1.045,.062,r*1.12,tube)
  for(let j=0;j<20;j++){
   const g=f.sub(0,0,j*2.4),l=h>4?.48:.29,t=j%5*.19
   for(let i=0;i<6;i++)g.b([0x456127,0x597733,0x789534][j%3],0,h+l*(i*(1.31-t)-.217*i*i),l*i,l*1.42,.106,l*2,leaf,0,.4*i+t-1.22)
  }
  f.hit(0,0,r)
 }
 function light(f){
  f.b(coal,0,2.24,0,.12,4.52,.12)
  f.b(coal,.64,4.46,0,1.37,.13,.18)
  f.b(white,.8,4.39,0,1.02,.049,.15)
  f.hit(0,0,.19)
 }
 for(const s of [-1,1]){
  const f=frame(-842+s*5.2,3455,-.145,3.17)
  f.b(0x779841,0,.016,0,4,.075,13.4)
  for(const j of [-4,0,4])palm(f.sub(0,j),2.13+rnd())
  for(const j of [-6.7,6.7])f.b(white,0,.075,j,4,.13,.14)
 }
 for(let i=0;i<8;i++)if(i!==2)light(frame(-817-i*13,3468-i*1.9))
 const square=frame(-801,3435,-.145,3.17)
 for(let j=-6;j<=6;j++)for(let k=-2;k<=2;k++){
  const g=square.sub(k*6,j*5.4)
  g.b((j+k)%2?0xd9d3c3:0xe5dfcf,0,.017,0,5.95,.052,5.32)
  for(let t=-2;t<=2;t++)g.b(0xc5c1b6,t*1.14,.045,0,.017,.007,5.28)
 }
 for(let i=0;i<4;i++){
  const g=square.sub(-6,13-i*9)
  g.b(0x95836d,0,.08,0,1.6,.09,1.61)
  g.b(0x796245,0,1.56,0,.13,3.1,.13,tube)
  g.hit(0,0,.29)
  for(let j=0;j<20;j++){
   const a=j*2.39,d=.92*Math.sqrt(j/20)
   g.b([0x577733,0x829c44,0x617b31][j%3],d*Math.cos(a),3.62+rnd()*.82,d*Math.sin(a),.83,1.09,.78,leaf,a)
  }
 }
 for(const i of [-7,-3,1]){
  aud.b(0x868986,i,1.39,.29,2.56,2.85,.14)
  aud.b(coal,i,1.42,.39,.04,2.79,.05)
  for(const s of [-1,1])aud.b(white,i+s*.56,1.18,.43,.97,.059,.093)
 }
 for(let j=0;j<11;j++)aud.b(silver,0,3.65+j*.37,.26,20.95,.026,.046)
 
 for(let i=0;i<6;i++){
  const g=frame(-797+i*1.51,3466-i*11.4,-.14)
  if(i%2===0)light(g);g.b(stone,-3,.29,0,2.92,.38,.72);g.hit(-3,0,1.09)
  palm(frame(-809+i*1.48,3461-i*10.4),4.47+rnd())
 }
 const sign=frame(-801,3471,-.145)
 sign.b(coal,0,.43,0,11,.86,.27)
 sign.text('centro desarrollo turístico',0,.47,.18,10.6,.68,'#eddbad')
 for(let i=0;i<8;i++){
  const g=frame(-787+i*1.5,3470-i*9.1,-.14,3.17)
  g.b(0x90a356,0,0,0,12,.094,8.94)
  g.b(0x665342,0,3.5,0,.23,7,.23,tube);g.hit(0,0,.34)
  for(let j=0;j<7;j++)for(let k=0;k<8;k++){
   const l=2.69-.29*j
   g.sub(0,0,k*pi/4+j).b(0x3e622c,0,2+j*.81,l*.48,l*.44,.58,l*1.26,leaf,0,-.17)
  }
 }
 // Viviendas blancas de la Celulosa y bloques de la Rambla
 const homes=sector('Viviendas · Celulosa y Rambla de las Brujas',-802,3455,550)
 range(10931,10959);range(10962,10963)
 range(10979,10989);range(11089,11106);range(11107,11130);range(11079,11082)
 for(const i of [10931,10932,10934,10959,10988,11089,11098,11114,11079,11080,11081])prism(homes,casas[i][1][0],9.55,i>=10979?0xeedcd0:white)
 function row(x,z,u,v,count,pink=false){
  const f=side(homes.frame,x,z,u,v),d=Math.hypot(u-x,v-z)/count
  for(let i=0;i<count;i++){
   const g=f.sub((i+.5-count/2)*d,0),p=g.b
   const c=pink?0xd4a284:white,arch=!pink&&i%3===0
   p(c,0,1.25,0,d,4.18,.44)
   p(white,0,6.42,.32,d+.02,6.35,.76)
   p(white,0,9.91,.37,d,.77,.91)
   p(pink?stone:0xc0835b,0,10.34,.46,d+.08,.14,1.11)
   if(pink)for(let k=0;k<12;k++)for(let j=0;j<2;j++)p(0x573a31,(k-5.5)*d/12,2.78+j*.26,.25,.16,.16,.07,box,.785)
   if(i%4===0){
    p(coal,0,1.28,.27,3,2.79,.11)
    for(let k=0;k<20;k++)p(0x7d8383,0,.09+k*.13,.34,2.94,.104,.07)
   }else{
    p(coal,-d*.22,1.34,.28,1.27,2.74,.11)
    p(white,-d*.16,1.17,.37,.045,.36,.04)
    p(coal,d*.22,1.75,.28,1.42,1.32,.08)
    for(let k=-4;k<=4;k++)p(silver,d*.22+k*.15,1.74,.36,.03,1.38,.05)
   }
   for(let j=0;j<2;j++){
    const y=3.38+j*3.1
    for(const s of [-1,1]){
     const a=d*.23*s,bal=s===1&&(arch||pink||i%2===0),w=bal?2.36:1.26
     if(bal&&pink)p(0xaf795c,a,y+1.52,.73,w+.61,3,.13)
     p(coal,a,y+1.46,.86,w,2.13,.14)
     const h=.29+rnd()*1.63
     p(0xddd8cc,a,y+2.52-h/2,.98,w,h,.119)
     p(white,a,y+1.42,1.05,.049,2.15,.06)
     if(bal){
      p(white,a,y+.16,1.14,w+.53,.31,1.45)
      p(ironColor(),a,y+1.19,1.83,w+.52,.063,.07)
      if(pink)p(0xb2c6c7,a,y+.74,1.79,w+.49,.8,.046)
      for(let k=0;k<=12;k++)if(!pink||k%4===0)p(ironColor(),a+(k/12-.5)*(w+.51),y+.74,1.84,.038,.94,.045)
     }
     if(arch&&j&&bal)for(let k=-10;k<=10;k++)p(white,a+1.33*Math.sin(k*.14),y+2.12+.89*Math.cos(k*.14),1.31,.26,.43,1.06,box,-k*.14)
    }
   }
   if(!pink&&i%2===0)palm(homes.frame(...g.pos(0,17.4)),5.4+rnd()*2)
  }
  function ironColor(){return pink?0x8e8982:0x282c33}
 }
 row(-810,3504,-870,3495,9);row(-870,3495,-908,3490,6);row(-909,3489,-968,3480,9)
 row(-812,3525,-810,3504,3)
 row(-737,3361,-741,3396,5,true);row(-743,3408,-746,3432,4,true);row(-746,3439,-749,3461,3,true);row(-738,3469,-738,3487,3,true)
 row(-741,3396,-701,3395,6,true);row(-748,3461,-706,3464,6,true)
 // Área industrial de Mar Mediterráneo
 const ind=sector('Mar Mediterráneo · Servicios Urbanos',-953,3330,610)
 range(5886,5888);range(10754,10755);range(5789,5796);ids.add(5798)
 for(const i of [5886,5887,5888,10754,10755,5789,5790,5791,5792,5793,5794,5795,5796,5798]){
  prism(ind,casas[i][1][0],i===5886?8.6:i===5887?6.6:i===5888?7.3:i>10000?7:8.2,i<5800?0xe4c583:i===5886?0xd5bc98:white)
 }
 function shutter(g,w,h,c){
  const p=g.b
  p(coal,0,h/2,.16,w+.31,h+.32,.23)
  p(c,0,h/2,.33,w,h,.19)
  for(let i=0;i<h;i+=.185)p(silver,0,i,.44,w,.034,.033)
  p(coal,0,1.01,.49,.45,.075,.04)
 }
 function fence(f,w,c,gate){
  const p=f.b
  for(let i=0;i<w;i++){
   const x=i-w/2
   if(Math.abs(x-gate)<3.7)continue
   p(stone,x,.21,0,1.01,.96,.28)
   if(i%3===0)p(c,x,1.31,0,.094,2.71,.097)
   for(let k=0;k<5;k++)p(c,x+k*.2-.4,1.54,0,.026,1.89,.034)
   for(let j=0;j<4;j++)p(c,x,.72+j*.58,0,1.01,.042,.05)
   f.hit(x,0,.56)
  }
 }
 const shed=side(ind.frame,-966,3351,-1024,3321)
 for(let i=0;i<5;i++){
  const f=shed.sub((i-2)*13,0),p=f.b
  for(const s of [-1,1]){
   p(0x3a4d50,s*3.27,7.53,-26,6.89,.21,53,box,-s*.28)
   for(let j=0;j<22;j++)p(0x294348,s*(j+.5)*.298,7.56-j*.043,.16,.3,1.96-j*.086,.28)
  }
  p(coal,0,6.55,.23,13.05,.29,.48)
  shutter(f.sub(-2,0),4.13,4.96,0x3c4748)
  p(coal,3.65,3,.15,3.12,1.61,.12)
  for(let j=-5;j<=5;j++)p(silver,3.65+j*.27,3,.31,.033,1.58,.056)
 }
 fence(shed.sub(0,6.8),65,coal,5)
 pavement.push([shed.pos(-33,0),shed.pos(33,0),shed.pos(33,10.6),shed.pos(-33,10.6)])
 for(let i=0;i<5;i++){
  const g=shed.sub(-29+i*13,5)
  g.b(0x729344,0,.035,0,4,.083,1.92)
  g.b(white,0,.07,1,4.1,.17,.13)
 }
 shed.sub(-8,6.8).text('SE ALQUILA',0,1.3,.14,1.56,.54,'white','#282728')
 
 const yellow=side(ind.frame,-1049.11,3274.42,-995.96,3301.72)
 yellow.b(white,0,7.56,.18,59.7,1.83,.41)
 for(let j=0;j<10;j++){
  const g=yellow.sub((j-4.5)*5.92,0)
  if(j===3||j===6)shutter(g,4.64,5.61,white)
  else{
   g.b(coal,0,5.3,.16,3.38,.8,.15)
   for(let k=-6;k<=6;k++)g.b(silver,k*.24,5.3,.26,.03,.82,.039)
  }
  g.b(0xb89564,-2.95,3,.1,.041,7,.043)
  for(let k=-8;k<=8;k++)g.b(silver,k*.34,7.56,.41,.026,1.78,.036)
 }
 yellow.text('PULEVA',21,7.54,.52,4.3,.98,'white','#164998')
 shutter(side(ind.frame,-995.96,3301.72,-989.32,3301.9),4.8,5.7,white)
 const dock=side(ind.frame,-1041,3301,-1049,3297)
 shutter(dock,5.41,5.35,0x86939d)
 dock.b(0xf0af22,0,.41,.67,8,.78,1.44)
 const yard=side(ind.frame,-971,3310,-855,3354)
 fence(yard,116,blue,14)
 pavement.push([[-973,3311],[-946,3265],[-852,3302],[-855,3355]])
 for(let j=0;j<2;j++){
  const g=yard.sub(-6+j*37,-29)
  g.b(blue,0,6.57,-7,26,.42,14)
  for(let i=-2;i<=2;i++)g.b(blue,i*6.28,3.24,0,.21,6.5,.22)
  g.b(0x2d3d4c,0,3,-13.6,25.9,6.31,.39)
 }
 yard.text('SERVICIO MUNICIPAL DE LIMPIEZA',-1,1.67,.17,7.7,.91,'white','#1656a1')
 for(let j=0;j<9;j++){
  const f=yard.sub(-39+j*5.1,-6),p=f.b,c=j<5?white:blue
  p(c,0,1.47,1.5,2.39,2.37,2.21);p(0x274358,0,1.93,2.64,2.19,1.06,.12)
  p(coal,0,.8,2.67,1.95,.49,.11)
  p(c,0,1.65,-1.59,2.46,2.51,3.77)
  for(const s of [-1,1]){
   p(white,s*.87,1.04,2.76,.41,.21,.08)
   for(const t of [-2,1.42])p(coal,s*1.13,.51,t,1,.31,1,tube,pi/2)
  }
  f.hit(0,0,1.72)
 }
 const service=side(ind.frame,-938,3305,-902,3314)
 for(let i=-2;i<=2;i++){
  const g=service.sub(i*6.8,0)
  g.b(white,0,3,-.25,6.83,6.46,.67)
  shutter(g,5.9,5.19,0x5577a2)
  g.b(blue,0,6.04,.45,6.9,.46,1.43)
 }
 for(let i=0;i<12;i++){
  const g=yard.sub(-51+9*i,2.1)
  g.b(white,0,.01,0,.1,.036,3.91)
  if(i%3===0)light(g)
 }
 for(const i of [5886,5888,10754,5792,5793]){
  const ring=casas[i][1][0]
  ring.forEach(([x,z],j)=>{
   const [u,v]=ring[(j+1)%ring.length],w=Math.hypot(u-x,v-z)
   if(w<6)return
   const g=side(ind.frame,x,z,u,v),y=i===5886?8.6:i===5888?7.3:i===10754?7:8.2
   g.b(i===5886?0x889da1:silver,0,y-.61,0,w,1.07,.23)
   for(let q=0;q<w;q+=.33)g.b(white,q-w/2,y-.61,0,.043,1.07,.27)
   for(let q=0;q<w;q+=6)g.b(stone,q-w/2,y/2,0,.18,y,.38)
  })
 }
 for(const {kit} of zones)kit.finish()

 return {ids,pavement,blocked(x,z){
  if(x< -1100||x> -680||z<3200||z>3540)return false
  return solids.some(([a,b,c,s,w,d])=>Math.abs((x-a)*c+(z-b)*s)<w&&Math.abs((z-b)*c-(x-a)*s)<d)||zones.some(({kit})=>kit.hits.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r))
 },update(p){for(const zone of zones)zone.kit.root.visible=Math.hypot(p.x-zone.x,p.z-zone.z)<zone.r}}
}

