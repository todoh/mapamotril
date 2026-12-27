// Av. de Salobreña, Rambla del Manjón y Aguas del Hospital
function crearGlorieta({T,frame,height,casas,ids,surface,mesh,box,ball,tube,leaf,point,rnd,tree,bench,lamp,root}){
 const pi=Math.PI,cream=0xefdabb,white=0xf8f4e9,dark=0x25282c,green=0x006751,iron=0x414442,brick=0xb36a52
 const F=frame(433.65,1454,-.413),disk=new T.CylinderGeometry(.5,.5,1,80)
 const {b}=F
 // Adoquines, jardinera escalonada y vaso
 for(const [w,d,y,h,c] of [[19,12.8,-.35,.8,0xb19884],[17.5,11.3,.04,.12,cream],[17,10.8,.08,.14,0x513e2c],[14.4,8.4,.33,.52,0x464841],[14.7,8.7,.58,.13,0x878a7d],[14.3,8.3,.66,.08,0x52632b],[7,6.1,.89,.54,0x666f67],[7.12,6.22,1.17,.11,0xd7cfba],[6.68,5.78,1.23,.04,0x568b89]])b(c,0,y,0,w,h,d,disk)
 for(let j=0;j<175;j++){
  const a=j*pi*2/175,s=Math.sin(a),c=Math.cos(a)
  b(j%3?0xbca48e:0xc9b09d,9.12*s,.05,6.03*c,.22,.038,.72,box,0,0,Math.atan2(6.03*s,9.12*c))
  for(let k=0;k<2;k++){
   const x=(k?6.72:7.91)*s,z=(k?3.7:4.85)*c,y=k?.72:.16,h=k?.32:.35+rnd()*.49
   b(k?0x47611b:0x365427,x,y+h*.32,z,.61,h,.55,leaf,a)
   for(let t=-1;t<=1;t++)b([0x829532,0x567629,0x75832d][t+1],x+t*.14,y+h*.56,z,.13,h,.15,leaf,-t*.54,rnd()-.5,a)
   if(k||j%3===0)for(let t=0;t<3;t++)b(k?(j%2?0xffba12:0xffe252):(j%4?0xec431a:0xffefab),x+rnd()*.4-.2,y+h+.04*rnd(),z+rnd()*.24,.105,.1,.11,leaf)
  }
 }
 for(let i=0;i<70;i++){
  const a=i*pi/35
  b(0x324919,4.5*Math.sin(a),.92,3.33*Math.cos(a),.63,.65,.58,leaf,a)
 }
 const bronze=0x51402c,patina=0x485549
 b(0x869b89,0,2.4,0,1,1,1,new T.LatheGeometry([[.32, -1.2],[.4,-.73],[.65,-.04],[1.04,.81],[1.14,1.09],[1.07,1.13],[0,1.13]].map(([x,y])=>new T.Vector2(x,y)),48))
 b(bronze,0,3.6,0,1.83,.18,1.83,disk)
 // Escudos en relieve con corona, castillo y roleos
 for(let j=0;j<4;j++){
  const g=F.sub(0,0,pi*j/2),p=g.b
  p(patina,0,4.7,.59,1.35,1.62,.21)
  p(bronze,0,4.07,.59,1.37,.78,.22,ball)
  p(bronze,0,4.76,.72,1.11,1.3,.09)
  p(patina,0,4.75,.79,.87,1.07,.09)
  p(bronze,0,4.58,.87,.61,.48,.12)
  for(const t of [-1,0,1]){
   p(bronze,t*.23,4.88,.89,.18,t?.42:.67,.16)
   p(dark,t*.23,4.9,.98,.061,.14,.03)
  }
  p(dark,0,4.49,.95,.16,.29,.04)
  for(let i=-2;i<=2;i++){
   p(bronze,i*.31,5.62,.61,.25,.42,.24,point,-.18*i)
   p(bronze,i*.34,5.84,.61,.12,.12,.12,ball)
  }
  for(const s of [-1,1])for(let i=0;i<22;i++)p(bronze,s*(.69+.14*Math.sin(i*.48)),4+i*.074,.65,.16,.21,.17,ball)
 }
 const ripple=[]
 for(let i=0;i<4;i++){
  const o=mesh(new T.TorusGeometry(1,.009,4,64),new T.MeshBasicMaterial({color:0xc2ece4,transparent:true,opacity:.6}))
  o.position.set(433.65,F.Y+1.26,1454);o.rotation.x=pi/2;o.castShadow=false;ripple.push(o)
 }
 function edge(x,z,u,v,Y){
  return frame((x+u)/2,(z+v)/2,Math.atan2(z-v,u-x),Y)
 }
 // Los volúmenes mantienen el perímetro catastral, incluso en los chaflanes.
 function block(id,Y,n,c){
  ids.add(id)
  const ring=casas[id][1][0],h=4+n*3.1,f=frame(0,0,0,Y)
  surface(f,ring.map(([x,z])=>[x,h,z]),T.ShapeUtils.triangulateShape(ring.map(q=>new T.Vector2(...q)),[]).flat(),0xad7960)
  ring.forEach(([x,z],i)=>{
   const [u,v]=ring[(i+1)%ring.length],w=Math.hypot(u-x,v-z),p=edge(x,z,u,v,Y).b
   p(c,0,h/2+2,0,w+.06,h-4,.13)
   p(0xcbbba6,0,0,0,w+.06,8,.14)
   p(cream,0,h+.25,0,w+.1,.54,.22)
   p(white,0,h+.55,0,w+.14,.077,.32)
  })
  return (...coords)=>edge(...coords,Y)
 }
 for(const i of [20918,20919,20921,20922,20923,20924,20971,22508,22509,22511,22559,22560,22562,22563])ids.add(i)
 const tower=block(20920,28.96,9,cream),rear=block(20925,26.35,9,cream),cab=block(20972,29.3,4,0xe3c699),joker=block(22561,29.8,3,0xe29773),atlas=block(22510,28.6,3,0x89523e),grey=block(22522,29,6,0xbab9b5),join=block(22531,29,6,0xbab9b5)
 function rail(p,x,y,z,w,c=iron){
  for(let i=0;i<=Math.ceil(w*4);i++)p(c,x-w/2+w*i/Math.ceil(w*4),y+.49,z,.029,.91,.033)
  p(c,x,y+.94,z,w+.05,.047,.06)
 }
 function apartments(f,w,n,count,type){
  const p=f.b,step=w/count
  for(let j=0;j<n;j++){
   const y=4+j*3.1
   p([0xaf6954,0xd1967c,0xa85339,cream,0xdcc6a5][type],0,y+.31,.11,w,type===2?.11:.75,.15)
   for(let i=0;i<count;i++){
    const x=(i+.5)*step-w/2,bal=[i===0||i===count-1||i===Math.floor(count/2),i===0,i===0||i===count-1||i===3||i===4,true,i%4===0||i%4===3][type]
    const a=bal?step*.84:Math.min(1.63,step*.57),h=bal?2.23:1.32,t=y+2.6-h/2
    p(white,x,t,.21,a+.16,h+.16,.12)
    p(rnd()<.48?0x526476:0x354444,x,t,.29,a,h,.084)
    for(let k=1;k<(bal?4:2);k++)p(white,x-a/2+a*k/(bal?4:2),t,.36,.047,h,.062)
    const drop=h*(type===1&&!bal?.98:rnd()**2*.92+.04)
    p(rnd()<.66?0xede7dc:0xbca98b,x,y+2.61-drop/2,.397,a,drop,.055)
    p(cream,x,t-h/2,.38,a+.23,.08,.25)
    if(bal){
     const d=type===3?1.44:1.06
     p(cream,x,y+.06,d/2,step+.02,.21,d)
     if(type===0||type===3){
      p(cream,x,y+.43,d,step,.77,.154)
      p(0x9c7951,x,y+.38,d+.08,step,.037,.04)
     }
     rail(p,x,y,d+.02,step)
     for(const s of [-1,1])p(iron,x+s*step*.49,y+.94,d*.5,.04,.04,d)
     if((type!==0&&rnd()<.41)||(type===1&&(j===0||j===3))){
      const color=type===2?0xe4cfa8:green
      p(color,x,y+2.27,d,step*.94,.088,1.69,box,0,.92)
      p(color,x,y+1.59,d+.52,step*.94,.18,.07)
      if(type===2)for(let k=-6;k<=6;k++)p(white,x+k*step/14,y+2.32,d,.076,.043,1.7,box,0,.92)
     }
    }else if(rnd()<.29){
     p(white,x+.59,y+.84,.48,.73,.52,.45)
     p(iron,x+.59,y+.84,.72,.39,.035,.39,tube,0,pi/2)
     for(let k=-2;k<=2;k++)p(white,x+.59+k*.07,y+.84,.75,.019,.39,.018)
    }
   }
  }
  p(cream,0,4+n*3.1,.49,w+.2,.22,1.32)
 }


 const cafe=tower(419.13,1459.92,390.22,1446.1),salon=joker(458.89,1450.8,484.99,1462.56),hair=cab(444.19,1444.55,453.55,1448.77),fruit=atlas(455.17,1476.42,439.71,1469.47),office=grey(491.61,1493.66,460.68,1479.02)
 for(const args of [[cafe,32,9,9,0],[tower(418.93,1469.09,419.13,1459.92),9,9,3,0],[tower(389.41,1469.06,418.93,1469.09),29.5,9,8,0],[tower(389.2,1446.78,389.41,1469.06),22,9,6,0],[rear(419.34,1495.6,419.25,1479.71),16,9,5,0],[rear(419.25,1479.71,389.12,1479.44),30,9,8,0],[hair,10.3,4,3,1],[cab(456.24,1442.61,453.55,1448.77),6.6,4,2,1],[salon,28.6,3,8,2],[joker(459.48,1449.57,464.49,1436.14),14.2,3,4,2],[joker(488.3,1459.55,487.76,1445.26),14,3,4,2],[fruit,16.9,3,5,3],[atlas(439.71,1469.47,431.01,1498.59),30.4,3,9,3],[office,34.2,6,10,4],[join(460.68,1479.02,455.17,1476.42),6.1,6,2,4]])apartments(...args)
 // Terrazas corridas en la esquina de Aguas del Hospital
 for(let j=0;j<4;j++)fruit.b(cream,8.48,4.4+j*3.1,0,2.95,.84,2.95,disk)
 for(let j=0;j<9;j++)cafe.b(cream,-16,4.36+j*3.1,0,2.16,.78,2.16,disk)
 function shops(f,w,arr){
  let x=-w/2
  for(const [d,title,c,ink='white',trim=white] of arr){
   const g=f.sub(x+d/2,0),p=g.b
   p(trim,0,1.3,.16,d,5.25,.13)
   p(0x302d2a,0,.03,.26,d,.6,.1)
   const panes=Math.max(2,Math.round(d/1.53))
   for(let j=0;j<panes;j++){
    const u=d/ panes,t=(j+.5)*u-d/2
    p(title.includes('JOKER')?0x13181a:0x344348,t,1.53,.28,u-.15,2.93,.11)
    p(trim,t,2.55,.37,u-.09,.06,.09)
    p(trim,t-u*.5,1.53,.37,.075,3,.07)
    if(j===0)p(cream,t+.24,1.21,.43,.037,.39,.04)
    else if(title.includes('ATLANTA'))for(let k=0;k<32;k++)p(0xa6a39a,t,.06+.091*k,.4,u,.082,.08)
    else if(title.includes('JOKER'))for(let k=-1;k<=1;k++)p(0x78beb6,t+.23*k,1.67,.35,.12,.58,.04,box,-.28)
    else if(title!=='27')for(let k=0;k<4;k++)p([0xb2945d,0x939f98,0x7d4236,0xd1c4a9][k],t+(rnd()-.5)*.51,.64+k*.26,.35,.32,.21,.03)
   }
   p(c,0,3.47,.38,d-.05,.82,.39)
   g.text(title,0,3.47,.65,d-.25,.57,ink)
   if(c===0xaa2126||title.includes('CABELLO'))p(c,0,3.01,.79,d-.12,.13,1.02,box,0,.29)
   x+=d
  }
 }
 shops(cafe,32,[[4,'LA CARAMBA',0x2d2726],[5.8,'CAFETERÍA LA CARAMBA',0xaa2126,'white',0x986346],[7.6,'CAFETERÍA   Mario',0xaa2126],[3.6,'27',dark,'#d7ad64',iron],[5,'La Quisquilla de la Suerte',0x1e3774],[6,'pelayo',0x214181]])
 cafe.text('Radio Motril      SER',-13.6,4.52,1.23,5.2,.62,'white','#173a77')
 shops(hair,10.3,[[4.5,'16',0xe8dfce,'#59331a'],[5.8,'CABELLO',0xdacab3,'#38241b']])
 shops(salon,28.6,[[4.2,'JOKER',dark,'#ff3630',0x482e2b],[6.9,'SALÓN DE JUEGO',dark,'#ffcf3b',0x482e2b],[4,'JOKER',dark,'#ff3630',0x482e2b],[5.5,'18',0xd88f69],[8,'',0xdf9b77]])
 shops(fruit,16.9,[[6.4,'FRUTAS ATLANTA',white,'#432175'],[4.2,'',cream],[3,'21',iron],[3.3,'',cream]])
 shops(office,34.2,[[9,'',0x6a483d],[8,'',0x835240],[8,'DOSIS',dark,'#ffcd79'],[9.2,'MAPFRE',0xb5141b]])
 shops(tower(418.93,1469.09,419.13,1459.92),9,[[9,'LA CARAMBA',dark]])
 // Comunidad de Regantes y nave de la Rambla
 block(20936,30.18,1,0xffebcc);block(20935,30.18,1,0xffebcc);block(20934,30.22,1,0xf1dfcc)
 const R=edge(366.66,1407.96,387.86,1418.22,30.18),W=edge(388.47,1416.87,404.38,1423.74,30.15),E=edge(403.59,1425.33,412.7,1429.54,29.8)
 for(const [f,w] of [[R,23.5],[W,17.35],[E,10]]){
  f.b(0xffedcf,0,3.39,.31,w,8.5,.51);f.b(0xc78363,0,-.11,.61,w,1.59,.18)
  f.b(cream,0,7.63,.37,w+.2,.14,.95)
 }
 function grille(f,x,y,h,w){
  const p=f.b
  p(0x473527,x,y,.63,w,h,.12)
  for(let k=0;k<=12;k++)p(0xaaa79c,x+(k/12-.5)*w,y,.75,.029,h,.04)
  for(const s of [-1,1])p(white,x,y+s*h*.32,.75,w,.044,.055)
 }
 for(let i=-1;i<=1;i++){
  grille(R,i*2.99,1.86,4.23,2.62);grille(E,i*1.98,3.56,2.98,1.58)
  R.b(0xefbd92,2.99*i-1.47,1.89,.86,.35,4.44,.52)
 }
 for(const s of [-1,1])for(let i=0;i<2;i++){
  const x=s*(6.78+i*2.1)
  grille(R,x,3.88,5.34,1.65)
  for(let j=0;j<10;j++)R.b(0xe9aa82,x-.8+j*.18,4.56,.86,.058,2.44,.08)
  for(let j=0;j<15;j++)R.b(0xe9aa82,x,3.37+j*.17,.86,1.67,.058,.08)
 }
 R.text('COMUNIDAD DE REGANTES DE MOTRIL',0,4.69,.84,9.3,.46,'#312116')
 R.text('ANTIGUA DIPUTACIÓN DE AGUAS',0,4.29,.84,8.3,.37,'#312116')
 R.b(cream,0,5.09,1,10,.16,1.65);rail(R.b,0,5.15,1.83,10,white)
 for(let i=-1;i<2;i++)R.b(0x994832,i*3,6.17,.73,1.5,1.94,.2)
 for(let i=0;i<4;i++){
  const x=i*3.9-5.8
  W.b(0xe3aa83,x,1.65,1.11,.38,4.21,.96)
  W.b(0x995943,x+1.23,5.66,.68,1.43,2.5,.18)
  for(let k=0;k<18;k++)W.b(0x653c27,x+1.23,4.55+k*.119,.81,1.4,.039,.07)
  grille(W,x+1.24,3.85,.56,1.6)
  W.b(white,x+1.23,1.71,.76,1.96,2.06,.21)
 }
 W.b(cream,0,4.29,1,16,.21,1.48);rail(W.b,0,4.36,1.68,16,white)
 // Cubierta ligera de la nave, con nervios de chapa.
 const nave=frame(0,0,0,30.22)
 surface(nave,[[393.66,6.93,1388.5],[407.38,6.93,1416.81],[380,6.93,1401],[390,9,1398],[374,6.93,1390]], [0,1,3,1,2,3,2,4,3,4,0,3],0xd4cabc)
 const N=edge(413.5,1427.85,393.66,1388.5,30.12)
 for(let i=0;i<9;i++){
  const x=-19.64+4.91*i
  N.b(0xf4dfcc,x,2.94,.55,4.92,7.9,.45)
  N.b(0xb24b33,x,2.94,.83,2.42,7.9,.17)
  if(i<7)N.b(white,x,1.72,.97,1.66,3.07,.2)
  else if(i===8){
   N.b(iron,x,2.69,.98,2.13,.14,2.13,disk,0,pi/2)
   N.b(white,x,2.69,1.07,2,.07,2,disk,0,pi/2)
   for(let j=0;j<4;j++)N.b(iron,x,2.69,1.13,.046,2,.04,box,j*pi/4)
  }
 }
 N.b(dark,0,6.93,.57,44.1,.24,1.22)
 // Zócalo de mármol, escaparates, bajada y pasamanos de Aguas del Hospital.
 const lateral=atlas(439.71,1469.47,431.01,1498.59)
 for(let j=0;j<20;j++){
  const x=-14.45+j*1.52
  lateral.b(j%2?0xd4c5b4:0xd9cbb9,x,.24,.14,1.5,7.46,.11)
 }
 for(let i=0;i<5;i++){
  const x=12.8-3.52*i
  lateral.b(iron,x,2.1,.235,2.21,2.13,.14)
  lateral.b(0x91968e,x,2.1,.329,2.03,1.97,.06)
  lateral.b(cream,x,1.04,.38,2.4,.15,.41)
  lateral.b(dark,x,2.1,.39,.047,2,.05)
  for(const t of [-1,1])lateral.b(white,x+t*1.18,2.14,.28,.14,2.4,.23)
 }
 for(let i=0;i<3;i++){
  const x=-4-i*4.25
  lateral.b(dark,x,-.32,.31,3.8,3.55,.14)
  lateral.b(0x32424a,x,-.24,.44,3.53,3.14,.12)
  lateral.b(dark,x,1.81,.5,4.24,.83,.32)
  lateral.b(white,x,2.86,.34,1.73,.54,.15)
  lateral.b(iron,x,2.86,.43,1.63,.43,.09)
 }
 for(let j=0;j<12;j++){
  const x=14-j*.87,g=frame(...lateral.pos(x,2),-1.86)
  g.b(0x939698,0,.49,0,.053,1,.053,tube)
  for(const y of [.5,.98])g.b(0xadb4b5,0,y,0,.93,.049,.048,box,.09)
 }
 const ad=frame(438,1467.9,pi-.39)
 ad.b(0xa32d22,0,1.25,0,1.16,2.53,.3)
 ad.b(dark,0,1.49,.18,1.07,1.87,.09)
 ad.text('MOTRIL',0,1.93,.26,1,.26,'white','#3c7976')
 ad.text('CULTURA',0,1.59,.26,1,.23,'#ffc752')
 ad.hit(0,0,.57)
 for(let j=0;j<10;j++){
  const g=frame(412.8+j*.83,1427+j*1.44)
  g.b(0x938e82,0,.31,0,.23,.69,.23,tube)
  g.hit(0,0,.16)
 }
 for(const [x,z] of [[401,1459],[409,1462],[397,1485],[414,1492],[473,1451],[480,1496]]){
  const y=z>1480?(x>450?51.6:58.3):x>450?43.9:60.9
  const g=frame(x,z,-.43,y)
  g.b(cream,0,1,0,3.5,2.18,2.65)
  g.b(0xae6648,0,2.15,0,3.78,.17,2.86)
  g.b(iron,0,3.42,0,.04,2.86,.04,tube)
  for(let k=0;k<4;k++)g.b(iron,0,4.74-k*.19,0,1.6-k*.17,.026,.027)
 }


 for(const [f,n,start,step,d] of [[R,4,-9,5.9,3.8],[W,3,-6,5.3,4],[E,2,-3,5,4],[cafe,5,-12,6,4.2],[salon,5,-12,6,3.7],[office,6,-14,5.8,4],[fruit,3,-6,6,4]]){
  for(let i=0;i<n;i++){
   const x=start+i*step
   tree(...f.pos(x,d),1.16,4.2+rnd()*2,true)
   if(i%3===0)lamp(...f.pos(x+1.6,d+.41))
  }
 }
 for(let i=0;i<5;i++){
  const f=frame(...cafe.pos(-13+i*2.35,2.1),pi-.45),p=f.b
  p(white,0,.76,0,.74,.056,.74)
  f.hit(0,0,.51)
  for(const s of [-1,1]){
   for(const t of [-1,1])p(iron,.31*s,.38,.31*t,.032,.76,.032)
   p(0x9b1920,s*.65,.46,0,.43,.075,.45)
   p(0x9b1920,s*.85,.68,0,.07,.45,.45)
   for(const t of [-1,1])p(iron,s*.65,.22,t*.16,.04,.47,.04)
  }
 }
 const bus=frame(...salon.pos(1,5),-.42)
 for(let i=-2;i<=2;i++){
  bus.b(iron,i,1.21,0,.074,2.52,.083)
  bus.hit(i,0,.32)
 }
 const pane=mesh(new T.BoxGeometry(4,2.22,.04),new T.MeshStandardMaterial({color:0x6097ab,transparent:true,opacity:.27,depthWrite:false}))
 pane.position.set(...[bus.pos(0,0)[0],bus.Y+1.24,bus.pos(0,0)[1]]);pane.rotation.y=-.42
 bus.b(iron,0,2.52,.46,4.33,.16,1.58)
 bus.text('MOTRIL BUS     •     Av. Salobreña',0,1.51,.06,3.99,.23,'white','#173c78')
 bench(...bus.pos(0,.61),-.42)
 bench(...hair.pos(3,3),-.42)
 const steps=frame(456.17,1449.44,-.425,29.52)
 for(let i=0;i<21;i++){
  const h=.105*i
  steps.b(0xd0bda6,0,h-.68,-.38*i,4.6,1.36,.391)
  if(i%4===0)steps.b(iron,0,h+.47,-.38*i,.052,.96,.052)
 }
 steps.b(iron,0,2,-3.8,.063,.065,8.13,box,0,.27)
 for(const [x,z,a] of [[420,1439,-2.62],[416,1452,-1.99],[448,1467,1.15],[435,1467,-.2]]){
  const g=frame(x,z,a)
  g.b(iron,0,1.36,0,.06,2.79,.06,tube)
  g.b(white,0,2.47,0,.71,.07,.71,disk,0,pi/2)
  g.b(0x17459d,0,2.47,.051,.63,.03,.63,disk,0,pi/2)
  g.text('↺',0,2.47,.083,.59,.63,'white')
  for(let i=0;i<14;i++)g.b(0xcd2726,0,1.39+i*.046,0,i*.055+.04,.05,.06)
  for(let i=0;i<10;i++)g.b(white,0,1.51+i*.046,.044,i*.054+.02,.05,.04)
 }
 for(let i=0;i<6;i++){
  const f=frame(...N.pos(-7+i*1.52,1.86),1.12)
  f.b(0x182853,0,.55,0,1.38,1.09,1.14)
  f.b(0x303d75,0,1.11,0,1.46,.3,1.19,ball)
  f.hit(0,0,.77)
 }
 return {
  blocked(x,z){
   const u=x-433.65,v=z-1454
   return ((u*.916+v*.401)/8.7)**2+((v*.916-u*.401)/5.62)**2<1
  },
  update(){
   const t=performance.now()/3300
   ripple.forEach((o,i)=>{const a=(t+i/4)%1;o.scale.setScalar(.41+2.42*a);o.material.opacity=.59*(1-a)})
  }
 }
}

