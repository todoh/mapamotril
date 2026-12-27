function tallerUrbano(T,scene,height,name){
 const root=new T.Group(),hits=[],groups=new Map()
 root.name=name;scene.add(root)
 const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,10),ball=new T.SphereGeometry(.5,12,8),leaf=new T.IcosahedronGeometry(.5,0),point=new T.ConeGeometry(.5,1,4),bell=new T.CylinderGeometry(.26,.5,1,16),pi=Math.PI
 const wall=0xfff6df,sand=0xdec89e,stone=0xb6a792,metal=0x303433,wood=0x683b25,red=0xb65a38,glass=0x363838
 let seed=1955
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const mat=new T.MeshStandardMaterial({roughness:.85,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 sgP;\n'+s.vertexShader.replace('#include <project_vertex>',`
   #ifdef USE_INSTANCING
    sgP=(instanceMatrix*vec4(transformed,1.)).xyz;
   #else
    sgP=transformed;
   #endif
   #include <project_vertex>`)
  s.fragmentShader='varying vec3 sgP;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 n=fract(floor(sgP*87.)*.1031); n+=dot(n,n.yzx+33.33);
    diffuseColor.rgb*=.936+.128*fract((n.x+n.y)*n.z);`)
 }
 function mesh(g,m=mat){
  const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;root.add(o);return o
 }
 function frame(X,Z,a=0,Y=height(X,Z)+.175){
  const c=Math.cos(a),s=Math.sin(a),pos=(x,z)=>[X+x*c+z*s,Z+z*c-x*s]
  function b(col,x,y,z,w,h,d,g=box,roll=0,tilt=0,turn=0){
   const [u,v]=pos(x,z),o=new T.Object3D()
   o.position.set(u,Y+y,v);o.rotation.set(tilt,a+turn,roll,'YXZ');o.scale.set(w,h,d);o.updateMatrix()
   if(!groups.has(g))groups.set(g,[])
   groups.get(g).push([o.matrix,col])
  }
  function text(str,x,y,z,w,h,ink='#674b2b',bg=''){
   const cv=document.createElement('canvas');cv.width=768;cv.height=128
   const ctx=cv.getContext('2d')
   if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,768,128)}
   ctx.fillStyle=ink;ctx.font='bold 92px Georgia';ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.translate(384,66);ctx.scale(6*h/w,1);ctx.fillText(str,0,0,121*w/h)
   const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;t.anisotropy=4
   const o=mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,alphaTest:.45}))
   const [u,v]=pos(x,z);o.position.set(u,Y+y,v);o.rotation.y=a;o.castShadow=false
  }
  function sub(x,z,r=0){return frame(...pos(x,z),a+r,Y)}
  function hit(x,z,r){hits.push([...pos(x,z),r])}
  return {b,text,sub,hit,pos,Y}
 }
 function surface(f,vertices,indices,color){
  const g=new T.BufferGeometry(),pts=[]
  for(const [x,y,z] of vertices){const [u,v]=f.pos(x,z);pts.push(u,f.Y+y,v)}
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(indices);g.computeVertexNormals()
  const m=mat.clone();m.color.setHex(color);mesh(g,m)
 }
 function finish(){
 for(const [g,list] of groups){
  const m=new T.InstancedMesh(g,mat,list.length)
  list.forEach(([mx,col],i)=>{m.setMatrixAt(i,mx);m.setColorAt(i,new T.Color(col))})
  m.castShadow=m.receiveShadow=true;m.frustumCulled=false;root.add(m)
 }
 }
 return {root,box,tube,ball,leaf,point,bell,pi,wall,sand,stone,metal,wood,red,glass,rnd,mat,mesh,frame,surface,hits,finish}
}
function crearSanAgustin(T,scene,height,casas){
 const ids=new Set([20949,23856,23858,23859,23860,23861,23864])
 const {root,box,tube,ball,leaf,point,bell,pi,wall,sand,stone,metal,wood,red,glass,rnd,mat,mesh,frame,surface,hits,finish}=tallerUrbano(T,scene,height,'San Agustín · La Tenería')
 // Cuatro faldones con limatesas y canales de teja.
 function roof(f,w,d,y,h,inset=Math.min(w,d)*.43){
  const {b}=f,A=w/2,B=d/2,U=A-inset,V=B-inset
  surface(f,[[-A,y,-B],[A,y,-B],[A,y,B],[-A,y,B],[-U,y+h,-V],[U,y+h,-V],[U,y+h,V],[-U,y+h,V]],
   [0,4,1,1,4,5,1,5,2,2,5,6,2,6,3,3,6,7,3,7,0,0,7,4,4,7,6,4,6,5],0xa55137)
  b(sand,0,y-.16,0,w,.3,d)
  const angle=Math.atan2(h,inset)
  for(let i=0;i<4;i++){
   const L=i%2?B:A,D=i%2?A:B,p=f.sub(0,0,i*pi/2)
   for(let x=-L+.09;x<L;x+=.19){
    const t=Math.min(1,(L-Math.abs(x))/inset)
    p.b([0xbc6241,0xc6734e,0xaa5134,0xc07b53][Math.floor(rnd()*4)],x,y+h*t/2,D-inset*t/2,.143,Math.hypot(h,inset)*t+.06,.143,tube,0,angle-pi/2)
   }
  }
  if(U>.1&&V>.1)b(red,0,y+h,0,U*2,.09,V*2)
 }
 function arch(f,x,z,y,w,h,trim,inside){
  const {b}=f,r=w/2
  b(inside,x,(h-r)/2+y,z,w,h-r,.11)
  b(inside,x,y+h-r,z,w,.12,w,tube,0,pi/2)
  for(let side of [-1,1])b(trim,x+side*(r+.09),y+(h-r)/2,z+.02,.18,h-r,.21)
  for(let j=0;j<=16;j++){
   const a=j*pi/16
   b(trim,x+(r+.09)*Math.cos(a),y+h-r+(r+.09)*Math.sin(a),z+.04,.2,j===8?.29:(r+.15)*.205,.23,box,a)
  }
 }
 function crest(f,y,clock){
  const {b}=f
  b(sand,0,y+.72,-.87,2.1,1.56,.54)
  for(let k of [-1,1]){
   b(wall,k*.95,y+.75,-.53,.2,1.58,.2)
   b(wall,k*.57,y+1.79,-.67,1.33,.16,.73,box,-k*.42)
   b(wall,k*3.1,y+.36,-.9,.45,.74,.5)
   b(wall,k*3.1,y+1.29,-.9,.56,1.18,.56,point,0,0,pi/4)
   for(let j=0;j<20;j++)b(sand,k*(1+j*.104),y+.84-.58*j/20+.09*Math.sin(j*.31),-.79,.13,.19,.28)
  }
  b(wall,0,y+1.48,-.77,2.39,.14,.81)
  b(metal,0,y+.83,-.55,.97,.12,.97,tube,0,pi/2)
  b(wall,0,y+.83,-.47,.85,.07,.85,tube,0,pi/2)
  if(clock){
   for(let j=0;j<12;j++)b(metal,.35*Math.sin(j*pi/6),y+.83+.35*Math.cos(j*pi/6),-.42,.026,.07,.029,box,-j*pi/6)
   b(metal,0,y+.98,-.4,.025,.32,.025);b(metal,.095,y+.88,-.4,.22,.038,.03,box,.47)
  }else f.text('M',0,y+.83,-.4,.65,.62)
 }
 const M=frame(451.96,1386.12,.093,31.25)
 // La envolvente sigue el arco catastral de las cuatro esquinas.
 const ring=casas[20949][1][0]
 for(let j=0;j<ring.length;j++){
  const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length],l=Math.hypot(u-x,v-z)
  const f=frame((x+u)/2,(z+v)/2,Math.atan2(v-z,x-u),31.25),{b,text}=f
  b(l<1?sand:wall,0,2.78,-.18,l+.09,9.58,.4)
  b(stone,0,-.28,-.12,l+.08,2.38,.36)
  b(sand,0,1.09,-.09,l+.09,.38,.34)
  for(let q=0;q<4;q++)b(sand,0,7.15+.105*q,0,l+.14,.105,.19+.15*q)
  if(l<1){
   for(let q=0;q<13;q++)b(0x9b8669,0,1.32+.46*q,.028,l+.04,.024,.024)
   continue
  }
  const long=l>30,door=['SAN AGUSTÍN','LA TENERÍA','LA LONJA','LA JUDERÍA'][j/9]
  const ground=height((x+u)/2,(z+v)/2)+.175-f.Y
  for(const k of [-1,1]){
   for(let q=0;q<(long?6:2);q++){
    const t=k*(long?4.1+q*3.61:3.74+q*3.47),big=q===(long?5:1)||long&&q===0
    for(let row=0;row<2;row++){
     const y=row?5.97:2.56,w=big?1.32:1.75,h=big?1.59:.73
     b(sand,t,y,.044,w+.21,h+.21,.13);b(glass,t,y,.118,w,h,.027)
     for(let r of [-1,1]){
      b(sand,t+r*w/2,y,.16,.092,h,.15)
      b(sand,t,y+r*h/2,.16,w,.09,.16)
     }
     if(!row)for(let i=-5;i<=5;i++)b(0xe1d6b7,t+w*i/11,y,.203,.038,h,.048)
     else b(wood,t,y,.143,.044,h,.033)
    }
   }
   for(const t of long?[5.77,20.32]:[5.46])b(sand,k*t,4,.063,.39,6.21,.17)
   b(stone,k*1.72,1.54,.18,.45,4.25,.36)
   b(0x948778,k*1.53,1.56,.37,.09,4.21,.11)
   b(sand,k*1.73,4.23,.25,.32,.47,.4);b(stone,k*1.73,4.63,.24,.34,.36,.34,ball)
   for(let r=0;r<17;r++)b(stone,k*(.12+r*.081),4.42+.18*Math.cos((r-4)*.26),.22,.11,.105,.17,ball)
  }
  b(0x817664,0,1.18,.09,3.04,3.7,.14)
  for(let y=ground;y<2.76;y+=.085)b(0xb7aa93,0,y,.24,3,.07,.037)
  for(let i=0;i<5;i++)b(stone,0,3.41+i*.14,.22,3.83+i*.15,.15,.4+i*.076)
  text('PUERTA DE '+door,0,3.01,.34,3.01,.52,'#fff5dc','#302720')
  text('MERCADO   MUNICIPAL',0,6.39,.23,4.57,.54);text('SAN AGUSTÍN',0,5.91,.23,3.33,.45);text('1955',0,5.52,.23,1,.36)
  if(j!==27)crest(f,7.64,j===0)
 }
 // Cubierta con esquinas recortadas, lucernarios y módulos solares.
 M.b(wall,0,4,0,48,6.98,23.54)
 roof(M,54.48,24.24,7.61,3.26,4.15)
 for(const k of [-1,1]){
  const x=k*12.7
  M.b(0x778389,x,10.96,0,14.4,.2,13.3)
  for(let i=-6;i<=6;i++)M.b(0xc9c9bd,x+i*1.1,11.09,0,.052,.09,13.3)
  for(let i=-7;i<=7;i++)M.b(0xd8d5c8,x,11.1,i*.93,14.5,.07,i===0?.34:.045)
  for(let i=-5;i<=5;i++)for(let q=0;q<3;q++){
   const t=x+1.69*i,z=11.39-q*1.17,y=7.85+(12.12-z)*3.26/4.15
   M.b(0xb0b6b5,t,y,z,1.69,.06,1.48,box,0,.666)
   M.b(0x293d53,t,y+.042,z+.035,1.63,.045,1.42,box,0,.666)
   for(let r=-2;r<=2;r++)M.b(0x4a6177,t+r*.27,y+.065,z+.065,.012,.014,1.42,box,0,.666)
  }
 }

 // Fachada de la Victoria. El eje local se orienta hacia la avenida.
 const C=frame(515.98,1382.7,pi+.102,32.16)
 {
  const {b}=C
  b(0xffebc4,0,4.7,-16,14.4,12.6,32)
  b(stone,0,.03,-16,14.56,2.38,32.16)
  roof(C.sub(0,-16,pi/2),32.5,14.93,11.02,2.43,7.44)
  surface(C,[[-7,10.94,.04],[7,10.94,.04],[0,13.43,.04]],[0,1,2],0xffebc4)
  b(sand,0,11,.17,14.46,.18,.34)
  for(const k of [-1,1]){
   const x=k*5.59
   b(sand,k*3.48,12.23,.14,7.52,.17,.22,box,-k*.346)
   const tower=C.sub(x,-1.92)
   tower.b(0xffebc4,0,7,0,3.29,15.6,4.49)
   for(let q=0;q<4;q++){
    const side=tower.sub(0,0,q*pi/2),d=q%2?1.655:2.25
    for(let i of q%2?[-.96,.96]:[0])arch(side,i,d,11.22,1.14,2.69,sand,0x423e35)
    if(!q){
     side.b(0x796442,0,12.19,d+.25,.79,.78,.79,bell)
     side.b(0x382f24,0,11.8,d+.25,.87,.09,.87,tube)
     side.b(metal,0,12.79,d+.23,.09,.76,.09)
     side.b(metal,0,12.67,d+.23,1.19,.13,.14)
     side.b(metal,0,11.68,d+.24,.17,.24,.17,ball)
    }
   }
   for(let j=0;j<3;j++)tower.b(sand,0,14.42+j*.16,0,3.45+.22*j,.15,4.63+.22*j)
   roof(tower.sub(0,0,pi/2),5.24,4.04,14.94,.92,2)
   tower.b(metal,0,16.35,0,.045,1.42,.045)
   for(let r of [-1,1])for(let q=0;q<29;q++)b(sand,x+r*1.52,1.47+q*.449,.36,q%2?.24:.42,.45,.17)
   arch(C,k*2.35,.052,7.66,1.04,1.97,sand,glass)
   for(let j=-3;j<=3;j++)b(metal,k*2.35+j*.13,8.47,.15,.036,1.58,.04)
   const side=C.sub(k*7.22,-16,k*pi/2)
   for(let q=-2;q<=2;q++)arch(side,q*4.68,0,8.41,1.04,1.76,sand,glass)
   b(0x766c61,k*1.54,2.4,.28,.52,4.96,.58)
   for(let j=-2;j<=2;j++)b(stone,k*1.54+j*.094,2.43,.586,.055,4.78,.09,tube)
   b(stone,k*1.53,5.51,.38,.48,1.1,.48,point)
   for(let q=0;q<3;q++)b(0x897e70,k*.76+q*.083,6.12,.33,.079,2.2,.35,tube)
   b(metal,k*3.07,4.02,.37,.09,.84,.09)
   b(0xf2dda4,k*3.07,4.32,.39,.33,.48,.33)
  }
  b(metal,0,14.13,.09,.09,1.95,.1);b(metal,0,14.49,.09,1.16,.093,.1)
  arch(C,0,.125,.11,2.43,4.05,0x82766c,wood)
  b(metal,0,1.97,.203,.038,3.71,.045)
  for(let i=-5;i<=5;i++)for(let q=0;q<8;q++)b(metal,i*.203,.42+q*.406,.22,.059,.059,.046,ball)
  for(let q=0;q<4;q++)b(q%2?stone:0x746a63,0,4.53+q*.133,.29,3.9+.15*q,.14,.73+.09*q)
  arch(C,0,.18,5.14,1.32,2.19,0x82766c,0x584d43)
  b(sand,0,5.86,.52,.62,1.41,.4,bell);b(wall,0,6.64,.52,.36,.41,.33,ball)
  for(let i=-1;i<=1;i++)b(stone,i*.72,7.82-.23*Math.abs(i),.3,.28,.57,.29,ball)
  for(let j=0;j<3;j++)b(stone,0,.035+j*.069,1.2-j*.27,4.4,.21,.65)
  const transept=C.sub(0,-26)
  transept.b(sand,0,11.32,0,9.3,4.68,9.3);roof(transept,9.8,9.8,13.74,2.53,4.89)
  const chapel=C.sub(9,-17,pi/2)
  chapel.b(wall,0,3.63,0,12,10.3,6.44);roof(chapel,12.38,6.92,8.78,1.65,3.45)
  for(let i of [-3,0,3])arch(chapel,i,3.24,5.53,1.12,2,sand,glass)
  const rear=C.sub(-1.5,-39,pi/2)
  rear.b(sand,0,3.64,0,13,9.6,8.97);roof(rear,13.4,9.34,8.48,1.54,4.61)
 }
 // Centro San Agustín
 const S=frame(552.5,1372.62,pi+.105,32.15)
 {
  const {b,text}=S
  b(wall,0,3.31,-5.61,61.1,10.22,11.22)
  roof(S.sub(0,-5.61),61.73,11.86,8.45,2.04,5.92)
  for(let y of [.38,4.15,8.15])b(sand,0,y,.07,61.15,y<1?.73:.19,.33)
  for(let j=-8;j<=8;j++){
   const x=j*3.52
   b(sand,x,6.15,.087,1.98,2.14,.21);b(glass,x,6.16,.21,1.65,1.83,.08)
   for(let h=0;h<15;h++)b(0x514c42,x,5.34+h*.117,.26,1.64,.024,.024)
   b(sand,x,5.12,.24,2.2,.16,.41)
   if(!j)continue
   b(metal,x,2.1,.06,2.17,1.68,.17)
   for(let i=-8;i<=8;i++)for(let k of [-1,1])b(0x161715,x+i*.125,2.1,.19,.026,Math.min(1.95,(9-Math.abs(i))*.36),.033,box,k*.55)
  }
  for(let k of [-1,1]){
   b(sand,k*5.39,4.21,.11,.61,8.42,.37)
   b(sand,k*5.39,9.15,-.41,.59,1.47,.59,point)
   b(sand,k*.86,4.52,.21,1.95,.17,.42,box,-k*.332)
  }
  b(sand,0,1.7,.16,2.72,3.81,.36);b(wood,0,1.58,.39,2.1,3.42,.17)
  for(let j=-1.5;j<=1.5;j++)for(let h=0;h<6;h++)b(0x502e20,j*.51,.32+h*.519,.5,.4,.4,.089)
  text('Centro San Agustín',-3.47,3.76,.21,2.53,.39,'#171817')
  text('AGUSTINOS',-3.47,3.33,.23,2.34,.33,'white','#ae2828')
  b(sand,0,9.2,-.4,3.46,1.71,.83);b(sand,0,9.91,-.41,2.26,1.31,.84)
  b(0x26637a,0,9.7,.09,1.26,1.5,.19,ball);text('✦',0,9.84,.21,.82,.83,'#e1ba54')
  b(metal,0,11.28,-.38,.05,1.72,.05);b(metal,0,11.5,-.38,.94,.055,.05)
 }

 const plaza=[[424,1398],[479,1393],[479,1376],[506,1374],[506,1405],[490,1437],[478,1439],[446,1417],[433,1413]]
 function lawn(poly){
  const pts=[],idx=[]
  for(const tri of T.ShapeUtils.triangulateShape(poly.map(([x,z])=>new T.Vector2(x,z)),[])){
   function split(a,b,c,n){
    if(n){
     const mid=([x,z],[u,v])=>[(x+u)/2,(z+v)/2],d=mid(a,b),e=mid(b,c),f=mid(c,a)
     split(a,d,f,n-1);split(d,b,e,n-1);split(f,e,c,n-1);split(d,e,f,n-1)
    }else for(const [x,z] of [a,b,c]){idx.push(pts.length);pts.push([x,height(x,z)+.235,z])}
   }
   split(...tri.map(i=>poly[i]),4)
  }
  surface(frame(0,0,0,0),pts,idx.reverse(),0x54762c)
 }
 lawn([[433,1409],[435,1407],[454,1405],[455,1419],[445,1416],[433,1412]])
 lawn([[457,1405],[478,1403],[483,1428],[479,1438],[461,1426]])
 lawn([[418,1414],[426,1416],[445,1424],[456,1433],[445,1436],[430,1430]])
 function bush(f,x,y,z,r,col){
  for(let i=0;i<16;i++){
   const a=i*2.4,t=r*Math.sqrt(i/16)
   f.b(col[i%col.length],x+t*Math.sin(a),y+r*.4*(1-i/16),z+t*Math.cos(a),r,r*.83,r,leaf,a)
  }
 }
 const greens=[0x304d21,0x44662b,0x577634,0x344f27]
 function tree(x,z,r,h,palm=false){
  const f=frame(x,z),{b}=f
  f.hit(0,0,r*.17+.21)
  b(0x755139,0,h*.5,0,r*.28,h+.4,r*.28,bell)
  if(palm){
   for(let j=0;j<h*4;j++)b(0x624536,0,j*.25,0,.49,.12,.49,bell)
   for(let j=0;j<29;j++){
    const g=f.sub(0,0,j*2.4),k=j%5*.28
    for(let i=0;i<6;i++)g.b(greens[j%4],0,h+i*.36*(1.3-k)-.073*i*i,.4*i,.52,.13,.95,leaf,0,.34*i+k-1.3)
   }
  }else for(let j=0;j<6;j++){
   const g=f.sub(0,0,j*2.4)
   g.b(0x695343,0,h*.91,r*.31,r*.12,r*1.52,r*.12,bell,0,.57)
   bush(g,0,h+r*.48,1.05*r*j/6,r*.81,greens)
  }
 }
 for(const p of [[452,1414,3.8,5],[467,1423,4,5],[478,1430,4,5],[488,1379,1.8,2],[420,1379,1.6,9,true],[418,1382,1.6,10,true],[421,1384,1.6,8,true]])tree(...p)
 for(let i=0;i<29;i++){
  const f=frame(434+i*.69,1410-i*.06,.09),h=.23+rnd()*.54
  f.b(sand,0,h/2,0,.68,h,1+rnd()*.5)
  if(i%4===2)bush(f,0,h,0,.39,[0x97a93e,0xc3ca70])
  if(h>.42)f.hit(0,0,.5)
 }
 frame(435,1410.79,.09).text('LA TENERÍA',0,.26,0,2,.29)
 for(let i=0;i<17;i++){
  const f=frame(460+i,1408-i*.09,.09)
  for(const d of [-1,1])f.b(0x784c35,0,.16,d,1.02,.29,.05)
  for(let j=0;j<6;j++){
   const x=rnd()-.5,z=rnd()*1.7-.85,h=.34+rnd()*.36
   bush(f,x,h*.55,z,.33,greens)
   f.b(j%3?0xb12936:wall,x,h+.13,z,.16,.13,.16,ball)
  }
 }
 for(const [x,z] of [[425,1418],[432,1424],[440,1427],[447,1431],[441,1409],[448,1407],[460,1412],[471,1412]]){
  const f=frame(x,z)
  for(let i=0;i<39;i++)f.sub(0,0,i*2.4).b([0x43705a,0x769568,0x658778][i%3],0,.7-i*.011,i*.018,.31,1.54,.12,leaf,0,i*.036)
  if(z>1415)for(let i=0;i<6;i++)f.b(0x859139,1+rnd(),.35,rnd(),.65,.72,.64,ball)
 }
 for(let i=-2;i<=2;i++){
  const f=frame(435+i*.42,1426)
  f.b(0x3f6938,0,1.2+i*.14,0,.27,2.4+i*.28,.28,tube)
  f.b(0x44773b,0,2.4+i*.28,0,.27,.39,.28,ball)
  f.b(0x44773b,0,1.25+i*.19,.28,.23,.84,.24,tube,0,.81,i*2.4)
 }
 function bench(x,z,a){
  const f=frame(x,z,a)
  for(let i=0;i<5;i++)f.b(metal,0,.46,i*.11,2,.068,.094)
  for(let i=0;i<3;i++)f.b(metal,0,.66+i*.12,0,2,.09,.056)
  for(const j of [-.78,.78]){f.b(metal,j,.44,0,.07,.87,.07);f.b(metal,j,.24,.35,.08,.48,.08);f.hit(j,.2,.39)}
  f.hit(0,.2,.39)
 }
 function lamp(x,z){
  const f=frame(x,z)
  f.b(metal,0,2,0,.09,4,.09,tube);f.b(0xffedbd,0,4,0,.46,.56,.46,bell,pi)
  f.b(metal,0,4.35,0,.64,.21,.64,point);f.hit(0,0,.21)
 }
 for(let i=0;i<7;i++)lamp(425+i*8,1405-i*.76)
 for(let i=0;i<10;i++){
  const x=525+6*i,z=1373-i*.63
  tree(x,z,1.07,2.21)
  if(i%2)bench(x-3,z,pi+.1)
  else lamp(x+2,z)
 }
 for(let i=0;i<12;i++){
  const f=frame(492,1385+i*3)
  f.b(sand,0,1.73,0,.35,4,3);f.b(wall,0,2,1.5,.57,4.6,.55);f.b(sand,0,4.48,1.5,.91,.4,.91,point)
  for(let j=-7;j<=7;j++)f.b(metal,0,3.94,j*.19,.026,.55,.026)
  f.hit(0,0,1.54)
 }
 for(let i=0;i<3;i++){
  const f=frame(495+i*4.6,1382,pi)
  f.b(wall,0,1.15,0,4,2.48,2);f.b(stone,0,2.47,.36,4.4,.1,3)
  for(let j=0;j<28;j++)f.b(0xdacfc1,0,.08*j+.1,1.02,3.83,.076,.06)
  for(let j=-1;j<=1;j++)f.hit(j*1.36,0,1.2)
 }
 const glorieta=crearGlorieta({T,frame,height,casas,ids,surface,mesh,box,ball,tube,leaf,point,rnd,tree,bench,lamp,root})
 finish()
 return {ids,plaza,zona:(x,z)=>(x>363&&x<495&&Math.abs(z-1454-(x-434)*.46)<16)||(x>417&&x<492&&z>1397&&z<1440)||(x>504&&x<524&&z>1358&&z<1384),blocked:(x,z)=>glorieta.blocked(x,z)||x>355&&x<590&&z>1360&&z<1510&&hits.some(([u,v,r])=>(x-u)**2+(z-v)**2<r*r),update:p=>{glorieta.update();root.visible=Math.hypot(p.x-490,p.z-1395)<650}}
}

