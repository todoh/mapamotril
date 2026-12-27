function localEC(x,z,X,Z,a){
 const c=Math.cos(a),s=Math.sin(a)
 return [(x-X)*c-(z-Z)*s,(x-X)*s+(z-Z)*c]
}
// Contorno en metros respecto a la portada. El frente queda abierto en el centro.
const recintoEC=[[-24,0],[-24,-90],[-33,-153],[17,-165],[63,-117],[82,-93],[82,-59],[72,-30],[56,0]]
function margenEC(r,t){
 return Math.min(r+24-.143*Math.max(0,-90-t),t+153+.23*(r+35),t+165-1.044*(r-17),t+117-1.264*(r-63),82-r,82-r-.241*(t+59),56-r-.533*t)
}
function cotaEstadio(x,z,h){
 const [u,v]=localEC(x,z,1228,252,.49),[r,t]=localEC(x,z,1346,325,.345)
 const blend=(d,y)=>{const a=Math.max(0,Math.min(1,d));h+=(y-h)*a*a*(3-2*a)}
 blend(Math.min(margenEC(r,t)+7,21-t)/7,64.4)
 blend((Math.min(49-Math.abs(u),68-Math.abs(v)))/7,68.6)
 blend(Math.min(x-1176,1225-x,z-157,-62-v)/5,70.3)
 return h
}
function crearEstadio(T,scene,height,casas){
 const {root,box,tube,ball,leaf,point,pi,wall,sand,stone,metal,wood,red,rnd,frame,surface,hits,finish}=tallerUrbano(T,scene,height,'Escribano Castilla y Cementerio Municipal')
 const ids=new Set([34460,34461,34462,35877,35878,35879,35818,35844,35845,35874,34401,34397,34396])
 const pass=new Set([...ids].map(i=>casas[i][1])),rects=[],white=0xfafaf4,blue=0x1654a3,iron=0x65727a,gold=0xe6a45e
 function solid(f,col,x,z,w,h,d){
  f.b(col,x,h/2-.4,z,w,h+.8,d)
  const [X,Z]=f.pos(x,z),[U,V]=f.pos(x+1,z)
  rects.push([X,Z,U-X,V-Z,w/2+.24,d/2+.24])
 }
 function blocked(x,z){
  if(x<1140||x>1420||z<140||z>400)return false
  return rects.some(([X,Z,c,s,w,d])=>Math.abs((x-X)*c+(z-Z)*s)<w&&Math.abs((z-Z)*c-(x-X)*s)<d)||hits.some(([X,Z,r])=>(X-x)**2+(Z-z)**2<r*r)
 }
 function tree(f,x,z,type){
  let h=type===1?9:2.6+rnd()*2
  f.b(wood,x,h/2-.3,z,.39,h+1,.39,tube);f.hit(x,z,.44)
  if(type===1)for(let i=0;i<15;i++)f.sub(x,z,i*2.4).b(i%2?0x658033:0x91a043,1.1,h+.25,z*0,3.8,.47,.94,leaf,.55-rnd())
  else if(type===2)f.b(0x2d512c,x,5,z,1.9,10+rnd()*3,1.9,ball)
  else for(let i=0;i<8;i++)f.b([0x668745,0x446733,0x819447][i%3],x+rnd()*3-1.5,h+rnd()*2,z+rnd()*3-1.5,3.6,3.7,3.4,leaf,rnd())
 }
 function rail(f,x,y,z,w){
  for(let i=0;i<=w*3;i++)f.b(blue,x-w/2+i/3,y+.5,z,.042,1,.045)
  for(let j of [.1,1])f.b(blue,x,y+j,z,w,.068,.07)
 }
 const field=frame(1228,252,.49),{b}=field
 b(0x347538,0,-.15,0,72,.32,110)
 for(let i=0;i<20;i++)b(i%2?0x488b43:0x40843e,0,.017,i*5.4-51.3,70,.012,5.4)
 const line=(x,z,w,d)=>b(white,x,.032,z,w,.015,d)
 function circle(x,z,r,start=0,end=2*pi){
  let n=Math.ceil((end-start)*r*1.6),a=(end-start)/n
  for(let i=0;i<n;i++){let t=start+a*(i+.5);b(white,x+r*Math.cos(t),.033,z+r*Math.sin(t),.12,.016,r*a+.025,box,0,0,-t)}
 }
 circle(0,0,9.15);line(0,0,64,.13);line(0,0,.28,.28)
 for(let s of [-1,1]){
  line(32*s,0,.12,100);line(0,50*s,64,.12);line(0,39*s,.26,.26)
  circle(0,39*s,9.15,-pi*s/2-.925,-pi*s/2+.925)
  for(let [w,d] of [[40.32,16.5],[18.32,5.5]]){
   line(0,s*(50-d),w,.12)
   for(let j of [-1,1])line(j*w/2,s*(50-d/2),.12,d)
  }
  const g=field.sub(0,s*50,s===1?0:pi)
  for(let j of [-1,1]){
   g.b(white,3.66*j,1.24,0,.12,2.48,.12,tube)
   g.b(white,3.66*j,1.24,2,.06,2.48,.06)
   g.b(white,32*j,.8,0,.05,1.6,.05,tube);g.b(red,32*j+.2,1.46,0,.4,.28,.04)
   circle(32*j*s,50*s,1,Math.atan2(-s,-j*s)-pi/4,Math.atan2(-s,-j*s)+pi/4)
   for(let i=0;i<=16;i++)g.b(white,j*3.66,i*.15,1,.013,.013,2)
  }
  g.b(white,0,2.44,0,7.44,.12,.12)
  for(let i=-24;i<=24;i++){g.b(white,i*.15,1.22,2,.014,2.44,.014);g.b(white,i*.15,2.44,1,.014,.014,2)}
  for(let i=0;i<=16;i++)g.b(white,0,.15*i,2,7.32,.014,.014)
  for(let i=0;i<14;i++)g.b(white,0,2.44,.15*i,7.32,.014,.014)
 }
 // Gradas en coordenadas locales, con pasillos entre sectores
 function stand(f,w,n,roof=false){
  const {b}=f
  for(let k=0;k<n;k++){
   let y=.46+k*.41,z=-k*.79
   solid(f,0xcac7b9,0,z,w,y,.8)
   for(let j=0;j<w*1.8;j++){
    let x=j/1.8-w/2+.25
    if(j%18<3){b(sand,x,y-.12,z+.55,.55,.24,.35);continue}
    const col=(Math.floor(j/18)+Math.floor(k/3))%2?white:0x609ed1
    b(col,x,y+.16,z,.47,.13,.43);b(col,x,y+.37,z-.21,.47,.44,.085,box,0,-.12)
   }
  }
  rail(f,0,n*.41,-n*.79,w)
  solid(f,white,0,-n*.79,w,n*.41,.35)
  if(roof){
   b(0x888a82,0,9,-3,w+1,.33,13,box,0,-.06)
   b(wall,0,9.4,3.45,w+1,.43,.24)
   for(let x=-w/2;x<=w/2;x+=4){
    b(wall,x,6.1,-8,.29,5.5,.34);b(wall,x,8.7,-3,.16,.35,12.8,box,0,-.06)
    b(iron,x,7.6,-5,.13,.21,6.4,box,0,-.37)
    b(0x484b46,x+1.9,2.9,-8.12,1,.48,.12)
   }
   for(let z=-9;z<3;z+=.7)b(iron,0,9.19+(z+3)*.06,z,w,.06,.12)
  }
 }
 stand(field.sub(-36,0,pi/2),68,10,true)
 stand(field.sub(36,0,-pi/2),96,7)
 stand(field.sub(0,-55),68,7)
 stand(field.sub(-5,55,pi),58,5)
 for(let s of [-1,1]){
  for(let j of [-1,1]){
   const f=field.sub(s*38,j*53)
   for(let i=0;i<4;i++){
    let q=f.sub(0,0,i*pi/2)
    q.b(iron,.7,14,.7,.13,28,.13)
    for(let k=0;k<16;k++){
     q.b(iron,0,.875+k*1.75,.7,.075,2.25,.075,box,(k%2?1:-1)*.675)
     q.b(iron,0,k*1.75,.7,1.45,.07,.07)
    }
   }
   let l=f.sub(0,0,Math.atan2(-s*38,-j*53))
   l.b(iron,0,28,0,5.5,3.4,.28);f.hit(0,0,1.2)
   for(let x=-3;x<=3;x++)for(let y=-2;y<=2;y++){
    l.b(metal,x*.76,28+y*.65,.24,.68,.59,.35,box,0,.42)
    l.b(0xfff8d3,x*.76,27.91+y*.65,.43,.55,.47,.05,box,0,.42)
   }
  }
  solid(field,white,-42,s*47,1,4,26)
  solid(field,0x897f69,41,s*27,.55,2.8,54)
  if(s===1)solid(field,white,0,-61,84,4,.46)
  let d=field.sub(-34.5,s*9,pi/2)
  d.b(blue,0,2,0,10,.16,2);d.b(blue,0,.56,0,9,.31,.52)
  for(let i=-5;i<=5;i++)d.b(white,i,1,-.8,.07,2,.07)
 }
 b(metal,0,5.6,-60,9,3,.4);field.text('MOTRIL    0  :  0',0,5.7,-59.75,8,1.4,'#ffe375')
 solid(field,white,-8,60,68,4,.5);solid(field,white,36,60,10,4,.5)
 b(white,28.5,3.77,60,6,.55,.7)
 field.text('escribano',-7,3,60.29,36,1.6,'#ffe7a4','#2164a5')
 field.text('CASTILLA',-7,1.45,60.29,36,1.52,'#ffc471','#164998')
 for(let x of [-30,-26,14,18,23,34])b(blue,x,1.5,60.29,2.65,3,.14)
 for(let i=0;i<16;i++){
  const [x,z]=field.pos(-28+3*i,69)
  const f=frame(x,z,.49)
  f.b(white,0,0,0,.085,.05,4.7,box,0,.13)
 }
 for(let x of [19,23])tree(field,x,63,1)
 

 const C=frame(1346,325,.345)
 C.b(0xc3b9a5,0,-.15,1.55,45,.32,3.1)
 const patio=recintoEC.map(([x,z])=>[x,.009,z])
 const caras=[]
 for(let i=1;i<patio.length-1;i++)caras.push(0,i,i+1)
 surface(C,patio,caras,0xd8c9b2)
 for(let i=1;i<recintoEC.length;i++){
  const [x,z]=recintoEC[i-1],[u,v]=recintoEC[i]
  solid(C.sub((x+u)/2,(z+v)/2,Math.atan2(z-v,u-x)),white,0,0,Math.hypot(u-x,v-z)+.2,3.3,.4)
 }

 for(let s of [-1,1]){
  const ancho=s<0?22.5:54.5,centro=s*(1.5+ancho/2)
  solid(C,white,centro,0,ancho,4.6,.6)
  C.b(gold,centro,.49,.32,ancho,1,.08)
  C.b(gold,centro,4.5,.4,ancho,.26,.38)
  C.b(red,s*7,4.97,-2,10,.17,5,box,0,.2)
  for(let i=0;i<46;i++)C.b(i%3?0xc88054:0xa95939,s*(2.5+i*.216),5.07,-2,.17,5,.17,tube,0,pi/2+.2)
  for(let x of [4.6,8.2]){
   C.b(wood,s*x,1.96,.38,1.38,3.12,.1)
   for(let j=-4;j<=4;j++)C.b(metal,s*x+j*.15,1.96,.45,.026,3.12,.04)
   for(let j=0;j<5;j++)C.b(metal,s*x,.65+j*.65,.46,1.4,.046,.04)
  }
  C.b(metal,10*s,3.7,.65,.1,.9,.13);C.b(0xffdf98,10*s,4,.8,.39,.45,.38)
  C.b(metal,10*s,4.35,.8,.74,.34,.7,point,0,0,.785)
  solid(C,white,s*2.08,0,1.36,6.6,1.5)
  C.b(gold,s*2.1,6.15,.85,1.35,.18,.28)
  C.b(gold,s*1.55,7.42,.84,3.62,.24,.35,box,-s*.48)
  C.b(wood,s*2.8,.29,2.4,1.3,.57,1.3,tube)
  C.b(wood,s*2.8,1.35,2.4,.15,1.8,.15,tube)
  for(let i=0;i<6;i++)C.b(i%2?0x8da348:0x688234,s*2.8+.51*Math.cos(i),2.42+.18*Math.sin(i*3),2.4+.46*Math.sin(i),1.1,1.05,1,leaf)
  C.hit(s*2.8,2.4,.68)
  for(let j=0;j<3;j++)tree(C,s*(12+j*4),2.3,2)
  for(let j=0;j<5;j++)tree(C,s*3,-8-j*12,2)
 }
 C.b(white,0,5.48,0,3,2.3,1.45)
 surface(C,[[-3,6.6,.74],[3,6.6,.74],[0,8.26,.74]],[0,1,2],white)
 C.b(gold,0,6.56,.84,6.1,.19,.38);C.b(metal,0,7.09,.77,.68,.68,.1,ball)
 C.b(metal,0,8.93,0,.09,1.68,.09);C.b(metal,0,9.18,0,.95,.09,.09)
 C.text('CEMENTERIO',0,5.74,.79,3.7,.56,'#281f1a');C.text('MUNICIPAL',0,5.22,.79,3.4,.56,'#281f1a')
 for(let j=-30;j<=30;j++){
  let x=j*.047,y=Math.sqrt(2.074-x*x)
  C.b(white,x,3.84+y/2,0,.05,1.68-y,1.42)
  C.b(metal,x,3+y,.74,.06,.09,.08)
  if(j%3===0)C.b(metal,x/2,3+y/2,.72,.034,1.44,.05,box,-Math.asin(x/1.44))
 }
 C.b(metal,0,3,.72,2.9,.09,.08)
 // Patios de nichos y sepulturas
 function hilera(x,z,u,v){
   const largo=Math.hypot(u-x,v-z),f=C.sub((x+u)/2,(z+v)/2,Math.atan2(u-x,v-z))
   solid(f,white,0,0,2.8,3.65,largo)
   const cantidad=Math.floor(largo/1.28)
   for(let side of [-1,1]){
    f.b(red,side*.8,3.87,0,1.75,.16,largo+.28,box,-side*.25)
    for(let k=0;k<cantidad;k++)for(let row=0;row<4;row++){
     let z=(k-(cantidad-1)/2)*1.28,y=.57+row*.84
     f.b([0xc3b9ae,0x928d85,0xf2e9db,0x67625e][Math.floor(rnd()*4)],side*1.42,y,z,.06,.75,1.17)
     if(rnd()<.23)f.b(rnd()<.5?0xa03245:0xffcb58,side*1.51,y-.16,z+.37,.22,.29,.26,leaf)
    }
   }
  }
 // Patios orientales, entre los caminos longitudinales y el Cerro del Toro
 for(const x of [9,17,25,33,41,49])hilera(x,-55,x+.5,-37)
 for(const x of [33,41,49,56])hilera(x,-33,x+.5,-4)
 for(const x of [57,65,74])hilera(x,-57,x,-32)
 hilera(65,-27,59,-13)
 for(const x of [65,74])hilera(x,-87,x,-61)
 for(const x of [34,44,55]){
  for(const [z,t] of [[-113,-98],[-94,-81],[-77,-66]])hilera(x,z,x+.3,t)
 }
 // Galerías transversales junto al estadio
 for(const z of [-86,-78,-69.5,-61])hilera(-20,z,-4,z)
 for(const z of [-53,-46,-39])hilera(-19,z,-7,z)
 for(const x of [2,9,15.5])hilera(x,-93,x,-77)
 hilera(1,-70,18,-70)
 // Fondo norte en abanico
 for(const x of [-25,-15,-6,3,12]){
  const z=-148-(x+25)*.21
  hilera(x,z,x+3,z+16)
  hilera(x+3.8,z+20,x+9,-98)
 }
 hilera(20,-154,30,-118)
 hilera(33,-139,42,-118)
 hilera(46,-126,51,-118)
 hilera(-24,-128,-19,-98)
 for(let s of [-1,1]){
  for(let x=6;x<(s<0?23:30);x+=2)for(let j=0;j<6;j++){
   let f=C.sub(x*s,-6-4*j)
   solid(f,rnd()<.5?stone:0xcecaca,0,0,1.2,.36,2.4)
   f.b(white,0,.68,-1,1.14,1.12,.22)
   f.b(iron,0,.92,-.87,.05,.53,.04);f.b(iron,0,1,-.87,.31,.05,.04)
  }
 }
 for(let j=0;j<16;j++)tree(frame(1299-j*3.86,295-j*7.2),0,0,0)
 const P=frame(1195,173),p=P.b
 p(0xdaa962,0,-.17,0,24,.35,15)
 for(let j of [-1,1]){
  p(j===1?0x479793:0xb74e40,5*j,.04,0,10,.07,9)
  tree(P,10*j,5,0);tree(P,j*9,-6,0)
  for(let x of [-5,0,5]){
   let f=P.sub(x,j*6,j===1?pi:0)
   for(let i=0;i<4;i++){f.b(wood,0,.51,.13*i,2,.07,.11);f.b(wood,0,.67+i*.13,0,2,.1,.08)}
   for(let a of [-.8,.8])f.b(metal,a,.26,.2,.1,.52,.45)
   f.hit(0,.1,.8)
  }
  for(let x of [-8,-2])p(blue,x,1.51,j*.78,.13,3.26,.13,tube,0,-j*.5)
  for(let x of [-6.4,-3.6]){
   p(metal,x+j*.4,1.7,0,.034,2.3,.034)
   if(j===1)p(metal,x,.57,0,.92,.1,.43)
  }
  for(let z of [-1,1])p(blue,4+j,1.29,z,.16,2.6,.16,tube)
  p(red,7,1.05,j*.67,4.7,.24,.13,box,-.42)
 }
 p(red,-5,2.88,0,6.3,.19,.19)
 p(gold,4,1.94,0,2.4,.22,2.4);p(red,4,3.35,0,4,.99,4,point,0,0,.785)
 p(blue,7,.98,0,4.7,.12,1.28,box,-.42)
 for(let i=0;i<7;i++)p(gold,1+i*.3,.24+i*.26,0,.36,.19,1.24)
 for(let x=-12;x<=12;x+=.32)if(Math.abs(x)>1.65)p(0x296741,x,.68,-7.42,.038,1.36,.05)
 for(let j of [-1,1]){
  p(0x296741,6.8*j,1.33,-7.42,10.4,.07,.07)
  p(0x264f41,j*8,.42,5,.61,.89,.61,tube)
  p(metal,j*8,.87,5,.63,.06,.63,tube)
  P.hit(j*8,5,.5)
  P.hit(4,j,1)
  P.hit(j===1?-2:-8,0,.7)
 }
 for(let j of [-1,1])solid(P,0x296741,6.8*j,-7.42,10.4,.18,.14)
 P.text('PARQUE MATEO ALEMÁN',0,2.53,-7.3,4,.55,'white','#24634a')
 for(let x of [-1.9,1.9])p(wood,x,1.25,-7.4,.13,2.5,.13)
 // Frente de Fernando de los Ríos
 const J=frame(1296,360.5,pi-.09)
 solid(J,0x293939,0,-10,33,6.7,20)
 for(let i=-16;i<=16;i++)for(let j=0;j<2;j++)J.b(white,i,5.38+j*.91,.06,1.42,.6,1.29,point,0,pi/2,.785)
 for(let x of [-13,-9,4,10,14])J.b(0x16232a,x,1.9,.07,3.4,3.8,.12)
 J.b(metal,-3,2.4,.09,6,4.8,.16)
 J.text('JBR',-3,3,.21,3,1.5,'#ffcc2d');J.text('EXPOSICIÓN',7,4,.21,6,.86,'#ffd749','#522d26')
 for(let x of [-8,-6,1,3])for(let i=0;i<6;i++)J.b(i%2?sand:wood,x,.1+i*.19,1,1.46,.17,1.25)
 function home(f,w,n,label){
  solid(f,0xe6c6a9,0,-5,w,3*n+1,10)
  for(let s of [-1,1])f.b(blue,s*w*.28,1.62,.08,w*.28,3.24,.15)
  f.text(label,0,3.43,.2,5,.53,'white','#253753')
  for(let j=1;j<n;j++)for(let x=-w/2+2;x<w/2;x+=4){
   let y=3*j+.89
   f.b(0x473633,x,y+1,.05,2.55,2.23,.13)
   f.b(wall,x,y,-0+ .51,3.84,.22,1.23)
   for(let k=1;k<=4;k++)f.b(metal,x,y+.25*k,1.1,3.76,.05,.06)
   for(let a of [-1,1])f.b(metal,x+a*1.8,y+.5,1.1,.06,1,.06)
   for(let k=-6;k<=6;k++)f.b(k%2?wall:0x72818b,x+k*.24,y+2.18,.74,.24,.07,1.64,box,0,.36)
   f.b(red,x,y+1.12,1,.72,.22,.3);f.b(0x517438,x,y+1.34,1,.86,.36,.47,leaf)
  }
 }
 home(frame(1265,357,pi-.08),16,3,'');home(frame(1249,356,pi-.08),15,2,'InterOcio')
 home(frame(1200,322,pi/2-.09),16,3,'');home(frame(1201.5,306,pi/2-.09),15,2,'CARPINTERÍA ARNEDO')
 finish()
 function zona(x,z){
  if(x<1140||x>1410||z<150||z>360)return false
  let [u,v]=localEC(x,z,1228,252,.49),[r,t]=localEC(x,z,1346,325,.345)
  return Math.abs(u)<43&&Math.abs(v)<62||margenEC(r,t)>=0&&t<1||Math.abs(x-1195)<13&&Math.abs(z-173)<8
 }
 return {ids,pass,zona,blocked}
}

