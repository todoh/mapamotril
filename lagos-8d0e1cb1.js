// Ladera del barranco. Posiciones aproximadas sobre la ortofoto local, en metros.
// El eje del patio sigue la curva de nivel y el porche mira hacia el valle.
const fincasBarranco=[
 [7390,-4018,2.93],[7678,-4027,2.86],[7231,-4072,-.18],
 [7318,-3940,2.97],[7420,-3882,3.04],[7557,-3902,2.62],
 [7112,-3810,2.47],[7342,-3719,2.32],[7750,-3930,2.98]
].map(([x,z,a])=>({x,z,a,c:Math.cos(a),s:Math.sin(a)}))

function alturaBarranco(x,z,original){
 if(x<7050||x>7810||z< -4120||z> -3650)return original
 for(const farm of fincasBarranco){
  const dx=x-farm.x,dz=z-farm.z
  if(Math.abs(dx)>33||Math.abs(dz)>33)continue
  const u=dx*farm.c+dz*farm.s,v=dz*farm.c-dx*farm.s
  const border=Math.max(Math.abs(u)-15,Math.abs(v-2)-12)
  if(border>=10)continue
  const blend=Math.max(0,border*.1)
  const terrace=baseHeight(farm.x,farm.z)-.018*v
  return terrace+(original-terrace)*blend*blend*(3-2*blend)
 }
 return original
}

// Lagos. Coordenadas de la captura cenital, con origen en el monumento.
// La escala sale de la barra de 60 m y del cruce de la GR-5028 con la ortofoto.
function crearLagos(T,scene,height,roads){
 const world=(u,v)=>[8017+(u-562)*.346,-4126+(v-505)*.346]
 const plaza=world(562,505)
 const church=world(544,445)
 const ridge=[[9086,-4030],[9014,-3826],[8970,-3690],[8907,-3544],[8900,-3416]]
 const root=new T.Group(),village=new T.Group(),close=new T.Group()
 root.name='Lagos · Sierra de Lújar'
 scene.add(root)
 root.add(village)
 village.add(close)
 const slope=new T.Group(),farmDetail=new T.Group()
 slope.name='Barranco de Lagos · Cortijos y olivares'
 village.add(slope)
 slope.add(farmDetail)
 const cube=new T.BoxGeometry(),stone=new T.DodecahedronGeometry(.5),round=new T.CylinderGeometry(.5,.5,1,12)
 const cone=new T.CylinderGeometry(.33,.5,1,16)
 const wall=new T.MeshStandardMaterial({roughness:.88})
 const batches=new Map(),solids=[],rotors=[]
 const dummy=new T.Object3D()
 let seed=5028
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
 }
 // Materiales métricos. Cada instancia conserva la escala de la fábrica y las tejas.
 const finishes=new Map()
 function finish(geometry,pattern){
  const material=new T.MeshStandardMaterial({roughness:.86})
  material.customProgramCacheKey=()=>pattern
  material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 metres,faceAxis;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    metres=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    faceAxis=abs(normal);
   `)
   shader.fragmentShader='varying vec3 metres,faceAxis;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uvM=faceAxis.y>.7?metres.xz:(faceAxis.x>.7?metres.zy:metres.xy);
    float footprint=max(length(dFdx(uvM)),length(dFdy(uvM)));
    float fine=1.-smoothstep(.012,.065,footprint);
    float pores=(skyNoise(uvM*48.)-.5)*fine;
    float stain=skyNoise(uvM*.75)-.5;
    float relief=pores*.001;
    diffuseColor.rgb*=.97+.1*stain+.16*pores;
    ${pattern}
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 dpX=dFdx(-vViewPosition),dpY=dFdy(-vViewPosition);
    vec3 rX=cross(dpY,normal),rY=cross(normal,dpX);
    float det=dot(dpX,rX);
    normal=normalize(normal-sign(det)*(dFdx(relief)*rX+dFdy(relief)*rY)/max(abs(det),.0000001));
   `)
  }
  finishes.set(geometry,material)
  return geometry
 }
 const stucco=finish(cube.clone(),`
  float damp=1.-smoothstep(.08,.38,metres.y+.3);
  float streak=skyNoise(uvM*vec2(6.,.6));
  diffuseColor.rgb*=1.-.09*streak-.05*damp;
  relief+=.0015*skyNoise(uvM*13.)*fine;
 `)
 const tileRoof=finish(cube.clone(),`
  vec2 tileUV=uvM*vec2(2.55,5.7);
  float flute=.5+.5*cos(tileUV.y*6.28318);
  float overlap=1.-smoothstep(.01,.12,fract(tileUV.x));
  float variation=skyHash(floor(tileUV))-.5;
  float visible=1.-smoothstep(.045,.19,footprint);
  diffuseColor.rgb*=1.+visible*(.32*variation+.38*(flute-.5)-.38*overlap);
  relief+=visible*(flute*.028+overlap*.009);
 `)
 const masonry=`
  vec2 grid=uvM*vec2(2.35,3.15);
  float nearest=9.,second=9.,tone=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec2 cell=floor(grid)+vec2(float(i),float(j));
   vec2 center=cell+.19+.62*vec2(skyHash(cell),skyHash(cell+7.13));
   float dist=length(center-grid);
   if(dist<nearest){second=nearest;nearest=dist;tone=skyHash(cell+13.);}
   else second=min(second,dist);
  }
  float joint=smoothstep(.018,.074,second-nearest+.018*pores);
  float clarity=1.-smoothstep(.065,.24,footprint);
  vec3 block=diffuseColor.rgb*(.58+.74*tone+.21*pores+.13*stain);
  block*=mix(vec3(.92,.98,1.06),vec3(1.09,1.,.86),tone);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.44,.39,.32),block,joint),clarity);
  relief+=clarity*(joint*.012+.007*skyNoise(uvM*7.));
 `
 const stoneBase=finish(cube.clone(),masonry)
 const plinth=finish(new T.CylinderGeometry(.5,.5,1,24),'uvM=vec2(atan(metres.z,metres.x)*1.76,metres.y);'+masonry)
 const pedestal=finish(new T.CylinderGeometry(.29,.5,1,24),'uvM=vec2(atan(metres.z,metres.x)*1.15,metres.y);'+masonry)
 const glass=cube.clone()
 const panes=new T.MeshStandardMaterial({roughness:.19,metalness:.18})
 panes.onBeforeCompile=reflectSky
 finishes.set(glass,panes)
 // Dibujar ramillas y hojas sobre planos cruzados con recorte de alfa.
 function foliage(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')
  for(let i=0;i<131;i++){
   const a=random()*Math.PI*2,r=Math.sqrt(random())*204
   const x=256+Math.cos(a)*r,y=256+Math.sin(a)*r
   ctx.strokeStyle='#514538'
   ctx.lineWidth=.85
   ctx.beginPath();ctx.moveTo(256,320);ctx.lineTo(x,y);ctx.stroke()
   const light=58+random()*112+(460-y)*.2
   for(let j=0;j<94;j++){
    const t=random()*6.283,radius=Math.sqrt(random())*43
    const l=light+random()*58
    ctx.fillStyle='rgb('+l+','+l+','+l+')'
    ctx.beginPath()
    ctx.ellipse(x+Math.cos(t)*radius,y+Math.sin(t)*radius,2+random()*5,1.4+random()*2,t,0,6.284)
    ctx.fill()
   }
  }
  const map=new T.CanvasTexture(canvas)
  const geometry=new T.PlaneGeometry()
  const leaves=new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.43,roughness:.96})
  leaves.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
    #include <alphatest_fragment>
    diffuseColor.a=1.;
   `)
  }
  finishes.set(geometry,leaves)
  return geometry
 }
 const leafCard=foliage()
 const sunblind=finish(cube.clone(),`
  float slat=fract(metres.y*21.);
  diffuseColor.rgb*=.72+.28*smoothstep(.03,.34,slat);
  relief+=.004*slat*fine;
 `)
 seed=5028
 function piece(group,geometry,color,x,y,z,w,h,d,yaw=0,roll=0,tilt=0){
  if(!batches.has(group))batches.set(group,new Map())
  const batch=batches.get(group)
  if(!batch.has(geometry))batch.set(geometry,[])
  dummy.position.set(x,y,z)
  dummy.rotation.set(tilt,-yaw,roll,'YXZ')
  dummy.scale.set(w,h,d)
  dummy.updateMatrix()
  batch.get(geometry).push([dummy.matrix.clone(),new T.Color(color)])
 }
 function local(x,y,z,a,group=village){
  const c=Math.cos(a),s=Math.sin(a)
  return (color,u,h,v,w,b,d,geometry=cube,roll=0,tilt=0)=>
   piece(group,geometry,color,x+c*u-s*v,y+h,z+s*u+c*v,w,b,d,a,roll,tilt)
 }
 function obstacle(x,z,w,d,a=0){
  solids.push({x,z,w:w*.5+.27,d:d*.5+.27,c:Math.cos(a),s:Math.sin(a)})
 }
 function blocked(x,z){
  if(x<6900||x>9150||z< -4400||z> -3200)return false
  return solids.some(o=>Math.abs((x-o.x)*o.c+(z-o.z)*o.s)<o.w&&Math.abs((z-o.z)*o.c-(x-o.x)*o.s)<o.d)
 }
 const charcoal=0x292d2e,timber=0x593726,cream=0xfff6df
 // Tejados a dos aguas, hastiales, aleros y remates de cumbrera.
 const gable=new T.BufferGeometry()
 gable.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0,0,1,0,.5,0,0,-.5,0,0],3))
 gable.computeVertexNormals()
 function house(x,z,w,d,a,h,chapel=false,rustic=false,details=close){
  const y=height(x,z),put=local(x,y,z,a),trim=local(x,y,z,a,details)
  const paint=chapel?0xfffcf4:rustic?0xc6ab88:[0xfaf2e3,0xe9d9c5,0xfffcf5,0xf6e9d8][Math.floor(random()*4)]
  const tile=[0xad5739,0xc17a54,0x985139,0xb46542][Math.floor(random()*4)]
  const rise=Math.min(2.55,w*(chapel?.26:.18)),angle=Math.atan2(rise,w/2)
  obstacle(x,z,w,d,a)
  put(paint,0,h/2-2,0,w,h+4,d,rustic?stoneBase:stucco)
  put(chapel?0x736e65:0x9b8876,0,-1.12,0,w+.09,chapel?4.1:3.1,d+.09,stoneBase)
  for(const sign of [-1,1]){
   put(paint,0,h,sign*d/2,w,rise,1,gable)
   put(tile,sign*w/4,h+rise/2,0,Math.hypot(w/2,rise)+.45,.19,d+.45,tileRoof,-sign*angle)
   trim(0xc69b6b,sign*w/2,h-.13,0,.26,.23,d+.36)
   for(let floor=0;floor<Math.round(h/3);floor++){
    for(let i=0;i<Math.floor(d/3);i++){
     const v=(i+.5)*d/Math.floor(d/3)-d/2
     const level=chapel?3.5:1.75+floor*2.85
     if(chapel&&floor)continue
     trim(0xdac6a9,sign*(w/2+.03),level,v,.1,1.52,1.08)
     trim(0x243339,sign*(w/2+.09),level,v,.06,1.31,.88,glass)
     for(const bar of [-.25,0,.25])trim(charcoal,sign*(w/2+.14),level,v+bar,.035,1.32,.035)
     trim(cream,sign*(w/2+.12),level-.7,v,.25,.1,1.16)
    }
   }
   for(let v=-d/2;v<d/2;v+=.177){
    trim(0xc47a52,sign*w/4,h+rise/2+.103,v,Math.hypot(w/2,rise)+.35,.046,.054,cube,-sign*angle)
   }
  }
  put(0xc5764b,0,h+rise+.09,0,.29,.26,d+.54)
  const doorWidth=chapel?2.45:1.28
  put(timber,0,1.15,d/2+.04,doorWidth,2.4,.12)
  for(let i=0;i<8;i++){
   trim(i%2?0x72452c:0x653722,doorWidth*((i+.5)/8-.5),1.18,d/2+.11,doorWidth/8-.012,2.31,.04)
  }
  trim(0xb69b58,doorWidth*.32,1.09,d/2+.17,.085,.085,.1,stone)
  trim(0xc5b6a4,0,.08,d/2+.24,doorWidth+.36,.18,.52)
  trim(cream,0,2.46,d/2+.1,doorWidth+.32,.19,.24)
  for(const side of [-1,1])trim(0xdac6ae,side*(doorWidth/2+.08),1.2,d/2+.09,.15,2.4,.22)
  for(const sign of [-1,1]){
   if(!chapel){
    for(const side of [-1,1]){
     const u=sign*w*.31
     const shutter=Math.sin(x+z+sign*3.1+side)>0
     for(const level of h>5?[1.64,4.52]:[1.64]){
      const lip=side*(d/2+.08)
      trim(0xcab8a0,u,level,lip,1.32,1.56,.16)
      trim(timber,u,level,lip+side*.085,1.15,1.39,.07)
      trim(0x293a40,u,level,lip+side*.13,1.01,1.25,.04,glass)
      trim(timber,u,level,lip+side*.17,.052,1.28,.05)
      trim(cream,u,level-.74,lip+side*.1,1.48,.105,.36)
      const drop=shutter?.78:.19
      trim(shutter?0xae9e87:0xd9cbb9,u,level+.63-drop*.5,lip+side*.2,1.1,drop,.055,sunblind)
      for(let j=-3;j<=3;j++)trim(charcoal,u+j*.16,level-.16,lip+side*.26,.023,1.08,.025)
      for(const row of [-.61,.3])trim(charcoal,u,level+row,lip+side*.26,1.14,.043,.045)
     }
    }
   }
  }
  if(chapel){
   for(const side of [-1,1]){
    const front=side*(d/2+.23)
    put(0xc49657,0,h,front,w+.4,.33,.32)
    trim(0x976331,0,h-.19,front,w+.48,.075,.4)
    trim(0xe4b775,0,h+.18,front,w+.49,.09,.43)
    for(let i=-25;i<=25;i++)trim(0xe1b074,i*.2,h,front+side*.18,.097,.225,.115)
    for(const dir of [-1,1]){
     trim(0xc29151,dir*w/4,h+rise/2,front,Math.hypot(w/2,rise),.22,.25,cube,-dir*angle)
     for(let i=1;i<26;i++){
      const t=i/26
      trim(0xe5b371,dir*w*.5*t,h+rise*(1-t)-.12,front+side*.1,.1,.17,.13,cube,-dir*angle)
     }
    }
    trim(0x9b8165,0,.99,side*(d/2+.065),w+.16,.11,.14)
    trim(0x604536,0,h+.29,side*(d/2+.145),.92,.17,.095)
    trim(0x604536,0,h+.44,side*(d/2+.145),.52,.17,.095)
    put(timber,0,h+.89,side*(d/2+.17),.16,1.62,.12)
    put(timber,0,h+1.25,side*(d/2+.17),1.05,.14,.12)
   }
   trim(charcoal,-w/2-.49,4,0,1,.08,.08)
   trim(charcoal,-w/2-.88,4.32,0,.41,.58,.41,cone)
   trim(0x173b77,-w*.37,2.45,-d/2-.04,.88,.4,.08)
  }else if(random()<.72){
   put(cream,w*.21,h+rise*.7+.4,-d*.28,.57,1.65,.53)
   put(0x824a33,w*.21,h+rise*.7+1.26,-d*.28,.8,.16,.78)
  }
 }
 house(...church,10.4,16.3,-.17,7.38,true)
 // Centros, tamaños y giros leídos sobre las manzanas de la vista cenital.
 const blocks=[
 [401,527,9,15,-.53],[461,470,9,11,-.42],[523,534,9,18,-.67],[566,588,11,13,-.66],
 [520,628,9,10,-.58],[564,633,8,12,-.72],[610,637,8,9,-.6],[623,579,8,14,-.65],
 [651,624,10,14,-.73],[677,641,9,13,-.73],[696,626,8,10,-.65],[736,656,8,10,-.86],
 [627,471,11,14,-.52],[650,493,8,12,-.54],[626,524,8,12,-.6],[649,554,9,12,-.67],
 [678,516,8,11,-.57],[699,537,9,10,-.92],[728,549,8,10,-1],[661,585,8,10,-.67],
 [685,447,9,11,-.67],[703,470,9,10,-.67],[724,488,8,11,-.66],[751,516,8,10,-.67],
 [778,549,9,12,-1.1],[804,559,8,10,-1.19],[756,594,11,13,.4],[800,596,9,11,.83],
 [687,398,9,10,.63],[715,402,9,11,.65],[736,416,9,11,.68],[749,453,12,15,.83],
 [788,435,10,12,.73],[807,460,9,11,.73],[827,472,7,9,.72],[855,529,9,11,.44],
 [854,563,10,14,-1.19],[880,602,8,12,-1.1],[927,562,9,13,-1.26],[980,573,8,10,-1.2],
 [1010,580,8,12,-1.18],[1044,588,7,10,-1.18],[846,403,9,12,.69],[877,423,9,12,.57],
 [906,436,10,12,.56],[893,471,8,12,-1.12],[946,452,9,11,.55],[955,507,10,14,-1.26],
 [992,526,10,12,-1.24],[1008,465,12,15,-1.16],[1042,482,12,16,.47],[1099,521,10,15,-1.11],
 [1133,501,8,14,-1.19],[1124,441,10,13,-1.15],[1010,415,8,10,.48],[967,398,8,12,-1.15],
 [1034,367,11,13,.56],[990,342,9,12,.49],[890,329,10,12,.6],[950,266,11,19,-1.03],
 [860,210,11,14,1.12],[715,203,10,12,.28],[728,306,9,10,-.67],[929,119,8,10,-.15],
 [438,86,8,9,.32],[446,176,10,13,.28],[252,339,10,12,-.34],[312,334,11,14,.32],
 [346,359,9,13,-1.05],[379,374,8,12,-1.05],[103,229,10,13,.38],[61,310,8,15,.39],
 [1819,176,11,18,.92]]
 for(const [u,v,w,d,a] of blocks)house(...world(u,v),w,d,a,random()<.58?3.35:6.14,false,u===523||u===461)
 // Zócalo de la iglesia y azulejo con el nombre de la localidad.
 const base=local(church[0],height(...church),church[1],-.17,close)
 const plaque=document.createElement('canvas')
 plaque.width=256;plaque.height=112
 const brush=plaque.getContext('2d')
 brush.fillStyle='#192e62';brush.fillRect(0,0,256,112)
 brush.strokeStyle='white';brush.strokeRect(5,5,246,102)
 brush.fillStyle='white';brush.font='bold 59px Georgia';brush.fillText('LAGOS',12,78)
 const label=new T.Mesh(new T.PlaneGeometry(.91,.42),new T.MeshStandardMaterial({map:new T.CanvasTexture(plaque)}))
 label.rotation.y=Math.PI+.17
 label.position.set(church[0]-5.2,height(...church)+2.45,church[1]-7.47)
 close.add(label)
 const cortijos=[[7760,-4174],[7848,-4232],[7631,-4320],[7504,-4176],[8323,-4029],[8471,-4064]]
 for(const [x,z] of cortijos){
  house(x,z,8,15,.45,3.8,false,true)
  house(x+11,z+3,6,9,.45,3.1)
 }
 // Pintar la carretera en la misma superficie del MDT, incluso al cambiar de nivel.
 const paths=[],trackCells=new Map()
 const trackKey=(i,j)=>i*65536+j
 function strip(line,width,color){
  paths.push({line,width,color})
  // Incluir también los caminos que se añaden al construir cada finca.
  for(let k=1;k<line.length;k++){
   const [a,b]=line[k-1],[u,v]=line[k],dx=u-a,dz=v-b
   const segment={a,b,u,v,dx,dz,len:dx*dx+dz*dz||1,limit:width/2+1.6}
   for(let i=Math.floor((Math.min(a,u)-5)/32);i<=Math.floor((Math.max(a,u)+5)/32);i++)
    for(let j=Math.floor((Math.min(b,v)-5)/32);j<=Math.floor((Math.max(b,v)+5)/32);j++){
     const key=trackKey(i,j)
     if(!trackCells.has(key))trackCells.set(key,[])
     trackCells.get(key).push(segment)
    }
  }
 }
 function pavement(x,z){
  const pathsHere=paths.filter(path=>path.line.some(([a,b])=>a>=x-40&&a<=x+1040&&b>=z-40&&b<=z+1040))
  if(!pathsHere.length)return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const ctx=canvas.getContext('2d')
  ctx.scale(2.048,2.048)
  ctx.translate(-x,-z)
  ctx.lineJoin='round'
  ctx.lineCap='round'
  for(const {line,width,color} of pathsHere){
   ctx.beginPath()
   for(const [a,b] of line)ctx.lineTo(a,b)
   ctx.lineWidth=width
   ctx.strokeStyle='#'+color.toString(16).padStart(6,'0')
   ctx.stroke()
  }
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  return map
 }
 const route=roads.find(r=>r[2].includes('a Lagos')&&r[3].at(-1)[0]>7900)[3]
 const main=route.slice(-66).concat([[8017,-4194],[8021,-4181],[8018,-4173],[8002,-4161],[7999,-4147],[8003,-4135],plaza])
 strip(main,6.45,0xa38d70)
 strip(main,5.98,0xfffcf4)
 strip(main,5.36,0x777575)
 const lanes=[
 [[568,499],[612,413],[674,354],[759,306],[866,234],[951,211],[1030,98]],
 [[948,212],[1170,309],[1300,322],[1440,306],[1677,216],[1812,174]],
 [[748,314],[828,343],[913,390],[998,425],[1146,465],[1240,397],[1257,348],[1215,306]],
 [[566,503],[592,548],[632,607],[672,590],[701,564],[770,579],[842,603],[946,621],[1066,591]],
 [[641,413],[695,424],[749,487],[814,535],[889,552],[927,500],[953,481],[1033,507],[1137,556],[1308,543]],
 [[835,352],[850,375],[810,417],[777,402]],[[895,549],[995,553],[1060,569],[1130,550]],
 [[887,552],[876,505],[846,477],[876,443]],[[555,506],[493,488],[453,534],[503,586],[554,555]]]
 lanes.forEach((lane,i)=>strip(lane.map(q=>world(...q)),i===0?5:3.35,i===1?0xb7a385:0xb6aba0))
 for(let i=-11;i<=11;i++){
  const half=Math.sqrt(136-i*i)
  strip([[8017-half,-4126+i],[8017+half,-4126+i]],1.45,0x898581)
 }
 strip(ridge,4,0xbfae92)
 // Plaza, basamento de mampostería y farola de cuatro brazos.
 const center=local(8017,height(...plaza)+.12,-4126,0)
 center(0xbbae96,0,-.34,0,3.55,1.54,3.55,plinth)
 center(0xcebea2,0,1.64,0,2.77,2.65,2.77,pedestal)
 center(0x988873,0,2.99,0,1.85,.13,1.85,round)
 center(charcoal,0,4.7,0,.13,3.5,.13,round)
 for(const dir of [-1,1]){
  center(charcoal,dir*.68,6.1,0,1.4,.08,.08)
  center(charcoal,0,6.1,dir*.68,.08,.08,1.4)
  center(cream,dir*1.35,6.02,0,.48,.12,.26)
  center(cream,0,6.02,dir*1.35,.26,.12,.48)
 }
 obstacle(...plaza,3.2,3.2)
 function tree(x,z,h,kind){
  if(blocked(x,z))return
  const y=height(x,z)
  piece(village,round,0x64503d,x,y+h*.29,z,h*.058,h*.67,h*.058)
  const pine=kind==='pino',slender=kind==='cipres'
  const tone=slender?0x20391b:pine?0x375d25:0x718342
  const width=slender?2.45:h*(pine?1.14:1.04)
  const near=Math.hypot(x-8017,z+4126)<145
  const count=slender?4:near?9:3
  for(let i=0;i<count;i++){
   const a=i*2.4,spread=slender?0:i<3?0:width*.25
   const lift=slender?.61:pine?.76:.68
   const size=i<3?1:.64
   piece(village,leafCard,tone,x+Math.cos(a)*spread,y+h*(lift+random()*.14),z+Math.sin(a)*spread,
    width*size,h*(slender?1.1:pine?.68:.87)*size,1,a,0,slender?0:(i%3-1)*.42)
   if(near&&!slender&&i>=3){
    piece(close,leafCard,tone,x+Math.cos(a)*width*.36,y+h*(.58+random()*.22),z+Math.sin(a)*width*.36,
     width*.48,h*.32,1,a+.9,0,.24)
    piece(close,round,0x574532,x+Math.cos(a)*spread*.49,y+h*.56,z+Math.sin(a)*spread*.49,
     h*.023,h*.46,h*.023,a,-.74)
   }
  }
  if(!near)piece(village,stone,0x374b26,x,y+h*.71,z,width*.72,h*.45,width*.72)
 }
 for(const [x,z,h,k] of [[7995,-4144,10,'pino'],[7993,-4135,9,'pino'],[8004,-4122,7,'cipres'],[8025,-4118,8,'cipres'],[8030,-4120,7],[7987,-4162,12,'cipres'],[7984,-4162,11,'cipres']])tree(x,z,h,k)
 // Copas continuas en el borde del barranco, con claros entre los bancales.
 for(let i=0;i<610;i++){
  const x=7950+random()*335
  const z=-4050+random()*48-.15*(x-8017)
  const h=4+random()*6
  const y=height(x,z)
  const tone=random()<.5?0x405731:0x354a27
  piece(village,stone,tone,x,y+h*.54,z,h*.97,h*.8,h*.93,random()*6)
  for(let j=0;j<2;j++)piece(village,leafCard,tone,x,y+h*.72,z,h*1.22,h*.88,1,j*1.57+i,.12,.58)
 }
 for(let i=0;i<270;i++){
  const x=7935+random()*343
  const z=-4066+random()*38-.14*(x-8017)
  tree(x,z,3+random()*5,'pino')
 }
 for(const [x,z] of [[7987,-4153],[7980,-4169],[8018,-4100]]){
  const palm=local(x,height(x,z),z,0)
  palm(timber,0,1.35,0,.54,3,.54,round)
  for(let j=0;j<14;j++){
   const a=j*2.4
   piece(village,stone,0x527332,x+Math.cos(a)*1.1,height(x,z)+3.1,z+Math.sin(a)*1.1,3.8,.26,.67,a,.25+random()*.5)
  }
 }
 for(let i=0;i<540;i++){
  const x=7680+random()*840,z=-4055+Math.sin(x*.022)*19+random()*140
  if(z> -4020||x<7960||x>8230)tree(x,z,3+random()*5,'pino')
 }
 for(const [x,z] of [[7860,-4340],[8360,-4010]]){
  for(let i=0;i<10;i++)for(let j=0;j<8;j++)tree(x+i*7+j*1.5,z+j*7-i*1.5,3+random()*1.7)
 }
 tree(8016,-4117.8,8.5,'pino')
 tree(8019,-4117,6.3,'olivo')
 tree(8031,-4126,7.1,'olivo')
 tree(7991,-4142,3.8,'olivo')
 for(let i=0;i<37;i++){
  const x=8004+i*.52,z=-4118.45-.05*i
  piece(close,cube,0xaca394,x,height(x,z)+.07,z,.51,.19,.24,-.095)
 }
 for(let i=0;i<3;i++){
  const bench=local(8007+i*2.9,height(8007+i*2.9,-4119),-4119,-.08,close)
  for(const side of [-1,1])bench(charcoal,side*.8,.32,0,.09,.65,.53)
  for(let j=0;j<4;j++)bench(0x92643d,0,.62,.13*j-.2,2.1,.07,.11)
  for(let i=0;i<3;i++)bench(0x8b5938,0,.84+.122*i,.28,2.1,.105,.06)
  for(const dir of [-1,1]){
   bench(charcoal,dir*.81,.82,.29,.054,.73,.067)
   bench(charcoal,dir*.81,.82,.025,.054,.05,.54)
  }
 }
 for(let i=0;i<5;i++){
  const x=7994-i*1.17,z=-4154+i*.62
  const bin=local(x,height(x,z),z,-.48,close)
  bin(i===4?0x354c39:0x343b3c,0,.67,0,1.03,1,.91)
  bin(0x242b2c,0,1.22,0,1.13,.14,1)
  for(const side of [-1,1])bin(charcoal,side*.4,.13,0,.16,.26,.24)
 }
 for(let i=0;i<17;i++){
  const x=7976+i*1.2,z=-4169+i*.45
  piece(close,stone,0x948065,x,height(x,z)+.35,z,1.9,1.55,1.6)
 }
 for(const [x,z] of [[7990,-4130],[8037,-4143],[8069,-4165]]){
  piece(village,round,0x866b4d,x,height(x,z)+3.6,z,.19,7.5,.19)
 }
 // Furgoneta y turismo estacionados al borde de la plaza.
 for(const [x,z,paint,h] of [[8025,-4135,0xf5f4ed,2.28],[8029,-4133,0x285588,1.48]]){
  const car=local(x,height(x,z)-.13,z,.63,close)
  car(paint,0,.65,0,1.88,.75,4.52)
  car(paint,0,(h+1)/2,-.37,1.8,h-1,3.52)
  car(0x263344,0,1+(h-1)*.49,1.41,1.71,(h-1)*.78,.06,glass)
  for(const side of [-1,1]){
   car(0x273b45,side*.91,1.23,.74,.05,.43,1.1)
   car(0x192125,side*.99,1.25,1.12,.22,.13,.21)

   for(const end of [-1,1])car(0x929697,side*1.013,.37,end*1.41,.4,.045,.4,round,Math.PI/2)
   car(cream,side*.63,.75,2.27,.4,.18,.05)
   for(const end of [-1,1])car(0x1e2022,side*.87,.37,end*1.41,.7,.27,.7,round,Math.PI/2)
  }
  car(0x222629,0,.4,2.29,1.83,.13,.05)
  car(0x171c22,0,.71,2.29,.82,.24,.05)
  car(cream,0,.49,2.33,.46,.115,.04)
  obstacle(x,z,1.9,4.5,.63)
 }
 // Sotobosque disperso en los taludes y bajo los pinos de la plaza.
 for(const [x,z,r] of [[7991,-4141,3],[7989,-4161,4],[8032,-4121,2.4],[8021,-4177,3],[7982,-4130,5],[7952,-4198,5]]){
  for(let j=0;j<28;j++){
   const a=random()*6.283,d=random()*r
   const px=x+d*Math.cos(a),pz=z+d*Math.sin(a),h=.36+random()*1.45
   if(blocked(px,pz))continue
   for(let i=0;i<3;i++)piece(close,leafCard,j%3?0x788546:0xb8a166,px,height(px,pz)+h*.35,pz,h*1.4,h,1,a+i*1.05)
  }
 }
 const wire=new T.BufferGeometry().setFromPoints([[7990,-4130],[8037,-4143],[8069,-4165]].map(([x,z])=>new T.Vector3(x,height(x,z)+7,z)))
 close.add(new T.Line(wire,new T.LineBasicMaterial({color:charcoal})))
 // Señales de carretera pintadas sobre placas de doble cara.
 function sign(x,z,text,angle){
  const y=height(x,z)
  piece(village,round,0x8c9393,x,y+1.6,z,.085,3.2,.085)
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=512
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white';ctx.strokeStyle='#bc281e';ctx.lineWidth=17
  ctx.beginPath();ctx.moveTo(128,18);ctx.lineTo(238,207);ctx.lineTo(18,207);ctx.closePath();ctx.fill();ctx.stroke()
  ctx.beginPath();ctx.arc(128,327,101,0,Math.PI*2);ctx.fill();ctx.stroke()
  ctx.fillRect(12,442,232,66)
  ctx.fillStyle='#222';ctx.textAlign='center';ctx.font='bold 128px Arial';ctx.fillText('!',128,185)
  ctx.font='bold 106px Arial';ctx.fillText('50',128,366)
  ctx.font='bold 22px Arial';ctx.fillText(text,128,482,218)
  const plate=new T.Mesh(new T.PlaneGeometry(1.05,2.1),new T.MeshStandardMaterial({map:new T.CanvasTexture(canvas),side:T.DoubleSide,alphaTest:.5}))
  plate.position.set(x,y+2.55,z);plate.rotation.y=angle
  village.add(plate)
 }
 sign(7910,-4203,'CARRETERA ESTRECHA',-1.08)
 // Alberca, era circular y pista de acceso.
 const [poolX,poolZ]=world(757,195)
 const pool=local(poolX,height(poolX,poolZ),poolZ,.15)
 pool(cream,0,-.8,0,10,2.1,6)
 pool(0x479aa3,0,.28,0,9,.08,5)
 const [eraX,eraZ]=world(1195,318)
 piece(village,round,0xb4a38c,eraX,height(eraX,eraZ)-1,eraZ,15,2.35,15)
 // Palas perfiladas, con raíz estrecha y punta afinada.
 const profile=new T.Shape()
 profile.moveTo(-.62,0);profile.lineTo(-1.32,6);profile.lineTo(-.14,32)
 profile.lineTo(.18,32);profile.lineTo(1.05,6);profile.lineTo(.58,0);profile.closePath()
 const blade=new T.ExtrudeGeometry(profile,{depth:.28,bevelEnabled:false})
 const porcelain=new T.MeshStandardMaterial({color:0xf7f6f1,roughness:.48})
 for(const [x,z] of ridge){
  const y=height(x,z)
  piece(root,round,0xbda991,x,y-1.6,z,14,3.4,14)
  piece(root,cone,0xf4f3ef,x,y+29,z,4.4,59,4.4)
  const head=local(x,y,z,-1.23,root)
  head(0xfaf9f4,0,59,0,3.7,3.35,8.5)
  const rotor=new T.Group()
  rotor.position.set(x-4.25,y+59,z+1.51)
  rotor.rotation.order='YXZ'
  rotor.rotation.y=-1.23
  root.add(rotor)
  const hub=new T.Mesh(new T.SphereGeometry(1.65,12,8),porcelain)
  rotor.add(hub)
  for(let i=0;i<3;i++){
   const wing=new T.Mesh(blade,porcelain)
   wing.rotation.z=i*Math.PI*2/3
   wing.castShadow=true
   rotor.add(wing)
  }
  rotors.push(rotor)
  obstacle(x,z,4.4,4.4)
 }
 // Pistas trazadas a partir de las curvas del camino y las lindes del olivar.
 const tracks=[
  [[7001,-4057],[7054,-4040],[7128,-4021],[7171,-4036],[7211,-4058],[7259,-4060],[7305,-4067],[7355,-4041],[7395,-4032],[7468,-4046],[7522,-4048],[7570,-4037],[7619,-4011],[7648,-4019],[7674,-4038],[7721,-4046],[7758,-4054],[7810,-4075],[7852,-4100],[7890,-4090],[7945,-4113]],
  [[7010,-3909],[7080,-3893],[7118,-3894],[7157,-3874],[7187,-3920],[7210,-3931],[7269,-3926],[7280,-3957],[7324,-4005],[7381,-4016]],
  [[7157,-3874],[7190,-3884],[7232,-3861],[7198,-3814],[7173,-3789],[7130,-3794],[7105,-3809],[7051,-3842],[7002,-3870]],
  [[7130,-3794],[7153,-3751],[7204,-3722],[7250,-3713],[7291,-3670],[7357,-3624],[7401,-3577],[7452,-3539],[7525,-3521],[7589,-3480]],
  [[7269,-3926],[7316,-3909],[7354,-3898],[7420,-3902],[7487,-3895],[7541,-3906],[7583,-3894]],
  [[7648,-4019],[7634,-3981],[7646,-3959],[7704,-3964],[7738,-3947],[7771,-3941],[7824,-3974],[7874,-4009]],
  [[7259,-4060],[7261,-4122],[7296,-4161],[7351,-4177],[7402,-4184],[7440,-4212],[7470,-4230]],
  [[7324,-4005],[7379,-4010],[7411,-3984],[7393,-3967],[7334,-3962],[7318,-3950]],
  [[7250,-3713],[7301,-3732],[7334,-3727]]
 ]
 function dirt(line,width){
  strip(line,width+.9,0x948063)
  strip(line,width,0xc3ac88)
 }
 for(const line of tracks)dirt(line,3.15)
 function nearTrack(x,z){
  const segments=trackCells.get(trackKey(Math.floor(x/32),Math.floor(z/32)))
  if(!segments)return false
  for(const {a,b,u,v,dx,dz,len,limit} of segments){
   if(x<Math.min(a,u)-5||x>Math.max(a,u)+5||z<Math.min(b,v)-5||z>Math.max(b,v)+5)continue
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/len))
   if(Math.hypot(x-a-dx*t,z-b-dz*t)<limit)return true
  }
  return false
 }
 function farmyard(farm,index){
  const {x,z,c,s,a}=farm
  const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  const y=height(x,z),put=local(x,y,z,a,slope),detail=local(x,y,z,a,farmDetail)
  const mainWidth=8+index%3
  house(...point(-3,-3),mainWidth,12+index%4,a,index%3===0?5.95:3.58,false,index%3===1,farmDetail)
  const annexLength=7.6+index%4*.53
  house(...point(7,-4),5.6+index%2,annexLength,a+Math.PI/2,3.1+index%3*.23,false,index%3!==1,farmDetail)
  // Bancal de tierra apisonada y vegetación del lindero.
  for(let j=-10;j<=10;j+=2)strip([point(-12,j),point(13,j)],2.35,index%2?0xb7a381:0xbbaa90)
  for(const u of [-15,16])for(let j=-11;j<=10;j+=3){
   const [px,pz]=point(u,j)
   if(nearTrack(px,pz))continue
   const h=1+random()*1.7
   for(const dir of [0,1.57])piece(slope,leafCard,0x697d3b,px,height(px,pz)+h*.4,pz,h*1.6,h,1,a+dir)
  }
  const entry=point(3,12)
  let nearest,minimum=Infinity
  for(const line of tracks)for(const p of line){
   const distance=Math.hypot(p[0]-entry[0],p[1]-entry[1])
   if(distance<minimum){nearest=p;minimum=distance}
  }
  dirt([nearest,entry,point(3,6)],2.9)
  strip([point(-9,6),point(8,6)],7.5,0xb7a182)
  // Solera, porche de vigas, pilares y cubierta inclinada.
  put(0xc8ae89,-3,-.17,5.25,mainWidth+.6,.53,4.35)
  put(0xab6042,-3,2.96,5.24,mainWidth+.58,.18,4.65,tileRoof,0,.16)
  for(const u of [-.46,0,.46]){
   const px=-3+u*mainWidth
   put(cream,px,1.31,7,.33,2.65,.33,stucco)
   detail(0x9b8067,px,.33,7,.49,.5,.49,stoneBase)
   obstacle(...point(px,7),.33,.33,a)
  }
  put(timber,-3,2.51,7,mainWidth+.45,.19,.2)
  for(let j=0;j<12;j++)detail(timber,-3+mainWidth*(j/11-.5),2.79,5.14,.11,.14,4.25,cube,0,.16)
  for(const [u,w] of [[-5.8,12.4],[9,7.8]]){
   put(0xb39b7c,u,.17,11.4,w,1.7,.45,stoneBase)
   obstacle(...point(u,11.4),w,.45,a)
  }
  for(const u of [-12,13]){
   put(0xb19a7b,u,.28,1,.46,1.55,21,stoneBase)
   obstacle(...point(u,1),.46,21,a)
  }
  // Alberca con brocal, cobertizo de aperos y portón de tablas.
  if(index%2===0){
   put(0xc3b496,8,.28,5.7,6,1.2,4.5,stoneBase)
   put(0x185658,8,.91,5.7,5.5,.08,4.04,glass)
   for(const sign of [-1,1]){
    put(0xc9baa1,8+sign*2.88,.97,5.7,.32,.2,4.52)
    put(0xc9baa1,8,.97,5.7+sign*2.12,5.5,.2,.3)
   }
   obstacle(...point(8,5.7),6,4.5,a)
  }else{
   put(0x938469,9,1.13,5.6,5.4,2.7,5.9,stoneBase)
   put(0x966049,9,2.6,5.6,5.9,.18,6.45,tileRoof,0,.11)
   for(let k=0;k<12;k++)detail(timber,7.72+k*.23,1,8.6,.21,2.12,.1)
   obstacle(...point(9,5.6),5.4,5.9,a)
  }
  for(const u of [.55,5.08])put(cream,u,.77,11.4,.51,2.22,.51,stucco)
  for(const u of [-10.3,11.4])tree(...point(u,-8),6+random()*2,'cipres')
 }
 fincasBarranco.forEach(farmyard)
 function inPatio(x,z){
  return fincasBarranco.some(f=>Math.abs(x-f.x)<21&&Math.abs(z-f.z)<21)
 }
 // Hiladas curvas con claros y ribazos de piedra en el lado bajo de cada parcela.
 const fields=[
  [7381,-3954,14,10,-.1],[7473,-3945,10,9,-.21],[7675,-3990,11,11,.12],
  [7781,-3984,9,8,.37],[7218,-4133,9,12,.28],[7390,-4211,12,8,-.4],
  [7043,-3817,14,16,.47],[7209,-3906,9,7,-.35],[7335,-3832,11,8,-.03],
  [7614,-3848,8,7,-.42],[7838,-4026,8,6,.38],[7764,-3598,10,8,-.37]
 ]
 for(const [x,z,columns,rows,a] of fields){
  const c=Math.cos(a),s=Math.sin(a)
  for(let row=0;row<rows;row++){
   let prev
   for(let col=0;col<columns;col++){
    const u=(col-columns*.5)*7.1,v=(row-rows*.5)*7.25+.003*u*u
    const px=x+c*u-s*v,pz=z+s*u+c*v
    if(inPatio(px,pz)||nearTrack(px,pz)||random()<.056){prev=null;continue}
    const y=height(px,pz),h=2.6+random()*1.7
    const tone=[0x495536,0x53603b,0x606644,0x495b3f][Math.floor(random()*4)]
    piece(slope,cone,0x66503a,px,y+.75,pz,.38,1.75,.38,a,.13)
    for(let k=0;k<3;k++){
     const angle=k*2.094+random()*.43
     const tx=px+Math.cos(angle)*.85,tz=pz+Math.sin(angle)*.85
     piece(slope,stone,0x273319,tx,y+h*.63,tz,h*.67,h*.48,h*.69,angle)
     piece(slope,leafCard,tone,tx,y+h*.72,tz,h*1.12,h*.79,1,angle,0,.5)
    }
    if(row%3===0){
     const wx=px-s*3,wz=pz+c*3,wy=height(wx,wz)
     if(prev){
      const [bx,by,bz]=prev,len=Math.hypot(wx-bx,wz-bz)
      piece(slope,stoneBase,0x9e886e,(wx+bx)/2,(wy+by)/2-.22,(wz+bz)/2,
       Math.hypot(len,wy-by)+.15,1.06,.53,Math.atan2(wz-bz,wx-bx),Math.atan2(wy-by,len))
     }
     prev=[wx,wy,wz]
    }
   }
  }
 }
 // Vegetación de vaguada siguiendo el mínimo local del modelo de elevaciones.
 const channel=[[7030,-3993],[7140,-4000],[7250,-4050],[7370,-4034],[7490,-4050],
  [7600,-3960],[7660,-3900],[7770,-3872],[7860,-3890],[7940,-3950]]
 for(let j=1;j<channel.length;j++){
  const [x0,z0]=channel[j-1],[x1,z1]=channel[j]
  for(let x=x0;x<x1;x+=4){
   const z0axis=z0+(x-x0)*(z1-z0)/(x1-x0)
   let bed=z0axis
   for(let dz=-29;dz<=29;dz+=3){
    if(height(x,z0axis+dz)<height(x,bed))bed=z0axis+dz
   }
   for(let k=0;k<8;k++){
    const px=x+random()*5,pz=bed+(random()+random()-1)*31
    if(inPatio(px,pz)||nearTrack(px,pz))continue
    const h=2.7+random()*5.6,y=height(px,pz)
    const tone=[0x304921,0x415726,0x253e21,0x5c7139][k%4]
    piece(slope,cone,0x59432f,px,y+h*.24,pz,.31,h*.6,.31)
    piece(slope,stone,0x182915,px,y+h*.62,pz,h*.69,h*.63,h*.73)
    for(const dir of [0,1.57])piece(slope,leafCard,tone,px,y+h*.7,pz,h*1.15,h,1,dir+k,.14,.56)
   }
  }
 }
 for(let i=0;i<4600;i++){
  const x=7010+random()*861,z=-4180+random()*594
  if(inPatio(x,z)||nearTrack(x,z))continue
  const y=height(x,z),h=.43+random()*1.43
  if(i%4===0)piece(slope,stone,0x95816a,x,y-.14,z,h*1.9,h,h*1.31,random()*6)
  else for(const a of [0,1.57])piece(slope,leafCard,i%3?0x727443:0xbba56a,x,y+h*.29,z,h*1.65,h,1,a+i)
 }
 for(const [group,batch] of batches)for(const [geometry,list] of batch){
  const mesh=new T.InstancedMesh(geometry,finishes.get(geometry)||wall,list.length)
  list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
  if(geometry===leafCard)mesh.customDepthMaterial=new T.MeshDepthMaterial({
   depthPacking:T.RGBADepthPacking,map:mesh.material.map,alphaTest:.39,side:T.DoubleSide
  })
  mesh.castShadow=true;mesh.receiveShadow=true
  group.add(mesh)
 }
 return {blocked,pavement,update(camera,time){
  const distance=Math.hypot(camera.x-8100,camera.z+4140,camera.y-675)
  const ruralDistance=Math.hypot(camera.x-7420,camera.z+3930)
  slope.visible=ruralDistance<2950
  farmDetail.visible=ruralDistance<780
  village.visible=distance<4900
  close.visible=distance<480
  rotors.forEach((rotor,i)=>rotor.rotation.z=i*1.23-time*(.95+i*.012))
 }}
}
