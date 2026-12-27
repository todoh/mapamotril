const T=THREE,$=s=>document.getElementById(s),V=T.Vector3
function leerBytes64(texto){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(texto)
 const raw=atob(texto),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 return bytes
}
const H=new Int16Array(19200000);(function desempaquetarCotas(bytes,out){
 let n=0,h=0
 function take(){const k=n++;return (bytes[k>>1]>>((k&1)*4))&15}
 for(let i=0;i<out.length;){
  const d=take()
  if(d<14)h+=d<=7?d:7-d
  else if(d===14){
   const end=i+3+take()+(take()<<4)
   if(end>out.length)throw Error('Repetición de cota incorrecta')
   while(i<end)out[i++]=h
   continue
  }else h=take()|(take()<<4)|(take()<<8)|(take()<<12)
  out[i++]=h
 }
 if(Math.ceil(n/2)!==bytes.length)throw Error('Relieve incompleto')
})(leerBytes64(dem),H);dem="";
inicioMotril.preparar(normalesPlanas,pintarSuelo)
const exA=.4803,exC=Math.cos(exA),exS=Math.sin(exA)
function exWorld(u,v){return [714.38+exC*u-exS*v,1494.47+exS*u+exC*v]}
function exUV(x,z){return [(x-714.38)*exC+(z-1494.47)*exS,(z-1494.47)*exC-(x-714.38)*exS]}
function height(x,z){
 let h=hill7(x,z,baseHeight(x,z))
 if(x>1140&&x<1430&&z>140&&z<370)h=cotaEstadio(x,z,h)
 if(x>7050&&x<7810&&z< -3650&&z> -4120)h=alturaBarranco(x,z,h)
 if(x<70&&x>-180&&z>1390&&z<1580)h=cotaPoniente(x,z,h)
 if(x>65&&x<320&&z>695&&z<1025)h=huerta.altura(x,z,h)
 if(Math.abs(x-748.64)<16&&Math.abs(z-1457.32)<16)h=32.32+(h-32.32)*T.MathUtils.smoothstep(Math.hypot(x-748.64,z-1457.32),8,16)
 if(x>412&&x<456&&z>1434&&z<1475){
  const u=x-433.65,v=z-1454
  h=28.64+(h-28.64)*T.MathUtils.smoothstep(Math.hypot((u*.916+v*.401)*.67,v*.916-u*.401),6.6,12)
 }
 if(x< -680&&x> -1080&&z>3210&&z<3540){
  const t=Math.min(-680-x,x+1080,z-3210,3540-z)
  h+=(3-h)*T.MathUtils.smoothstep(t,0,18)
 }
 if(x<575||x>755||z<1440||z>1680)return h
 const [u,v]=exUV(x,z)
 const w=Math.min((u+45)/7,(11.5-u)/2.3,(v+25)/9,(171-v)/36,1)
 if(w<=0)return h
 const grade=32.69+Math.min(1,Math.max(0,(v+10)/34))*.34+Math.min(u,0)*.009
 return h+(grade-h)*w
}
const skateRampStarts=[675,697,709];
function skateRampSurface(x,z){
 if(Math.abs(z-1680)>2.5)return -Infinity
 for(const start of skateRampStarts)if(x>=start-.18&&x<=start+4.35){const t=T.MathUtils.clamp((x-start)/4.48,0,1);return height(start,1680)+.09+1.46*t*t}
 return -Infinity
}
function exSolid(x,z){
 if(x<575||x>755||z<1440||z>1680)return false
 const [u,v]=exUV(x,z)
 return u>8.6&&u<11.95&&v> -5&&v<132||
 u> -11&&u< -6&&v>17.15&&v<21.5||
 u> -13&&u< -6.6&&v> -12&&v< -2.7||
 u> -14.2&&u< -9.7&&v> -14.92&&v< -14.21||
 Math.abs(u+6.6)<.36&&(v> -15&&v< -4||v>13&&v<24)||
 u> -31&&u< -22&&v>6&&v<7.7
}
function baseHeight(x,z){
 const u=T.MathUtils.clamp((x+12000)/5-.5,0,4798.999),v=T.MathUtils.clamp((z+10000)/5-.5,0,3998.999)
 const i=Math.floor(u)+4800*Math.floor(v),a=u%1,b=v%1
 return (1-b)*(H[i]*(1-a)+H[i+1]*a)+b*(H[i+4800]*(1-a)+H[i+4801]*a)
}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,1,50000),r=new T.WebGLRenderer({antialias:true,alpha:true})
document.body.append(r.domElement)
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();r.setPixelRatio(Math.min(1.5,devicePixelRatio));r.setSize(innerWidth,innerHeight)}
onresize=resize;resize()
const ctrl=new T.OrbitControls(cam,r.domElement)
ctrl.screenSpacePanning=false;ctrl.maxPolarAngle=1.48;ctrl.minDistance=10;ctrl.maxDistance=23000
scene.fog=new T.FogExp2(0xcfe2e6,.000038)
const procedural=(function crearMateriales(T){
 const cache=new Map()
 const palettes={
  asphalt_02:[88,88,87],pavement_01:[176,158,137],concrete_pavement_02:[192,185,170],
  grey_plaster:[222,217,206],grass_ground:[96,131,64],old_stone_wall:[173,148,118],
  clay_roof_tiles:[184,91,57],campo:[131,146,87]
 }
 function generarMaterial(key){
   const size=256,n=size*size,base=palettes[key]
   if(!base)throw Error('Material desconocido '+key)
   const height=new Float32Array(n),color=new Uint8ClampedArray(n*4),normal=color.slice(),rough=color.slice()
   let seed=341
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   const wall=key==='old_stone_wall',slab=key==='concrete_pavement_02'
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,g=rand()-.5
    let h=g*.045,v=g*22
    if(wall||slab||key==='pavement_01'){
     const w=slab?32:64,b=wall?16:32,row=Math.floor(y/b),u=x+(slab?0:row%2*w/2)
     const joint=u%w<2||y%b<2
     v+=joint?-48:12*Math.sin((Math.floor(u/w)% (size/w))*82+row*27)
     if(joint)h-=.23
    }else if(key==='clay_roof_tiles'){
     h+=Math.cos(x*Math.PI/8)*.35+(y%32)/90
     v+=h*42-(y%32<2?48:0)
    }else if(key==='grass_ground'){v+=g*65+12*Math.sin(x*.19635+y*.09817);h+=g*.14}
    else if(key==='asphalt_02'){v+=g*26;h+=g*.055}
    else if(key==='campo'){
     v+=20*Math.sin(x*Math.PI/32)+14*Math.cos(y*Math.PI/16)+10*Math.sin((x+y)*Math.PI/8)
    }
    height[i]=h
    for(let k=0;k<3;k++){
     color[i*4+k]=base[k]+v
     rough[i*4+k]=key==='clay_roof_tiles'?168+g*35:210+g*32
    }
    color[i*4+3]=rough[i*4+3]=255
   }
   for(let i=0;i<n;i++){
    const x=i%size,y=i-x
    const a=height[y+((x+255)%256)]-height[y+((x+1)%256)]
    const b=height[(i+size)%n]-height[(i+n-size)%n],scale=127/Math.hypot(a,b,1)
    normal.set([128+a*scale,128+b*scale,128+scale,255],4*i)
   }
   return {Diffuse:color,nor_gl:normal,Rough:rough}
 }
 function material(key,channel){
  if(!cache.has(key)){
   const maps={},size=256
   for(const suffix of ['Diffuse','nor_gl','Rough']){
    const c=document.createElement('canvas')
    c.width=c.height=size
    const t=new T.CanvasTexture(c)
    t.wrapS=t.wrapT=T.RepeatWrapping
    maps[suffix]=t
   }
   cache.set(key,maps)
   inicioMotril.pending.push((async()=>{
    const id='material/'+key
    let bytes=await inicioMotril.read(id,/^atlas-/)
    if(!bytes||!Object.keys(maps).every(k=>bytes[k]?.length===size*size*4)){
     bytes=generarMaterial(key)
     inicioMotril.save(id,/^atlas-/,bytes)
    }
    for(const [suffix,tex] of Object.entries(maps)){
     tex.image.getContext('2d').putImageData(new ImageData(bytes[suffix],size,size),0,0)
     tex.needsUpdate=true
    }
   })())
  }
  return cache.get(key)[channel]
 }
 function ayuntamiento(){
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=1024;c.height=512
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  rect(0,0,1024,512,'#e5bf86')
  for(const y of [28,42,185,319,475])rect(0,y,1024,10,'#fff0d6')
  for(let i=-2;i<=2;i++){
   const x=545+i*140
   for(const y of [68,211,353]){
    rect(x-42,y-7,84,108,'#fff0d6')
    rect(x-34,y,68,95,'#263039')
    rect(x-2,y,4,95,'#80543c')
    rect(x-34,y+33,68,4,'#80543c')
   }
  }
  rect(484,366,122,146,'#f9e4c5')
  rect(495,381,100,131,'#261e20')
  for(const [r,color] of [[61,'#f9e4c5'],[50,'#261e20']]){
   g.fillStyle=color;g.beginPath();g.arc(545,381,r,Math.PI,2*Math.PI);g.fill()
  }
  rect(258,310,574,12,'#694430')
  rect(258,270,574,5,'#26262a')
  for(let x=258;x<832;x+=9)rect(x,270,3,41,'#26262a')
  return new T.CanvasTexture(c)
 }
 return {material,ayuntamiento}
})(T)
const textures={},tiles=[],topo={value:0}
function texture(id){return sueloPorZona(id[0]==="a"?id:"a00")}
const parkMask={value:null}
const verFoto={value:0}, mapasSuelo={}
// Sombras, cinco densidades de cultivo, cinco tierras, cuatro minerales y cubiertas.
// El mar y las masas de agua se asignan con el relieve y la máscara litoral.
const paletaSuelo=[0x414843,0x203728,0x39543a,0x647747,0x8c955d,0xb3b074,
 0x544538,0x83684b,0xa48a66,0xbea582,0xdac6a0,0x383934,0x636458,0x948e80,0xbeb9ac,0xe2e1d8]
// Dos texeles por byte. Mantener el orden RGBA nativo incluso en big-endian.
const coloresSuelo=new Uint32Array(16)
const canalesSuelo=new Uint8Array(coloresSuelo.buffer)
for(let tipo=0;tipo<16;tipo++){
 const col=paletaSuelo[tipo],j=tipo*4
 canalesSuelo[j]=col>>16;canalesSuelo[j+1]=col>>8;canalesSuelo[j+2]=col
 canalesSuelo[j+3]=tipo>=1&&tipo<=5?255:tipo>=6&&tipo<=10?98:0
}
function sueloPorZona(id){
 if(mapasSuelo[id])return mapasSuelo[id]
 const t=new T.DataTexture(null,1024,1024)
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 t.anisotropy=4
 return mapasSuelo[id]=t
}
function pintarSuelo(datos,coloresSuelo){
 const rgba=new Uint8Array(datos.length*1024*1024*4)
 const pixels=new Uint32Array(rgba.buffer)
 for(let k=0;k<datos.length;k++){
  const texto=datos[k]
  let raw
  if(Uint8Array.fromBase64)raw=Uint8Array.fromBase64(texto)
  else{
   const str=atob(texto);raw=new Uint8Array(str.length)
   for(let i=0;i<raw.length;i++)raw[i]=str.charCodeAt(i)
  }
  for(let i=0;i<raw.length;i++){
   const par=raw[i],j=k*1048576+((i<<1)^(1023<<10))
   pixels[j]=coloresSuelo[par&15];pixels[j+1]=coloresSuelo[par>>4]
  }
 }
 return rgba
}
async function prepararSuelo(){
 if(inicioMotril.suelo){
  if(!await inicioMotril.suelo)throw Error('No se pudo descargar el suelo')
 }else if(typeof clasesSuelo==='undefined'&&document.readyState!=='complete'){
  await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}))
 }
 const ids=Object.keys(mapasSuelo)
 // Grupos pequeños para limitar los buffers en tránsito en el móvil.
 const jobs=[]
 for(let i=0;i<ids.length;i+=5){
  const batch=ids.slice(i,i+5),datos=batch.map(id=>clasesSuelo[id])
  jobs.push(inicioMotril.run(pintarSuelo,[datos,coloresSuelo]).then(data=>{
   data||=pintarSuelo(datos,coloresSuelo)
   batch.forEach((id,j)=>{
    const tex=mapasSuelo[id]
    tex.image.data=data.subarray(j*4194304,(j+1)*4194304)
    tex.needsUpdate=true
   })
  }))
 }
 await Promise.all(jobs)
}
const roadOpacity={value:0}
const cut={value:new T.Vector2(-1e6,-1e6)},roadMask={value:new T.DataTexture(new Uint8Array(4),1,1)}
const vertexShader=`
attribute float parentY;uniform float blend; varying vec3 p,n;varying vec2 st;
void main(){p=position;p.y=mix(parentY,p.y,blend);n=normal;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}
`
const cycle={sunlight:{value:new V()},daylight:{value:1},night:{value:0},twilight:{value:0}}
const litoral=crearLitoral()
const cubiertaVega=panoramaAgro(T,r)
// Three r128 comparte los Float32Array al clonar los uniformes de cada material.
// xyz: dirección solar en el mundo. w: segundos de desplazamiento de las nubes.
const weather={value:new Float32Array(4)}
for(const shader of Object.values(T.ShaderLib)){
 if(shader.uniforms.fogColor)shader.uniforms.weather=weather
}
const cloudField=`
uniform vec4 weather;
float skyHash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float skyNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(skyHash(i),skyHash(i+vec2(1,0)),f.x),
            mix(skyHash(i+vec2(0,1)),skyHash(i+1.),f.x),f.y);
}
vec2 cloudUV(vec3 origin,vec3 ray){
 vec2 plane=origin.xz+ray.xz*(1850.-origin.y)/max(ray.y,.035);
 return (plane-weather.w*vec2(5.,1.7))*.00072+vec2(12.7,31.2);
}
float cloudMass(vec2 p){
 return .56*skyNoise(p)+.28*skyNoise(p*2.13)+.16*skyNoise(p*4.31);
}

float cloudShadow(vec3 ground){
 float cover=smoothstep(.53,.73,cloudMass(cloudUV(ground,weather.xyz)));
 return cover*smoothstep(.04,.22,weather.y)*(1.-smoothstep(1450.,1850.,ground.y));
}
vec3 marineHaze(vec3 surface,vec3 airRay,vec3 horizonColor){
 float rangeM=length(airRay);
 float altitude=max(0.,cameraPosition.y+.5*airRay.y);
 float marine=exp(-altitude/850.);
 float optical=rangeM*(.000017+.000069*marine);
 float haze=1.-exp(-optical*smoothstep(0.,450.,rangeM));
 float facing=max(0.,dot(airRay/max(rangeM,.01),weather.xyz));
 vec3 mist=horizonColor+vec3(.13,.085,.045)*pow(facing,6.)*smoothstep(-.1,.15,weather.y);
 return mix(surface,mist,haze);
}
`
const fragmentShader=`
${cloudField}
uniform vec3 horizonColor;
#if defined(LAGOS) && defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
#include <packing>
uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
float lagosShade(vec3 positionW){
 vec3 uv=(directionalShadowMatrix[0]*vec4(positionW+vec3(0.,.09,0.),1.)).xyz;
 float edge=max(abs(uv.x-.5),abs(uv.y-.5));
 if(edge>=.5||uv.z<0.||uv.z>1.)return 0.;
 float shade=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  float depth=unpackRGBAToDepth(texture2D(directionalShadowMap[0],uv.xy+vec2(float(i),float(j))/2048.));
  shade+=step(depth+.00014,uv.z);
 }
 return shade*(1.-smoothstep(.42,.5,edge))/9.;
}
#endif
uniform sampler2D sueloZona;
uniform float verFoto;
uniform sampler2D cubiertaVega;uniform sampler2D superficieUrbana; uniform float sectorUrbano; uniform sampler2D costaOeste,costaEste,closePhoto; uniform vec2 quadrant; uniform float photoMix; uniform vec3 sunlight;uniform float daylight,night,twilight;uniform sampler2D photo,roadMask,parkMask; uniform vec2 cut; uniform float roadOpacity;uniform float topo;
varying vec3 p,n;varying vec2 st;
float semillaSuelo(vec2 v){
 vec3 h=fract(v.xyx*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.x+h.y)*h.z);
}
vec2 litoralPeso(vec2 uv){
 float t=floor((p.x<4096.?texture2D(costaOeste,uv).r:texture2D(costaEste,uv).r)*255./16.+.5);
 return vec2(t==1.?1.:0.,t==2.||t==15.?1.:0.);
}
// Coordenadas métricas continuas entre teselas. Filtrado según la huella del píxel.
float estrato(vec2 v,float huella){
 if(huella>=1.)return 0.;
 vec2 i=floor(v),f=fract(v);
 f=f*f*(3.-2.*f);
 float a=mix(semillaSuelo(i),semillaSuelo(i+vec2(1,0)),f.x);
 float b=mix(semillaSuelo(i+vec2(0,1)),semillaSuelo(i+1.),f.x);
 return (mix(a,b,f.y)-.5)*(1.-smoothstep(.24,1.,huella));
}
// Pendientes de oleaje en metros, con bandas filtradas según la distancia.
vec3 mediterraneo(vec3 deep,float footprint){
 float time=weather.w;
 vec2 pos=p.xz;
 vec2 drift=vec2(.34,-.81)*time;
 float swell=skyNoise(pos*.055-drift*.08);
 vec2 across=mat2(.91,.414,-.414,.91)*pos;
 vec2 chop=vec2(estrato(across*vec2(.058,.21)-drift*.21,footprint*.21),
                estrato(across.yx*vec2(.19,.084)+drift*.14,footprint*.19));
 vec2 slope=vec2(.015,.031)*cos(dot(pos,vec2(.31,.53))-time*2.35+swell*5.+chop.x*3.);
 slope*=1.-smoothstep(.85,3.8,footprint);
 slope+=vec2(.135,.205)*chop;
 slope+=.085*vec2(estrato(pos*.091-drift*.12,footprint*.091),
                   estrato(across*.126+drift*.18,footprint*.126));
 vec2 ripples=vec2(estrato(pos*.87-drift*.6,footprint*.87),estrato(pos*1.35+drift*.45,footprint*1.35));
 slope+=.22*ripples;
 slope+=.12*vec2(estrato(pos*4.6+drift,footprint*4.6),estrato(pos*6.2-drift,footprint*6.2));
 vec3 N=normalize(vec3(slope.x,1.,slope.y));
 vec3 V=normalize(cameraPosition-p);
 vec3 R=reflect(-V,N);
 float viewCosine=clamp(dot(N,V),0.,1.);
 float fresnel=.022+.88*pow(1.-viewCosine,5.);
 float toward=clamp(dot(R,sunlight),0.,1.);
 vec3 sky=mix(vec3(.69,.81,.9),vec3(.16,.39,.66),sqrt(max(0.,R.y)));
 sky=mix(sky,vec3(1.,.61,.34),twilight*toward*.8);
 float clouds=smoothstep(.53,.71,cloudMass(cloudUV(p,R)));
 sky=mix(sky,vec3(.94,.955,.96),.55*clouds*smoothstep(.06,.32,R.y));
 float broad=smoothstep(.12,2.4,footprint);
 float glitter=pow(toward,mix(1350.,125.,broad))*(1.55-.95*broad);
 glitter*=smoothstep(-.02,.08,sunlight.y)*(1.-.78*cloudShadow(p));
 vec3 sea=mix(deep*(.93+.14*swell),sky,fresnel);
 return sea+vec3(1.,.92,.74)*(glitter+.12*pow(toward,36.)*daylight);
}
void main(){
 vec2 parkUV=(p.xz-vec2(590.,1460.))/vec2(260.,440.);
 if(all(greaterThan(parkUV,vec2(0.)))&&all(lessThan(parkUV,vec2(1.)))&&texture2D(parkMask,parkUV).a>.48&&distance(cameraPosition.xz,vec2(720.,1650.))<5200.)discard;
 vec2 roadUV=(p.xz-cut)/160.;
 if(roadOpacity>.999&&all(greaterThan(roadUV,vec2(.0022)))&&all(lessThan(roadUV,vec2(.9978)))){
 vec2 px=vec2(1./480.,0.);
 if(texture2D(roadMask,roadUV).r>.36&&texture2D(roadMask,roadUV-px).r>.36&&texture2D(roadMask,roadUV-px.yx).r>.36&&texture2D(roadMask,roadUV-px.xx).r>.36)discard;
 }
 float d=distance(cameraPosition,p);
 vec4 zona=texture2D(sueloZona,(st+quadrant)*.25);
 vec3 c=zona.rgb;
 if(verFoto>.5){
  c=texture2D(photo,(st+quadrant)*.25).rgb;
  if(photoMix>0.)c=mix(c,texture2D(closePhoto,st).rgb,photoMix);
 }
 float l=dot(normalize(n),sunlight);
 vec3 orto=c;
 float pixel=max(length(dFdx(p.xz)),length(dFdy(p.xz)));
 mat2 giro=mat2(.8,.6,-.6,.8);
 vec2 q=giro*p.xz;
 float macro=estrato(q/295.,pixel/295.)+.6*estrato(giro*q/73.,pixel/73.);
 float mata=estrato(q/6.,pixel/6.)+.55*estrato(giro*q/1.45,pixel/1.45);
 float fino=estrato(q*4.,pixel*4.)+.64*estrato(giro*q*24.,pixel*24.);
 float verde=smoothstep(-.012,.077,c.g-c.r)*smoothstep(-.01,.082,c.g-c.b);
 float roca=smoothstep(.04,.31,1.-normalize(n).y);
 float monte=smoothstep(60.,460.,p.y);
 float vega=verde*(1.-monte)*(1.-roca);
 float seco=smoothstep(.015,.16,c.r-c.b)*(1.-verde);
 float campo=max(verde,seco);
 if(verFoto<.5 && zona.a>.18 && pixel<5. && p.y<410.){
  // Orientaciones estables en cada banda agrícola, sin deformar las hileras al mover la cámara.
  float ang=p.x<0.?-.32:p.x<3500.?.48:-.58;
  vec2 eje=vec2(cos(ang),sin(ang));
  vec2 hilera=vec2(dot(p.xz,eje),dot(p.xz,vec2(-eje.y,eje.x)));
  float surco=cos(hilera.x*3.4+.55*mata)*(1.-smoothstep(.35,1.,pixel));
  float copa=1.-smoothstep(.22,.49,length(fract(hilera/5.6+.055*mata)-.5));
  float arbolado=(copa-.4)*(1.-smoothstep(.8,3.,pixel))*verde;
  c+=(surco*.046+arbolado*.125+mata*.09)*zona.a*(1.-monte)*(1.-roca);
 }
 c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.26);
 c=(c-.4)*1.09+.397;
 c+=vega*vec3(-.018,.034,-.025)+seco*vec3(.028,.009,-.018);
 c+=macro*(monte+campo)*vec3(.044,.036,.018);
 c*=1.+mata*(.085+.28*verde+.14*monte)+fino*(.13+.22*campo);
 if(roca>.01){
  float veta=estrato(vec2(q.x*.32,p.y*1.6+mata),pixel*1.6);
  c=mix(c,c*vec3(1.09,1.035,.97)+.18*veta,roca*.74);
 }
 if(d<95. && topo<.5){
 vec2 cell=floor(p.xz*60.);
 float grit=fract(52.982*fract(dot(cell,vec2(.06711,.005837))));
 c+=(grit-.5)*.135*(1.-smoothstep(.009,.035,pixel));
 }
 if(topo>.5){
 c=mix(vec3(.24,.48,.39),vec3(.82,.72,.48),smoothstep(0.,700.,p.y));
 c=mix(c,vec3(.96,.93,.87),smoothstep(600.,1600.,p.y));
 float a=abs(fract(p.y/50.+.5)-.5);
 c*=1.-.33*(1.-smoothstep(.005,.01+fwidth(p.y)/50.,a))*smoothstep(1.,8.,p.y);
 }
 c*=clamp(.79+.23*l+topo*.32*l,.42,1.04);
 float k=smoothstep(2800.,8500.,p.z);
 vec3 water=mix(vec3(.045,.31,.38),vec3(.025,.135,.23),k);
 water+=macro*vec3(.009,.036,.042);
 if(p.z>750.&&p.y<12.&&topo<.5)water=mediterraneo(water,pixel);
 vec3 tierra=c;
 if(p.y<.15 && p.z>750.){
 c=water;
 }
 if(p.z>2400.&&p.x>=-4800.&&p.x<12288.&&topo<.5){
  vec2 uvCosta=p.x<4096.?(p.xz-vec2(-4800.,2400.))/vec2(8896.,4448.):(p.xz-vec2(4096.,4000.))/vec2(8192.,4096.);
  if(uvCosta.y>=0.&&uvCosta.y<1.){
   float tipo=floor((p.x<4096.?texture2D(costaOeste,uvCosta).r:texture2D(costaEste,uvCosta).r)*255./16.+.5);
   if(tipo==15.)tipo=p.y<8.&&roca<.5?2.:0.;
   float grano=fract(52.982*fract(dot(floor(p.xz*12.),vec2(.06711,.005837))))-.5;
   vec3 base=c;
   vec2 pesos=vec2(tipo==1.?1.:0.,tipo==2.?1.:0.);
   if(tipo<=2.&&pixel<3.&&p.y<8.&&roca<.5){
    vec2 tam=vec2(4096.,2048.),uv=uvCosta*tam-.5;
    vec2 a=(floor(uv)+.5)/tam,b=1./tam,f=fract(uv);
    pesos=mix(mix(litoralPeso(a),litoralPeso(a+vec2(b.x,0)),f.x),
              mix(litoralPeso(a+vec2(0,b.y)),litoralPeso(a+b),f.x),f.y);
    pesos.x=smoothstep(.22,.78,pesos.x+.07*mata);
   }
   if(pesos.y>0.||tipo==8.){
    float duna=estrato(vec2(q.x/19.,q.y/3.+macro),pixel/3.);
    float rizo=sin(q.y*32.+mata*13.+fino*2.)*(1.-smoothstep(.025,.095,pixel));
    vec3 arena=tipo==8.?vec3(.867,.789,.641):vec3(.765,.688,.568);
    base=mix(arena,orto,.23*smoothstep(-.01,.09,orto.r-orto.b));
    base+=.14*duna+.065*mata+.14*fino+.023*rizo+.13*grano*(1.-smoothstep(.02,.09,pixel));
   }
   if(tipo>=3.&&tipo<=7.)base=mix(mix(vec3(.21,.35,.15),vec3(.49,.585,.27),(tipo-3.)*.25),orto,.39)+.15*mata+.11*fino;
   if(tipo==9.)base=vec3(.15,.385,.39);
   if(tipo==10.)base=vec3(.17,.72,.81);
   if(tipo==11.)base=vec3(.68,.65,.59)+grano*.055;
   if(tipo==12.||tipo==13.)base=vec3(.55,.53,.49);
   if(tipo==14.)base=vec3(.31,.325,.335)+grano*.045;
   if(tipo<=2.){
    if(pesos.y>0.)c=mix(tierra,base*clamp(.84+.19*l,.56,1.05),smoothstep(0.,.85,pesos.y+pesos.x));
    c=mix(c,water,pesos.x);
    if(pesos.x>.01&&pixel<1.6){
     // La costa mira al sur. Muestrear la arena tierra adentro evita espuma en los muelles.
     vec2 texel=vec2(1./4096.,1./2048.);
     float sand=litoralPeso(uvCosta-vec2(0.,texel.y*1.6)).y;
     float wash=.5+.5*sin(weather.w*1.36+mata*4.+p.x*.22);
     float foam=sand*pesos.x*(.18+.54*wash)*(.78+.36*fino);
     c=mix(c,vec3(.84,.92,.92),foam*(1.-smoothstep(.4,1.6,pixel)));
    }
   }else c=base*clamp(.84+.19*l,.56,1.05);
  }
 }
 if(sectorUrbano>.5&&topo<.5){
  vec4 suelo=texture2D(superficieUrbana,st);
  float grano=fract(52.982*fract(dot(floor(p.xz*32.),vec2(.06711,.005837))))-.5;
  float losa=sectorUrbano>1.5?0.:step(.51,suelo.r);
  vec2 junta=fract(p.xz*vec2(1.7,2.4));
  float borde=1.-smoothstep(.015,.05,min(junta.x,junta.y));
  float detalle=1.-smoothstep(65.,280.,d);
  float moteado=sin(p.x*1.41+p.z)*sin(p.z*2.35-p.x*.75);
  vec3 pavimento=suelo.rgb*(1.+detalle*(grano*.13-losa*borde*.14)+.025*moteado);
  if(sectorUrbano>1.5){
   float rural=estrato(p.xz*.34,pixel*.34)+.65*estrato(p.xz*1.35,pixel*1.35);
   float dry=estrato(p.xz*.077,pixel*.077);
   float villageWeight=1.-smoothstep(80.,275.,length((p.xz-vec2(8100.,-4140.))*vec2(.72,1.)));
   float hillside=1.-smoothstep(.68,1.,length((p.xz-vec2(7450.,-3920.))/vec2(450.,410.)));
   float terrace=estrato(p.xz*.052,pixel*.052)+.65*estrato(p.xz*.136,pixel*.136);
   vec3 earth=mix(vec3(.39,.34,.26),vec3(.68,.58,.44),clamp(.52+terrace,0.,1.));
   c=mix(c,earth*(.84+.18*l+.16*rural),hillside*.62);
   villageWeight=max(villageWeight,hillside);
   c=mix(c,vec3(.39,.355,.235)+.13*dry,.22*villageWeight);
   c*=1.+villageWeight*(.38*rural+.19*dry+.22*estrato(p.xz*8.,pixel*8.));
   float patches=estrato(p.xz*.54,pixel*.54)+.45*estrato(p.xz*3.,pixel*3.);
   float grit=estrato(p.xz*46.,pixel*46.)+.48*estrato(p.xz*118.,pixel*118.);
   pavimento=suelo.rgb*(.94+.14*patches+.19*grit+.08*estrato(p.xz*12.,pixel*12.));
  }
  c=mix(c,pavimento*clamp(.79+.23*l,.42,1.04),suelo.a);
 }
 vec3 tint=mix(vec3(.135,.192,.33),vec3(1.),daylight);
 tint*=vec3(1.,1.-.16*twilight,1.-.29*twilight);

 float cobertura=texture2D(cubiertaVega,p.xz/vec2(24000.,20000.)+.5).r;
 float lejos=smoothstep(850.,1400.,d);
 vec3 plastico=vec3(.905,.922,.895)*clamp(.894+.115*l,.76,1.);
 plastico=mix(plastico,vec3(.84,.87,.91),smoothstep(4000.,23000.,d)*.6);
 vec3 surface=mix(c,plastico,lejos*cobertura)*tint;
 surface*=1.-.19*cloudShadow(p);
 #if defined(LAGOS) && defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 surface*=1.-vec3(.39,.34,.28)*lagosShade(p)*smoothstep(0.,.18,sunlight.y);
 #endif
 gl_FragColor=vec4(marineHaze(surface,p-cameraPosition,horizonColor),1.);
}`
// Mallas anidadas. Los puntos nuevos parten de la superficie triangular anterior.
let calleInicial
inicioMotril.pending.push(inicioMotril.read('calleInicial',/./).then(datos=>{calleInicial=datos}))
const baseTiles=inicioMotril.read('terreno',/^(mdt|atlas|base7|huerta|lagos|poniente|estadio|three)-/)
const grids=new Map()
let terrenoBase
function guardarTerreno(){
 if(!terrenoBase){
  const datos=tiles.map(t=>{
   const a=t.levels[40].attributes
   return [a.position.array,a.parentY.array,a.normal.array]
  })
  inicioMotril.save('terreno',/^(mdt|atlas|base7|huerta|lagos|poniente|estadio|three)-/,datos)
 }
 terrenoBase=null
}
function mesh(x,z,step,parent){
 const n=1000/step,w=n+1,g=new T.BufferGeometry()
 if(!grids.has(n)){
 const plane=new T.PlaneGeometry(1,1,n,n)
 grids.set(n,[plane.index,plane.attributes.uv])
 }
 const [index,uv]=grids.get(n)
 g.setIndex(index);g.setAttribute('uv',uv)
 if(step===40&&terrenoBase){
  const row=terrenoBase[(z/1000+10)*24+x/1000+12]
  if(row?.[0]?.length===w*w*3&&row[1]?.length===w*w&&row[2]?.length===w*w*3){
   g.setAttribute('position',new T.BufferAttribute(row[0],3))
   g.setAttribute('parentY',new T.BufferAttribute(row[1],1))
   g.setAttribute('normal',new T.BufferAttribute(row[2],3))
   g.computeBoundingSphere()
   return g
  }
 }
 const pos=new Float32Array(w*w*3),prev=new Float32Array(w*w)
 const old=parent?.attributes.position.array,stride=n/2+1
 for(let j=0,k=0;j<=n;j++)for(let i=0;i<=n;i++,k++){
 const X=x+i*step,Z=z+j*step,idx=3*((j>>1)*stride+(i>>1))+1
 let y
 if(old&&!(i%2||j%2))y=old[idx]
 else if(old&&(!i||!j||i===n||j===n))y=(old[idx]+old[idx+3*(i%2?1:stride)])*.5
 else y=height(X,Z)
 pos[k*3]=X;pos[k*3+1]=y;pos[k*3+2]=Z
 prev[k]=!old?y:i%2&&j%2?(old[idx+3]+old[idx+3*stride])*.5:
 (old[idx]+old[idx+3*(i%2+j%2*stride)])*.5
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('parentY',new T.BufferAttribute(prev,1))
 g.computeVertexNormals();g.computeBoundingSphere()
 return g
}














for(let j=0;j<20;j++)for(let i=0;i<24;i++){
 const x=i*1000-12000,z=j*1000-10000,id='a'+(i>>2)+(j>>2)
 const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{weather,horizonColor:{value:scene.fog.color},verFoto,sueloZona:{value:sueloPorZona(id)},superficieUrbana:{value:null},sectorUrbano:{value:0},...litoral,cubiertaVega,...cycle,roadOpacity,topo,parkMask,cut,roadMask,blend:{value:1},quadrant:{value:new T.Vector2(i%4,3-j%4)},closePhoto:{value:texture(id)},photoMix:{value:0},photo:{value:texture(id)}}})
 if(x>=7000&&x<=9000&&z>=-5000&&z<=-3000){
  mat.defines.LAGOS=1
  mat.lights=true
  Object.assign(mat.uniforms,T.UniformsUtils.clone(T.UniformsLib.lights))
 }
 const item=new T.Mesh(undefined,mat)
 scene.add(item)
 tiles.push({i,j,x,z,id,item})
}
inicioMotril.pending.push(prepararSuelo())
const bands={20:7100,10:3200,5:1450}
let streaming=false
function detail(){
 const p=cam.position
 let candidate,priority=Infinity
 streaming=false
 for(const t of tiles){
 const {x,z,i,j,item,id}=t,u=item.material.uniforms
 if(!t.levels){
 if(x>=-2000&&x<3000&&z>=-1000&&z<3000){
 const central=x>=-1000&&x<2000&&z>=0&&z<2000
 u.superficieUrbana.value=pavimentoUrbano(x,z,central?2048:1024)
 u.sectorUrbano.value=1
 }
 if(x>=7000&&x<=9000&&z>=-5000&&z<=-3000){
  const streetsLagos=lagos.pavement(x,z)
  if(streetsLagos){
   u.superficieUrbana.value=streetsLagos
   u.sectorUrbano.value=2
  }
 }
 t.levels={40:mesh(x,z,40)};item.geometry=t.levels[40];t.step=40
 t.mid=new V(x+500,height(x+500,z+500),z+500)
 
 }
 const d=t.mid.distanceTo(p)
 u.photoMix.value=u.closePhoto.value!==u.photo.value&&u.closePhoto.value.image?1-T.MathUtils.smoothstep(d,1400,2700):0
 const want=d<1450?5:d<3200?10:d<7100?20:40
 let s=t.step
 if(s>want&&u.blend.value===1){
 if(t.levels[s/2]){s/=2;u.blend.value=0}
 else if(d<priority){candidate=t;priority=d}
 streaming=true
 }
 if(s<40){
 const fade=1-T.MathUtils.smoothstep(d,bands[s]*.73,bands[s])
 const a=u.blend.value
 u.blend.value=a+T.MathUtils.clamp(fade-a,-.18,.18)
 if(Math.abs(fade-u.blend.value)<.0001)u.blend.value=fade
 else streaming=true
 if(!u.blend.value&&s<want){s*=2;u.blend.value=1;streaming=true}
 }
 t.step=s;item.geometry=t.levels[s]
 for(const level of [5,10,20])if(level<s&&t.levels[level]&&d>bands[level]*1.35){
 t.levels[level].dispose();delete t.levels[level]
 }
 }
 if(candidate){
 const {levels,x,z,step}=candidate
 levels[step/2]=mesh(x,z,step/2,levels[step])
 }
}













const agro=crearAgro(T,scene,height)
const blocks=new Map(),groves=new Map()
function cells(grid,x,z,X,Z,obj){
 for(let i=Math.floor(x/20);i<=X/20;i++)for(let j=Math.floor(z/20);j<=Z/20;j++){
 const id=i*5000+j
 if(!grid.has(id))grid.set(id,[])
 grid.get(id).push(obj)
 }
}
for(const [,rings] of casas){
 let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity
 for(const [a,b] of rings[0]){x=Math.min(x,a);z=Math.min(z,b);X=Math.max(X,a);Z=Math.max(Z,b)}
 cells(blocks,x-.4,z-.4,X+.4,Z+.4,rings)
}
const estadio=crearEstadio(T,scene,height,casas)
const garvayo=crearGarvayo(T,scene,height,casas)
const agustinos=crearSanAgustin(T,scene,height,casas)
let aurora
const lagos=crearLagos(T,scene,height,roads)
function blocked(x,z,trees=true){
 if(estadio.blocked(x,z)||garvayo.blocked(x,z)||agustinos.blocked(x,z)||aurora?.blocked(x,z)||lagos.blocked(x,z))return true
 if(x>-165&&x<80&&z>1380&&z<1590&&ponienteSolids.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r))return true
 if(agro.choca(x,z)||huerta.choca(x,z))return true
 if(x>763&&x<770&&z>1455&&z<1466&&Math.abs((x-766.8)*.943+(z-1458)*.334)<1.12&&Math.abs((x-766.8)*.334-(z-1458)*.943+2.5)<4.82)return true
 if((x-748.64)**2+(z-1457.32)**2<48||exSolid(x,z)||solid7(x,z))return true
 const id=Math.floor(x/20)*5000+Math.floor(z/20)
 for(const rings of blocks.get(id)||[]){
 if(estadio.pass.has(rings)||huerta.sustituidos.has(rings))continue
 let inside=false
 for(const path of rings){
 let [a,b]=path[path.length-1]
 for(const [u,v] of path){
 if((b>z)!=(v>z)&&x<a+(z-b)*(u-a)/(v-b))inside=!inside
 const dx=u-a,dz=v-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
 if((x-a-t*dx)**2+(z-b-t*dz)**2<.12)return true
 a=u;b=v
 }
 }
 if(inside)return true
 }
 return trees&&(groves.get(id)||[]).some(([a,b])=>(x-a)**2+(z-b)**2<.27)
}
function spawn(p,limit=250){
 for(let radius=0;radius<=limit;radius+=.8){
 for(let i=0;i<Math.max(1,Math.ceil(radius*7));i++){
 const x=p.x+radius*Math.cos(i*6.283/Math.ceil(radius*7||1)),z=p.z+radius*Math.sin(i*6.283/Math.ceil(radius*7||1))
 if(!blocked(x,z)&&!obstacles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r)&&height(x,z)>0){p.set(x,height(x,z)+1.7,z);return true}
 }
 }
 return false
}
function move(p,dx,dz){
 const count=Math.ceil(Math.hypot(dx,dz)/.18)
 for(let i=0;i<count;i++){
 const x=p.x+dx/count,z=p.z+dz/count
 if(!obstacles.some(([a,b,r])=>Math.hypot(x-a,p.z-b)<r)&&!simulation.collision(x,p.z)&&!blocked(x,p.z)&&height(x,p.z)>0)p.x=x
 if(!obstacles.some(([a,b,r])=>Math.hypot(p.x-a,z-b)<r)&&!simulation.collision(p.x,z)&&!blocked(p.x,z)&&height(p.x,z)>0)p.z=z
 }
}
const woods=new T.Group()
scene.add(woods)
const detailMaterials=new WeakMap()
function soften(mat,near=120,far=220){
 if(detailMaterials.has(mat))return detailMaterials.get(mat)
 const variant=mat.clone()
 variant.customProgramCacheKey=()=> 'distance-'+near+'-'+far
 variant.onBeforeCompile=s=>{
 s.vertexShader='varying float lodRange;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 lodRange=length(mvPosition.xyz);`)
 s.fragmentShader='varying float lodRange;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
 float lodNoise=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))));
 if(lodNoise<smoothstep(${near}.0,${far}.0,lodRange))discard;`)
 }
 detailMaterials.set(mat,variant)
 return variant
}
const bark=new T.MeshLambertMaterial({color:0x634633}),leaf=new T.MeshLambertMaterial({})
const trunk=new T.CylinderGeometry(.075,.19,1,7),crown=new T.IcosahedronGeometry(1,1)
const dummy=new T.Object3D()
for(const tree of arboles){
 const [x,z]=tree
 if(!estadio.zona(x,z)&&!agustinos.zona(x,z)&&!park7(x,z)&&!huerta.zona(x,z)&&!blocked(x,z,false)&&height(x,z)>0)cells(groves,x-.55,z-.55,x+.55,z+.55,tree)
}
let forestCenter=new V(1e6,0,0)
function forest(p){
 woods.visible=p.y-height(p.x,p.z)<700
 if(!woods.visible||forestCenter.distanceTo(p)<65)return
 forestCenter.copy(p)
 for(const m of woods.children)m.dispose()
 woods.clear()
 const trees=new Set()
 for(let i=Math.floor((p.x-380)/20);i<=(p.x+380)/20;i++)
 for(let j=Math.floor((p.z-380)/20);j<=(p.z+380)/20;j++){
 const list=groves.get(i*5000+j)
 if(list)for(const tree of list)trees.add(tree)
 }
 const nearby=Array.from(trees).filter(([x,z])=>!(x>-38&&x<10&&z>1445&&z<1490)&&(x-p.x)**2+(z-p.z)**2<380**2&&!(walking&&mappedTree(x,z)&&Math.hypot(x-p.x,z-p.z)<69))
 if(!nearby.length)return
 const stems=new T.InstancedMesh(trunk,soften(bark,450,690),nearby.length),tops=new T.InstancedMesh(crown,soften(leaf,450,690),nearby.length*4)
 nearby.forEach(([x,z,h],i)=>{
 const y=height(x,z),radius=h*.245,s=Math.sin(x*11+z)*.5+.5
 dummy.position.set(x,y+h*.32-.25,z);dummy.scale.set(1,h*.64+.5,1);dummy.updateMatrix();stems.setMatrixAt(i,dummy.matrix)
 for(let j=0;j<4;j++){
 const a=j*2.094+s*5,k=j?radius*.56:0
 dummy.position.set(x+k*Math.cos(a),y+h*(j?.65:.79),z+k*Math.sin(a))
 dummy.scale.set(radius*.79,h*.21,radius*.76);dummy.updateMatrix()
 tops.setMatrixAt(i*4+j,dummy.matrix);tops.setColorAt(i*4+j,new T.Color().setHSL(.21+s*.07,.32+s*.15,.22+.09*s+(j?0:.06)))
 }
 })
 stems.castShadow=tops.castShadow=true;woods.add(stems,tops)
}

const city=new T.Group()
city.visible=true;scene.add(city)
const hemi=new T.HemisphereLight(0xfffaf0,0x8997a8,1.6);scene.add(hemi)
const sun=new T.DirectionalLight(0xfff1de,.64);sun.position.set(-5,9,4);scene.add(sun)
const townPhoto=procedural.ayuntamiento()
// Shared by the solid, street trim and window shader.
const perfiles=casas.map(([floors,rings],id)=>{
 const [x,z]=rings[0][0]
 const base=height(x,z)
 const muestra=typeof cubiertasIGN==='undefined'?null:cubiertasIGN[id]
 const estimada=Math.abs(levels[id])||3*floors
 const medida=muestra?muestra[0]-base:0
 const fiable=medida>=2.45*floors&&medida<=4.2*floors+1&&Math.abs(medida-estimada)<Math.max(3,estimada*.27)
 const protegida=x>570&&x<850&&z>1370&&z<1700||id===23981
 const ajustar=fiable&&levels[id]<=0&&!protegida
 const high=ajustar?medida:estimada
 let hash=0
 for(const char of parcelas[id]||String(id))hash=(Math.imul(hash,31)+char.charCodeAt(0))>>>0
 const patron=hash%4096
 const seed=patron/4096
 const detalle=window.detalleFachadas?.[parcelas[id]]
 const perfil=window.fotosLocales?.[parcelas[id]]
 const foto=perfil?.length?perfil:detalle?.wall
 let paso=0
 if(foto?.[3]){
  const lados=rings[0].map(([a,b],i)=>{
   const [u,v]=rings[0][(i+1)%rings[0].length]
   return Math.hypot(u-a,v-b)
  })
  paso=Math.max(...lados)*.625/foto[3]
 }
 const spacing=paso>=2.4&&paso<=4.6?paso:2.75+1.12*seed
 const color=muestra?muestra[1]:31
 return {high,roof:base+high,seed,spacing,foto,detalle,code:patron+4096*(floors+64*color),fiable:ajustar}
})
// Cubiertas compartidas en los cuerpos escalonados de Nueva y Cuevas.
for(const [ref,metros,grupo] of [[27834,13.4,[27833,27834,27835,27837,27838]],[29224,17.7,[29217,29218,29221,29222,29224]],[29151,26.8,[29151,29144,29150]],[29136,10.6,[29136]],[29319,15.2,[29319,29320,29323]]]){
 const techo=height(...casas[ref][1][0][0])+metros
 for(const i of grupo){
  const perfil=perfiles[i]
  perfil.high+=techo-perfil.roof
  perfil.roof=techo
 }
}
aurora=crearAurora(T,scene,height,casas,perfiles)
// Mismo producto vectorial y redondeo a Float32 que BufferGeometry.computeVertexNormals.
function normalesPlanas(arrays){
 const out=new Float32Array(arrays.reduce((sum,p)=>sum+p.length,0))
 let k=0
 for(const p of arrays)for(let i=0;i<p.length;i+=9){
  const x=p[i+6]-p[i+3],y=p[i+7]-p[i+4],z=p[i+8]-p[i+5]
  const u=p[i]-p[i+3],v=p[i+1]-p[i+4],w=p[i+2]-p[i+5]
  const a=Math.fround(y*w-z*v),b=Math.fround(z*u-x*w),c=Math.fround(x*v-y*u)
  const inv=1/(Math.sqrt(a*a+b*b+c*c)||1)
  for(let n=0;n<3;n++){out[k++]=a*inv;out[k++]=b*inv;out[k++]=c*inv}
 }
 return out
}
function buildings(){
 let lot=[]
 function enviar(){
  if(!lot.length)return
  const group=lot,arrays=group.map(g=>g.attributes.position.array)
  lot=[]
  inicioMotril.pending.push(inicioMotril.run(normalesPlanas,[arrays]).then(data=>{
   data||=normalesPlanas(arrays)
   let k=0
   for(const g of group){
    const len=g.attributes.position.array.length
    g.setAttribute('normal',new T.BufferAttribute(data.subarray(k,k+len),3))
    k+=len
   }
  }))
 }
 const groups=new Map(),materials={}
 for(const [index,[floors,rings]] of casas.entries()){
 if(index>=25247&&index<=25266)continue
 if(estadio.ids.has(index)||garvayo.ids.has(index)||agustinos.ids.has(index)||ponienteIds.has(index)||huerta.ids.has(index)||index===23836||index===23837)continue
 if(index>=25531&&index<=25533)continue
 const [x,z]=rings[0][0],key=Math.floor(x/500)+','+Math.floor(z/500)
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push(index)
 }
 // Construir directamente la malla plana de cada bloque, sin duplicar la ciudad en memoria.
 for(const [key,indices] of groups){
 let count=0
 const roofs=indices.map(index=>{
  const paths=casas[index][1].map(r=>r.map(([x,z])=>new T.Vector2(x,z)))
  const faces=typeof carasMotril==='undefined'?T.ShapeUtils.triangulateShape(paths[0],paths.slice(1)).flat():carasMotril[index]
  count+=faces.length
  for(const path of paths)count+=path.length*6
  return {paths,faces,index}
 })
 const p=new Float32Array(count*3),c=new Float32Array(count*3),frente=new Float32Array(count*4)
 let k=0
 for(const {index,paths,faces} of roofs){
  const {high,roof,code,foto,spacing}=perfiles[index],floorHeight=high/casas[index][0]
  const rgb=foto?.length?foto:[0,0,0],vertices=paths.length===1?paths[0]:paths.flat()
  const first=k
  function vertex(v,y){
   const j=k++*3
   p[j]=v.x;p[j+1]=y;p[j+2]=v.y
  }
  for(const path of paths){
   for(const v of path)v.bottom=height(v.x,v.y)-1
   for(let m=0;m<path.length;m++){
    const a=path[m],b=path[(m+1)%path.length]
    vertex(a,roof);vertex(b,roof);vertex(a,a.bottom)
    vertex(b,roof);vertex(b,b.bottom);vertex(a,a.bottom)
   }
  }
  for(let i=0;i<faces.length;i+=3){
   vertex(vertices[faces[i]],roof);vertex(vertices[faces[i+2]],roof);vertex(vertices[faces[i+1]],roof)
  }
  for(let m=first;m<k;m++){
   const j=m*3,t=m*4
   c[j]=roof;c[j+1]=floorHeight;c[j+2]=code
   frente[t]=rgb[0];frente[t+1]=rgb[1];frente[t+2]=rgb[2];frente[t+3]=spacing
  }
 }
 const [x,z]=key.split(',').map(a=>Number(a)*500)
 const hd=x>=-2000&&x<3000&&z>=-1000&&z<4000
 const size=hd?1000:4000
 const i=Math.floor((x+(hd?2000:12000))/size),j=Math.floor((z+(hd?1000:10000))/size)
 const id=(hd?'u':'a')+i+j
 const ox=i*size-(hd?2000:12000),oz=j*size-(hd?1000:10000)
 if(!materials[id])materials[id]=facadeMaterial(id,ox,oz,size)
 const mat=materials[id]
 const flat=new T.BufferGeometry()
 flat.setAttribute('position',new T.BufferAttribute(p,3));flat.setAttribute('color',new T.BufferAttribute(c,3))
 flat.setAttribute('frente',new T.BufferAttribute(frente,4))
 lot.push(flat);if(lot.length===96)enviar()
 const block=new T.Mesh(flat,mat);block.receiveShadow=block.castShadow=true;flat.computeBoundingSphere();city.add(block)
 }
 enviar()
}
let dirty=true,walking=false,yaw=0,pitch=0,drag=null,last=0,changed=true
const keys=new Set(),target=ctrl.target
ctrl.addEventListener('change',()=>dirty=true)
function view(x,z,d){
 target.set(x,height(x,z),z);cam.position.copy(target).add(new V(0,d*.63,d*.78));ctrl.update();dirty=changed=true
}
function foot(on){
 resetTravel()
 if(!on)simulation.stop()
 cam.fov=52;walking=on;ctrl.enabled=!on;keys.clear()
 if(on){yaw=ctrl.getAzimuthalAngle();pitch=0;cam.position.copy(target)
 rebuild(target);if(!spawn(cam.position)){foot(false);$('msg').textContent='Selecciona un punto en tierra';setTimeout(()=>$('msg').textContent='',2500);return}
 cam.fov=65
 }
 setTravelUI()
 dirty=changed=true
}
const streets=new T.Group(),pick=$('pick'),names=new Map()
scene.add(streets)
for(const [,w,name,line] of roads){
 if(name&&line.length>1&&(!names.has(name)||names.get(name).length<line.length))names.set(name,line)
}
for(const name of [...names.keys()].sort((a,b)=>a.localeCompare(b,'es')))$('names').append(new Option(name,name))
let choosing=false
function choose(on){
 choosing=on;$('walk').textContent=on?'Cancelar':'A pie'
 $('msg').textContent=on?'Pulsa en el terreno para aparecer · Esc para cancelar':''
}
function enter(x,z,a){
 pick.close();choose(false)
 target.set(x,height(x,z),z);foot(true)
 if(walking){yaw=a;simulation.audioStart()}
}
for(const f of agro.farms){
 const zone=f.x<0?'Oeste':f.x<4000?'Centro':'Este'
 $('agroList').add(new Option((f.id<=136?'A':f.id<3000?'B':'C')+' · '+f.id+' · '+zone+' · '+Math.round(f.w)+' × '+Math.round(f.d)+' m',f.id))
}
function selectedFarm(){return agro.farms[$('agroList').selectedIndex]}
$('agroAir').onclick=()=>{
 const f=selectedFarm()
 pick.close();choose(false);foot(false)
 target.set(f.x,height(f.x,f.z),f.z)
 cam.position.copy(target).add(new V(-f.s*f.w*.86,f.w*.87,f.c*f.w*.86))
 ctrl.update();dirty=true
}
$('agroWalk').onclick=()=>{
 const f=selectedFarm()
 for(const sign of [1,-1])for(let i=0;i<16;i++){
  const u=(i%2?1:-1)*Math.floor(i/2)*f.w/16,v=sign*(f.d/2+7)
  const x=f.x+f.c*u-f.s*v,z=f.z+f.s*u+f.c*v
  if(blocked(x,z)||height(x,z)<=0)continue
  enter(x,z,Math.atan2(x-f.x,z-f.z));pitch=.12;return
 }
 enter(f.x-f.s*(f.d/2+5),f.z+f.c*(f.d/2+5),Math.atan2(-f.s,f.c));pitch=.12
}
$('plaza').onclick=()=>{enter(502,1272,-1.38);pitch=.155}
$('start').onclick=()=>{
 const line=names.get($('street').value)
 if(!line){$('street').setCustomValidity('Elige una calle de la lista');$('street').reportValidity();return}
 const i=Math.floor(line.length/2),[x,z]=line[i-1],[u,v]=line[i]
 enter((x+u)/2,(z+v)/2,Math.atan2(x-u,z-v))
}
$('street').oninput=e=>e.target.setCustomValidity('')
$('map').onclick=()=>{pick.close();choose(true)}
$('cancel').onclick=()=>pick.close()
let initial
r.domElement.addEventListener('pointerdown',e=>initial=[e.clientX,e.clientY])
r.domElement.addEventListener('click',e=>{
 if(!choosing||!initial||Math.hypot(initial[0]-e.clientX,initial[1]-e.clientY)>5)return
 const ray=new T.Raycaster()
 ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},cam)
 const hit=ray.intersectObjects(tiles.map(t=>t.item))[0]
 if(!hit||hit.point.y<=0){$('msg').textContent='Selecciona tierra firme';return}
 enter(hit.point.x,hit.point.z,ctrl.getAzimuthalAngle())
})
r.shadowMap.enabled=true;r.shadowMap.autoUpdate=false;r.shadowMap.type=T.PCFShadowMap
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:300})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.045;sun.shadow.bias=-.00015
scene.add(sun.target)
$('hour').oninput=()=>dirty=true
// Índices de 80 m. Los segmentos largos pertenecen a todos los sectores que atraviesan.
function grid80(){
 const map=new Map(),cell=x=>Math.floor(x/80)
 function add(o,x,z,u=x,v=z){
 for(let i=cell(Math.min(x,u));i<=cell(Math.max(x,u));i++)
 for(let j=cell(Math.min(z,v));j<=cell(Math.max(z,v));j++){
 const k=i*5000+j
 if(!map.has(k))map.set(k,[])
 map.get(k).push(o)
 }
 }
 function query(x,z,r){
 const found=new Set()
 for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(z-r);j<=cell(z+r);j++){
 const list=map.get(i*5000+j)
 if(list)for(const obj of list)found.add(obj)
 }
 return Array.from(found)
 }
 return {add,query}
}
const roadIndex=grid80(),poi=grid80(),urbanTrees=new Map()
for(const road of roads){
 const path=road[3]
 for(let j=1;j<path.length;j++)roadIndex.add(road,...path[j-1],...path[j])
}
for(const item of lugares){
 const [x,z,k]=item
 if(estadio.zona(x,z)||park7(x,z)||k==="tree"&&x>360&&x<495&&Math.abs(z-1454-(x-434)*.46)<16)continue
 poi.add(item,x,z)
 if(k==='tree')cells(urbanTrees,x-3,z-3,x+3,z+3,item)
}
function mappedTree(x,z){
 return urbanTrees.get(Math.floor(x/20)*5000+Math.floor(z/20))?.some(([u,v])=>(x-u)**2+(z-v)**2<9)
}
function localPOI(p,r){
 return poi.query(p.x,p.z,r).filter(([x,z])=>Math.abs(p.x-x)<r&&Math.abs(p.z-z)<r)
}

r.outputEncoding=T.sRGBEncoding; r.toneMapping=T.ACESFilmicToneMapping; r.toneMappingExposure=.72
const pbr={}
function reflectSky(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec3 paneNormal=normalize(normal*mat3(viewMatrix));
   totalEmissiveRadiance+=windowLight(cameraPosition+airRay,paneNormal)*1.6;
  `)
 }
for(const key of ["asphalt_02","pavement_01","concrete_pavement_02","grey_plaster"])for(const suffix of ["Diffuse","nor_gl","Rough"])pbr[key+"_"+suffix]={value:procedural.material(key,suffix)}
function surfaceShader(s,sets,variables,code){
 const uniforms={}
 for(const [key,name] of Object.entries(sets)){
 for(const [suffix,channel] of [['C','Diffuse'],['N','nor_gl'],['R','Rough']])uniforms[key+suffix]=pbr[name+'_'+channel]
 }
 Object.assign(s.uniforms,uniforms)
 const fields=Object.keys(uniforms).map(k=>'uniform sampler2D '+k+';').join('\n')
 s.vertexShader='varying vec3 worldP,worldN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldP=position;worldN=normal;')
 s.fragmentShader='varying vec3 worldP,worldN;\n'+fields+'\n'+variables+'\n'+s.fragmentShader
 .replace('#include <color_fragment>',code+`
 // Grano en coordenadas métricas, filtrado antes de llegar al límite de píxel.
 vec2 grainUV=vec2(dot(worldP,surfaceU),dot(worldP,surfaceV));
 float footprint=max(length(dFdx(grainUV)),length(dFdy(grainUV)));
 float grainWeight=smoothstep(.35,.68,surfaceR)*(1.-smoothstep(.012,.065,footprint));
 if(grainWeight>.001){
  vec2 grain=vec2(skyNoise(grainUV*23.),skyNoise(grainUV*37.+17.))-.5;
  float wear=skyNoise(grainUV*.68)-.5;
  surfaceB+=grain*.27*grainWeight;
  surfaceR+=grainWeight*(wear*.18+grain.x*.09);
  diffuseColor.rgb*=1.+grainWeight*(wear*.12+grain.y*.075);
 }
 `)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(surfaceR,.23,1.);')
 .replace('#include <normal_fragment_maps>',`
 vec3 axis=normalize(mat3(viewMatrix)*surfaceU);
 vec3 upAxis=normalize(mat3(viewMatrix)*surfaceV);
 normal=normalize(normal+surfaceB.x*axis+surfaceB.y*upAxis);
 `)
}
const groundMat=new T.MeshStandardMaterial({vertexColors:true,transparent:true})
groundMat.onBeforeCompile=s=>{Object.assign(s.uniforms,{roadMask,cut});surfaceShader(s,{road:'asphalt_02',stone:'pavement_01',tile:'concrete_pavement_02'},'uniform sampler2D roadMask;uniform vec2 cut;',`
 vec2 p=worldP.xz;
 vec2 plaza=p-vec2(510.,1270.);
 vec2 grid=mat2(.986,.164,-.164,.986)*plaza;
 float paved=smoothstep(.32,.54,vColor.r);
 float curb=smoothstep(.64,.73,vColor.r);
 float plazaZone=1.-smoothstep(14.,16.,max(abs(grid.x),abs(grid.y)*.45));
 vec2 a=p/5.,b=grid/4.,c=grid/5.;
 vec3 albedo=mix(texture2D(roadC,a).rgb*.8,mix(texture2D(tileC,b).rgb,texture2D(stoneC,c).rgb,plazaZone),paved);
 float surfaceR=mix(texture2D(roadR,a).r,mix(texture2D(tileR,b).r,texture2D(stoneR,c).r,plazaZone),paved);
 vec2 surfaceB=(mix(texture2D(roadN,a).rg,mix(texture2D(tileN,b).rg,texture2D(stoneN,c).rg,plazaZone),paved)-.5)*1.25;
 vec3 surfaceU=vec3(1.,0.,0.),surfaceV=vec3(0.,0.,1.);
 float border=1.-smoothstep(.085,.11,abs(abs(grid.x)-8.));
 albedo*=1.-.33*border*plazaZone*paved;
 albedo=mix(albedo,albedo*.68+vec3(.21),curb);
 vec2 av=mat2(.88686,-.46205,.46205,.88686)*(p-vec2(714.38,1494.47));
 float u=av.x,v=av.y;
 if(u> -42.&&u<12.&&v> -26.&&v<146.){
 float edgeAA=clamp(fwidth(u)+fwidth(v),.002,.08);
 if(u< -4.&&paved>.5){
 vec2 cell=vec2(1.,1.73205);
 vec2 m=av/.53;
 vec2 h1=mod(m,cell)-.5*cell,h2=mod(m-.5*cell,cell)-.5*cell;
 vec2 q=dot(h1,h1)<dot(h2,h2)?h1:h2;
 float shade=fract(sin(dot(floor((m-q)*5.),vec2(41.55,3.8)))*4375.);
 vec2 r=abs(q);
 float seam=smoothstep(.486-edgeAA,.5,max(r.x,dot(r,vec2(.5,.866))));
 albedo=(.54+.34*albedo)*vec3(1.,.959,.887)*(.9+.16*shade-.16*seam);
 if(u< -17.&&v>7.&&mod(v,6.)<.17)albedo*=.62;
 }
 float bike=u-5.;
 float along=v;
 if(v< -9.&&u<0.){
 vec2 bend=av-vec2(-13.,-9.);
 bike=length(bend)-6.3;along=atan(bend.y,bend.x)*6.3;
 if(u< -13.)bike=abs(v+15.3);
 }else if(u<0.)bike=u+6.6;
 if(abs(bike)<1.17&&(u>0.||v<.3)&&v<137.){
 albedo=vec3(.53,.265,.227)*(.78+texture2D(roadC,p/3.).rgb*.63);
 if(abs(bike)>1.09||abs(bike)<.054&&mod(along,2.)<.93)albedo=vec3(.84,.80,.69);
 }
 if(u>6.25&&paved>.5){
 vec2 joint=abs(fract(av*vec2(3.2,5.))-.5);
 albedo=vec3(.76,.60,.48)*(.78+albedo*.54)*(1.-.28*smoothstep(.46-edgeAA,.5,max(joint.x,joint.y)));
 }
 if(abs(v)<1.95&&abs(u)<3.65&&mod(u+.21,.88)<.46||abs(u)<.063&&v>4.&&mod(v,4.)<2.5||abs(abs(u)-3.28)<.06&&v>2.||abs(v+20.)<2.&&abs(u+19.)<4.&&mod(u,.9)<.45)albedo=vec3(.86,.83,.75)*(.81+.47*albedo);
 if(abs(v)<1.9&&abs(abs(u)-4.18)<.43){
 float dots=1.-smoothstep(.15,.26,length(fract(av*15.)-.5));
 albedo=vec3(.65,.39,.33)*(.88+.21*dots);
 }
 }

 if(abs(length(p-vec2(748.64,1457.32))-7.38)<.09)albedo=vec3(.85,.82,.72);
 if(p.x>600.&&p.x<818.&&p.y>1360.&&p.y<1500.){
 
 if(paved>.5&&p.x>762.&&p.x<791.&&p.y>1442.&&p.y<1477.){
 vec2 brick=mat2(.946,.325,-.325,.946)*p;
 vec2 st=brick*vec2(4.,8.);
 st.x+=mod(floor(st.y),2.)*.5;
 vec2 f=abs(fract(st)-.5);
 float joint=smoothstep(.43,.5,max(f.x,f.y));
 float band=step(2.83,mod(brick.y,3.));
 albedo=mix(vec3(.63,.346,.254),vec3(.49,.48,.45),max(joint*.74,band))*(.76+.47*albedo);
 }
 if(paved>.5&&p.x>758.&&p.y>1478.){
 vec2 f=abs(fract(p*vec2(2.,3.))-.5);
 albedo=mix(vec3(.82,.74,.62),vec3(.71,.49,.42),step(1.7,mod(p.x-p.y*.27,3.6)))*(.74+.44*albedo)*(1.-.24*smoothstep(.456,.5,max(f.x,f.y)));
 }
 if(paved<.5){
 vec2 t9=mat2(.334,.943,-.943,.334)*(p-vec2(766.8,1458.));
 if(abs(t9.x)<7.6&&(abs(abs(t9.y)-1.22)<.055||abs(t9.y)<1.22&&abs(mod(t9.x+2.55,5.)-2.5)<.065))albedo=vec3(.95,.71,.22);
 vec2 tr=mat2(.73,.683,-.683,.73)*(p-vec2(772.,1433.));
 vec2 sal=mat2(.99,.14,-.14,.99)*(p-vec2(690.,1461.));
 if(abs(tr.x)<1.83&&abs(tr.y)<5.4&&mod(tr.y,.92)<.49||
 abs(sal.x)<1.81&&abs(sal.y)<6.8&&mod(sal.y,.95)<.48||
 abs(p.y-1418.4)<1.75&&abs(p.x-749.1)<3.7&&mod(p.x,.92)<.49||
 abs(p.y-1388.)<1.6&&abs(p.x-748.)<3.6&&mod(p.x,.94)<.48||
 abs(p.x-749.4)<.05&&p.y<1414.&&p.y>1391.&&mod(p.y,4.)<2.)albedo=vec3(.85,.82,.73)*(.82+.55*albedo);
 }
 }
 ${huerta.pavimento}
 float occlusion=1.-.24*smoothstep(.15,.55,length(worldN.xz));
 float ao=texture2D(roadMask,(p-cut)/160.).g;
 diffuseColor.rgb=pow(albedo,vec3(2.2))*occlusion*(1.-.72*ao);
`)}
function facadeMaterial(id,ox,oz,size){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true})
 const aerial=texture(id)
 mat.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{...cycle,town:{value:townPhoto},aerial:{value:aerial},tileInfo:{value:new V(ox,oz,size)}})
 s.vertexShader='attribute vec4 frente; varying vec4 perfilFoto;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nperfilFoto=frente;')
 surfaceShader(s,{stucco:'grey_plaster'},'varying vec4 perfilFoto;uniform float night;uniform sampler2D town,aerial;uniform vec3 tileInfo;',`
 float lit=0.;vec3 fac=vColor,v=worldP;
 vec3 n=normalize(worldN)*(gl_FrontFacing?1.:-1.);
 vec3 surfaceU=abs(n.y)>.9?vec3(1.,0.,0.):normalize(vec3(-n.z,0.,n.x)),surfaceV=vec3(0.,1.,0.);
 vec2 surfaceB=vec2(0.);
 float surfaceR=.85;
 vec2 geo=(v.xz-tileInfo.xy)/tileInfo.z;
 vec3 paint=mix(vec3(.64,.39,.27),vec3(.87,.8,.69),fract(fac.z*.037));
 if(abs(n.y)<.9){
 float seed=mod(fac.z,4096.)/4096.;
 float floors=mod(floor(fac.z/4096.),64.);
 float u=dot(v,surfaceU)/perfilFoto.w+seed;
 float t=min(floors-.002,(fac.x-v.y)/max(2.4,fac.y));
 vec2 st=vec2(u,v.y/3.);
 vec2 q=abs(fract(vec2(u,t))-.5);
 float family=fract(seed*37.31);
 vec3 plaster=mix(vec3(.97,.95,.9),vec3(.82,.63,.46),seed*seed);
 if(family<.18)plaster=mix(vec3(.87,.86,.81),vec3(.67,.72,.72),seed);
 if(family>.83)plaster=mix(vec3(.93,.79,.64),vec3(.72,.39,.29),seed);
 if(family>.91&&distance(cameraPosition,v)<90.){
  vec2 brick=vec2(u*12.,v.y*13.);
  brick.x+=.5*mod(floor(brick.y),2.);
  plaster=mix(plaster,vec3(.83,.78,.70),.42*step(.91,max(fract(brick.x),fract(brick.y))));
 }
 if(perfilFoto.r>0.)plaster=mix(plaster,perfilFoto.rgb/255.,.85);
 q.x*=.86+.36*fract(seed*19.);
 q.y*=.91+.2*family;
 paint=plaster;
 float dist=distance(cameraPosition,v);
 if(dist>=300.&&dist<1550.){
  float pane=(1.-smoothstep(.17,.26,q.x))*(1.-smoothstep(.24,.35,q.y));
  paint=mix(paint,vec3(.30,.39,.43),pane*(1.-smoothstep(600.,1550.,dist))*.76);
 }
 if(dist<300.){
 vec3 grain=texture2D(stuccoC,st).rgb;
 paint*=clamp(.65+.68*grain,.62,1.19);
 surfaceB=(texture2D(stuccoN,st).rg-.5)*.8;
 surfaceR=max(.42,texture2D(stuccoR,st).r);
 paint*=1.-.22*smoothstep(.46,.49,q.y);
 bool bottom=t>floors-1.&&floors>1.;
 bool shop=bottom&&seed>.64;
 bool door=bottom&&mod(floor(u),3.)==0.;
 if((shop||door)&&q.x<(shop?.46:.235)&&fract(t)>.19){
 float edge=shop?.43:.205;
 float pane=fract(u*4.);
 paint=vec3(.18,.20,.205);
 if(q.x<edge&&fract(t)>.235&&pane>.035){
 lit=shop?.38+.15*sin(u*6.):.09;vec3 ray=reflect(normalize(v-cameraPosition),n);
 float gradient=clamp(.27+ray.y*.6+.15*sin(u*8.+ray.x*5.),0.,1.);
 paint=mix(vec3(.055,.078,.09),vec3(.53,.65,.71),gradient);
 surfaceB=vec2(0.);surfaceR=.27;
 if(door&&q.x<.014&&fract(t)>.54&&fract(t)<.71){paint=vec3(.78,.68,.44);surfaceR=.54;}
 }
 }else if(!shop&&!door&&q.x<.245&&q.y<.34){
 paint=vec3(.84,.80,.71);
 if(q.x<.213&&q.y<.30){
 surfaceB=vec2(0.);surfaceR=.25;
 vec3 refl=reflect(normalize(v-cameraPosition),n);
 float shade=fract(sin(floor(u)*4.+floor(t)*14.+seed)*256.);
 paint=mix(vec3(.08,.11,.13),vec3(.47,.65,.79),smoothstep(-.4,.65,refl.y)*.7+shade*.23);
 if(shade>.58&&fract(t)>.23+shade*.29&&q.x>.01&&q.y>.01&&q.x<.197)lit=(.16+.44*shade)*(.87+.13*cos(u*18.))*(1.-.4*q.y);
 if(q.x<.009||q.y<.008||q.x>.201){paint=vec3(.23,.22,.21);surfaceR=.67;}
 if(fract(t)<.23+shade*.29){paint=vec3(.72,.69,.62)*(.87+.13*sin(t*240.));surfaceR=.65;}
 }
 }
 }
 vec2 rel=v.xz-vec2(521.03,1258.16);
 float along=dot(rel,vec2(.164,.986));
 if(abs(dot(rel,vec2(.986,-.164)))<.24&&along>-.05&&along<18.22){
 float h=clamp(1.-(fac.x-v.y)/(3.*fac.y),0.,1.);
 lit=0.;paint=texture2D(town,vec2(.185+along/18.15*.696,h*.947)).rgb;
 float beam=abs(fract(along/4.55)-.5);
 float pool=exp(-beam*beam/(.013+h*h*.17))*(1.-.58*h);
 totalEmissiveRadiance+=night*vec3(1.,.64,.34)*pow(paint,vec3(2.2))*(.12+pool*.85);
 surfaceB*=.2;surfaceR=.8;
 }
 }
 if(abs(n.y)>.9){
  float tone=floor(fac.z/262144.);
  vec3 roof=paint;
  if(tone==5.||tone==6.)roof=vec3(.69,.38,.27);
  else if(tone==0.||tone==10.||tone==18.)roof=vec3(.86,.83,.76);
  else if(tone<31.)roof=mix(paint,vec3(.61,.58,.54),.45);
  float joint=step(.96,fract((v.x+v.z*.15)*3.));
  paint=mix(roof,paint,.32)*(1.-.09*joint);
 }
 diffuseColor.rgb=pow(paint,vec3(2.2))*.83;
 if(surfaceR<=.27&&abs(n.y)<.9){
  diffuseColor.rgb*=.55;
  totalEmissiveRadiance+=windowLight(v,n);
 }
 totalEmissiveRadiance+=night*vec3(1.,.51,.19)*lit;
 `)
 }
 return mat
}
// Local civil time, including the two daylight-saving transitions.
const madrid=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const localStamp=t=>madrid.format(t),rad=Math.PI/180
function midnight(day){
 const utc=Date.parse(day+'T00:00:00Z')
 const [hh,mm]=localStamp(utc).slice(-5).split(':').map(Number)
 return utc-(60*hh+mm)*60000
}
function solar(t){
 // Solar longitude, right ascension and local sidereal angle relative to J2000.
 const days=t/86400000-10957.5,lat=36.74522*rad
 const M=(357.5291+.98560028*days)*rad
 const lon=(280.46646+.98564736*days+1.9148*Math.sin(M)+.02*Math.sin(2*M)+.0003*Math.sin(3*M))*rad
 const eps=(23.43929-.00000036*days)*rad
 const dec=Math.asin(Math.sin(eps)*Math.sin(lon))
 const ha=(280.46061837+360.98564736629*days-3.52063)*rad-Math.atan2(Math.cos(eps)*Math.sin(lon),Math.cos(lon))
 const east=-Math.cos(dec)*Math.sin(ha),north=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(ha)
 const up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(ha)
 // Meridian convergence in UTM zone 30.
 const gamma=Math.atan(Math.tan(-.52063*rad)*Math.sin(lat))
 return new V(east*Math.cos(gamma)-north*Math.sin(gamma),up,-north*Math.cos(gamma)-east*Math.sin(gamma))
}
let dayStart,events,solarTime
const slider=$('hour')
function setDay(day,minutes){
 dayStart=midnight(day)
 const next=new Date(Date.parse(day+'T00:00Z')+86400000).toISOString().slice(0,10)
 slider.max=(midnight(next)-dayStart)/60000-1
 const alt=m=>solar(dayStart+m*60000).y
 let noon=0,rise=0,set=0
 for(let m=1,prev=alt(0);m<=+slider.max;m++){
 const v=alt(m)
 if(v>alt(noon))noon=m
 if(prev<-.01454&&v>=-.01454)rise=m
 if(prev>=-.01454&&v<-.01454)set=m
 prev=v
 }
 events={rise,set,noon,night:Math.min(set+110,+slider.max)}
 const stamp=m=>localStamp(dayStart+m*60000).slice(-5)
 $('sunrise').textContent='↑ '+stamp(rise);$('sunset').textContent='↓ '+stamp(set)
 const a=100*rise/slider.max,b=100*set/slider.max
 slider.style.background='linear-gradient(90deg,#263463,#5561a4 '+(a-4)+'%,#ffb170 '+a+'%,#93dbea '+(a+7)+'%,#87cfe8 '+(b-7)+'%,#ff955b '+b+'%,#545594 '+(b+4)+'%,#1d2849)'
 slider.value=minutes??noon
 solarTime=null;dirty=true
}
$('date').value=localStamp(Date.now()).slice(0,10)
$('date').onchange=()=>{if(!$('date').value||!$('date').validity.valid)return
 const old=localStamp(dayStart+60000*Number(slider.value)).slice(-5)
 const next=midnight($('date').value)
 let minute=0
 while(minute<1499&&localStamp(next+minute*60000).slice(-5)<old)minute++
 setDay($('date').value,minute)}
$('now').onclick=()=>{const t=Date.now();$('date').value=localStamp(t).slice(0,10);setDay($('date').value,Math.floor((t-midnight($('date').value))/60000))}
for(const el of document.querySelectorAll('[data-moment]'))el.onclick=()=>{slider.value=events[el.dataset.moment];dirty=true}
setDay($('date').value)
// Desplazamiento relativo a la cámara para incluir instancias y terreno.
const chunks=T.ShaderChunk
chunks.fog_pars_vertex+='\n#ifdef USE_FOG\nvarying vec3 airRay;\n#endif'
chunks.fog_vertex+='\n#ifdef USE_FOG\nairRay=mvPosition.xyz*mat3(viewMatrix);\n#endif'
chunks.fog_pars_fragment+=`
#ifdef USE_FOG
varying vec3 airRay;
${cloudField}
// Reflejo ambiental en espacio mundo, antes del mapeo de tonos.
vec3 windowLight(vec3 positionW,vec3 normalW){
 vec3 eye=normalize(cameraPosition-positionW);
 vec3 ray=reflect(-eye,normalW);
 float grazing=1.-clamp(abs(dot(eye,normalW)),0.,1.);
 float fresnel=.045+.91*pow(grazing,5.);
 float day=smoothstep(-.14,.18,weather.y);
 float dusk=1.-smoothstep(.01,.28,abs(weather.y));
 float facing=clamp(dot(ray,weather.xyz),0.,1.);
 vec3 horizon=mix(vec3(.82,.93,1.),vec3(1.,.47,.19),dusk*(.35+.65*facing));
 vec3 skyLight=mix(horizon,vec3(.17,.43,.84),sqrt(max(ray.y,0.)));
 if(ray.y>.025){
  float cloud=smoothstep(.54,.68,cloudMass(cloudUV(positionW,ray)));
  skyLight=mix(skyLight,vec3(1.,.95,.87),cloud*smoothstep(.025,.18,ray.y));
 }
 vec3 environment=mix(vec3(.085,.096,.105),skyLight,smoothstep(-.15,.22,ray.y));
 environment+=vec3(1.,.83,.56)*pow(facing,420.)*5.;
 return fresnel*mix(vec3(.025,.046,.09),environment*1.65,day);
}
#endif
`
chunks.fog_fragment=`
#ifdef USE_FOG
 gl_FragColor.rgb=marineHaze(gl_FragColor.rgb,airRay,fogColor);
#endif
`
// La sombra de la nube afecta solo a la luz solar directa.
const directSun='getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );'
chunks.lights_fragment_begin=chunks.lights_fragment_begin.replace(directSun,directSun+`
 #ifdef USE_FOG
 directLight.color*=1.-.46*cloudShadow(cameraPosition+airRay);
 #endif
`)
const sky=new T.Mesh(new T.SphereGeometry(29000,48,32),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{...cycle,weather},
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 ray;uniform vec3 sunlight;uniform float daylight,twilight,night;
 ${cloudField}
 float rand(vec3 p){return fract(sin(dot(p,vec3(19.47,12.31,76.37)))*43758.54);}
 void main(){
 vec3 d=normalize(ray);float l=clamp(dot(d,sunlight),0.,1.);
 // Aproximación de dispersión simple, con mayor espesor hacia el horizonte.
 float mu=max(d.y,0.);
 float air=1./sqrt(mu*mu+.012);
 float rayleigh=.75*(1.+l*l);
 float mie=.045/pow(1.64-1.6*l,1.5);
 vec3 trans=exp(-vec3(.085,.145,.265)*air);
 vec3 zenith=vec3(.115,.34,.64)*(.94+.11*rayleigh);
 vec3 horizon=mix(vec3(.79,.865,.93),vec3(1.,.54,.28),twilight*(.25+.75*l));
 vec3 clear=mix(horizon,zenith,trans*exp(-.10*(air-1.))*smoothstep(0.,.20,mu));
 vec3 c=mix(mix(vec3(.018,.03,.075),vec3(.085,.12,.19),exp(-mu*5.)),clear,daylight);
 c+=vec3(.11,.095,.07)*mie*daylight;
 c+=vec3(.62,.21,.075)*twilight*exp(-mu*5.)*(.25+.75*l);
 vec3 grid=d*370.;
 float star=rand(floor(grid));
 c+=vec3(.75,.84,1.)*smoothstep(.988,1.,star)*(1.-smoothstep(.03,.33,length(fract(grid)-.5)))*night*smoothstep(.04,.5,d.y);
 vec3 glow=mix(vec3(1.,.38,.13),vec3(1.,.91,.73),smoothstep(.0,.28,sunlight.y));
 c+=glow*(.21*pow(l,12.)+.32*pow(l,280.)+1.8*smoothstep(.999982,.999994,l))*smoothstep(-.075,.012,sunlight.y);
 // Cirros y cúmulos en planos atmosféricos virtuales.
 if(d.y>.0){
  vec2 high=(cameraPosition.xz+d.xz*(7600.-cameraPosition.y)/max(.04,d.y)-weather.w*vec2(12.,3.))*.00038;
  float veil=smoothstep(.49,.79,cloudMass(high*vec2(.65,3.)+skyNoise(high)*.8));
  float fade=smoothstep(.012,.19,mu);
  vec3 white=mix(vec3(.13,.16,.22),vec3(1.,.985,.96),daylight);
  white=mix(white,vec3(1.,.62,.39),twilight*.72);
  c=mix(c,white,veil*.32*fade*(1.-smoothstep(6200.,7600.,cameraPosition.y)));
  vec2 uv=cloudUV(cameraPosition,d);
  float body=cloudMass(uv);
  float edge=body+.11*(skyNoise(uv*9.)-.5)+.055*(skyNoise(uv*19.)-.5)+.028*(skyNoise(uv*41.)-.5);
  float opacity=smoothstep(.54,.65,edge)*fade*(1.-smoothstep(1450.,1850.,cameraPosition.y));
  float shade=cloudMass(uv+sunlight.xz*.19);
  float light=clamp(.72+2.6*(body-shade)-.58*smoothstep(.62,.86,edge)+.24*pow(l,6.),0.,1.);
  vec3 base=mix(vec3(.045,.065,.115),vec3(.57,.65,.74),daylight);
  c=mix(c,mix(base,white,light),opacity*.98);
 }
 gl_FragColor=vec4(c,1.);
 }`
}))
sky.renderOrder=-10;scene.add(sky)
const bulbs=Array.from({length:5},()=>{const l=new T.PointLight(0xffbf79,0,15,2);scene.add(l);return l})
const lampGlass=new T.MeshStandardMaterial({color:0xffe6be,emissive:0xffb565})
const cityGlow=[]
for(const [k,w,name,line] of roads){
 if(k!==1)continue
 for(let i=1;i<line.length;i++){
 const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
 for(let s=9;s<len;s+=27){
 const a=x+(u-x)*s/len,b=z+(v-z)*s/len
 if(Math.abs(a)<12000&&Math.abs(b)<10000)cityGlow.push(a,height(a,b)+5,b)
 }
 }
}
const lights=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(cityGlow,3)),new T.ShaderMaterial({
 uniforms:cycle,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:`void main(){vec4 eye=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*eye;gl_PointSize=clamp(4600./max(1.,-eye.z),2.,11.);}`,
 fragmentShader:`uniform float night;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.61,.26,night*(.78*exp(-r*r*85.)+.23*exp(-r*r*13.)));}`
}))
scene.add(lights)
function atmosphere(p){
 const time=dayStart+60000*Number(slider.value)
 if(time!==solarTime){
 changedShadow=true
 solarTime=time
 const dir=cycle.sunlight.value.copy(solar(time)),e=Math.asin(dir.y)/rad
 const smooth=(a,b)=>T.MathUtils.smoothstep(e,a,b)
 const day=cycle.daylight.value=smooth(-8,10),night=cycle.night.value=1-smooth(-5,3)
 const warm=cycle.twilight.value=smooth(-10,-2)*(1-smooth(0,17))
 $('clock').textContent=localStamp(time).slice(-5)
 $('phase').textContent=e< -6?'Noche':e<5?(dir.x>0?'Amanecer':'Atardecer'):'Día'
 $('phase').title='Elevación solar '+e.toFixed(1)+'°'
 slider.setAttribute('aria-valuetext',$('clock').textContent+' · '+$('phase').textContent)
 weather.value.set([dir.x,dir.y,dir.z])
 sun.color.setRGB(1,.94-.49*warm,.85-.68*warm)
 sun.intensity=smooth(-.6,8)*(.86+.52*smooth(0,45))
 hemi.color.setRGB(.27+.5*day,.4+.46*day,.87+.13*day)
 hemi.groundColor.setRGB(.2+.53*day,.2+.39*day,.33+.17*day)
 hemi.intensity=.19+.49*day
 r.toneMappingExposure=.92-.33*day
 scene.fog.color.setRGB(.085+.705*day+.08*warm,.12+.745*day-.13*warm,.19+.74*day-.26*warm)
 lampGlass.emissiveIntensity=night*2.7
 }
 const dir=cycle.sunlight.value,focus=walking||flight?p:target
 sky.position.copy(p)

 const extent=walking||flight?62:Math.min(4500,Math.max(90,p.distanceTo(target)*.68))
 sun.target.position.copy(focus)
 sun.position.copy(focus).addScaledVector(dir,extent*3+150)
 // PCF en texeles. Suavizar las sombras lejanas sin perder el contacto a pie.
 sun.shadow.radius=1.15+1.25*T.MathUtils.smoothstep(extent,62,550)
 const sc=sun.shadow.camera
 if(sc.right!==extent){
 changedShadow=true
 Object.assign(sc,{left:-extent,right:extent,top:extent,bottom:-extent,far:extent*6+450})
 sc.updateProjectionMatrix();sun.shadow.normalBias=extent*.00068;sun.shadow.bias=-.00009
 }
 sun.castShadow=sun.intensity>.01&&(walking||city.visible)
 lights.visible=!walking&&cycle.night.value>.005
 const near=walking&&cycle.night.value>0?localPOI(p,38).filter(([x,z,k])=>k==='street_lamp'&&Math.hypot(x-p.x,z-p.z)<38).sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.z)-Math.hypot(b[0]-p.x,b[1]-p.z)):[]
 bulbs.forEach((l,i)=>{const a=near[i];l.intensity=a?cycle.night.value*4:0;if(a)l.position.set(a[0],height(a[0],a[1])+4.47,a[1])})
}

const decor=new T.Group(),trim=new T.MeshStandardMaterial({roughness:.72})
scene.add(decor)
const facades={update(){},fronts:new Map()}
let lastZone=new V(1e6,0,0)
let buildTrim=null
function architecture(p){
 decor.visible=streetDetail
 if(!streetDetail||!decor.visible){buildTrim=null;return}
 if(buildTrim&&buildTrim.p.distanceTo(p)>30)buildTrim=null
 if(!buildTrim&&lastZone.distanceTo(p)>=23)buildTrim={p:p.clone(),task:buildFronts(p.clone())}
 const end=performance.now()+2.1
 while(buildTrim&&performance.now()<end)if(buildTrim.task.next().done)buildTrim=null
}
function* buildFronts(p){
 const parts=[],nearby=new Set(),fronts=new Map()
 let work=0






 for(let x=p.x-85;x<=p.x+95;x+=20)for(let z=p.z-85;z<=p.z+95;z+=20){
 for(const path of blocks.get(Math.floor(x/20)*5000+Math.floor(z/20))||[])nearby.add(path)
 }
 for(const rings of nearby){
 if(++work%8===0)yield
 const id=lookup.get(rings),floors=casas[id][0],ring=rings[0],[x,z]=ring[0]
 if(id>=25247&&id<=25266)continue
 if(estadio.ids.has(id)||garvayo.ids.has(id)||agustinos.ids.has(id)||aurora.ids.has(id)||ponienteIds.has(id)||huerta.ids.has(id)||id===23836||id===23837)continue
 const {high,roof}=perfiles[id],story=high/floors
 for(let j=0;j<ring.length;j++){
 const [a,b]=ring[j],[c,d]=ring[(j+1)%ring.length],L=Math.hypot(c-a,d-b)
 if(L<2.1||Math.hypot((a+c)/2-p.x,(b+d)/2-p.z)>76)continue
 const ux=(c-a)/L,uz=(d-b)/L
 let nx=-uz,nz=ux
 const free=()=>!blocked((a+c)/2+nx*.8,(b+d)/2+nz*.8,false)
 if(!free()){nx=-nx;nz=-nz;if(!free())continue}
 if(L>=3.3&&id!==23981&&high>2.5&&L<55){
 const X=(a+c)/2,Z=(b+d)/2,ref=parcelas[id]
 for(let s=1;s<=12;s+=1){
 const U=X+nx*s,W=Z+nz*s
 if(blocked(U,W,false))break
 if(codeAt(U,W)<100&&s<12)continue
 const score=Math.min(L,17)*Math.min(high,18)/(s+3)
 if(!fronts.has(ref)||fronts.get(ref).score<score)fronts.set(ref,{ref,X,Z,nx,nz,L,roof,score,base:height(X,Z)+.22})
 break
 }
 }
 function put(u,y,out,w,h,depth,tint){
 parts.push([a+u*ux+out*nx,y,b+u*uz+out*nz,-Math.atan2(uz,ux),w,h,depth,tint])
 }
 put(L/2,roof-.09,.06,L,.19,.31,0xd4cabb)
 put(L/2,roof-.28,.05,L,.12,.19,0xe9dfca)
 if(id===23981){
 put(L/2,roof-6.95,.42,L*.78,.18,.97,0xe3dbc4)
 put(L/2,roof-6.07,.91,L*.78,.055,.05,0x282728)
 for(let t=L*.11;t<L*.89;t+=.16)put(t,roof-6.5,.91,.022,.83,.025,0x263031)
 continue
 }
 const sign=ux*(-nz)+uz*nx
 const {seed,spacing,detalle}=perfiles[id]
 const offset=(a*(-nz)+b*nx)/spacing+seed-Math.floor(seed)
 const [across,along]=exUV((a+c)/2,(b+d)/2)
 const avenue=across< -38&&across> -69&&along> -6&&along<168&&nx*exC+nz*exS>.55&&L>4

 let first=((.5-offset)*sign%1+1)%1*spacing
 for(let u=first;u<L-.81;u+=spacing){
 if(u<.81)continue
 for(let f=0;f<Math.min(avenue?14:8,floors);f++){
 const y=roof-(f+.5)*Math.max(2.4,story)
 if(y<height(a+ux*u,b+uz*u)+.62)continue
 if(detalle?.frame&&f<floors-1&&!avenue){
  const ancho=.245*spacing/(.86+.36*((seed*19)%1))
  const alto=.34*story/(.91+.2*((seed*37.31)%1))
  if(u>ancho&&u+ancho<L){
   for(const lado of [-1,1])put(u+lado*ancho,y,.045,.066,alto*2,.09,detalle.frame)
   put(u,y,.041,.045,alto*2,.08,detalle.frame)
   put(u,y+alto,.06,ancho*2+.09,.08,.14,detalle.frame)
  }
 }
 put(u,y-story*.33,.08,1.66,.1,.25,0xe6dcc8)
 put(u,y+story*.33,.05,1.68,.105,.18,0xdad1bb)
 if(avenue&&f<floors-1&&u>1.45&&u<L-1.45){
 const start=y-story*.41
 put(u,start,.62,3.22,.21,1.34,0xe3d1b3)
 put(u,start+.94,1.23,3.21,.06,.067,0x444c4a)
 put(u,start+.42,1.19,3.2,.72,.08,0xcabda8)
 for(const edge of [-1.52,0,1.52])put(u+edge,start+.8,1.23,.044,.31,.05,0x464540)
 if(Math.sin(f*127+id+Math.floor(u)*72)>.15){
 const color=f%3===0?0x286b51:0x317f64
 for(let k=0;k<8;k++)put(u,start+2.53-k*.09,.11+.148*k,3.07,.116,.186,color)
 put(u,start+1.68,1.2,3.07,.36,.078,color)
 }
 }else if(f===floors-1&&detalle?.accent&&u>1.3&&u<L-1.3&&!avenue){
 put(u,y+.92,.5,2.4,.15,1.04,detalle.accent)
 put(u,y+.78,1,2.4,.22,.05,detalle.accent)
 }else if(f===floors-1&&!detalle&&seed<.24){
 put(u,y+.92,.5,2.4,.15,1.04,id%3?0x31665f:0x9f4e3e)
 put(u,y+.78,1,2.4,.22,.05,id%3?0x29514b:0x793f30)
 }else if(f<floors-1&&(perfiles[id].foto?.[4]??(seed>.52))&&L>4){
 const base=y-story*.36
 put(u,base,.34,1.94,.14,.8,0xd9cebd)
 put(u,base+.91,.71,1.91,.05,.06,0x242729)
 for(let k=-.9;k<=.91;k+=.15)put(u+k,base+.49,.71,.023,.85,.025,0x282b2d)
 for(const side of [-.92,.92])put(u+side,base+.91,.35,.045,.045,.72,0x242729)
 }
 }
 }
 }
 }
 if(!parts.length){swap();return}
 function swap(){
 for(const m of decor.children)m.dispose()
 decor.clear();lastZone.copy(p);facades.fronts=fronts;changedShadow=true
 }
 const batch=new T.InstancedMesh(box,soften(trim),parts.length)
 for(let i=0;i<parts.length;i++){if(i%2048===2047)yield; const [x,y,z,rot,w,h,d,color]=parts[i]
 dummy.position.set(x,y,z);dummy.rotation.set(0,rot,0);dummy.scale.set(w,h,d);dummy.updateMatrix()
 batch.setMatrixAt(i,dummy.matrix);batch.setColorAt(i,new T.Color(color).convertSRGBToLinear())
 }
 dummy.rotation.set(0,0,0);batch.receiveShadow=batch.castShadow=true;swap();decor.add(batch)
}
const lookup=new Map(casas.map(([,r],i)=>[r,i]))
function bakeContact(ctx,p,{originX,originZ,obstacles,mask}){
 ctx.clearRect(originX,originZ,size,size)
 const seen=new Set()
 for(let x=originX;x<originX+size+20;x+=20)for(let z=originZ;z<originZ+size+20;z+=20){
 for(const rings of blocks.get(Math.floor(x/20)*5000+Math.floor(z/20))||[])seen.add(rings)
 }
 ctx.fillStyle='white'
 for(const rings of seen){
 ctx.beginPath()
 for(const path of rings){
 ctx.moveTo(...path[0])
 for(const point of path)ctx.lineTo(...point)
 ctx.closePath()
 }
 ctx.fill('evenodd')
 }
 for(const [x,z,a] of huerta.sombras){
 if(Math.abs(x-originX-80)>84||Math.abs(z-originZ-80)>84)continue
 ctx.save();ctx.translate(x,z);ctx.rotate(-a);ctx.fillRect(-1.91,-.79,3.82,1.58);ctx.restore()
 }
 const c=document.createElement('canvas');c.width=c.height=N/3
 const a=c.getContext('2d',{willReadFrequently:true});a.scale(1/3,1/3)
 for(const [blur,alpha] of [[4,.52],[.75,.75]]){
 a.globalAlpha=alpha;a.filter='blur('+blur+'px)';a.drawImage(ctx.canvas,0,0)
 }
 a.filter='blur(0.6px)';a.fillStyle='white';a.globalAlpha=.72
 for(const [x,z,radius] of obstacles){
 a.beginPath();a.ellipse((x-originX)*scale,(z-originZ)*scale,radius*scale,scale*.42,0,0,Math.PI*2);a.fill()
 }
 const bytes=a.getImageData(0,0,N/3,N/3).data
 for(let j=0;j<N;j++)for(let i=0;i<N;i++)mask[4*(j*N+i)+1]=bytes[4*(Math.floor(j/3)*(N/3)+Math.floor(i/3))+3]


}

const metal=new T.MeshStandardMaterial({color:0x0a1014}),wood=new T.MeshLambertMaterial({color:0x69240e}),glass=new T.MeshLambertMaterial({color:0xffe6ad})
const box=new T.BoxGeometry(),pole=new T.CylinderGeometry(.055,.105,4.6,10)
let originX=-1e6,originZ=-1e6,mask,obstacles=[]
const size=160,scale=3,N=size*scale
function codeAt(x,z){
 const i=Math.floor((x-originX)*scale),j=Math.floor((z-originZ)*scale)
 return i<0||i>=N||j<0||j>=N?0:mask[(i+j*N)*4]
}
function rise(c){return c>=200?.175:c>=100?.055:0}
let pending=null
function rebuild(p,inicial=false){
 pending=null
 const job=buildStreet(p.clone(),inicial)
 while(!job.next().done){}
}
function commitStreet(zone){
 changedShadow=true
 if(streets.children.length)streets.children[0].geometry.dispose()
 for(const m of barrio.children)m.dispose()
 streets.clear();barrio.clear()
 streets.add(...zone.streets.children.slice())
 if(zone.barrio.children.length)barrio.add(...zone.barrio.children.slice())
 barrio.userData=zone.barrio.userData
 originX=zone.originX;originZ=zone.originZ;mask=zone.mask;obstacles=zone.obstacles
 roadMask.value.dispose()
 roadMask.value=new T.DataTexture(new Uint8Array(mask.buffer),N,N)
 roadMask.value.needsUpdate=true
}
const acerasSalobrena=[
 [[363,1403],[412,1426],[418,1438],[360,1411]],
 [[442,1442],[487,1462],[485,1473],[446,1455],[439,1446]],
 [[387,1443],[418,1457],[420,1469],[388,1470]],
 [[438,1467],[491,1491],[489,1496],[436,1473]]
]
function pintarRedVial(p,local,draw){
 for(const [k,w,n,line,area,side] of local)if(k)draw(line,k===1?w+side*2:w,'#ff0000',area)
 {
 const paving=pts=>draw(pts.map(([u,v])=>exWorld(u,v)),1,'#ff0000',true)
 paving([[-42,2],[-16,-16],[-10,-16],[-5,-10],[-5,141],[-33,140]])
 paving([[3,-17],[11,-17],[12,137],[3,137]])
 }
 huerta.suelos(draw,false)
 draw([[490,1247],[518,1243],[528,1305],[499,1315]],1,'#ff0000',true)
 draw([[751,1470],[763,1473],[788,1483],[816,1483],[816,1514],[762,1514]],1,'#ff0000',true)
 draw([[630,1456],[698,1445],[700,1457],[629,1468]],1,'#ff0000',true)
 draw([[765,1449],[783,1442],[797,1477],[771,1474],[762,1469]],1,'#ff0000',true)
 for(const area of acerasSalobrena)draw(area,1,'#ff0000',true)
 for(const [k,w,n,line,area] of local)if(k!==2)draw(line,w,'#800000',area)
 huerta.suelos(draw,true)
 for(const area of garvayo.pavement)draw(area,1,'#ff0000',true)
 draw(agustinos.plaza,1,'#ff0000',true)
 draw(aurora.plaza,1,'#ff0000',true)
 draw([[760,1450],[768,1449],[771.5,1450.6],[765.6,1467],[759,1468]],1,'#800000',true)
 draw(Array.from({length:64},(_,i)=>[748.64+14*Math.sin(i*Math.PI/32),1457.32+14*Math.cos(i*Math.PI/32)]),1,'#800000',true)
}

// Continuous street surfaces below the high-detail walking mesh.
function pavimentoUrbano(x,z,res){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=res
 const ctx=canvas.getContext('2d')
 ctx.scale(res/1000,res/1000)
 ctx.translate(-x,-z)
 ctx.lineJoin=ctx.lineCap='round'
 const centro={x:x+500,z:z+500}
 const local=roadIndex.query(centro.x,centro.z,525)
 function trazar(line,w,color,area=false){
  ctx.beginPath()
  for(const [u,v] of line)ctx.lineTo(u,v)
  ctx.strokeStyle=ctx.fillStyle=color
  ctx.lineWidth=w
  if(area)ctx.fill()
  else ctx.stroke()
 }
 const manzanas=new Set()
 for(let i=x-20;i<=x+1020;i+=20)for(let j=z-20;j<=z+1020;j+=20){
  for(const rings of blocks.get(Math.floor(i/20)*5000+Math.floor(j/20))||[])manzanas.add(rings)
 }
 for(const [ring] of manzanas){
  trazar(ring,7,'#b1a99c')
  trazar(ring,1,'#a39c90',true)
 }
 const puntos=localPOI(centro,525)
 for(const [u,v,k,,,,,pts] of puntos){
  if(k==='parking'&&pts?.length>2)trazar(pts,1,'#656566',true)
 }
 const calzadas=[]
 function pintar(line,w,color,area){
  const asfalto=color.toLowerCase()==='#800000'
  if(asfalto)calzadas.push([line,w,area])
  else trazar(line,w,'#aba397',area)
 }
 pintarRedVial(centro,local,pintar)
 for(const [line,w,area] of calzadas)if(!area)trazar(line,w+.65,'#d2cabb')
 for(const [line,w,area] of calzadas)trazar(line,w,'#414345',area)
 trazar(agustinos.plaza,1,'#b1a99c',true)
 trazar(aurora.plaza,1,'#b1a99c',true)
 ctx.lineCap='butt'
 ctx.setLineDash([3.2,5])
 for(const [k,w,,line,area] of local){
  if(k===1&&!area&&w>=6.8)trazar(line,.16,'#dedacb')
 }
 ctx.setLineDash([])
 for(const [u,v,k] of puntos){
  if(k==='tree'){
   const sombra=ctx.createRadialGradient(u+.8,v+.6,0,u+.8,v+.6,3.8)
   sombra.addColorStop(0,'#15211995')
   sombra.addColorStop(1,'#15211900')
   ctx.fillStyle=sombra
   ctx.fillRect(u-4,v-4,9,9)
  }
  if(k!=='crossing')continue
  let distancia=4.2,angulo,ancho
  for(const [tipo,w,,line,area] of roadIndex.query(u,v,12)){
   if(tipo!==1||area)continue
   for(let j=1;j<line.length;j++){
    const [a,b]=line[j-1],[c,d]=line[j],dx=c-a,dz=d-b
    const l=dx*dx+dz*dz
    if(l<.01)continue
    const t=T.MathUtils.clamp(((u-a)*dx+(v-b)*dz)/l,0,1)
    const delta=Math.hypot(u-a-t*dx,v-b-t*dz)
    if(delta<distancia){distancia=delta;angulo=Math.atan2(dz,dx);ancho=w}
   }
  }
  if(!ancho)continue
  ctx.save()
  ctx.translate(u,v)
  ctx.rotate(angulo)
  ctx.fillStyle='#efece0'
  const franjas=Math.floor(ancho/.86)
  for(let i=0;i<franjas;i++)ctx.fillRect(-1.2,(i-(franjas-1)/2)*.86-.23,2.4,.46)
  ctx.restore()
 }
 for(const [ring] of manzanas){
  trazar(ring,2.4,'#271e1819')
  trazar(ring,.9,'#231b182e')
 }
 ctx.save()
 ctx.beginPath()
 for(const [a,b] of edge7)ctx.lineTo(a,b)
 ctx.closePath()
 ctx.clip()
 ctx.clearRect(x,z,1000,1000)
 ctx.restore()
 const tex=new T.CanvasTexture(canvas)
 tex.anisotropy=4
 return tex
}

function* buildStreet(p,inicial=false){
 const streets=new T.Group(),barrio=new T.Group(),obstacles=[]
 const originX=Math.floor(p.x)-80,originZ=Math.floor(p.z)-80
 const codeAt=(x,z)=>{
 const i=Math.floor((x-originX)*scale),j=Math.floor((z-originZ)*scale)
 return i<0||i>=N||j<0||j>=N?0:mask[(i+j*N)*4]
 }



 const canvas=document.createElement('canvas');canvas.width=canvas.height=N
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.scale(scale,scale);ctx.translate(-originX,-originZ)
 ctx.lineJoin=ctx.lineCap='round'
 ctx.strokeStyle='#ff0000'
 const local=roadIndex.query(p.x,p.z,100)



 function draw(line,w,color,area){
 ctx.beginPath();for(const [x,z] of line)ctx.lineTo(x,z)
 ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=w
 if(area)ctx.fill();else ctx.stroke()
 }
 pintarRedVial(p,local,draw)
 ctx.save();ctx.beginPath();for(const [x,z] of edge7)ctx.lineTo(x,z);ctx.closePath();ctx.clip();ctx.clearRect(originX,originZ,size,size);ctx.restore()
 const mask=ctx.getImageData(0,0,N,N).data
 const zone={streets,barrio,originX,originZ,mask,obstacles,codeAt}
 yield



 const g=new T.BufferGeometry(),stride=N+1
 // La rasterización depende del dispositivo. Reutilizar la malla sólo con la misma máscara.
 const base=inicial&&calleInicial
 if(base&&base.mask.length===mask.length&&base.mask.every((v,i)=>mask[i]===v)){
  g.setAttribute('position',new T.BufferAttribute(base.pos,3))
  g.setAttribute('normal',new T.BufferAttribute(base.normal,3))
  g.setAttribute('color',new T.BufferAttribute(base.col,3,true))
  g.setIndex(new T.BufferAttribute(base.indices,1))
 }else{
 const pos=new Float32Array(stride*stride*3),col=new Uint8Array(stride*stride*3)
 const indices=new Uint32Array(N*N*6)
 let used=0
 for(let j=0;j<=N;j++){if(j%48===47)yield;for(let i=0;i<=N;i++){
 const a=j*stride+i,b=4*(j*N+i),c=i<N&&j<N?mask[b]:0
 if(c<90&&!(i&&mask[b-4]>=90||j&&mask[b-4*N]>=90||i&&j&&mask[b-4*N-4]>=90))continue
 const x=originX+i/scale,z=originZ+j/scale
 pos[a*3]=x;pos[a*3+1]=height(x,z)+rise(c);pos[a*3+2]=z
 const curb=c>=200&&(asphalt(mask[b-4])||asphalt(mask[b+4])||asphalt(mask[b-4*N])||asphalt(mask[b+4*N]))
 col[a*3]=c<90?125:curb?189:c>=200?156:65
 if(c<90)continue
 indices[used++]=a;indices[used++]=a+stride;indices[used++]=a+1
 indices[used++]=a+1;indices[used++]=a+stride;indices[used++]=a+stride+1
 }
 }
 yield
 function asphalt(v){return v>=100&&v<200}
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setIndex(new T.BufferAttribute(indices.subarray(0,used),1))
 g.setAttribute('color',new T.BufferAttribute(col,3,true));g.computeVertexNormals()
 if(inicial)inicioMotril.save('calleInicial',/./,{mask,pos,col,normal:g.attributes.normal.array,indices:indices.slice(0,used)})
 }
 if(inicial)calleInicial=null
 g.boundingSphere=new T.Sphere(new V(originX+80,height(originX+80,originZ+80),originZ+80),180)











 yield
 const ground=new T.Mesh(g,groundMat);ground.receiveShadow=true;streets.add(ground)
















 yield
 yield* streetLife(p,zone)
 yield
 bakeContact(ctx,p,zone)
 yield
 commitStreet(zone)

}
function updateStreet(p){
 const q=walking&&!flight?p:flight?flight.ground:target
 const d=walking||flight?0:p.distanceTo(target)
 const gap=Math.max(Math.abs(q.x-originX-80),Math.abs(q.z-originZ-80))
 if(d<470&&gap>25){
 if(!pending||pending.q.distanceTo(q)>28)pending={q:q.clone(),job:buildStreet(q.clone())}
 const until=performance.now()+3.4
 do{
 if(pending.job.next().done){pending=null;break}
 }while(performance.now()<until)
 }else pending=null
 streetDetail=d<230&&Math.max(Math.abs(q.x-originX-80),Math.abs(q.z-originZ-80))<60
 barrio.visible=streets.visible=streetDetail
 if(!streetDetail){roadOpacity.value=0;cut.value.set(-1e6,-1e6);return}
 roadOpacity.value=groundMat.opacity=1-T.MathUtils.smoothstep(d,100,230)
 cut.value.set(originX,originZ)




 if(walking&&!travellingFrame)p.y+=rise(codeAt(p.x,p.z))
}


const places=[[400,1650,8800],[650,940,1160],[420,4050,1900],[-5350,1450,1700],[-3650,-1640,3600],[-970,-4640,3000],[8100,6420,2100]]
places.push([733,1612,385],[536,201,155],[-2780,4020,1030],[-1150,3900,850],[-110,3560,610],[-500,3450,680],[1900,4750,1150],[6010,6210,1700])
let poniente
places.push([-49,1475,228]);$("place").add(new Option("McDonald’s · La Puchilla"))
const estadioIndex=places.length
places.push([1278,250,264])
$('place').add(new Option('Escribano Castilla · Cementerio'))
const garvayoIndex=places.length
places.push([-841,3446,173])
$('place').add(new Option('080 Formación · Auditorio Garvayo'))
const glorietaIndex=places.length
places.push([433.65,1454,135])
$('place').add(new Option('Fuente de la Policía Nacional'))
const mercadoIndex=places.length
places.push([489,1393,145])
$('place').add(new Option('Mercado Municipal · San Agustín'))
const auroraIndex=places.length
places.push([893,1260,132])
$('place').add(new Option('Plaza de la Aurora'))
const lagosIndex=places.length
places.push([8102,-4141,350],[8970,-3690,680])
$('place').add(new Option('Lagos · Pueblo'))
$('place').add(new Option('Lagos · Parque eólico'))
places.push([7410,-3930,480])
$('place').add(new Option('Barranco de Lagos · Cortijos'))
$('lagosPie').onclick=()=>{enter(8006,-4168,-2.91);pitch=.39}
const santaAna=construirSantaAna()
$('santaPie').onclick=()=>{enter(529,236,0);pitch=.21}
function go(i){choose(false);foot(false);$('place').selectedIndex=i;view(...places[i]);if(i===lagosIndex+2){cam.position.set(7118,766,-3718);ctrl.update()}if(i===8){target.y=101;cam.position.set(465,136,312);ctrl.update()}if(i===7){cam.position.set(831,196,1314);ctrl.update()}}
$('place').onchange=e=>go(e.target.selectedIndex)
$('home').onclick=()=>go(0)
$('walk').onclick=()=>flight?zoom(1.2):walking?fly(false):choosing?choose(false):pick.showModal()
$('mode').onclick=e=>{
 const foto=typeof fotos!=='undefined'
 if(topo.value){topo.value=0;verFoto.value=0}
 else if(foto&&!verFoto.value)verFoto.value=1
 else topo.value=1
 e.target.textContent=topo.value?'Relieve':verFoto.value?'Ortofoto':'Terreno'
 dirty=true
}
const streetThreshold=76
let goal=null,flight=null,pinch=0,anchor=null
ctrl.addEventListener('start',()=>{anchor=null;goal=null})
function aim(clientX,clientY){
 const rect=r.domElement.getBoundingClientRect()
 const x=2*(clientX-rect.left)/rect.width-1,y=1-2*(clientY-rect.top)/rect.height
 if(anchor&&goal!==null&&anchor.x===x&&anchor.y===y)return anchor
 cam.updateMatrixWorld()
 const ray=new T.Raycaster()
 ray.setFromCamera(new T.Vector2(x,y),cam)
 const a=new V()
 let lo=0
 for(let hi=1;hi<50000;hi=hi*1.028+1){
 ray.ray.at(hi,a)
 if(Math.abs(a.x)>12000||Math.abs(a.z)>10000)return null
 if(a.y<=height(a.x,a.z)){
 for(let i=0;i<17;i++){
 const mid=(lo+hi)/2
 ray.ray.at(mid,a)
 if(a.y>height(a.x,a.z))lo=mid;else hi=mid
 }
 return {x,y,a}
 }
 lo=hi
 }
 return null
}
function trackAnchor(offset,next){
 const {x,y,a}=anchor
 const tan=Math.tan(cam.fov*Math.PI/360)
 const dir=new V(x*cam.aspect*tan,y*tan,-1).normalize()
 dir.applyMatrix4(new T.Matrix4().lookAt(offset,new V(),cam.up))
 if(dir.y>-.04)return
 const q=target.clone()
 for(let i=0;i<5;i++){
 const dist=(a.y-offset.y-q.y)/dir.y
 if(dist<0||dist>next*10)break
 q.copy(a).addScaledVector(dir,-dist).sub(offset)
 clampPoint(q)
 }
 if(goal<streetThreshold){
 if(!anchor.start)anchor.start=Math.min(145,Math.max(78,cam.position.distanceTo(target)))
 q.lerp(a,1-T.MathUtils.smoothstep(next,77,anchor.start))
 }
 target.copy(q);clampPoint(target)
}
ctrl.enableZoom=false
ctrl.minDistance=streetThreshold
function resetTravel(){
 anchor=null;goal=null;flight=null;drag=null;keys.clear()
}
function fly(down){
 if(flight){flight.down=down;return}
 if(down===walking)return
 const p=cam.position
 const heading=walking?yaw:ctrl.getAzimuthalAngle()
 let ground,air,airQ,footQ
 if(down){
 ground=target.clone()
 if(height(ground.x,ground.z)<=0||!spawn(ground,38)){
 goal=null
 $('msg').textContent='Centra la vista en una zona transitable'
 clearTimeout(fly.timer);fly.timer=setTimeout(()=>$('msg').textContent='',2100)
 return
 }
 if(Math.abs(ground.x-originX-80)>30||Math.abs(ground.z-originZ-80)>30){if(pending&&pending.q.distanceTo(ground)<28){while(!pending.job.next().done){}pending=null}else rebuild(ground)}
 if(!spawn(ground,38)){goal=null;return}
 ground.y+=rise(codeAt(ground.x,ground.z))
 air=p.clone();airQ=cam.quaternion.clone()
 yaw=heading;pitch=0
 footQ=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,0,'YXZ'))
 }else{
 window.motrilStreetMode?.(false)
 ground=p.clone()
 target.set(p.x,height(p.x,p.z),p.z)
 const offset=new V(Math.sin(heading)*.6,.8,Math.cos(heading)*.6)
 air=target.clone().addScaledVector(offset,streetThreshold)
 airQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(air,target,cam.up))
 footQ=cam.quaternion.clone()
 }
 flight={ground,air,airQ,footQ,down,t:down?0:1}
 ctrl.enabled=false;drag=null;keys.clear();goal=null;dirty=changed=true
}
function zoom(f,point=null){
 anchor=point
 if(pick.open||choosing||!Number.isFinite(f)||f<=0||f===1)return
 if(flight){
 flight.down=f<1
 goal=f<1?null:Math.min(ctrl.maxDistance,(goal||streetThreshold)*f)
 }else if(walking){
 if(f>1)fly(false)
 }else{
 const dist=goal??cam.position.distanceTo(target)
 goal=T.MathUtils.clamp(dist*f,streetThreshold-1,ctrl.maxDistance)
 }
 dirty=true
}
r.domElement.addEventListener('wheel',e=>{
 e.preventDefault()
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
 if(delta)zoom(Math.exp(T.MathUtils.clamp(delta*(e.ctrlKey?.009:.0026),-1.6,1.6)),walking||flight?null:aim(e.clientX,e.clientY))
},{passive:false})
function separation(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)}
r.domElement.style.touchAction='none'
r.domElement.addEventListener('touchstart',e=>{if(e.targetTouches.length===2){pinch=separation(e.targetTouches);drag=null}},{passive:true})
r.domElement.addEventListener('touchmove',e=>{
 if(e.targetTouches.length!==2)return
 e.preventDefault();e.stopImmediatePropagation()
 const next=separation(e.targetTouches)
 if(pinch&&next>0)zoom((pinch/next)**1.55,walking||flight?null:aim((e.targetTouches[0].clientX+e.targetTouches[1].clientX)/2,(e.targetTouches[0].clientY+e.targetTouches[1].clientY)/2))
 pinch=next
},{capture:true,passive:false})
r.domElement.addEventListener('touchend',()=>{pinch=0})
r.domElement.addEventListener('touchcancel',()=>{pinch=0})
function orbitZoom(dt){
 if(goal===null||walking||flight)return
 const offset=cam.position.clone().sub(target),d=offset.length()
 const dest=Math.max(streetThreshold,goal)
 const k=1-Math.exp(-13*dt)
 const next=Math.abs(dest-d)<.35?dest:d*Math.pow(dest/d,k)
 const spherical=new T.Spherical().setFromVector3(offset)
 spherical.radius=next
 // Rise above the skyline before descending into narrow streets.
 if(next<d&&next<300)spherical.phi=T.MathUtils.lerp(spherical.phi,.65,k*T.MathUtils.smoothstep(300-next,0,180))
 offset.setFromSpherical(spherical)
 if(anchor)trackAnchor(offset,next)
 cam.position.copy(offset).add(target);ctrl.update()
 if(goal<streetThreshold&&next<streetThreshold+1){
 if(!pending)fly(true)
 }
 else if(next===dest)goal=null
}
function travel(dt){
 const f=flight
 f.t=T.MathUtils.clamp(f.t+(f.down?1:-1)*dt/1.14,0,1)
 const t=f.t*f.t*(3-2*f.t),p=cam.position
 // Horizontal movement finishes above the rooftops.
 const slide=1-Math.pow(1-t,5)
 p.copy(f.air).lerp(f.ground,slide)
 p.y=Math.max(height(p.x,p.z)+1.7,T.MathUtils.lerp(f.air.y,f.ground.y,t))
 cam.quaternion.slerpQuaternions(f.airQ,f.footQ,t)
 cam.fov=52+13*t
 if(f.t>0&&f.t<1)return
 flight=null;changed=true
 if(f.t===1){
 goal=null;walking=true;ctrl.enabled=false
 p.copy(f.ground);cam.rotation.set(pitch,yaw,0,'YXZ')
 simulation.audioStart()
 }else{
 walking=false;ctrl.enabled=true;ctrl.update()
 }
 setTravelUI()
}
function setTravelUI(){
 window.motrilStreetMode?.(walking)
 $('walk').textContent=walking?'Salir':'A pie';$('walk').classList.toggle('on',walking)
 $('help').textContent=walking?'WASD · Arrastra para mirar · Aleja la rueda o pulsa Esc para subir':'Arrastra para girar · Botón derecho para desplazar · Acerca la rueda para caminar'
}

$('north').onclick=()=>{if(flight)return;yaw=0;if(!walking)view(target.x,target.z,cam.position.distanceTo(target));dirty=true}
$('plus').onclick=()=>zoom(.7);$('minus').onclick=()=>zoom(1/.7)
onkeydown=e=>{if(pick.open||$('vehicleMenu')?.open)return;if(walking&&!flight){if(e.code==="Escape"&&!document.pointerLockElement)zoom(1.01);return}if(choosing&&e.code==='Escape')choose(false);keys.add(e.code);if(e.code==='Escape'&&(walking||flight))zoom(1.01)}
onkeyup=e=>keys.delete(e.code);onblur=()=>keys.clear()
r.domElement.onpointerdown=e=>{
 if(!walking||flight||document.pointerLockElement)return
 if(drag||pinch)return; drag=[e.clientX,e.clientY,e.pointerId]
 try{r.domElement.setPointerCapture(e.pointerId)}catch(error){
  if(error.name!=='InvalidStateError'&&error.name!=='NotFoundError')throw error
 }
}
function endLook(e){if(drag?.[2]===e.pointerId)drag=null}
for(const type of ['pointerup','pointercancel','lostpointercapture'])r.domElement.addEventListener(type,endLook)
onpointermove=e=>{if(walking&&drag&&drag[2]===e.pointerId&&!document.pointerLockElement){yaw-=(e.clientX-drag[0])*.004;pitch=T.MathUtils.clamp(pitch-(e.clientY-drag[1])*.004,-1.45,1.45);drag=[e.clientX,e.clientY,e.pointerId];dirty=true}}
const clampPoint=p=>{p.x=T.MathUtils.clamp(p.x,-11980,11980);p.z=T.MathUtils.clamp(p.z,-9980,9980);p.y=height(p.x,p.z)}
let lastShadow=-Infinity,changedShadow=true
let streetDetail=false,travellingFrame=false
// Medición y composición en GPU, sin leer píxeles desde la CPU.
function setupPhotoPass(){
 if(!r.capabilities.isWebGL2&&!r.extensions.has('WEBGL_depth_texture'))return null
 const buffer=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 buffer.texture.encoding=r.outputEncoding
 buffer.texture.generateMipmaps=false
 const size=new T.Vector2()
 const target2D=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const glow=target2D(),scratch=target2D()
 let meter=target2D(),previous=target2D(),lastTime=null
 const uniforms={
  bloomMap:{value:glow.texture},meterMap:{value:null},day:cycle.daylight,
  nearView:{value:false},
  imageMap:{value:buffer.texture},depthMap:{value:buffer.depthTexture},
  pixel:{value:new T.Vector2()},lens:{value:new T.Vector2()},
  planes:{value:new T.Vector2()},sunView:{value:new V()},sunStrength:{value:0}
 }
 const material=new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`
   varying vec2 coord;
   void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
  `,
  fragmentShader:`
   varying vec2 coord;
   uniform sampler2D imageMap,depthMap,bloomMap,meterMap;
   uniform float day;
   uniform bool nearView;
   uniform vec2 pixel,lens,planes;
   uniform vec3 sunView;
   uniform float sunStrength;
   float distanceAt(vec2 uv){
    float z=texture2D(depthMap,uv).r;
    return planes.x/(1.-z*(1.-planes.x/planes.y));
   }
   vec3 pointAt(vec2 uv){
    return vec3((uv*2.-1.)*lens,-1.)*distanceAt(uv);
   }
   // Elegir el vecino continuo en siluetas y esquinas.
   vec3 tangentAt(vec3 p,vec2 stepUV){
    vec3 a=pointAt(coord+stepUV)-p,b=p-pointAt(coord-stepUV);
    return abs(a.z)<abs(b.z)?a:b;
   }
   float occlusion(vec3 p,out vec3 n){
    vec3 dx=tangentAt(p,vec2(pixel.x,0.));
    vec3 dy=tangentAt(p,vec2(0.,pixel.y));
    n=normalize(cross(dx,dy));
    float metresPerPixel=-2.*p.z*lens.y*pixel.y;
    float radius=clamp(metresPerPixel*36.,.18,1.15);
    vec2 spread=pixel*min(52.,radius/metresPerPixel);
    float blocked=0.;
    vec2 dir=vec2(.8,.6);
    for(int i=0;i<16;i++){
     float t=(float(i)+1.)/16.;
     vec2 uv=coord+dir*spread*(.038+.962*t*t);
     vec3 delta=pointAt(uv)-p;
     float dist=length(delta);
     float cosine=(dot(n,delta)-.003)/max(.001,dist);
     blocked+=max(0.,cosine-.10)*(1.-smoothstep(.03,radius,dist));
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    }
    return min(.34,blocked*.085);
   }
   float contact(vec3 p){
    float shadow=0.;
    for(int i=1;i<=8;i++){
     float t=float(i)/8.;
     vec3 q=p+sunView*(.018+.52*t*t);
     vec2 uv=.5-.5*q.xy/(q.z*lens);
     if(q.z>=-planes.x||any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
     float gap=-q.z-distanceAt(uv);
     float hit=smoothstep(.009,.028,gap)*(1.-smoothstep(.055,.15,gap));
     shadow=max(shadow,hit*(1.-.7*t));
    }
    return shadow*.23*sunStrength;
   }
   void main(){
    vec4 color=texture2D(imageMap,coord);
    // El búfer de profundidad no usa MSAA. Filtrar solo bordes de alto contraste.
    vec3 lum=vec3(.299,.587,.114);
    vec2 h=pixel*.5;
    float nw=dot(texture2D(imageMap,coord-h).rgb,lum);
    float ne=dot(texture2D(imageMap,coord+vec2(h.x,-h.y)).rgb,lum);
    float sw=dot(texture2D(imageMap,coord+vec2(-h.x,h.y)).rgb,lum);
    float se=dot(texture2D(imageMap,coord+h).rgb,lum);
    vec2 edge=vec2(sw+se-nw-ne,nw+sw-ne-se);
    float contrast=length(edge);
    if(contrast>.075){
     vec2 offset=pixel*edge*(.78/contrast);
     vec3 along=.5*(texture2D(imageMap,coord-offset).rgb+texture2D(imageMap,coord+offset).rgb);
     color.rgb=mix(color.rgb,along,.72*smoothstep(.075,.32,contrast));
    }
    vec3 p=pointAt(coord);
    if(nearView&&p.z> -105.){
     vec3 n;
     float ao=occlusion(p,n);
     float facing=smoothstep(.03,.24,dot(n,sunView));
     float shade=sunStrength*facing>.01?contact(p)*facing:0.;
     color.rgb*=1.-(ao+shade*(1.-ao))*(1.-smoothstep(42.,105.,-p.z));
    }
    // El búfer contiene color de pantalla. Aplicar la ganancia en luz lineal.
    vec2 meter=texture2D(meterMap,vec2(.5)).rg;
    float gain=.73+.69*(meter.x+meter.y/255.);
    vec3 rgb=max(color.rgb,vec3(0.));
    vec3 linearRGB=rgb*rgb*gain;
    linearRGB+=texture2D(bloomMap,coord).rgb*mix(.24,.105,day);
    vec3 exposed=sqrt(max(linearRGB,vec3(0.)));
    vec3 shoulder=max(exposed-.82,vec3(0.));
    exposed=min(exposed,vec3(.82))+shoulder/(1.+3.35*shoulder);
    float y=dot(exposed,lum);
    vec3 shadows=vec3(-.007,.001,.012)*(1.-smoothstep(.12,.49,y));
    vec3 highlights=vec3(.013,.005,-.009)*smoothstep(.46,.93,y);
    vec3 graded=mix(vec3(y),exposed,.965)+day*(shadows+highlights);
    graded+=.085*(y-.43)*4.*y*(1.-y);
    gl_FragColor=vec4(graded,color.a);
   }
  `
 })
 // Superficie de pantalla del filtro, independiente del mundo y de su cámara.
 const screen=new T.Mesh(new T.PlaneGeometry(2,2),material)
 screen.frustumCulled=false
 const camera=new T.Camera()
 function filter(params,fragmentShader){
  return new T.ShaderMaterial({uniforms:params,vertexShader:material.vertexShader,
   fragmentShader,depthTest:false,depthWrite:false,toneMapped:false})
 }
 const measure=filter({imageMap:uniforms.imageMap,history:{value:null},dt:{value:0},day:cycle.daylight},`
  uniform sampler2D imageMap,history;
  uniform float dt,day;
  void main(){
   float sum=0.;
   for(int y=0;y<8;y++)for(int x=0;x<8;x++){
    vec2 uv=.12+.76*(vec2(float(x),float(y))+.5)/8.;
    vec3 col=texture2D(imageMap,uv).rgb;
    sum+=log(.06+dot(col,vec3(.2126,.7152,.0722)));
   }
   float level=exp(sum/64.)-.06;
   float targetGain=clamp(pow(mix(.16,.46,day)/max(.04,level),.55),.76,1.39);
   vec2 old=texture2D(history,vec2(.5)).rg;
   float prev=.73+.69*(old.x+old.y/255.);
   float gain=mix(prev,targetGain,1.-exp(-dt*(targetGain<prev?3.2:1.55)));
   float packedGain=(gain-.73)/.69*255.;
   gl_FragColor=vec4(floor(packedGain)/255.,fract(packedGain),0.,1.);
  }`)
 const bright=filter({imageMap:uniforms.imageMap,pixel:uniforms.pixel,day:cycle.daylight},`
  varying vec2 coord;
  uniform sampler2D imageMap;
  uniform vec2 pixel;
  uniform float day;
  vec3 selectLight(vec2 uv){
   vec3 c=texture2D(imageMap,uv).rgb;
   float y=dot(c,vec3(.299,.587,.114));
   return c*c*smoothstep(mix(.55,.865,day),mix(.86,.99,day),y);
  }
  void main(){
   vec2 a=pixel,b=vec2(pixel.x,-pixel.y);
   gl_FragColor=vec4(.25*(selectLight(coord+a)+selectLight(coord-a)+selectLight(coord+b)+selectLight(coord-b)),1.);
  }`)
 const blur=filter({sourceMap:{value:null},stepUV:{value:new T.Vector2()}},`
  varying vec2 coord;
  uniform sampler2D sourceMap;
  uniform vec2 stepUV;
  void main(){
   vec3 c=texture2D(sourceMap,coord).rgb*.227027;
   vec2 a=stepUV*1.384615,b=stepUV*3.230769;
   c+=.316216*(texture2D(sourceMap,coord+a).rgb+texture2D(sourceMap,coord-a).rgb);
   c+=.070270*(texture2D(sourceMap,coord+b).rgb+texture2D(sourceMap,coord-b).rgb);
   gl_FragColor=vec4(c,1.);
  }`)
 function pass(shader,destination){
  screen.material=shader
  r.setRenderTarget(destination)
  r.render(screen,camera)
 }
 return ()=>{
  r.getDrawingBufferSize(size)
  buffer.setSize(size.x,size.y)
  uniforms.pixel.value.set(1/size.x,1/size.y)
  uniforms.planes.value.set(cam.near,cam.far)
  uniforms.lens.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
  r.setRenderTarget(buffer)
  r.render(scene,cam)
  const now=performance.now()
  measure.uniforms.dt.value=lastTime===null?10:Math.min(.25,(now-lastTime)/1000)
  lastTime=now
  measure.uniforms.history.value=previous.texture
  pass(measure,meter)
  uniforms.meterMap.value=meter.texture
  const swap=previous
  previous=meter
  meter=swap
  const w=Math.ceil(size.x/4),h=Math.ceil(size.y/4)
  glow.setSize(w,h)
  scratch.setSize(w,h)
  pass(bright,glow)
  blur.uniforms.sourceMap.value=glow.texture
  blur.uniforms.stepUV.value.set(1/w,0)
  pass(blur,scratch)
  blur.uniforms.sourceMap.value=scratch.texture
  blur.uniforms.stepUV.value.set(0,1/h)
  pass(blur,glow)
  uniforms.nearView.value=walking||cam.position.distanceTo(target)<135
  uniforms.sunView.value.copy(cycle.sunlight.value).transformDirection(cam.matrixWorldInverse)
  uniforms.sunStrength.value=T.MathUtils.smoothstep(cycle.sunlight.value.y,0,.24)
  pass(material,null)
 }
}
const photoPass=setupPhotoPass()
function drawMotril(){

 garvayo.update(cam.position)
 agustinos.update(cam.position)
 aurora.update(cam.position)
 lagos.update(cam.position,weather.value[3])
 if(photoPass)photoPass()
 else r.render(scene,cam)
}
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.08,(now-last)/1000);last=now
 if(!dirty&&!flight&&goal===null&&!walking){
  if(document.hidden||now-weather.value[3]*1000<100)return
  weather.value[3]=now*.001
  drawMotril()
  return
 }
 weather.value[3]=now*.001
 const p=cam.position
 orbitZoom(dt)
 const travelling=!!flight
 if(travelling){travel(dt);forest(p)}
 else if(walking){
 if(window.motrilGameMotion)window.motrilGameMotion(p,dt)
 else{
 const speed=dt*(keys.has('ShiftLeft')?5:1.6),a=(keys.has('KeyW')-keys.has('KeyS'))*speed,b=(keys.has('KeyD')-keys.has('KeyA'))*speed
 const norm=a&&b?Math.SQRT1_2:1;move(p,(b*Math.cos(yaw)-a*Math.sin(yaw))*norm,-(a*Math.cos(yaw)+b*Math.sin(yaw))*norm)
 clampPoint(p);p.y+=1.7
 }
 forest(p);cam.rotation.set(pitch,yaw,0,'YXZ')
 }else{
 forest(p);const old=target.clone();clampPoint(target);p.add(target).sub(old)
 p.y=Math.max(p.y,height(p.x,p.z)+3);cam.lookAt(target)
 }
 travellingFrame=travelling
 streetDetail=walking||!!flight||p.distanceTo(target)<230
 for(const b of city.children)b.visible=!walking||b.geometry.boundingSphere.center.distanceTo(p)<1600+b.geometry.boundingSphere.radius;updateStreet(p);atmosphere(p);architecture(walking&&!flight?p:flight?flight.ground:target);if(!flight)simulation.update(p,dt);else if(walking)simulation.stop();cam.near=walking||flight?.1:Math.max(.25,cam.position.distanceTo(target)/1500);cam.updateProjectionMatrix()
 detail();changedShadow||=changed;changed=false
 const q=walking?p:target
 $('district').hidden=!walking;facades.update(p,now)
 $('pos').textContent='UTM 30N   '+Math.round(q.x+453000)+' E   ·   '+Math.round(4068000-q.z)+' N   ·   Cota '+Math.round(height(q.x,q.z))+' m'+'   ·   Catastro y PNOA'
 if(poniente)poniente.visible=Math.hypot(p.x+55,p.z-1480)<2500||!walking&&Math.hypot(target.x+55,target.z-1480)<1500
 santaAna.visible=Math.hypot(p.x-530,p.z-200)<15000;parque.update(p);$('north').style.transform='rotate('+ (walking?yaw:ctrl.getAzimuthalAngle()) +'rad)'
 if(changedShadow||now-lastShadow>32||!walking&&!flight){
 r.shadowMap.needsUpdate=true;lastShadow=now;changedShadow=false
 }
 window.motrilGameFrame?.(now,dt)
 const restoreView=window.motrilGameRender?.(dt)
 const cargandoAgro=agro.update(p)
 drawMotril();restoreView?.();dirty=cargandoAgro||!!buildTrim||streaming||!!pending
}
addEventListener('resize',()=>dirty=true)
// Motril, fase 5. Metros UTM locales. Las ubicaciones OSM son referencias, no inventarios en tiempo real.
const barrio=new T.Group()
scene.add(barrio)
const assets=new Map(),painted=new T.MeshStandardMaterial({roughness:.66}),enamel=new T.MeshStandardMaterial({roughness:.25,metalness:.16})
const cylinder=new T.CylinderGeometry(.5,.5,1,16),pot=new T.CylinderGeometry(.5,.36,1,16),cone=new T.CylinderGeometry(.03,.5,1,12)
const sphere=new T.SphereGeometry(.5,12,8),leafPlane=new T.PlaneGeometry()
function seeded(s){return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
function label(key,draw,foliage=false){
 if(assets.has(key))return assets.get(key)
 const c=document.createElement('canvas');c.width=512;c.height=foliage?512:128
 const ctx=c.getContext('2d');draw(ctx)
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4
 const m=new T.MeshStandardMaterial({map:t,side:T.DoubleSide,alphaTest:.37,roughness:.8})
 assets.set(key,m);return m
}
const leaves=label('magnolia',ctx=>{
 const rnd=seeded(13)
 for(let i=0;i<175;i++){
 const a=rnd()*Math.PI*2,l=Math.sqrt(rnd())*214
 const x=256+Math.cos(a)*l,y=256+Math.sin(a)*l
 ctx.beginPath();ctx.moveTo(256,280);ctx.lineTo(x,y);ctx.strokeStyle='#524631';ctx.lineWidth=2;ctx.stroke()
 ctx.save();ctx.translate(x,y);ctx.rotate(a+rnd()-.5)
 ctx.beginPath();ctx.moveTo(-26,0);ctx.quadraticCurveTo(-3,-25,33,0);ctx.quadraticCurveTo(-7,24,-26,0)
 ctx.fillStyle='hsl('+(80+rnd()*40)+',40%,'+(18+rnd()*27)+'%)';ctx.fill()
 ctx.strokeStyle='#b8c17b88';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-25,0);ctx.lineTo(26,0);ctx.stroke();ctx.restore()
 }
},true)
function carHull(profile){
 const pts=[],idx=[]
 for(const [x,y,w] of profile)pts.push(x,y,-w,x,y,w)
 for(let i=0;i<profile.length;i++){
 const a=i*2
 const next=(a+2)%(profile.length*2)
 idx.push(a,a+1,next,next,a+1,next+1)
 if(i>0&&i<profile.length-1)idx.push(0,a,next,1,next+1,a+1)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx)
 const f=g.toNonIndexed();f.computeVertexNormals();g.dispose();return f
}
const autoBase=carHull([[-2,.29,.78],[-2.08,.56,.82],[-1.95,.86,.84],[-1.55,.97,.85],[1.3,.91,.86],[1.99,.74,.8],[2.08,.48,.78],[1.95,.29,.77]])
const autoTop=carHull([[-1.73,.91,.82],[-1.25,1.43,.68],[-.92,1.51,.66],[.48,1.49,.65],[1.31,.88,.81]])
enamel.side=T.DoubleSide
function* streetLife(p,{barrio,obstacles,codeAt}){


 const batches=new Map(),stats={}
 barrio.userData.counts=stats
 const ink=0x293337,brass=0xb7945a,white=0xf5ebd7
 const add=(g,color,x,y,z,w,h,d,angle=0,mat=painted,tilt=0,roll=0)=>{
 const key=g.id+':'+mat.id
 if(!batches.has(key))batches.set(key,{g,mat,list:[]})
 batches.get(key).list.push([color,x,y,z,w,h,d,angle,tilt,roll])
 }
 const floor=(x,z)=>height(x,z)+rise(codeAt(x,z))
 const room=(x,z,r=.35)=>!blocked(x,z,false)&&!obstacles.some(([u,v,s])=>(u-x)**2+(v-z)**2<(s+r)**2)
 const count=k=>stats[k]=(stats[k]||0)+1
 function frameAt(x,z,a,y=floor(x,z),grade=0){
 const co=Math.cos(a),si=Math.sin(a)
 return (g,c,u,v,w,l,h,d,rot=0,m=painted,tilt=0,roll=0)=>add(g,c,x+co*u+si*w,y+v+grade*u,z-si*u+co*w,l,h,d,a+rot,m,tilt,roll+grade)
 }
 function magnolia(x,z,h){
 if(!room(x,z,.16))return
 count('árboles');obstacles.push([x,z,.44])
 const rnd=seeded(Math.floor(x*156+z*13)),part=frameAt(x,z,0)
 part(cylinder,0x64503c,0,h*.29,0,.2,h*.6,.2)
 part(cylinder,0x50442f,0,.019,0,1.14,.043,1.14)
 for(let i=0;i<8;i++){
 const a=i*2.4
 part(cylinder,0x635140,.38*Math.sin(a),h*.49+i*.13,.38*Math.cos(a),.079,1.22,.079,a,painted,.72)
 }
 const rad=Math.min(h*.32,2.4)
 for(let i=0;i<48;i++){
 const a=i*2.399,t=rnd()*2-1,k=Math.sqrt(1-t*t)*rad*(.44+rnd()*.48)
 part(leafPlane,i%3?0xfffceb:0xbdd08d,Math.cos(a)*k,h*.72+t*rad*.82,Math.sin(a)*k,rad*.93,rad*.86,1,a,leaves,rnd()*2-1,rnd()*3)
 }
 }
 function bench(x,z,a){
 if(!room(x,z,.58))return
 count('bancos');obstacles.push([x,z,.94])
 const part=frameAt(x,z,a)
 for(const u of [-.69,.69]){
 for(const w of [-.2,.2])part(box,ink,u,.23,w,.065,.46,.075)
 part(box,ink,u,.44,0,.085,.075,.59)
 part(box,ink,u,.69,-.26,.055,.56,.061,0,painted,-.13)
 part(box,ink,u,.69,0,.061,.05,.51)
 part(box,ink,u,.56,.19,.05,.25,.05)
 }
 for(let i=0;i<6;i++)part(box,i%2?0xa66032:0x99512a,0,.482,i*.09-.225,1.86,.047,.081)
 for(let i=0;i<4;i++)part(box,0xa66538,0,.59+i*.104,-.245-i*.014,1.86,.088,.045,0,painted,-.13)
 }
 function lamp(x,z){
 if(!room(x,z,.19))return
 obstacles.push([x,z,.39]);count('farolas')
 const part=frameAt(x,z,0)
 for(const [y,w,h] of [[.09,.4,.18],[.43,.24,.68],[.83,.3,.11],[2.45,.113,3.3],[4,.27,.12],[4.15,.38,.07]])part(cylinder,ink,0,y,0,w,h,w)
 part(pot,0xffffff,0,4.47,0,.48,.64,.48,0,lampGlass)
 for(const u of [-.164,.164])for(const w of [-.164,.164])part(box,ink,u,4.46,w,.032,.64,.032)
 part(cone,ink,0,4.94,0,.8,.33,.8);part(sphere,brass,0,5.15,0,.12,.17,.12)
 }
 function bin(x,z){
 if(!room(x,z,.14))return
 obstacles.push([x,z,.43]);count('papeleras')
 const part=frameAt(x,z,0)
 part(cylinder,ink,0,.42,0,.44,.77,.44)
 for(let i=0;i<18;i++)part(box,0x52605b,.223*Math.sin(i*.349),.43,.223*Math.cos(i*.349),.047,.62,.025,i*.349)
 part(cylinder,0x101715,0,.813,0,.38,.018,.38)
 }
 function vehicle(x,z,a,id){
 const co=Math.cos(a),si=Math.sin(a)
 for(const u of [-1.6,0,1.6])if(!room(x+co*u,z-si*u,.92))return
 const grade=(floor(x+co*1.34,z-si*1.34)-floor(x-co*1.34,z+si*1.34))/2.68
 const part=frameAt(x,z,a,floor(x,z),grade),color=[0xe9e6dd,0x47535d,0x224463,0x8e2822,0xa4a8aa,0xf5f2ea][id%6]
 for(const u of [-1.35,0,1.35])obstacles.push([x+co*u,z-si*u,1.07])
 count('coches')
 vehicleBody(part,color)
 }
 function front(x,z){
 let best=10,hit
 const seen=new Set()
 for(const u of [-10,0,10])for(const w of [-10,0,10])for(const path of blocks.get(Math.floor((x+u)/20)*5000+Math.floor((z+w)/20))||[])seen.add(path)
 for(const [ring] of seen)for(let i=0;i<ring.length;i++){
 const [u,w]=ring[i],[v,r]=ring[(i+1)%ring.length],l=Math.hypot(v-u,r-w)
 if(l<2.1)continue
 const dx=(v-u)/l,dz=(r-w)/l,t=Math.min(l-1,Math.max(1,(x-u)*dx+(z-w)*dz))
 const X=u+t*dx,Z=w+t*dz,dist=Math.hypot(X-x,Z-z)
 if(dist>=best)continue
 for(const sign of [-1,1]){
 const nx=-sign*dz,nz=sign*dx
 if(blocked(X+nx*.8,Z+nz*.8,false))continue
 best=dist;hit=[X,Z,Math.atan2(nx,nz),nx,nz,Math.min(3.55,2*Math.min(t,l-t))]
 }
 }
 return hit
 }
 function terrace(x,z,a){
 if(!room(x,z,1.15)||codeAt(x,z)<200)return
 const part=frameAt(x,z,a)
 obstacles.push([x,z,1.05]);count('terrazas')
 part(cylinder,ink,0,1.24,0,.048,2.48,.048)
 part(cone,0xe6d6ad,0,2.53,0,2.74,.53,2.74)
 part(cylinder,0xe6d6ad,0,2.23,0,2.74,.13,2.74)
 part(cylinder,white,0,.76,0,.84,.055,.84)
 part(cylinder,ink,0,.05,0,.36,.1,.36)
 for(let i=0;i<3;i++){
 const u=Math.sin(i*2.094),w=Math.cos(i*2.094)
 part(box,0x346358,u*.705,.452,w*.705,.435,.048,.42,i*2.094)
 part(box,0x346358,u*.91,.73,w*.91,.435,.24,.046,i*2.094)
 for(const l of [-.18,.18])for(const d of [.53,.89])part(cylinder,ink,u*d+w*l,d>.8?.41:.22,w*d-u*l,.027,d>.8?.82:.44,.027)
 part(cylinder,white,u*.28,.832,w*.28,.091,.092,.091)
 }
 }
 function shop(x,z,type,name,id){
 if(x>5&&x<223&&z>1260&&z<1374&&/copingra|betel|akram|hiper toys|superdescanso|rapimueble|mister home|pilar grau|farmacia la palma|escudero|supermercados dani/i.test(name))return
 if(x>230&&x<300&&z>410&&z<485&&/silvia|pera limonera|melaza/i.test(name))return
 if(x>-125&&x<15&&z>1430&&z<1600&&["McDonald's","Aldi","Lidl","Pepco"].includes(name))return
 const f=front(x,z)
 if(!f)return
 const [X,Z,a,nx,nz,W]=f,part=frameAt(X,Z,a)
 const cafe=['cafe','bar','restaurant','pub','fast_food'].includes(type)
 const tint=['#274741','#7c3432','#283748','#493827'][id%4]
 const m=label(name,ctx=>{
 ctx.fillStyle=tint;ctx.fillRect(0,0,512,128);ctx.strokeStyle='#e2c89b';ctx.lineWidth=3;ctx.strokeRect(7,7,498,114)
 ctx.fillStyle='#fff4d8';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='bold 47px Georgia';ctx.fillText(name,256,64,465)
 })
 part(box,ink,0,2.66,.08,W,.6,.16)
 part(leafPlane,0xffffff,0,2.66,.17,W,.6,1,0,m)
 count('rótulos')
 const shopWidth=W*.88
 const display=label('display'+type,ctx=>{
 const gradient=ctx.createLinearGradient(0,0,0,128)
 gradient.addColorStop(0,'#deb575');gradient.addColorStop(.28,'#694c38');gradient.addColorStop(1,'#291f1d')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,512,128)
 const rnd=seeded(id)
 for(let row=0;row<3;row++){
 for(let i=0;i<24;i++){
 const y=42+row*32,h=6+rnd()*18
 ctx.fillStyle=['#a2784c','#d1b281','#a4462b','#554d41','#ceba96','#797757'][Math.floor(rnd()*6)]
 ctx.fillRect(i*21+2,y-h,8+rnd()*10,h)
 }
 ctx.fillStyle='#382a1e';ctx.fillRect(0,42+row*32,512,4)
 }
 ctx.fillStyle='#aacadd35';ctx.fillRect(0,0,512,128)
 ctx.fillStyle='#ffffff26';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(410,0);ctx.lineTo(90,128);ctx.lineTo(0,128);ctx.fill()
 })
 part(box,ink,0,1.22,.07,shopWidth,2.38,.14)
 part(leafPlane,white,0,1.34,.148,shopWidth-.11,1.86,1,0,display)
 for(const side of [-.47,-.15,.15,.47])part(box,ink,side*shopWidth,1.32,.19,.04,2,.08)
 part(box,brass,0,.37,.22,shopWidth,.055,.18)
 part(box,ink,0,2.31,.24,shopWidth,.07,.29)
 if(cafe){
 for(let i=0;i<13;i++)part(box,i%2?white:0x2a5b53,(i-6)*W/13,2.35,.61,W/13,.047,1.28,0,painted,.24)
 terrace(X+nx*2.55,Z+nz*2.55,a)
 }
 }
 function sign(x,z,type){
 if(!room(x,z,.21))return
 const part=frameAt(x,z,0)
 const m=label('sign'+type,c=>{
 c.fillStyle=type==='parking'?'#14559d':'#b92826'
 if(type==='parking'){c.fillRect(0,0,512,512);c.fillStyle='white';c.font='bold 420px Arial';c.fillText('P',118,406)}
 else{c.beginPath();c.moveTo(20,40);c.lineTo(492,40);c.lineTo(256,473);c.closePath();c.fill();c.fillStyle='white';c.beginPath();c.moveTo(91,86);c.lineTo(421,86);c.lineTo(256,381);c.fill()}
 },true)
 part(cylinder,0x929695,0,1.32,0,.055,2.64,.055)
 part(leafPlane,0xffffff,0,2.51,.04,.68,.68,1,0,m)
 obstacles.push([x,z,.34]);count('señales')
 }
 const local=localPOI(p,74)
 let done=0
 for(const [x,z,k] of local){
 if(++done%12===0)yield
 if(k==='crossing'){
 const candidates=roadIndex.query(x,z,12);let nearest=Infinity,angle=0,width=0;
 for(const [kind,w,,line,area] of candidates){if(kind!==1||area)continue;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],dx=c-a,dz=d-b,l=dx*dx+dz*dz;if(l<.01)continue;const t=T.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/l,0,1),dist=Math.hypot(x-a-dx*t,z-b-dz*t);if(dist<nearest){nearest=dist;angle=Math.atan2(-dz,dx);width=w;}}}
 if(nearest<4.2&&width>2){const n=Math.max(2,Math.floor(width/.86));for(let i=0;i<n;i++){const across=(i-(n-1)/2)*.86,xx=x+Math.sin(angle)*across,zz=z+Math.cos(angle)*across;add(box,0xf1eddd,xx,height(xx,zz)+.077,zz,2.4,.022,.46,angle);}count('pasos de peatones');}
 }
 if(k==='tree'&&!(x>630&&x<679&&z>1452&&z<1467))magnolia(x,z,4.1+Math.abs(Math.sin(x*11+z))*2.35)
 if(k==='bench')bench(x,z,Math.abs(x-506)<17&&Math.abs(z-1270)<43?(x<507?1.405:-1.736):0)
 if(k==='street_lamp')lamp(x,z)
 if(k==='waste_basket')bin(x,z)
 if(k==='bollard'&&room(x,z,.15)){add(cylinder,ink,x,floor(x,z)+.39,z,.14,.78,.14);obstacles.push([x,z,.34])}
 }
 for(const [x,z,k,name,tag,,style,pts] of local){
 yield
 const id=Math.abs(Math.round(x*13+z*37))
 if(k==='parking'&&huerta.zona(x,z))continue
 if(k==='parking'&&style==='street_side'&&pts.length>=4){
 const poly=pts.slice(0,-1)
 let len=0,a=0
 poly.forEach(([u,w],i)=>{const [v,r]=pts[i+1],d=Math.hypot(u-v,w-r);if(d>len){len=d;a=Math.atan2(w-r,v-u)}})
 const co=Math.cos(a),si=Math.sin(a)
 const us=poly.map(([u,w])=>u*co-w*si),vs=poly.map(([u,w])=>u*si+w*co)
 const mid=(arr)=>(Math.min(...arr)+Math.max(...arr))/2
 const X=mid(us)*co+mid(vs)*si,Z=mid(vs)*co-mid(us)*si
 const n=Math.min(9,Math.floor((Math.max(...us)-Math.min(...us))/4.85))
 for(let i=0;i<n;i++)if((i+id)%5!==0&&!(Math.abs(X+(i-(n-1)/2)*5*co-84)<3.7&&Math.abs(Z-1310)<3))vehicle(X+(i-(n-1)/2)*5*co,Z-(i-(n-1)/2)*5*si,a,id+i)
 if(n>1&&!(X>840&&X<930&&Z>1210&&Z<1320))sign(X+si*1.55,Z+co*1.55,'parking')
 }
 if(['Telepizza','La Patrona','Mas ke Pizzas Express','Frutas Y Verduras La Pera','Sweet Kocoa','Mercaoro','Kiosco Casares','Farmacia Caballero','Padthaiwok'].includes(name)||name==='Bar Terraza'||name==='Patatas Mari')continue
 if(name&&k!=='vacant'&&(tag==='shop'||['cafe','bar','restaurant','fast_food','pub','pharmacy'].includes(k)))shop(x,z,k,name,id)
 if(k==='give_way'&&Math.hypot(x-718,z-1477)>12){
 const f=front(x,z)
 if(f)sign(f[0]+f[3]*1.3,f[1]+f[4]*1.3,k)
 }
 }
 for(const [x,z] of [[494,1250],[498,1251],[513,1302]])if(Math.hypot(x-p.x,z-p.z)<70)terrace(x,z,-.17)
 for(const [x,z] of [[504,1292],[516,1290],[508,1304],[500,1255],[493,1252],[511,1291],[516,1304]]){
 if(Math.hypot(p.x-x,p.z-z)>69||!room(x,z,.95))continue
 const part=frameAt(x,z,.165),rnd=seeded(x+z)
 obstacles.push([x,z,.96]);count('jardineras')
 part(box,0xb7ad96,0,.27,0,1.8,.54,.79)
 part(box,0xe1d6c1,0,.52,0,1.89,.1,.87)
 part(box,0x523d2d,0,.58,0,1.7,.04,.68)
 for(let j=0;j<20;j++){
 const u=rnd()*1.52-.76,w=rnd()*.54-.27
 part(leafPlane,white,u,.75,w,.7,.62,1,rnd()*6,leaves,rnd()-.5)
 part(sphere,j%4?0xc6385c:0xffe6dc,u,.83+rnd()*.18,w,.112,.1,.11)
 }
 }
 for(const {g,mat,list} of batches.values()){
 yield
 const mesh=new T.InstancedMesh(g,soften(mat),list.length)
 list.forEach(([c,x,y,z,w,h,d,a,t,r],i)=>{
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(t,a,r,'YXZ');dummy.updateMatrix()
 mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(c).convertSRGBToLinear())
 })
 mesh.castShadow=mesh.receiveShadow=true;barrio.add(mesh)
 }
 dummy.rotation.set(0,0,0)
}

$('paseo5').onclick=()=>{enter(502,1272,.3);pitch=.02}
$('cafe5').onclick=()=>{enter(504,1257,.95);pitch=.02}
$('sur5').onclick=()=>{enter(512,1295,-2.25);pitch=.04}
function vehicleBody(part,color){
 if(window.motrilTrafficBody)return window.motrilTrafficBody(part,color)
 const ink=0x293337
 part(autoBase,color,0,0,0,1,1,1,0,enamel)
 part(autoTop,0x26373e,0,0,0,1,1,1,0,enamel)
 part(box,color,-.32,1.5,0,1.53,.078,1.36,0,enamel)
 for(const side of [-1,1]){
 for(const u of [-1.34,1.33]){
 part(cylinder,0x181b1e,u,.33,side*.8,.666,.24,.666,0,painted,Math.PI/2)
 part(cylinder,0xbec5c8,u,.33,side*.93,.43,.025,.43,0,enamel,Math.PI/2)
 for(let j=0;j<5;j++)part(box,0x596068,u,.33,side*.946,.36,.038,.015,0,painted,0,j*.63)
 part(box,0xcccccc,u*.52,.804,side*.858,.17,.032,.032)
 }
 part(box,ink,-.38,1.2,side*.752,.098,.61,.039,0,painted,-side*.27)
 part(sphere,color,.78,1.025,side*.93,.29,.145,.22,0,enamel)
 part(box,0xb4211c,-2.047,.685,side*.57,.074,.145,.42)
 part(box,0xfff6d7,2,.667,side*.56,.09,.13,.42)
 part(box,0xe5e4d7,2.086*side,.49,0,.024,.114,.5)
 }
 part(box,ink,2.053,.59,0,.058,.17,.74)
}
// Lanzar los enlaces de los programas principales mientras se construyen el parque y la simulación.
const preloadCamera=cam.clone()
preloadCamera.position.set(400,height(400,1650)+5544,8514)
preloadCamera.lookAt(400,height(400,1650),1650)
inicioMotril.shaders(r,scene,preloadCamera)
const simulation=(()=>{
 const group=new T.Group();scene.add(group)
 const graph=new Map(),edges=grid80(),walks=grid80(),agents=[]
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const point=([x,z])=>({x,z})
 const key=a=>a.x+','+a.z
 function edge(a,b,two,width){
 const l=distance(a,b)
 if(l<.05)return
 const link={a,b,l,width,offset:two?.92:0,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l}
 if(!graph.has(key(a)))graph.set(key(a),[])
 graph.get(key(a)).push(link);edges.add(link,a.x,a.z,b.x,b.z)
 }
 for(const [i,dir] of sentidos){
 const [,w,,path]=roads[i]
 for(let j=1;j<path.length;j++){
 const a=point(path[j-1]),b=point(path[j])
 if(dir>=0)edge(a,b,!dir&&w>=5,w)
 if(dir<=0)edge(b,a,!dir&&w>=5,w)
 }
 }
 function lane(e,t){return {x:e.a.x+t*e.dx-e.offset*e.dz,z:e.a.z+t*e.dz+e.offset*e.dx}}
 function path(line){
 const points=line.map(point)
 if(points.length<2)return
 for(let j=1;j<points.length;j++){const a=points[j-1],b=points[j];walks.add({pts:points,j},a.x,a.z,b.x,b.z)}
 }
 for(const [k,w,name,line,area,side] of roads){
 if(area)continue
 if(k===2)path(line.map(([x,z])=>{
 const [u,v]=exUV(x,z)
 return u>3&&u<7&&v> -5&&v<133?exWorld(7.23,v):[x,z]
 }))
 if(k===1&&side)for(const sign of [-1,1])path(line.map(([x,z],i)=>{
 const a=line[Math.max(0,i-1)],b=line[Math.min(i+1,line.length-1)]
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
 const point=[x-sign*Math.sin(angle)*(w*.5+.92),z+sign*Math.cos(angle)*(w*.5+.92)]
 const [u,v]=exUV(...point)
 return u>2&&u<8&&v> -8&&v<137?exWorld(7.44,v):point
 }))
 }
 for(const line of [
 [[500,1248],[504,1268],[509,1290],[510,1306]],
 [[510,1247],[510,1265],[513,1282],[515,1299],[522,1305]],
 [[493,1256],[503,1257],[517,1254],[519,1275],[522,1292]],
 [[499,1279],[508,1277],[519,1275]],
 [[501,1290],[510,1286],[520,1281]],
 [[493,1259],[495,1275],[498,1292],[504,1301]],
 [[500,1248],[514,1246],[525,1244],[549,1240]]])path(line)
 let random=seeded(18142),center=new V(1e6,0,0),pool=[],links=[],serial=0,previousTime=-1,elapsed=0
 const choose=a=>a[Math.floor(random()*a.length)]
 function clear(x,z,r){
 if(r<.35&&x>600&&x<750&&z>1460&&z<1630){const [u,v]=exUV(x,z);if(u>3.32&&u<6.46&&v> -6&&v<130)return false}
 return !park7(x,z)&&!blocked(x,z,false)&&!obstacles.some(([a,b,s])=>(x-a)**2+(z-b)**2<(s+r)**2)
 }
 function refresh(p){
 center.copy(p);pool=[];links=[]
 for(const {pts,j} of walks.query(p.x,p.z,70)){
 const a=pts[j-1],b=pts[j],len=distance(a,b)
 if(len<.6)continue
 const mid=((p.x-a.x)*(b.x-a.x)+(p.z-a.z)*(b.z-a.z))/len
 for(let d=Math.max(Math.min(len/2,1),mid-69);d<Math.min(len,mid+69);d+=4){

 const x=a.x+(b.x-a.x)*d/len,z=a.z+(b.z-a.z)*d/len
 if(Math.hypot(p.x-x,p.z-z)<68&&clear(x,z,.16)&&codeAt(x,z)>=200)pool.push({pts,j,x,z})
 }
 }
 for(const e of edges.query(p.x,p.z,75)){
 const mid=(p.x-e.a.x)*e.dx+(p.z-e.a.z)*e.dz
 for(let d=Math.max(Math.min(2,e.l/2),mid-73);d<Math.min(e.l,mid+73);d+=6){
 const q=lane(e,d)
 if(codeAt(q.x,q.z)>=100&&codeAt(q.x,q.z)<200&&distance(q,p)<72&&clear(q.x,q.z,.65))links.push({e,d,...q})
 }}
 }
 const profile=[
 [0,.28,.22],[3,.055,.07],[6,.11,.14],[8,.66,.95],[10,.79,.69],[13,1,.87],[15,.47,.54],[17,.65,.78],[19,.99,.96],[21,.86,.54],[23,.53,.33],[24,.28,.22]]
 function density(h){
 const i=profile.findIndex(a=>a[0]>h),a=profile[i-1],b=profile[i],f=(h-a[0])/(b[0]-a[0])
 return [a[1]*(1-f)+b[1]*f,a[2]*(1-f)+b[2]*f]
 }
 function close(q,r,ignore){
 return agents.some(a=>a!==ignore&&distance(a,q)<r+(a.car?2.15:.33))
 }
 function spawnAgent(car,p){
 const list=car?links:pool
 if(!list.length)return
 for(let i=0;i<35;i++){
 const q=choose(list)
 if(distance(q,p)<(car?9:4)||close(q,car?3:1.55)||!clear(q.x,q.z,car?.69:.1))continue
 if(!car&&distance(q,p)>32&&i<14)continue
 const id=++serial,speed=car?3.7+random()*2.9:1.02+random()*.48
 const a={...q,id,car,speed,pace:speed,phase:random()*6.28,angle:0,size:.91+random()*.17,wait:0,turn:random()>.5?1:-1}
 if(car){
 a.angle=Math.atan2(q.e.dx,q.e.dz)
 if(window.motrilTrafficPhysics){
 const physics=window.motrilTrafficPhysics;a.heading=physics.angle(a.angle+Math.PI)
 if(!physics.staticClear(a.x,a.z,a.heading)||physics.contact(null,a.x,a.z,a.heading,.6,false))continue
 a.speed=4.5+random()*5.5;a.pace=Math.min(a.speed,3.8);a.wait=0;a.blockedFor=0
 }
 }
 else{
 a.to=a.turn===1?q.j:q.j-1
 const goal=a.pts[a.to];a.angle=Math.atan2(goal.x-q.x,goal.z-q.z)
 }
 agents.push(a);return
 }
 }
 function drive(a,dt,p){
 if(window.motrilTrafficPhysics)return driveGame(a,dt,p)
 let e=a.e
 const ahead=lane(e,a.d+3.1)
 const stop=distance(p,ahead)<2.1||close(ahead,1.53,a)||!clear(ahead.x,ahead.z,.52)
 a.pace=T.MathUtils.clamp(a.pace+(stop?-8:2)*dt,0,a.speed)
 if(stop&&distance(a,p)<3.15)a.pace=0
 a.wait=a.pace<.1?a.wait+dt:0
 if(a.wait>9&&distance(a,p)>12)return false
 a.d+=a.pace*dt
 while(a.d>=e.l){
 const options=(graph.get(key(e.b))||[]).filter(n=>key(n.b)!==key(e.a))
 if(!options.length)return false
 a.d-=e.l;e=a.e=choose(options)
 }
 const q=lane(e,a.d)
 if(!clear(q.x,q.z,.36))return false
 a.x=q.x;a.z=q.z
 const direction=Math.atan2(e.dx,e.dz)
 a.angle+=Math.atan2(Math.sin(direction-a.angle),Math.cos(direction-a.angle))*Math.min(1,dt*6)
 a.phase+=a.pace*dt/.33
 return true
 }
 function pickRoad(a,atStart=false){
 const old=a.e,node=atStart?old.a:old.b
 const candidates=(graph.get(key(node))||[]).filter(n=>n!==old&&n.width>=3.0)
 if(!candidates.length)return null
 const forwards=candidates.filter(n=>key(n.b)!==key(old.a))
 const choices=forwards.length?forwards:candidates
 // Prefer continuing streets, with a chance of taking legal turns at crossings.
 const weighted=choices.map(e=>({e,score:1.55*(e.dx*old.dx+e.dz*old.dz)+random()*1.75}))
 weighted.sort((u,v)=>v.score-u.score)
 return weighted[0].e
 }
 function routeTarget(a){
 for(let i=0;i<16;i++){
 if(a.join){
 const target=lane(a.join,0)
 if(distance(a,target)>.20)return target
 a.e=a.join;a.join=null;a.d=0
 }
 const target=lane(a.e,a.e.l)
 if(distance(a,target)>.20)return target
 const next=pickRoad(a)
 if(!next)return null
 a.join=next
 }
 return null
 }
 function driveGame(a,dt,p){
 const physics=window.motrilTrafficPhysics
 a.bumpCooldown=Math.max(0,(a.bumpCooldown||0)-dt)
 if(a.recoilTime>0){
 const elapsed=Math.min(dt,a.recoilTime),steps=Math.max(1,Math.ceil(Math.hypot(a.recoilX,a.recoilZ)*elapsed/.16))
 for(let i=0;i<steps;i++){
 const x=a.x+a.recoilX*elapsed/steps,z=a.z+a.recoilZ*elapsed/steps
 if(!physics.canMove(a,x,z,a.heading))break
 a.x=x;a.z=z;physics.hitPedestrians(a)
 }
 a.recoilTime-=elapsed;a.recoilX*=Math.exp(-dt*5);a.recoilZ*=Math.exp(-dt*5)
 return true
 }
 let target=routeTarget(a)
 if(!target)return false
 const dx=target.x-a.x,dz=target.z-a.z,remaining=Math.hypot(dx,dz)
 const direction=Math.atan2(dx,dz),desiredHeading=physics.angle(direction+Math.PI)
 const turn=physics.angle(direction-a.angle),corner=Math.abs(turn)
 const gap=physics.headway(a,desiredHeading,19)
 let desired=Math.min(a.speed,Math.max(0,(gap-1.6)*1.25))
 if(corner>.28||a.join)desired=Math.min(desired,Math.max(1.0,4.0-corner*2.15))
 if(remaining<2.1)desired=Math.min(desired,2.4+remaining*1.5)
 const stopping=Math.max(1.1,a.pace*a.pace/11+1.3)
 const aheadX=a.x+Math.sin(direction)*Math.min(remaining,stopping),aheadZ=a.z+Math.cos(direction)*Math.min(remaining,stopping)
 if(!physics.staticClear(aheadX,aheadZ,desiredHeading))desired=Math.min(desired,.9)
 // The next car's rear determines a variable following distance, including player vehicles.
 if(gap<a.pace*.8+1.4)desired=0
 a.pace=desired>a.pace?Math.min(desired,a.pace+2.6*dt):Math.max(desired,a.pace-6.5*dt)
 const stepDistance=Math.min(remaining,a.pace*dt),steps=Math.max(1,Math.ceil(stepDistance/.17))
 let moved=0,blockedNow=false
 for(let i=0;i<steps;i++){
 const step=stepDistance/steps,x=a.x+Math.sin(direction)*step,z=a.z+Math.cos(direction)*step
 const delta=physics.angle(direction-a.angle),nextAngle=physics.angle(a.angle+T.MathUtils.clamp(delta,-3.3*dt/steps,3.3*dt/steps)),h=physics.angle(nextAngle+Math.PI)
 const hit=physics.contact(a,x,z,h)
 if(hit){physics.npcImpact(a,hit,Math.sin(direction)*a.pace,Math.cos(direction)*a.pace);blockedNow=true;break}
 if(!physics.staticClear(x,z,h)){a.pace=0;blockedNow=true;break}
 a.x=x;a.z=z;a.angle=nextAngle;a.heading=h;moved+=step
 physics.hitPedestrians(a)
 }
 if(moved>0){a.phase+=moved/.33;if(!a.join)a.d=T.MathUtils.clamp((a.x-a.e.a.x)*a.e.dx+(a.z-a.e.a.z)*a.e.dz,0,a.e.l)}
 a.wait=moved<.015||blockedNow?a.wait+dt:0
 a.blockedFor=moved<.015||blockedNow?(a.blockedFor||0)+dt:Math.max(0,(a.blockedFor||0)-dt*2)
 if(a.wait>5.5){
 // At a junction reroute before trying a short backwards clearance manoeuvre.
 const alternative=distance(a,lane(a.e,0))<3.2?pickRoad(a,true):null
 if(alternative){a.join=alternative;a.wait=0;return true}
 if(a.blockedFor>15&&distance(a,p)>18)return false
 const backX=a.x+Math.sin(a.heading)*.72,backZ=a.z+Math.cos(a.heading)*.72
 if(physics.canMove(a,backX,backZ,a.heading)){
 a.recoilX=Math.sin(a.heading)*1.65;a.recoilZ=Math.cos(a.heading)*1.65;a.recoilTime=.58;a.wait=0;a.pace=0
 }else a.wait=3.8
 }
 return true
 }
 function stroll(a,dt,p){
 if(window.motrilTrafficPhysics?.carAt(a.x,a.z,null,.12))return false
 const target=a.pts[a.to]
 if(distance(a,target)<.54){
 a.to+=a.turn
 if(!a.pts[a.to]){a.turn*=-1;a.to+=a.turn*2}
 return true
 }
 const theta=Math.atan2(target.x-a.x,target.z-a.z)
 for(const delta of [0,.54,-.54,1.04,-1.04]){
 const angle=theta+delta,dx=Math.sin(angle),dz=Math.cos(angle)
 const q={x:a.x+dx*.49,z:a.z+dz*.49}
 if(!clear(q.x,q.z,.09)||distance(p,q)<.75||close(q,.27,a)||codeAt(q.x,q.z)<195)continue
 const turn=Math.atan2(Math.sin(angle-a.angle),Math.cos(angle-a.angle))
 a.angle+=turn*Math.min(1,dt*8)
 a.pace=Math.abs(turn)>1.4?.12:a.speed
 a.x+=dx*dt*a.pace;a.z+=dz*dt*a.pace
 if(window.motrilTrafficPhysics?.carAt(a.x,a.z,null,.12))return false
 a.phase+=dt*a.pace*4.68;a.wait=0;return true
 }
 a.pace=0;a.wait+=dt
 if(a.wait>1.3){a.turn*=-1;a.to=T.MathUtils.clamp(a.to+a.turn,0,a.pts.length-1);a.wait=0}
 return true
 }
 // Shared instanced geometry for clothes, articulated limbs and vehicles.
 const batches=new Map(),colors=new Map()
 const cloth=new T.MeshStandardMaterial({roughness:.89}),skinMat=new T.MeshStandardMaterial({roughness:.62})
 const glow=new T.MeshStandardMaterial({emissive:0xffe6bd}),rear=new T.MeshStandardMaterial({emissive:0xf01708})
 function draw(g,m,c,x,y,z,w,h,d,yaw=0,rx=0,rz=0){
 const k=g.id+'-'+m.id
 if(!batches.has(k)){
 const b=new T.InstancedMesh(g,m,1800)
 b.castShadow=b.receiveShadow=true;b.frustumCulled=false;b.setColorAt(0,new T.Color(1,1,1));b.count=0;b.instanceMatrix.setUsage(T.DynamicDrawUsage)
 group.add(b);batches.set(k,b)
 }
 const b=batches.get(k)
 if(!colors.has(c))colors.set(c,new T.Color(c).convertSRGBToLinear())
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,yaw,rz,'YXZ');dummy.updateMatrix()
 b.setMatrixAt(b.count,dummy.matrix);b.setColorAt(b.count++,colors.get(c))
 }
 const jackets=[0x436971,0x993c31,0xb88541,0x223342,0x675465,0xe9dfcb,0x295449,0x577699,0x5a3833]
 function pedestrian(a){
 const {id,phase:t,angle:ang,size:s}=a,co=Math.cos(ang),si=Math.sin(ang)
 const y=height(a.x,a.z)+rise(codeAt(a.x,a.z))
 const motion=Math.min(1,a.pace),bob=.026*Math.abs(Math.sin(t))*motion
 const shirt=jackets[id%jackets.length],pants=[0x223345,0x3e4146,0x655440,0x355376][id%4]
 const skin=[0xc78e68,0xe1b18d,0x9c6444,0xd4a180,0x74462f][id%5],hair=[0x33231a,0x392c24,0x725441,0xaba39a,0x201c1a,0x493326][id%6]
 function part(g,c,x,v,z,w,h,d,rx=0,rz=0,m=cloth){
 draw(g,m,c,a.x+(co*x+si*z)*s,y+v*s,a.z+(co*z-si*x)*s,w*s,h*s,d*s,ang,rx,rz)
 }
 function bone(c,x,v,z,V,Z,width){
 part(cylinder,c,x,(v+V)/2,(z+Z)/2,width,Math.hypot(v-V,z-Z),width,Math.atan2(Z-z,V-v))
 }
 part(sphere,pants,0,.91+bob,0,.365,.255,.26)
 part(pot,shirt,0,1.18+bob,0,.42,.49,.275,.04)
 part(sphere,shirt,0,1.397+bob,.01,.465,.17,.265)
 part(cylinder,skin,0,1.49+bob,.014,.112,.14,.12)
 part(sphere,skin,0,1.614+bob,.033,.171,.228,.196,0,0,skinMat)
 part(sphere,hair,0,1.683+bob,.008,.193,.143,.218)
 part(sphere,hair,0,1.617+bob,-.043,.18,.165,.11)
 if(id%3===0)part(sphere,hair,0,1.535+bob,-.095,.132,.231,.111,.26)
 part(sphere,skin,0,1.612+bob,.129,.033,.045,.032)
 if(id%4===0)part(sphere,0x312922,0,1.236+bob,-.151,.325,.392,.175)
 for(const k of [-1,1]){
 const stride=Math.cos(t)*k*motion,lift=Math.max(0,k*Math.sin(t))*motion
 const footZ=.325*stride,ankle=.096+lift*.145,hip=.902+bob
 const mid=(hip+ankle)/2,dist=Math.hypot(hip-ankle,footZ),bend=Math.sqrt(Math.max(.001,.448**2-dist**2/4))
 const knee=mid+footZ/dist*bend,kneeZ=footZ/2+(hip-ankle)/dist*bend
 bone(pants,.092*k,hip,0,knee,kneeZ,.154);part(sphere,pants,.092*k,knee,kneeZ,.141,.15,.15)
 bone(pants,.092*k,knee,kneeZ,ankle,footZ,.119)
 part(sphere,id%2?0x302b29:0xeee9dd,.092*k,ankle-.031,footZ+.052,.127,.121,.273,lift*.38)
 const elbowZ=-stride*.125-.065,handZ=-stride*.267+.024
 bone(shirt,.224*k,1.403+bob,.015,1.15+bob,elbowZ,.121)
 part(sphere,shirt,.212*k,1.395+bob,.01,.135,.143,.143)
 bone(shirt,.224*k,1.15+bob,elbowZ,.945+bob,handZ,.096)
 part(sphere,skin,.224*k,.91+bob,handZ,.079,.13,.088)
 part(sphere,0x302920,.037*k,1.637+bob,.119,.021,.012,.014)
 }
 }
 function car(a){
 const co=Math.sin(a.angle),si=-Math.cos(a.angle),rot=a.angle-Math.PI/2
 const slope=(height(a.x+co,a.z-si)-height(a.x-co,a.z+si))/2
 const y=height(a.x,a.z)+.058
 const part=(g,c,u,v,w,l,h,d,spin=0,m=enamel,tilt=0,roll=0)=>{
 const rim=Math.abs(w)>.94
 if(rim){
 const theta=-a.phase
 const center=Math.sign(u)*1.34
 const du=u-center,dv=v-.33
 u=center+du*Math.cos(theta)-dv*Math.sin(theta);v=.33+du*Math.sin(theta)+dv*Math.cos(theta);roll+=theta
 }
 if(c===0xfff6d7)m=glow
 if(c===0xb4211c)m=rear
 draw(g,m,c,a.x+co*u+si*w,y+v+slope*u,a.z-si*u+co*w,l,h,d,rot+spin,tilt,roll+slope)
 }
 vehicleBody(part,[0x777e84,0x8c2924,0xe9e5d6,0x253448,0x354e53][a.id%5])
 }
 let meter,ctx,master,noise,wind,sources=[],chirpAt=0,steps=0,prev=new V(),muted=false
 const volume=$('volume')
 function pan(){
 const node=ctx.createPanner()
 node.panningModel='HRTF';node.distanceModel='inverse';node.refDistance=2;node.rolloffFactor=1.15;node.maxDistance=100
 node.connect(master);return node
 }
 function level(dest,g=0){const v=ctx.createGain();v.gain.value=g;v.connect(dest);return v}
 function oscillator(dest,f,type='sine'){
 const n=ctx.createOscillator();n.type=type;n.frequency.value=f;n.connect(dest);n.start();return n
 }
 function ambient(dest,f,q){
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
 source.buffer=noise;source.loop=true;filter.type='bandpass';filter.frequency.value=f;filter.Q.value=q
 source.connect(filter);filter.connect(dest);source.start(0,random()*2);return filter
 }
 function audioStart(){
 if(!window.AudioContext||muted||(document.body.classList.contains('game')&&!window.motrilGameAudioReady))return
 if(!ctx){
 ctx=new AudioContext()
 const limiter=ctx.createDynamicsCompressor();meter=ctx.createAnalyser();limiter.connect(meter);meter.connect(ctx.destination)
 master=level(limiter);noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=random()*2-1
 wind=level(master);ambient(wind,335,.82)
 for(let i=0;i<6;i++){
 const node=pan(),gain=level(node)
 if(i<3){
 const motor=oscillator(level(gain,.48),55,'triangle'),harmonic=oscillator(level(gain,.16),111)
 ambient(level(gain,.51),980,.69);sources.push({node,gain,motor,harmonic})
 }else{
 for(const f of [345,590,935,1410])ambient(level(gain,.56),f,3.8)
 sources.push({node,gain})
 }
 }
 }
 ctx.resume().catch(()=>{})
 }
 function soundOff(){if(ctx)ctx.suspend().catch(()=>{})}
 $('audioButton').onclick=()=>{muted=!muted;$('audioButton').textContent=muted?'Activar sonido':'Silenciar';if(muted)soundOff();else audioStart()}
 volume.oninput=()=>{if(!muted)audioStart()}
 function effect(x,y,z,f,duration,amount,tone=false){
 const node=pan(),gain=level(node),now=ctx.currentTime
 node.setPosition(x,y,z)
 let source
 if(tone){
 source=oscillator(gain,f);source.frequency.exponentialRampToValueAtTime(f*1.52,now+duration*.42);source.frequency.exponentialRampToValueAtTime(f*.91,now+duration)
 }else{
 source=ctx.createBufferSource();source.buffer=noise
 const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=f
 source.connect(filter);filter.connect(gain);source.start(now,random()*2)
 }
 gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(amount,now+.009);gain.gain.exponentialRampToValueAtTime(.0001,now+duration)
 source.onended=()=>{node.disconnect();gain.disconnect()};source.stop(now+duration+.01)
 }
 let venues=[],trees=[]
 function sound(p,dt,density,cars){
 if(!ctx||ctx.state!=='running'||muted)return
 const now=ctx.currentTime
 master.gain.setTargetAtTime(+volume.value/100,now,.05)
 wind.gain.setTargetAtTime(.033+.014*Math.sin(now*.38),now,.25)
 const forward=new V(0,0,-1).applyQuaternion(cam.quaternion),up=new V(0,1,0).applyQuaternion(cam.quaternion)
 ctx.listener.setPosition(p.x,p.y,p.z);ctx.listener.setOrientation(...forward.toArray(),...up.toArray())
 const near=agents.filter(a=>a.car).sort((a,b)=>distance(a,p)-distance(b,p))
 sources.forEach(({node,gain,motor,harmonic},i)=>{
 const a=motor?near[i]:venues[i-3]
 if(!a){gain.gain.setTargetAtTime(0,now,.1);return}
 node.setPosition(a.x,height(a.x,a.z)+(motor?.55:1.45),a.z)
 if(motor){
 const radial=((p.x-a.x)*Math.sin(a.angle)+(p.z-a.z)*Math.cos(a.angle))/Math.max(.5,distance(a,p))
 const f=(43+a.pace*7+a.id%7)*(1+radial*a.pace/343)
 motor.frequency.setTargetAtTime(f,now,.12);harmonic.frequency.setTargetAtTime(f*2.03,now,.12)
 gain.gain.setTargetAtTime(.19+.046*a.pace,now,.1)
 }else gain.gain.setTargetAtTime(.21*density*(.82+.17*Math.sin(now*3+i)),now,.18)
 })
 if(now>chirpAt&&trees.length&&cycle.daylight.value>.35){
 const t=choose(trees.slice(0,5));effect(t.x,height(t.x,t.z)+3.6,t.z,2100+random()*1250,.19,.085,true)
 chirpAt=now+1.4+random()*5
 }
 const dist=distance(p,prev)
 if(dist<1)steps+=dist
 prev.copy(p)
 if(steps>.72){
 steps%=.72;if(!document.body.classList.contains('game'))effect(p.x,p.y-1.6,p.z,670,.15,.28)
 }
 for(const a of agents)if(!a.car&&a.pace>.3&&distance(a,p)<8){
 const foot=Math.floor(a.phase/Math.PI)
 if(foot!==a.lastStep)effect(a.x,height(a.x,a.z)+.1,a.z,550+a.id%8*90,.14,.12)
 a.lastStep=foot
 }
 }
 let active=false
 function stop(){
 active=group.visible=false;agents.length=0;center.x=1e6;previousTime=-1;$('activity').hidden=true;soundOff()
 }
 function update(p,dt){
 if(!walking){if(active||ctx?.state==='running')stop();return}
 if(!active){active=group.visible=true;$('activity').hidden=false;audioStart();prev.copy(p)}
 const stamp=localStamp(dayStart+Number(slider.value)*60000)
 const h=Number(stamp.slice(-5,-3))+Number(stamp.slice(-2))/60
 const [crowd,traffic]=density(h)
 const reset=previousTime<0||Math.abs(h-previousTime)>.18||distance(p,center)>60
 if(reset)agents.length=0
 if(distance(p,center)>19||reset){
 refresh(p)
 const points=localPOI(p,55).map(([x,z,k])=>({x,z,k})).filter(a=>distance(a,p)<55).sort((a,b)=>distance(a,p)-distance(b,p))
 venues=points.filter(a=>['cafe','bar','pub','restaurant'].includes(a.k)).slice(0,3)
 trees=points.filter(a=>a.k==='tree')
 }
 if(h!==previousTime){
 $('pace').textContent=crowd>.74?'Hora punta':crowd>.4?'Actividad media':crowd>.15?'Poco movimiento':'Madrugada'
 previousTime=h
 }
 const people=Math.round(Math.min(24,pool.length*.34)*crowd),motors=window.motrilTrafficPhysics&&links.length?Math.min(14,Math.max(3,Math.round(Math.min(14,links.length*.28)*Math.max(.35,traffic)))):Math.round(Math.min(8,links.length*.23)*traffic)
 for(const car of [false,true]){
 let amount=agents.filter(a=>a.car===car).length,goal=car?motors:people
 if(amount>goal){
 for(const a of agents.filter(a=>a.car===car).sort((a,b)=>distance(b,p)-distance(a,p)).slice(0,amount-goal))agents.splice(agents.indexOf(a),1)
 }
 for(let i=0;i<Math.min(reset?goal:1,goal-amount);i++)spawnAgent(car,p)
 }
 for(const b of batches.values())b.count=0
 glow.emissiveIntensity=.1+cycle.night.value*3;rear.emissiveIntensity=.1+cycle.night.value
 for(let i=agents.length-1;i>=0;i--){
 const a=agents[i]
 if(a.hit||distance(a,p)>76||!(a.car?drive(a,dt,p):stroll(a,dt,p))){agents.splice(i,1);continue}
 }
 for(let i=agents.length-1;i>=0;i--){const a=agents[i];if(a.hit){agents.splice(i,1);continue}if(a.car)car(a);else pedestrian(a)}
 for(const b of batches.values()){b.instanceMatrix.needsUpdate=true;b.instanceColor.needsUpdate=true}
 dummy.rotation.set(0,0,0)
 sound(p,dt,crowd,traffic)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)soundOff();else if(active)audioStart()})
 return {meter:()=>meter,update,stop,audioStart,agents,group,state:()=>ctx?.state,collision:(x,z)=>agents.some(a=>a.car?Math.abs((x-a.x)*Math.sin(a.angle)+(z-a.z)*Math.cos(a.angle))<2.32&&Math.abs((x-a.x)*Math.cos(a.angle)-(z-a.z)*Math.sin(a.angle))<1.12:Math.hypot(x-a.x,z-a.z)<.47)}
})()

$('traffic').onclick=()=>{enter(508,1247,-1.03);pitch=.005}
const parque=(()=>{
 const root=new T.Group();scene.add(root)
 const temple=new T.Group();temple.position.set(717.68,48,1585.9);temple.rotation.y=-.335;root.add(temple)
 const batches=new Map(),rand=seeded(71768),cream=0xe6c698,rose=0xb87669,pink=0xe3b6a2,iron=0x292c30,ivory=0xffe6bc
 const stone=new T.MeshStandardMaterial({roughness:.89}),trim7=new T.MeshStandardMaterial({roughness:.68})
 function finish(mesh,parent=root){mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh}
 function tex(key,scale=1){
 const maps={}
 for(const [suffix,slot] of [['Diffuse','map'],['nor_gl','normalMap'],['Rough','roughnessMap']]){
 const t=procedural.material(key,suffix)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(scale,scale);t.anisotropy=4
 if(slot==='map')t.encoding=T.sRGBEncoding
 maps[slot]=t
 }
 return new T.MeshStandardMaterial({...maps,side:T.DoubleSide})
 }
 const roofMat=tex('clay_roof_tiles'),wallMat=tex('old_stone_wall'),lawn=tex('grass_ground')
 const oct=new T.CylinderGeometry(.5,.5,1,8),pyramid=new T.CylinderGeometry(.012,.5,1,8)
 stone.onBeforeCompile=s=>{
 s.uniforms.plaster=pbr.grey_plaster_Diffuse
 s.vertexShader='varying vec3 materialPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmaterialPos=(instanceMatrix*vec4(position,1.)).xyz;')
 s.fragmentShader='uniform sampler2D plaster;varying vec3 materialPos;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.62+.72*texture2D(plaster,vec2(materialPos.x+materialPos.z,materialPos.y)/3.).rgb;')
 }
 function part(g,color,x,y,z,w,h,d,a=0,rx=0,rz=0,parent=temple,mat=stone){
 const key=parent.id+'-'+g.id+'-'+mat.id
 if(!batches.has(key))batches.set(key,{g,parent,mat,items:[]})
 batches.get(key).items.push([color,x,y,z,w,h,d,a,rx,rz])
 }
 const B=(...args)=>part(box,...args)
 const W=(g,c,x,y,z,w,h,d,a=0,rx=0,rz=0)=>part(g,c,x,y,z,w,h,d,a,rx,rz,root)
 function roof(x,y,z,w,d,h){
 const ridge=Math.max(0,(w-d)/2),pts=[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],[x-ridge,y+h,z],[x+ridge,y+h,z]]
 const geo=new T.BufferGeometry(),pos=[],uv=[]
 for(const [a,b,c] of [[0,1,5],[0,5,4],[1,2,5],[2,3,4],[2,4,5],[3,0,4]]){
 const A=pts[a],D=pts[b],E=pts[c],dx=D[0]-A[0],dz=D[2]-A[2],len=Math.hypot(dx,dz)||1
 for(const q of [A,D,E]){pos.push(...q);uv.push(((q[0]-A[0])*dx+(q[2]-A[2])*dz)/len/3,Math.hypot(q[1]-y,((q[0]-A[0])*dz-(q[2]-A[2])*dx)/len)/3)}
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();finish(new T.Mesh(geo,roofMat),temple)
 }
 function cornice(x,y,z,w,d){
 for(const [dy,s,h,c] of [[-.31,.23,.13,cream],[-.12,.34,.18,ivory],[.025,.49,.11,cream]])B(c,x,y+dy,z,w+s,h,d+s)
 for(let u=-w/2+.18;u<w/2;u+=.34)B(cream,x+u,y-.27,z-d/2-.095,.12,.19,.19)
 }
 function arched(x,y,z,w,h,color,angle=0){
 const shape=new T.Shape(),r=w/2
 shape.moveTo(-r,0);shape.lineTo(-r,h-r);shape.absarc(0,h-r,r,Math.PI,0,true);shape.lineTo(r,0);shape.closePath()
 const mesh=finish(new T.Mesh(new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),side:T.DoubleSide})),temple)
 mesh.position.set(x,y,z);mesh.rotation.y=angle
 }
 function cross(x,y,z,h,c){B(c,x,y+h/2,z,h*.058,h,h*.06);B(c,x,y+h*.68,z,h*.51,h*.06,h*.06)}
 function window7(x,y,z,w=1.28,h=1.85){
 B(cream,x,y,z,w+.47,h+.48,.24);B(0x674a39,x,y,z-.14,w+.12,h+.12,.09);B(0x263542,x,y,z-.2,w,h,.06)
 for(let i=-3;i<=3;i++)B(iron,x+w*i/7,y,z-.247,.025,h,.022)
 for(const k of [-1,1])B(ivory,x,y+k*(h/2+.18),z-.07,w+.62,.14,.4)
 }
 // Nave, transept, ancillary buildings and sanctuary portal.
 for(const [x,z,w,d,h,rise] of [[-.5,6.6,28.5,13.2,10.65,3.15],[4,7,9,10,14.1,4.35],[14.5,8,7.3,11,8.85,2.1],[-.2,16,30.5,6.6,7.85,2.25],[6,19.1,8,4,6.6,1.9]]){
 B(rose,x,h/2-.65,z,w,h+1.3,d);cornice(x,h,z,w,d);roof(x,h+.1,z,w+.52,d+.55,rise)
 }
 B(rose,4.2,5.25,.78,8.55,10.5,3.35);cornice(4.2,10.65,.78,8.55,3.35);roof(4.2,10.74,.78,8.9,3.8,1.46)
 for(const [x,w,z] of [[-12.6,3.5,-.05],[-3.4,4.9,-.05],[4.2,8.3,-.96],[16.2,3.4,2.44]]){
 for(let i=0;i<11;i++){
 const y=.97+i*.87
 if(y>8.4&&x>15)continue
 if(y>6&&x===4.2){for(const k of [-1,1])B(pink,x+k*2.9,y,z,1.05,.59,.13)}
 else B(pink,x,y,z,w*.84,.6,.13)
 }
 }
 for(const x of [-14.45,-.36,8.35])B(cream,x,5,-.15,.57,10.06,.62)
 B(0xe4d6c6,-.5,.38,-.16,28.8,.76,.38)
 window7(-7,8,-.17);window7(4.4,8,-1.03)
 B(cream,4,12.85,1.91,1.24,1.31,.29);part(cylinder,iron,4,12.85,1.72,.73,.11,.73,0,Math.PI/2)
 cross(4,18.48,7,1.04,iron)
 arched(-7,.04,-.42,3.4,4.76,cream);arched(-7,.05,-.46,2.54,4.22,0x38211e)
 B(iron,-7,2.02,-.52,.045,4,.09)
 for(const k of [-1,1]){
 B(cream,-7+k*1.6,2.48,-.4,.42,4.94,.56)
 B(ivory,-7+k*1.58,.36,-.44,.68,.72,.72)
 B(ivory,-7+k*.9,5.67,-.52,2.23,.23,.45,0,0,-k*.56)
 for(let j=0;j<7;j++)for(const f of [.35,.96])part(sphere,0x976f43,-7+k*f,.38+j*.43,-.54,.063,.063,.063)
 }
 B(cream,-7,5.04,-.38,4.38,.35,.87);B(cream,-7,6,-.44,.91,1.4,.48)
 B(0x948575,-7,6,-.72,.65,1.06,.09)
 // Open bell chamber, clockwork and lantern.
 const tx=11.15,tz=-.46
 B(rose,tx,7.15,tz,4.95,14.6,4.95)
 for(const y of [4,8.15,10.8,14.52,20.05])cornice(tx,y,tz,4.99,4.99)
 for(const y of [2.4,6.22,9.43,12.54])window7(tx,y,-3.02,1.03,y<4?.97:1.36)
 for(const i of [-1,1])for(const j of [-1,1]){
 B(cream,tx+i*2.26,7.18,tz+j*2.26,.52,14.5,.52)
 B(rose,tx+i*1.69,17.1,tz+j*1.69,1.54,5.27,1.54)
 for(const d of [1.13,1.64,2.16]){
 B(cream,tx+i*d,17.2,tz+j*2.47,.16,4.95,.25)
 B(cream,tx+i*2.47,17.2,tz+j*d,.25,4.95,.16)
 }
 }
 B(rose,tx,19.51,tz,4.92,1.04,4.92)
 for(let k=0;k<4;k++){
 const a=k*Math.PI/2
 for(let i=0;i<15;i++){
 const t=(i+.5)*Math.PI/15
 part(box,cream,tx+Math.cos(a)*Math.cos(t)*1.01+Math.sin(a)*2.46,18.08+Math.sin(t)*1.01,tz-Math.sin(a)*Math.cos(t)*1.01+Math.cos(a)*2.46,.24,.25,.24,a,0,t)
 }
 }
 part(cone,0x564633,tx,16.79,tz,1.66,2.1,1.66)
 part(cylinder,iron,tx,15.78,tz,1.77,.16,1.77);B(iron,tx,18.22,tz,.19,1.15,.19)
 B(cream,tx,22.26,tz,3.88,4.4,3.88);cornice(tx,24.5,tz,3.93,3.93)
 // Rear gallery and buttresses facing the lower path.
 for(const x of [-12.6,-8.8,-5.1,-1.5,12.7]){
 B(cream,x,4.4,19.36,1.56,2.77,.24)
 B(0x443933,x,4.4,19.51,1.17,2.36,.1)
 for(let i=-3;i<=3;i++)B(iron,x+i*.15,4.4,19.6,.034,2.36,.042)
 B(cream,x,2.99,19.49,1.85,.16,.51)
 }
 for(const x of [3.1,8.9])B(cream,x,3.3,21.13,.37,6.6,.31)
 for(let j=0;j<7;j++)B(pink,6,.83+j*.85,21.13,4.61,.56,.14)
 B(cream,6,3.8,21.22,1.95,3.07,.19)
 B(iron,6,3.8,21.38,1.62,2.71,.14)
 for(const k of [-1,1])for(let i=0;i<5;i++){
 const z=4+i*2.75
 B(cream,k<0?-14.8:18.22,5.77,z,.21,2.51,1.52)
 B(iron,k<0?-14.94:18.33,5.77,z,.09,2.12,1.17)
 }
 const clockFace=label('reloj templo',ctx=>{
 ctx.fillStyle='#28282d';ctx.fillRect(0,0,512,512);ctx.translate(256,256);ctx.fillStyle='#f9dfa6';ctx.font='bold 53px Georgia';ctx.textAlign='center';ctx.textBaseline='middle'
 for(const num of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']){ctx.fillText(num,0,-191);ctx.rotate(Math.PI/6)}
 },true)
 const hands=[]
 for(let i=0;i<4;i++){
 const face=new T.Group();temple.add(face);face.position.set(tx,22.32,tz);face.rotation.y=i*Math.PI/2
 const clock=finish(new T.Mesh(new T.CircleGeometry(.84,48),clockFace),face);clock.position.z=1.96
 for(const l of [.45,.65]){
 const g=new T.Group();face.add(g);g.position.z=2.01
 const m=finish(new T.Mesh(new T.BoxGeometry(.061,l,.039),new T.MeshStandardMaterial({color:0xf7de98})),g);m.position.y=l/2;hands.push(g)
 }
 for(const k of [-1,1])B(ivory,k*1.68,0,1.95,.26,4,.25,0,0,0,face)
 }
 part(pyramid,0xb7ac94,tx,25.9,tz,4.45,3.1,4.45);part(oct,cream,tx,27.28,tz,2.43,3.03,2.43)
 part(oct,ivory,tx,28.73,tz,2.66,.25,2.66);part(pyramid,0x74808a,tx,30.02,tz,2.6,2.5,2.6)
 cross(tx,31.22,tz,2.13,iron)
 // Park surface and footways on a half-metre lattice.
 const cv=document.createElement('canvas');cv.width=1040;cv.height=1760
 const ctx=cv.getContext('2d',{willReadFrequently:true})
 ctx.scale(4,4);ctx.translate(-590,-1460)
 ctx.lineJoin=ctx.lineCap='round'
 function trace(pts){ctx.beginPath();for(const [x,z] of pts)ctx.lineTo(x,z)}
 trace(edge7);ctx.closePath();ctx.clip();ctx.fillStyle='#ff0000';ctx.fillRect(590,1460,260,440)
 function line(pts,w,c='#ffff00'){trace(pts);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()}
 function fill(pts,c='#ffff00'){trace(pts);ctx.fillStyle=c;ctx.fill()}
 for(const [k,pts] of parqueDatos)if(k==='footway'||k==='steps'||k==='cycleway')line(pts,k==='footway'?2.65:2.1)
 const rect=(u,v,w,d,c)=>fill([[u,v],[u+w,v],[u+w,v+d],[u,v+d]].map(([x,y])=>world7(x,y)),c)
 rect(-17,-86,32,82,'#ff0000')
 for(const u of [-14,10])line([world7(u,-8),world7(u,-73),world7(-6,-91)],4.1,'#ffffee')
 for(const v of [-76,-64,-51,-38,-25])line([world7(-14,v),world7(10,v)],1.35)
 rect(-17,-9.6,36,31,'#ffffee');line(parqueDatos[603][1],3.2,'#ffffee');line(parqueDatos[575][1],3.7)
 line([world7(-14,-7),world7(-2,-7),world7(10,-7)],6,'#ffffee')
 fill([[764,1494],[779,1485],[823,1496],[813,1520],[780,1517]],'#ffffee')
 fill([[667,1684],[681,1666],[699,1660],[720,1671],[717,1684],[691,1700],[676,1702]],'#ffffee')
 fill(pool7,'#ff0000')
 for(const i of [544,589,640,521])fill(parqueDatos[i][1],'#ffff55')
 const bytes=ctx.getImageData(0,0,cv.width,cv.height).data
 const plan=new T.CanvasTexture(cv);plan.flipY=false;plan.anisotropy=4
 parkMask.value=plan
 function channel(x,z,ch){return bytes[(Math.floor((z-1460)*4)*1040+Math.floor((x-590)*4))*4+ch]||0}
 const grassMap=lawn.map
 lawn.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{plan:{value:plan},paving:pbr.pavement_01_Diffuse,sand:pbr.concrete_pavement_02_Diffuse})
 s.vertexShader='varying vec3 world7;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworld7=position;')
 s.fragmentShader='varying vec3 world7;uniform sampler2D plan,paving,sand;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 vec2 p=world7.xz;
 vec4 zones=texture2D(plan,(p-vec2(590.,1460.))/vec2(260.,440.));
 if(zones.a<.45)discard;
 vec2 st=mat2(.944,-.329,.329,.944)*p;
 vec3 grass=mapTexelToLinear(texture2D(map,vUv)).rgb*vec3(.69,1.14,.62);
 vec3 walk=mix(texture2D(sand,st/5.).rgb*vec3(1.37,1.26,1.12),texture2D(paving,st/4.).rgb*vec3(1.3,1.12,1.),zones.b);
 diffuseColor.rgb=mix(grass,pow(walk,vec3(2.2)),zones.g);
 `)
 }
 const terrain=new T.PlaneGeometry(260,440,520,880);terrain.rotateX(-Math.PI/2);terrain.translate(720,0,1680)
 const pos=terrain.attributes.position
 for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),z=pos.getZ(i)
 pos.setY(i,height(x,z)+.035);terrain.attributes.uv.setXY(i,x/6,z/6)
 }
 terrain.computeVertexNormals()
 // Recortar por sectores sin perder la resolución de medio metro en los senderos.
 const sectors=[]
 for(let j=0;j<880;j+=110)for(let i=0;i<520;i+=130){
 const g=new T.BufferGeometry(),indices=new Uint32Array(110*130*6)
 let k=0
 for(let row=j;row<j+110;row++)for(let col=i;col<i+130;col++){
 const a=row*521+col
 indices[k++]=a;indices[k++]=a+521;indices[k++]=a+1
 indices[k++]=a+521;indices[k++]=a+522;indices[k++]=a+1
 }
 for(const [name,attr] of Object.entries(terrain.attributes))g.setAttribute(name,attr)
 g.setIndex(new T.BufferAttribute(indices,1))
 g.boundingSphere=new T.Sphere(new V(622.5+i/2,36,1487.5+j/2),55)
 const patch=finish(new T.Mesh(g,lawn));patch.castShadow=false
 sectors.push(patch)
 }
 const frustum=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Box3(new V(530,-10,1320),new V(895,140,1940))
 function rail(pts,thickness,h,base,material=stone,color=iron){
 for(let i=1;i<pts.length;i++){
 const [x,z]=pts[i-1],[u,v]=pts[i],len=Math.hypot(u-x,v-z),dir=-Math.atan2(v-z,u-x)
 const n=Math.max(1,Math.ceil(len/1.8))
 for(let j=0;j<n;j++){
 const t=(j+.5)/n,a=x+(u-x)*t,b=z+(v-z)*t
 const delta=height(x+(u-x)*(j+1)/n,z+(v-z)*(j+1)/n)-height(x+(u-x)*j/n,z+(v-z)*j/n)
 part(box,color,a,height(a,b)+base+h/2,b,Math.hypot(len/n,delta)+.05,h,thickness,dir,0,Math.atan2(delta,len/n),root,material)
 if(h<.12)W(cylinder,color,a,height(a,b)+base/2,b,.055,base,.055)
 }
 }
 }
 const rim=parqueDatos[603][1]
 rail(rim,.44,3.8,-3.35,wallMat,0xffffff);rail(rim,.56,.14,.43,stone,cream)
 rail(parqueDatos[575][1],.068,.064,.89,stone,0x84664d)
 for(const u of [-16.1,12.1])rail([world7(u,-75),world7(u,-10)],.24,.82,-.44,stone,0xf4eee1)
 const ground=(u,v)=>height(...world7(u,v))-48
 for(let j=0;j<6;j++){
 const v=-76+j*12.69
 for(const sign of [-1,1]){
 const u=-2+sign*5.2
 for(let i=0;i<4;i++){const t=v+i*.47;B(0xece3d0,u,ground(u,t)+.086,t,5,.56,.52)}
 for(let i=0;i<9;i++){
 const x=-2+sign*(2.45+i*.99)
 B(0x446224,x,ground(x,v+2)+.18,v+2,1.05,.47,.58)
 }
 }
 for(let k=0;k<34;k++){
 const u=-2+(rand()-.5)*2.65,t=v+4+rand()*1.34
 part(sphere,k%3?0xffab1a:0xdf4024,u,ground(u,t)+.165,t,.25,.24,.25)
 }
 }
 for(const v of [-82,-70,-58,-46,-34,-22])for(const u of [-8,4]){
 for(let i=0;i<7;i++){
 const x=u+rand()*1.5,z=v+rand()*2
 part(leafPlane,0xb5c972,x,ground(x,z)+.43,z,1.23,.84,1,rand()*3,0,0,temple,leaves)
 }
 }
 const cy=ground(-6,-91)
 B(cream,-6,cy+.56,-91,1.35,1.2,1.35);B(ivory,-6,cy+1.23,-91,1.6,.18,1.6);cross(-6,cy+1.3,-91,3.5,cream)
 // Curved fronds with separate pinnae.
 function makeFrond(){
 const pts=[],idx=[]
 function xy(t,w){return [w,1.46*Math.sin(t*2.85)-.89*t*t-Math.abs(w)*.65,t*3.65]}
 for(let i=0;i<44;i++){
 const t=i/44,w=.38*Math.sin(Math.PI*t)**.54+.05
 for(const sign of [-1,1]){
 const a=pts.length/3
 for(const q of [xy(t,0),xy(t+.029,0),xy(t+.105,sign*w),xy(t+.088,sign*w)])pts.push(...q)
 idx.push(a,a+1,a+2,a,a+2,a+3)
 }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();return geo
 }
 const ivy=label('ivy8',c=>{
 const sample=seeded(83579)
 for(let i=0;i<750;i++){
 const a=sample()*6.283,r=Math.sqrt(sample())*222
 const x=256+Math.cos(a)*r,z=235+Math.sin(a)*r
 c.save();c.translate(x,z);c.rotate(sample()*5)
 c.fillStyle='hsl('+(70+sample()*40)+',42%,'+(14+sample()*32)+'%)'
 c.beginPath();c.ellipse(0,0,6+sample()*9,12+sample()*14,0,0,6.29);c.fill()
 c.strokeStyle='#c2c27370';c.beginPath();c.moveTo(0,-13);c.lineTo(0,12);c.stroke();c.restore()
 }
},true)

 const frond=window.hojaMotril=makeFrond(),green=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.82})
 function palm(x,z,h){
 const y=height(x,z)
 hard7.push([x,z,.64])
 W(cylinder,0x735640,x,y+h/2,z,.49,h,.49)
 for(let i=0;i<h;i+=.29)W(pot,0x87694c,x,y+i,z,.54,.24,.54)
 W(sphere,0x674526,x,y+h-.2,z,1.13,1.58,1.13)
 for(let i=0;i<31;i++)part(frond,[0x395c22,0x486925,0x77832c,0x233d1e][i%4],x,y+h,z,.96,.96,.96,i*2.4,-1.15+i*.064,0,root,green)
 }
 for(const v of [-72,-58,-44,-30,-16])for(const u of [-9.7,5.7])palm(...world7(u,v),v===-16?4.7:6.2+rand()*2.2)
 for(let j=0;j<6;j++)for(const u of [-10.7,6.7]){
 const v=-68+j*10
 part(sphere,0x334923,u,ground(u,v)+1.55,v,1.48,3.36,1.48)
 }
 for(const u of [-10,6])for(let i=0;i<24;i++)part(frond,0x395522,u,.52,-10,.41,.38,.38,i*2.4,-.92+i*.041,0,temple,green)
 const planted=[]
 function pine(x,z,h){
 if(!park7(x,z)||water7(x,z)||channel(x,z,1)>90||planted.some(([a,b])=>(x-a)**2+(z-b)**2<12))return
 const [u,v]=local7(x,z)
 if(u> -17&&u<20&&v<24)return
 const y=height(x,z),r=h*.31
 planted.push([x,z]);hard7.push([x,z,.54])
 W(cylinder,0x594236,x,y+h*.38,z,.34,h*.76,.34)
 for(let i=0;i<6;i++){
 const a=i*2.4,k=rand()*r*.8
 W(sphere,[0x324d26,0x4c6229,0x26452c][i%3],x+k*Math.sin(a),y+h*.81+rand()*r*.43,z+k*Math.cos(a),r*1.52,r*1.29,r*1.46)
 }
 for(let i=0;i<24;i++){
 const a=i*2.4
 part(leafPlane,0xabc582,x+Math.sin(a)*r,y+h*.9+r*(rand()-.5),z+Math.cos(a)*r,r*1.7,r*1.55,1,a,rand()-.5,0,root,ivy)
 }
 }
 for(const [k,path] of parqueDatos)if(k==='tree')pine(...path[0],6+rand()*5)
 for(const [x,z] of copas)if(x>670&&z<1840)pine(x,z,5+rand()*6)
 for(let z=1504;z<1734;z+=5.8)pine(829+Math.sin(z*.03)*3,z,6+rand()*3)
 for(const [x,z,h] of arboles)if(x>600&&x<840&&z>1470&&z<1890&&rand()<.66)pine(x,z,Math.min(11,h))
 for(const v of [-64,-46,-26,-10,6,19])for(const u of [-19.5,19.7])pine(...world7(u,v),9+rand()*4)
 for(let i=0;i<4;i++)palm(783+i*8,1599-i*2,5.6+i*.6)
 const lakeShape=new T.Shape(pool7.map(([x,z])=>new T.Vector2(x,-z)))
 const lakeMat=new T.MeshStandardMaterial({color:0x164941,roughness:.83,metalness:.01,side:T.DoubleSide})
 lakeMat.onBeforeCompile=s=>{
 s.vertexShader='varying vec2 lakeUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlakeUV=position.xy;')
 s.fragmentShader='varying vec2 lakeUV;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
 float ripples=sin(lakeUV.y*29.+sin(lakeUV.x*5.))+sin(lakeUV.x*10.+lakeUV.y*18.);
 normal=normalize(normal+vec3(.034*ripples,.027*sin(lakeUV.x*16.),0.));
 diffuseColor.rgb*=.72+.1*ripples;
 `)
 }
 const lake=finish(new T.Mesh(new T.ShapeGeometry(lakeShape),lakeMat));lake.rotation.x=-Math.PI/2;lake.position.y=25.99
 const poolRing=[...pool7,pool7[0]]
 for(let i=1;i<poolRing.length;i++){
 const [x,z]=poolRing[i-1],[a,b]=poolRing[i]
 W(box,0xbfb89f,(x+a)/2,25.89,(z+b)/2,Math.hypot(a-x,b-z)+.2,.65,.41,-Math.atan2(b-z,a-x))
 }
 for(const [x,z] of [[807,1660],[805,1676],[810,1707]]){
 W(cylinder,0x59622a,x,26,z,4.1,.32,4.1)
 for(let i=0;i<16;i++)W(sphere,0x547931,x+rand()*2-1,26.35,z+rand()*2-1,1.3,1.1,1.3)
 }
 function light(x,z){
 const y=height(x,z)
 W(cylinder,iron,x,y+2.35,z,.116,4.7,.116)
 W(pot,iron,x,y+.51,z,.31,1,.31);W(box,iron,x,y+3.99,z,1.24,.069,.069)
 for(const s of [-1,1]){
 part(pot,0xffedcd,x+.57*s,y+4.32,z,.35,.6,.35,0,0,0,root,lampGlass);W(cone,iron,x+.57*s,y+4.72,z,.57,.27,.57)
 }
 hard7.push([x,z,.35])
 }
 for(const [u,v] of [[-2,-6],[-11,-26],[7,-26],[-11,-52],[7,-52],[-11,-75],[7,-75]])light(...world7(u,v))
 for(const [k,pts] of parqueDatos){
 const [x,z]=pts[0]
 if(!park7(x,z))continue
 if(k==='street_lamp')light(x,z)
 if(k==='bench'){
 const y=height(x,z)
 for(const a of [-.68,.68])W(box,iron,x+a,y+.3,z,.09,.58,.47)
 for(let i=0;i<4;i++)W(box,0x875531,x,y+.53,z+i*.12-.18,1.8,.07,.108)
 for(let i=0;i<3;i++)W(box,0x875531,x,y+.69+i*.12,z-.2,1.8,.1,.07)
 hard7.push([x,z,.82])
 }
 }
 // Roundabout, tourism pavilion and skatepark.
 for(const start of skateRampStarts){
 const vertices=[]
 const quad=(a,b,c,d)=>vertices.push(...a,...b,...c,...a,...c,...d)
 const low=(x,z)=>height(x,z)-.1
 const top=(x,z)=>skateRampSurface(x,z)
 for(let i=0;i<32;i++){
 const x=start-.18+4.53*i/32,X=start-.18+4.53*(i+1)/32,L=1677.5,R=1682.5
 quad([x,top(x,L),L],[x,top(x,R),R],[X,top(X,R),R],[X,top(X,L),L])
 quad([x,low(x,L),L],[x,top(x,L),L],[X,top(X,L),L],[X,low(X,L),L])
 quad([x,low(x,R),R],[X,low(X,R),R],[X,top(X,R),R],[x,top(x,R),R])
 }
 for(const x of [start-.18,start+4.35])quad([x,low(x,1677.5),1677.5],[x,low(x,1682.5),1682.5],[x,top(x,1682.5),1682.5],[x,top(x,1677.5),1677.5])
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals()
 finish(new T.Mesh(geo,new T.MeshStandardMaterial({color:new T.Color(0xada99f).convertSRGBToLinear(),roughness:.86,side:T.DoubleSide})))
 }
 // South garden: reconstructed play equipment, fitness bars and court.
 for(const [x,z] of [[782,1729],[773,1736],[793,1744]]){
 const y=height(x,z)
 for(const i of [-1,1])for(const j of [-1,1])W(cylinder,0x35646a,x+i*.9,y+1.49,z+j*.9,.12,3,.12)
 W(box,0xb87943,x,y+1.45,z,2.1,.19,2.1)
 W(pyramid,0xbd5031,x,y+3.46,z,3.54,1.15,3.54,Math.PI/8)
 W(box,0xdaa338,x,y+.84,z+2.25,1.05,.14,3.13,0,.49)
 for(const i of [-1,1])W(box,0x437a78,x+i*.52,y+.97,z+2.25,.1,.32,3.16,0,.49)
 for(let i=0;i<5;i++)W(box,0xbb7437,x,y+.16+i*.265,z-2.37+i*.29,1,.24,.31)
 hard7.push([x,z,1.26])
 }
 for(let j=0;j<5;j++){
 const x=727+j*2.15,z=1752,y=height(x,z)
 for(const k of [-1,1])W(cylinder,iron,x,y+1.22,z+k*.84,.085,2.44,.085)
 W(cylinder,0xba673d,x,y+2.38,z,.079,1.76,.079,0,Math.PI/2)
 }
 for(const i of [521,761])rail(parqueDatos[i][1],.13,.052,.09,stone,0xf2eee6)
 for(const side of [-1,1]){
 const z=1785+side*14,x=764,y=height(x,z)
 W(cylinder,iron,x,y+1.8,z,.16,3.6,.16)
 W(box,ivory,x,y+3.35,z,1.84,1.12,.11)
 const hoop=finish(new T.Mesh(new T.TorusGeometry(.24,.026,8,24),new T.MeshStandardMaterial({color:0xb73711})))
 hoop.position.set(x,y+3.07,z-side*.33);hoop.rotation.x=Math.PI/2
 }
 for(const [x,z] of [[805,1660],[805,1676],[810,1707]])for(let i=0;i<12;i++)
 part(leafPlane,0xabcf7d,x+rand()*2-1,26.76,z+rand()*2-1,1.6,1.5,1,i*2.4,.4,0,root,leaves)
 // Avenida de Nuestra Señora de la Cabeza. Coordenadas relativas al paso peatonal.
 const paseo=new T.Group()
 paseo.position.set(714.38,0,1494.47);paseo.rotation.y=-exA;root.add(paseo)
 {
 const rng=seeded(1814208),dark=0x20272a,sand=0xd6cbb6,rust=0x623f31
 const floor=(u,v)=>height(...exWorld(u,v))+.175
 const add=(g,c,u,y,v,w,h,d,a=0,rx=0,rz=0,m=stone)=>part(g,c,u,y,v,w,h,d,a,rx,rz,paseo,m)
 const cube=(...a)=>add(box,...a)
 const post=(x,y,z,r,h,c=dark)=>add(cylinder,c,x,y+h/2,z,r,h,r)
 const pane=new T.MeshStandardMaterial({roughness:.19,metalness:.15,transparent:true,opacity:.43,depthWrite:false,side:T.DoubleSide})
 pane.onBeforeCompile=reflectSky
 const sign=(text,x,y,z,w,h,ang,bg,fg)=>{
 const mat=label('paseo8'+text,c=>{
 c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
 c.font='bold 92px Arial';c.fillText(text,256,68,493)
 })
 const m=finish(new T.Mesh(leafPlane,mat),paseo)
 m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.y=ang;m.castShadow=false
 }
 // Bar de la cabecera. Estructura de aluminio, barra, expositores y cerramiento acristalado.
 const y=floor(-10,-6)
 cube(sand,-9.9,y-.12,-7.2,5.51,.28,9.25)
 cube(0xf1e6d3,-9.9,y+3.26,-7.2,6.26,.48,10.05)
 cube(dark,-9.9,y+3,-7.2,6.16,.09,9.95)
 cube(0xcbbfa9,-9.9,y+3.77,-6.9,5.36,.63,8.5)
 for(let i=0;i<9;i++){
 cube(dark,-9.9,y+3.58+i*.075,-11.2,5.4,.046,.09)
 for(const x of [-12.61,-7.19])cube(dark,x,y+3.58+i*.075,-6.9,.09,.046,8.58)
 }
 for(const x of [-12.55,-7.25]){
 cube(sand,x,y+1.5,-4.58,.22,3,3.8)
 for(let j=0;j<=4;j++)cube(dark,x,y+1.5,-11.68+j*1.3,.096,3,.11)
 for(let j=0;j<4;j++)cube(0x56716d,x,y+1.48,-11.03+j*1.3,.026,2.9,1.27,0,0,0,pane)
 for(const h of [.09,1.14,2.53,2.94])cube(h===1.14?0xd4dbcf:dark,x,y+h,-9.1,.11,h===1.14?.19:.087,5.25)
 }
 for(let j=0;j<5;j++)cube(dark,-12.55+j*1.325,y+1.5,-11.69,.097,3,.1)
 for(let j=0;j<4;j++)cube(0x536762,-11.89+j*1.325,y+1.5,-11.69,1.3,2.93,.025,0,0,0,pane)
 for(const h of [.08,1.14,2.53,2.93])cube(h===1.14?0xbcc9c1:dark,-9.9,y+h,-11.7,5.4,h===1.14?.2:.095,.11)
 cube(sand,-9.9,y+1.52,-2.8,5.4,3,.23)
 cube(0x64462f,-9.9,y+.56,-8.32,1.4,1.1,4.35)
 cube(0xe5d8c5,-9.9,y+1.15,-8.32,1.7,.095,4.48)
 for(let i=0;i<4;i++){
 post(-11.2,y,-9.99+i,.073,.77);post(-11.2,y+.77,-9.99+i,.41,.09,0x98633f)
 }
 for(let j=0;j<3;j++){
 cube(0x684d34,-9.9,y+.91+j*.55,-3,4.1,.06,.36)
 for(let i=0;i<18;i++)post(-11.8+.22*i,y+.95+j*.55,-3.04,.105,.27+rng()*.13,[0x796222,0x3f582a,0x882e22][i%3])
 }
 sign('BAR TERRAZA',-10,y+3.28,-12.24,2.42,.402,Math.PI,'#ddd1bb','#151c21')
 sign('BAR TERRAZA',-13.046,y+3.27,-8,3.14,.42,-Math.PI/2,'#ddd1bb','#151c21')
 // Puesto de patatas, mostrador, persiana y extracción
 const t=floor(-8.5,19.3)
 cube(sand,-8.5,t+1.47,19.3,4.2,3,3.74)
 cube(dark,-8.5,t+3.04,19.3,5.45,.14,4.63)
 for(let j=0;j<16;j++)cube(0x434443,-8.5,t+3.132,17.1+j*.29,5.4,.052,.054)
 post(-7.3,t+3.15,20,.32,1.72,0x919592);post(-7.3,t+4.8,20,.63,.1,0x666969)
 for(let j=0;j<2;j++){
 const x=j?-6.34:-10.66
 cube(dark,x,t+1.66,19.3,.18,1.56,2.8)
 for(let i=0;i<24;i++)cube(0x828b87,x+(j?.1:-.1),t+1.05+i*.055,19.3,.056,.046,2.55)
 cube(0x42494a,x,t+.98,19.3,.61,.09,2.9)
 }
 sign('PATATAS MARI',-10.69,t+2.7,19.3,3.23,.46,-Math.PI/2,'#253034','#f5e1ba')
 cube(dark,-8.47,t+1.23,17.4,1.26,2.51,.14)
 // Barandilla modular de pletina plegada
 function fence(x,z,X,Z){
 const n=Math.ceil(Math.hypot(X-x,Z-z)/.76),a=-Math.atan2(Z-z,X-x),w=Math.hypot(X-x,Z-z)/n
 for(let i=0;i<n;i++){
 const u=x+(X-x)*(i+.5)/n,v=z+(Z-z)*(i+.5)/n,h=floor(u,v)
 const piece=(dx,dy,l,H,r=0)=>cube(rust,u+dx*Math.cos(a),h+dy,v-dx*Math.sin(a),l,H,.041,a,0,r)
 piece(0,.98,w+.012,.042);piece(-w/2,.49,.032,.98);piece(0,.51,.025,.81);piece(w/2,.49,.032,.98)
 for(const k of [-1,1])for(const j of [-1,1])piece(k*w/4,.5+j*.386,Math.hypot(w/2,.19),.027,Math.atan2(-j*k*.19,w/2))
 }
 }
 fence(-6.72,-4,-6.72,-10.9);fence(-6.72,-10.9,-7.9,-13.1);fence(-7.9,-13.1,-10,-14.53);fence(-10,-14.53,-14,-14.53);fence(-6.65,13,-6.65,24)
 // Jardines longitudinales y letras del paseo
 for(const [v,len] of [[12.8,11],[39,34],[67,10],[109,27],[135,15]]){
 const x=-26+.025*v,h=floor(x,v)
 cube(0x536834,x,h+.13,v,10.4,.32,len)
 for(const s of [-1,1]){
 cube(0xb8b3a5,x+s*5.2,h+.13,v,.23,.36,len)
 cube(0xb8b3a5,x,h+.13,v+s*len/2,10.6,.38,.21)
 }
 for(let i=0;i<len*2;i++){
 const u=x+rng()*9,z=v+(rng()-.5)*(len-1)
 add(sphere,0x465f2a,u,h+.38,z,.96,.53,.85)
 add(leafPlane,0xf5ebbc,u,h+.62,z,1.42,1.24,1,rng()*6,.22,0,ivy)
 }
 }
 cube(0x9a958a,-26,y+.32,6.89,9.3,.56,.81)
 // Letras corpóreas de la entrada, caras orientadas a Salobreña
 const glyphs={L:'06 00 40',A:'00 26 40/11 31',S:'46 06 03 43 40 00',E:'46 06 00 40/03 33',X:'06 40/00 46',P:'00 06 46 43 03',N:'00 06 40 46',D:'00 06 36 45 41 30 00'}
 ;[...'LAS EXPLANADAS'].forEach((ch,i)=>{
 if(!glyphs[ch])return
 for(const stroke of glyphs[ch].split('/')){
 const pts=stroke.split(' ')
 for(let j=1;j<pts.length;j++){
 const [a,b]=pts[j-1].split('').map(Number),[c,d]=pts[j].split('').map(Number)
 cube(0xf5f2e7,-21.96-i*.585-(a+c)*.053,y+.62+(b+d)*.076,6.83,Math.hypot((c-a)*.106,(d-b)*.152)+.072,.083,.167,0,0,Math.atan2((d-b)*.152,(a-c)*.106))
 }
 }
 })
 // Panel informativo, bolardos y rejillas del paso.
 const baseY=floor(-33,7)
 post(-33,baseY,7,.28,2.4)
 cube(dark,-33,baseY+3.03,7,3.54,1.88,.21)
 sign('MOTRIL',-33,baseY+3.34,6.88,2.95,.79,Math.PI,'#19262e','#80dac4')
 sign('COSTA  TROPICAL',-33,baseY+2.72,6.88,2.68,.37,Math.PI,'#19262e','#fff4d7')
 for(const v of [25,27,29]){
 const h=floor(-6.5,v)
 post(-6.5,h,v,.17,.89,0x243b75)
 for(let j=0;j<2;j++)post(-6.5,h+.54+j*.18,v,.176,.065,0xe2dfcc)
 }
 for(const v of [-2.4,2.4])for(const x of [-3.02,3.02]){
 const h=floor(x,v)-.11
 cube(0x282625,x,h,v,.4,.018,.69)
 for(let j=0;j<10;j++)cube(0x6a6860,x,h+.013,v-.3+j*.066,.39,.019,.027)
 }
 for(let v=8;v<116;v+=26){
 for(const s of [-1,1]){
 const x=5+s*.53,h=floor(x,v)+.015
 cube(0xece9d9,x,h,v,.068,.018,1.35)
 for(const j of [-1,1])cube(0xece9d9,x+j*.085,h,v+s*.51,.056,.02,.4,s*j*.48)
 }
 }
 // Guías metálicas, manivelas y azulejos del puesto
 for(const x of [-10.63,-6.37])for(let i=0;i<9;i++)cube(0x938e82,x,t+.3+i*.3,19.3,.019,.011,3.7)
 cube(0x939793,-8.84,t+1.12,17.29,.31,.043,.19)
 for(let i=0;i<7;i++)cube(0x989893,-8.47,t+2.1+i*.047,17.31,.86,.021,.063)
 for(let i=0;i<11;i++)cube(0x968e7d,-9.86,y+.25+i*.245,-2.678,5.3,.011,.013)
 // Macetas de piedra y buganvillas del crucero
 for(const x of [-8.7,4.7]){
 const v=-74,h=ground(x,v)
 B(cream,x,h+.49,v,.71,1,.71)
 B(ivory,x,h+1.02,v,.91,.117,.91)
 part(pot,cream,x,h+1.33,v,1.05,.51,1.05)
 part(cylinder,ivory,x,h+1.58,v,1.12,.08,1.12)
 for(let j=0;j<13;j++)part(leafPlane,0xb6d280,x,h+1.7,v,.81,.65,1,j*2.39,.17,0,temple,ivy)
 }
 for(let j=0;j<74;j++){
 const x=-2+(rng()-.5)*10,v=-71+rng()*1.7
 part(leafPlane,j%4?0xf9bdc6:0xd9e6ae,x,ground(x,v)+.36,v,.87,.96,1,j*2.39,.1,0,temple,ivy)
 }

 for(const v of [10,33,57,79,106,129]){
 for(const x of [-15.8,3.36]){
 const h=floor(x,v)
 post(x,h,v,.134,6.15)
 cube(dark,x-.58,h+6.03,v,1.25,.085,.09)
 cube(0x272d2e,x-1.29,h+6.04,v,.86,.103,.31)
 add(box,0xffefd7,x-1.29,h+5.97,v,.72,.045,.27,0,0,0,lampGlass)
 }
 }
 for(const v of [14,29,53,70,102,117,131])palm(...exWorld(-26+.025*v,v),6+rng()*3)
 // Mampostería de la ladera con juntas continuas en coordenadas métricas.
 const verts=[],uv=[]
 for(let i=-6;i<133;i++){
 const top=v=>Math.max(33.55,height(...exWorld(13.6,v))+.48),h=top(i),base=floor(9,i)
 for(const [v,Y] of [[i,base],[i+1,base],[i,h],[i,h],[i+1,base],[i+1,top(i+1)]]){
 verts.push(9.4+(Y-base)*.21,Y,v);uv.push(v/4.2,Y/3.3)
 }
 cube(0xd4cabb,8.44,base+.126,i+.5,.21,.45,1.018)
 cube(0x576a2e,8.92,base+.44,i+.5,.84,.48,1.03)
 const drop=.36+rng()*Math.min(3,h-base)
 for(let j=0;j<drop;j+=.39){
 const yy=h-j
 add(leafPlane,rng()<.15?0xf78ac8:0xb1b977,9.24+.21*(yy-base),yy,i+rng(),1.53,1.27,1,-1.57,.1,rng(),ivy)
 }
 for(let j=0;j<3;j++)add(leafPlane,0xc4d570,8.83,base+.72,i+rng(),1.1,.84,1,rng()*3,.23,0,ivy)
 }
 const masonry=new T.BufferGeometry()
 masonry.setAttribute('position',new T.Float32BufferAttribute(verts,3));masonry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));masonry.computeVertexNormals()
 finish(new T.Mesh(masonry,wallMat),paseo)
 // Faroles gemelos del jardín alto y bordes de ladrillo.
 for(const v of [-75,-51,-27,-10])for(const u of [-10.36,6.48]){
 const h=ground(u,v)
 part(cylinder,iron,u,h+2.14,v,.107,4.3,.107)
 part(cylinder,iron,u,h+.46,v,.24,.93,.24)
 B(iron,u,h+3.54,v,1.61,.058,.06)
 for(const s of [-1,1]){
 const x=u+s*.67
 part(cylinder,iron,x,h+3.82,v,.052,.58,.052)
 part(pot,ivory,x,h+4.29,v,.36,.48,.36,0,0,0,temple,lampGlass)
 part(cone,iron,x,h+4.64,v,.49,.26,.49)
 for(const k of [-1,1])B(iron,x+k*.145,h+4.29,v,.025,.51,.029)
 }
 }
 for(let j=0;j<6;j++)for(const u of [-9.9,5.9]){
 const v=-76+j*12.69
 for(let k=0;k<23;k++){
 const z=v+k*.52
 B(k%3?0xb17a52:0x9c6039,u,ground(u,z)+.12,z,.215,.21,.507)
 }
 }
 const visit=(u,v,a,b)=>{enter(...exWorld(u,v),a-exA);pitch=b}
 $('exInicio').onclick=()=>visit(-17.8,-19.8,Math.PI+.15,.04)
 $('exPuesto').onclick=()=>visit(-16,11,Math.PI+.44,.025)
 $('exMuro').onclick=()=>visit(6.91,36,Math.PI+.23,.12)
 $('exSubida').onclick=()=>open(-13.7,-78,Math.PI-.335+.187,.23)
 }

 const glorieta=new T.Group(), telas=[]
 root.add(glorieta)
 const agua=new T.MeshStandardMaterial({color:0x75b2a1,roughness:.21,metalness:.18})
 {
 const pi=Math.PI, rng=seeded(9128), metal=0x293337, plata=0xbcbab1, cal=0xe6d6b3
 const add=(g,c,x,y,z,w,h,d,a=0,rx=0,rz=0,m=stone)=>part(g,c,x,y,z,w,h,d,a,rx,rz,glorieta,m)
 const suelo=(x,z)=>height(x,z)+.155
 function marco(x,z,a,y=suelo(x,z)){
 const s=Math.sin(a),c=Math.cos(a)
 const xyz=(u,v)=>[x+c*u+s*v,z-s*u+c*v]
 function pieza(col,u,h,v,w,b,d,g=box,rot=0,az=0,m=stone){
 const [X,Z]=xyz(u,v)
 add(g,col,X,y+h,Z,w,b,d,a+az,0,rot,m)
 }
 function rotulo(txt,u,h,v,w,b,bg,fg='#fff',font='bold 76px Arial'){
 const mat=label('g9'+txt+bg+fg+font+(w/b<2),t=>{
 
 t.fillStyle=bg;t.fillRect(0,0,512,128)
 t.fillStyle=fg;t.textAlign='center';t.textBaseline='middle'
 const [title,sub]=txt.split('|')
 t.font=font;if(w/b<2){t.save();t.translate(256,0);t.scale(3.1,1);t.fillText(title,0,sub?46:68,146);t.restore()}else t.fillText(title,256,sub?46:68,474)
 if(sub){t.font='bold 30px Arial';t.fillText(sub,256,102,452)}
 })
 pieza(0xffffff,u,h,v,w,b,1,leafPlane,0,0,mat)
 }
 return [pieza,rotulo,xyz]
 }
 function bandera(x,z,h,colors,scale=1){
 const y=suelo(x,z)
 add(cylinder,plata,x,y+h/2,z,.088*scale,h,.088*scale)
 add(sphere,0xc0ad76,x,y+h,z,.17*scale,.17*scale,.17*scale)
 add(cylinder,0x898983,x,y+.16,z,.21*scale,.37,.21*scale)
 const g=new T.PlaneGeometry(1.62*scale,scale,16,5)
 const m=label('bandera'+colors,t=>{
 colors.split(' ').forEach((col,i,l)=>{t.fillStyle='#'+col;t.fillRect(0,i*512/l.length,512,513/l.length)})
 if(colors==='bc2525'){for(const [color,d] of [['#157444',72],['white',48]]){
 t.strokeStyle=color;t.lineWidth=d;t.beginPath()
 if(d===72){t.moveTo(0,0);t.lineTo(512,512);t.moveTo(512,0);t.lineTo(0,512)}
 else{t.moveTo(256,0);t.lineTo(256,512);t.moveTo(0,256);t.lineTo(512,256)}t.stroke()}}
 },true)
 const f=finish(new T.Mesh(g,m),glorieta)
 f.position.set(x,y+h-.13,z);f.rotation.y=.27
 telas.push([g,scale,x])
 }
 // Acabados de la fuente
 const mineral=label('piedra9',t=>{
 const muestreo=seeded(5721)
 t.fillStyle='#efe6d3';t.fillRect(0,0,512,512)
 for(let j=0;j<32000;j++){
 const u=muestreo()*512,v=muestreo()*512
 t.fillStyle=muestreo()<.52?'rgba(105,83,52,.11)':'rgba(255,255,255,.39)'
 t.fillRect(u,v,1+muestreo()**5*13,1+muestreo()*2)
 }
 for(let j=0;j<150;j++){
 t.fillStyle='rgba(119,87,42,.038)'
 t.fillRect(muestreo()*512,muestreo()*512,16+muestreo()*155,2+muestreo()*7)
 }
 },true)
 const mirto=label('mirto9',t=>{
 const m=seeded(923)
 t.fillStyle='#293e17';t.fillRect(0,0,512,512)
 for(let j=0;j<18000;j++){
 t.fillStyle='hsl('+(73+36*m())+' 43% '+(13+m()*24)+'%)'
 t.beginPath();t.ellipse(m()*512,m()*512,2+m()*4,7+m()*3,m()*3,0,pi*2);t.fill()
 }
 },true)
 const escudo=label('escudo9',t=>{
 t.fillStyle='#867562';t.fillRect(0,0,512,512)
 t.fillStyle='#d5c7ac';t.beginPath();t.moveTo(100,155);t.lineTo(412,155);t.lineTo(402,351);t.quadraticCurveTo(256,531,110,351);t.fill()
 t.fillStyle='#706550';t.fillRect(167,275,178,83)
 for(const x of [165,230,295]){t.fillRect(x,213,51,89);for(let i=0;i<3;i++)t.fillRect(x+i*18,197,14,19)}
 t.fillStyle='#d5c7ac';t.fillRect(234,306,43,60)
 for(let i=0;i<5;i++){t.beginPath();t.arc(142+i*57,102,25,0,pi*2);t.fill()}
 t.fillRect(133,118,246,18)
 },true)
 // Travertino, grava y cubetas escalonadas
 const X=748.64,Z=1457.32,Y=32.4
 const disco=new T.CylinderGeometry(.5,.5,1,96)
 add(disco,0x88847b,X,Y-.1,Z,14,.49,14)
 add(disco,0xe9deca,X,Y+.143,Z,13.63,.042,13.63)
 for(let i=0;i<870;i++){
 const a=rng()*pi*2,r=5+rng()*1.75
 add(box,i%3?0xf0e3c9:0xccbfaa,X+r*Math.sin(a),Y+.168,Z+r*Math.cos(a),.045+rng()*.07,.027,.064,a)
 }
 bandera(X,Z,14,'bf1723 f7bb16 f7bb16 bf1723',2.08)
 add(box,0xb7a381,X,Y+.83,Z,4.92,1.56,4.92,.36)
 add(box,cal,X,Y+1.62,Z,5.04,.09,5.04,.36)
 for(let k=0;k<4;k++){
 const a=.36+k*pi/2,[pieza,sign]=marco(X,Z,a,Y)
 const b=(...args)=>args.length===7?pieza(...args,box,0,0,mineral):pieza(...args)
 b(0xa39478,-.91,.37,3.54,6.65,.46,2.1)
 b(0xffffff,-.91,.676,3.54,6.42,.022,2,box,0,0,agua)
 for(let j=0;j<8;j++){
 b(j%3?0xc2b190:0xcdbd9f,-3.91+j*.85,.47,4.64,.844,.62,.18)
 b(0xcebfa1,-3.91+j*.85,.48,2.47,.844,.65,.16)
 }
 for(const u of [-4.26,2.37])b(0xc3b28e,u,.47,3.56,.18,.62,2.03)
 b(cal,-.93,.79,4.64,6.87,.06,.215)
 b(cal,-1.27,1.57,2.62,1.6,.11,.44)
 for(let j=0;j<18;j++)b(0xffffff,-2+j*.085,1.11,2.82,.076,.88,.033,box,0,0,agua)
 for(let j=-2;j<=2;j++){
 b(0x705632,j*.56-.67,.73,4,.075,.16,.075,cone)
 b(0xe4f6e8,j*.56-.67,.691,4,.26,.01,.26,sphere)
 }
 b(0x9b8b73,2,1.96,2.12,.66,.85,.39)
 b(cal,2,2.4,2.12,.73,.065,.45)
 b(0xffffff,2,1.99,2.325,.47,.56,1,leafPlane,0,0,escudo)
 b(0xe3daca,1.54,1.21,2.5,1.16,.52,.054)
 sign('MOTRIL',1.54,1.21,2.534,1.06,.31,'#ded8c8','#47423b','bold 57px Georgia')
 b(0xffffff,3.84,.93,3.85,1.49,1.56,1.52,box,0,0,mirto)
 for(let j=0;j<40;j++){
 let t=j*2.4
 b(0x91aa58,3.84+.75*Math.sin(t),.4+rng()*1.13,3.85+.75*Math.cos(t),.91,.68,1,leafPlane,0,t,ivy)
 }
 for(let j=0;j<52;j++){
 const t=(j-26)*.017,r=5.28+rng()*.73,u=r*Math.sin(t),v=r*Math.cos(t)
 b(0xf5ebbc,u,.28,v,.65,.37,.61,sphere,0,j,mirto)
 b(j%3?0xeabc43:0xd06854,u,.46,v,.1,.09,.11,sphere)
 }
 for(let j=-5;j<=5;j++){let t=j*pi/22;b(0xbdb7a6,7.12*Math.sin(t),.028,7.12*Math.cos(t),.13,.061,.16,cylinder)}
 }
 agua.onBeforeCompile=s=>{
 s.uniforms.clock9={value:0};agua.userData.clock=s.uniforms.clock9
 s.fragmentShader='uniform float clock9;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 
 vec3 w9=cameraPosition-vec3(dot(viewMatrix[0].xyz,vViewPosition),dot(viewMatrix[1].xyz,vViewPosition),dot(viewMatrix[2].xyz,vViewPosition));
 float r9=sin(w9.x*21.+clock9+sin(w9.z*14.-clock9))+sin(w9.z*29.+w9.y*31.+clock9*2.);
 normal=normalize(normal+vec3(r9*.046,0.,.04*cos(w9.z*34.+clock9)));
 diffuseColor.rgb+=.04*r9;`)
 }
 // Escaparates con montantes, zócalo, puerta y caja de luz.
 function tienda(x,z,a,w,text,bg,fg='#fff',frame=metal,font){
 const [b,r]=marco(x,z,a)
 b(frame,0,1.58,.15,w,3.8,.39)
 const n=Math.max(2,Math.round(w/1.53)),d=w/n
 for(let j=0;j<n;j++){
 const u=(j+.5-n/2)*d
 b(j===1?0x1e2b30:0x34434a,u,1.45,.36,d-.095,j===1?2.82:2.47,.051)
 b(0x829397,u,2.52,.392,d-.1,.22,.022)
 b(frame,u,2.34,.414,d-.09,.06,.044)
 if(j===1)b(plata,u+d*.34,1.12,.43,.042,.51,.07)
 else b(0x273337,u,1.08,.41,d-.1,.054,.03)
 }
 b(frame,0,3.12,.395,w,.84,.27)
 r(text,0,3.12,.54,w,.82,bg,fg,font)
 return [b,r]
 }
 const blue='#105899',red='#b22a34',dark='#16191f',white='#fffaee',serif='bold 70px Georgia'
 {
 const [b,r]=tienda(737.35,1440.7,.15,6.1,'B   Sabadell',blue,white,0x939d98)
 b(0x566268,.82,1.36,.51,1.04,1.97,.35)
 b(0x141b21,.82,1.49,.71,.67,.42,.04)
 b(0x191918,.82,1.1,.71,.46,.05,.05)
 r('BS  ATM',.82,2.16,.71,.97,.29,blue)
 for(let i of [-2.27,2.28])r('Sabadell|MOTRIL',i,1.62,.45,.85,1.32,white,blue)
 for(let u of [-2.6,2.6]){
 b(0x202c34,u,11,-.27,1.18,14,.32)
 for(let j=0;j<13;j++)b(0x506273,u,4.52+j*1.07,-.09,1,.99,.06)
 }
 }
 tienda(741.58,1434.4,1.533,6,'B   Sabadell',blue,white,0x878d88)
 tienda(725.1,1442.45,.15,10.8,'Sabadell',blue,white,0x858884)
 tienda(740.5,1409,1.53,5.9,'Bucanero','#733529',white,metal,serif)
 tienda(757.12,1416,-1.62,5.5,'AK   SHOWROOM',dark)
 tienda(768.77,1414.03,.78,8.35,'MERCAORO|COMPRO ORO  ·  EMPEÑOS',dark,'#f3cb69',0x89612b,serif)
 {
 const [b,r]=tienda(759.78,1421.32,-.17,6.6,'AK|SHOWROOM',dark)
 b(0x27344f,0,4,.28,6.65,.91,.52)
 r('CIRUGÍA MAXILOFACIAL',0,4,.559,6.64,.85,'#283dc2',white,'64px Georgia')
 for(let j=0;j<10;j++)for(let u of [-1.76,1.76]){
 const h=5.1+j*3
 b(0xc69b56,u,h,-1.19,3.98,.93,4.34,disco)
 for(let v of [-.38,.05,.45])b(0xe4c181,u,h+v,-1.19,4.09,.12,4.45,disco)
 for(let k=-10;k<=10;k++)b(0xf6ebce,u+1.93*Math.sin(k*.139),h+.69,-1.19+2.12*Math.cos(k*.139),.057,.43,.062)
 b(0xe8d4a0,u,h+.91,-1.19,3.92,.065,4.31,disco)
 }
 }
 for(let j=0;j<10;j++)for(const [x,z,a,w] of [[767.7,1415.1,.78,11.8],[756.82,1411.1,-1.62,15.7]]){
 const [b]=marco(x,z,a)
 for(const offset of [0,.38,.76])b(0xd0a76a,0,4.74+j*3+offset,.12,w,.23,.36)
 }
 tienda(776.75,1459.28,-1.904,8.15,'LA PATRONA|CAFÉS   ·   VINOS   ·   TAPAS','#e7d2ac','#39271c',0xbbab92,serif)
 tienda(779.69,1450.65,-1.904,9.7,'La Flor de la Canela|HELADERÍA',white,'#a23855',0xbeafa1,'italic bold 60px Georgia')
 tienda(796,1436.46,.39,7.8,'padthaiwok',white,'#6a8d24')
 for(const [x,z,a,w,t] of [[775.58,1465,-1.48,3.7,'telepizza'],[777.13,1469.75,-1.02,6.4,'telepizza.es'],[781.52,1474.63,-.58,6.65,'telepizza'],[787.27,1476.82,-.1,5.65,'telepizza.es']]){
 const [b,r]=tienda(x,z,a,w,t,red,white,0xafa095,'italic bold 76px Arial')
 r('PIZZA|telepizza',-w*.31,1.45,.442,.94,1.86,red)
 }
 {
 const [b]=marco(777,1458,-1.904)
 for(let j=0;j<54;j++)b(j%2?0xdfd5bd:0xbba68c,-8+j*.306,2.71,1.29,.306,.092,1.83)
 for(let j=0;j<4;j++){
 b(0x8b513b,0,4+j*3.1,-2,17,.47,.23)
 for(let u of [-2,2]){
 b(0x724436,u,4.36+j*3.1,-1.39,3.92,.25,1.72)
 b(0x48504b,u,4.88+j*3.1,-.56,3.84,.85,.065)
 b(plata,u,5.36+j*3.1,-.56,3.93,.07,.092)
 }}
 }
 tienda(649.67,1456.33,.117,11.86,'mas ke PIZZAS|PIZZAS  ·  PERRITOS  ·  BOCATAS',dark,'#d7f499',0x201e1e,'italic bold 70px Georgia')
 tienda(656.76,1451.23,1.42,8.45,'Avalados por nuestra calidad',dark,white,0x292322,'italic 54px Georgia')
 tienda(641.55,1457.27,.117,4.29,'La Pera|FRUTAS Y VERDURAS',white,'#668825',0xbfca62)
 tienda(637.04,1457.79,.117,4.55,'Sweet Kocoa','#28727a',white,0xe2ddd1)
 const [piz,letra]=marco(649.67,1456.33,.117)
 piz(0x85bbbd,2.58,5.19,.66,6.6,1.1,.2)
 letra('PSYCOSALUD|CLÍNICA',2.58,5.19,.77,6.59,1.06,'#72b0b6')
 for(let i=-5;i<=5;i+=2.5)piz(0x9e643c,i,1.42,.51,.16,2.8,.19)
 letra('LOVE pizza',-3.85,1.68,.56,1.73,.63,dark,'#ffb481','italic bold 66px Georgia')
 tienda(656,1478,pi+.13,7,'farmacia Caballero',white,'#176040',0xe8e5de)
 const [cr]=marco(656,1478,pi+.13)
 for(const w of [.31,1.12])cr(0x1bba5a,2.65,3.92,.75,w,1.43-w,.28)
 tienda(625,1482,pi+.13,8,'vivanta   dental','#1b2840')
 tienda(616.4,1483.13,pi+.13,8,'☀  OCASO   SEGUROS','#232e59','#ebc461')
 tienda(673.8,1451.42,.14,6,'PRENSA   Y   REVISTAS   CASARES','#174287')
 const [kio,kr]=marco(673.8,1451.42,.14)
 kio(0xd6d2c2,0,1.56,-1.2,6,3.35,2.36)
 for(let i=0;i<20;i++)for(let j=0;j<5;j++)kio([0xb34b40,0xe7dcb6,0x657da5,0xe0aa59,0x83a382][Math.floor(rng()*5)],i*.28-2.67,.43+j*.34,.77-j*.06,.264,.321,.09)
 kio(0xf4f3ea,12,2.8,-3.69,10,5.6,3.13)
 kr('COLEGIO SANTO ROSARIO|Fundación Educativa Santo Domingo',12,4.6,-2,8,1.51,white,dark)
 // Fábrica de ladrillo tostado y retranqueo de la terraza
 const ladrillo=label('ladrillo9',t=>{
 t.fillStyle='#938575';t.fillRect(0,0,512,512)
 for(let row=0;row<110;row++)for(let j=-1;j<48;j++){
 t.fillStyle='hsl(35 31% '+(61+rng()*12)+'%)'
 t.fillRect((j+row%2*.5)*10.7,row*4.68,10,3.98)
 }
 },true)
 {
 const [b]=marco(777,1458,-1.904)
 b(0xd0b895,0,9.93,-5.7,17,12,7.15)
 b(0xffffff,0,9.93,-2.116,17,12,1,leafPlane,0,0,ladrillo)
 b(0xb99b7c,0,3.78,-1.31,17,.42,3.8)
 b(0x644533,0,15.99,-5.8,17.7,.28,8.35)
 for(let j=0;j<4;j++)for(let u of [-7,-5,-2,2,5,7]){
 const h=5.56+j*3.1,w=Math.abs(u)<4?3.4:1.26
 b(0x493932,u,h,-2.065,w,2,.08)
 b(0x405058,u,h,-2.005,w-.15,1.88,.06)
 b(0xe1d6ba,u,h,-1.96,.07,1.98,.07)
 b(0xe9ddc7,u,h+.66,-1.92,w,.6,.07)
 if(Math.abs(u)<4)for(let k=0;k<16;k++)b(k%2?0xa5805a:0xe9d9ba,u-1.6+k*.212,h+.84,-1.33,.212,.12,1.42)
 }
 }
 tienda(754.81,1375,-1.62,7.5,'Copyrap','#efe9da','#196c42',0xad936a)
 tienda(618.72,1460,.117,8.4,'DENTAL CLINICS','#bc2546')
 const [parking,pk]=marco(739.6,1376,1.57)
 for(const i of [-1,1]){
 parking(0xe2d9bf,0,.49,i*1.83,13,.95,.23)
 parking(metal,0,1.22,i*1.83,13,.065,.074)
 for(let u=-6;u<7;u+=2)parking(metal,u,1,i*1.83,.046,.53,.05)
 }
 pk('ENTRADA|PARKING PLAZA DEL TRANVÍA',0,.54,1.96,4,.78,dark)
 function poste(x,z,a,text){
 const [b,r]=marco(x,z,a)
 b(plata,0,1.24,0,.063,2.52,.063,cylinder)
 b(0xd7d5cd,0,2.15,0,.675,.83,.078)
 r(text,0,2.15,.048,.623,.77,'#164789')
 }
 for(const v of [[759,1476,2.7,'P|P. AURORA ↑'],[770,1456,-1.97,'TAXI'],[728,1446,-.13,'BUS|TAXI'],[753.4,1399,-1.6,'P|MOTOS'],[642,1464,.18,'P|a 40 metros'],[665,1474,3.2,'♙|EN ACERA'],[696,1450,0,'P|↑']])poste(...v)
 const flags=['147944 ffffff 147944','bc2525','f5bc14 be2621 f5bc14 be2621 f5bc14 be2621 f5bc14 be2621 f5bc14','ffffff 90c6eb ffffff','164c9c','bb3034 ffffff','137548 ffffff cc3232','ab2638','e8b733 b12620 e8b733','fff4d3','228cbd ffffef f8cf2c','d64227','b22730 f6c025','167248','b12b2b fef5cb','ac3630','234f83']
 for(let j=0;j<17;j++){
 const x=763+j*3.05,z=1479.3+Math.min(j,5)*1.21+Math.min(j,9)*.35
 bandera(x,z,8.8,flags[j])
 for(let i=0;i<2;i++){
 const u=x+i*1.52,v=z-1.1+i*.26,h=suelo(u,v)
 add(cylinder,metal,u,h+.38,v,.112,.84,.112)
 add(cylinder,plata,u,h+.69,v,.118,.043,.118)
 }}
 for(const [x,z,a,n] of [[725,1446,.16,9],[738,1444,.27,4],[773,1465,-1.68,4],[778,1475,-.58,4],[755,1422,-1.19,3]]){
 for(let i=0;i<n;i++){
 let u=1.5*(i-(n-1)/2)
 const [b]=marco(x+u*Math.cos(a),z-u*Math.sin(a),a)
 b(metal,-.75,.39,0,.045,.84,.045)
 b(metal,0,.795,0,1.52,.044,.044)
 for(const k of [-1,1])b(metal,0,.42,0,1.66,.025,.024,box,k*.455)
 b(metal,0,.42,0,.1,.1,.073,sphere)
 if(i===n-1)b(metal,.75,.39,0,.045,.84,.045)
 }}
 for(const [x,z,a] of [[757,1475,2.72],[769,1483,2.6],[734,1445,.4],[755,1423,-1.1],[771,1452,-1.86],[743,1417,1.6]]){
 const [b]=marco(x,z,a)
 for(let j=0;j<8;j++)b(0x94948c,j*j*.044,.46+j*.88,0,.142-j*.009,1.04,.14-j*.009,cylinder,-.1*j)
 b(metal,2.89,6.37,0,1.15,.12,.37)
 b(0xffedb5,3.03,6.3,0,.79,.026,.29)
 }
 for(const [x,z] of [[644,1461],[637,1462],[656,1460],[668,1458],[623,1463],[616,1465],[743,1431],[743,1425],[764,1438],[770,1431],[782,1421],[794,1410]])palm(x,z,5+rng()*2)
 for(const [x,z] of [[658,1461],[644,1463],[733,1445],[771,1461],[669,1475],[762,1479],[753,1404]]){
 const [b]=marco(x,z,0)
 b(0x293342,0,.46,0,.46,.91,.46,cylinder)
 b(0x11161a,0,.94,0,.412,.12,.412,cylinder)
 b(0x354351,0,1.036,0,.492,.14,.492,sphere)
 }
 {
 const [b,r]=marco(661,1474,pi)
 b(0xf6bb14,0,.64,0,.53,1.28,.53,cylinder)
 b(0xf9c420,0,1.29,0,.64,.26,.64,sphere)
 b(metal,0,1.09,.26,.33,.06,.02)
 r('CORREOS',0,.77,.27,.39,.117,'#f9be13','#17224c')
 const [vidrio]=marco(742,1386,0)
 vidrio(0x24804d,0,.64,0,1.35,1.24,1.35,cylinder)
 vidrio(0x24804d,0,1.22,0,1.35,.96,1.35,sphere)
 }
 for(let j=0;j<6;j++){
 const [b]=marco(659.4+j%2*2.48,1449.5+Math.floor(j/2)*2.46,.14)
 b(metal,0,.78,0,.86,.06,.86)
 b(metal,0,.39,0,.08,.77,.08,cylinder)
 b(metal,0,.05,0,.52,.06,.52,cylinder)
 for(const i of [-1,1]){
 b(metal,i*.71,.46,0,.45,.07,.45)
 b(metal,i*.916,.68,0,.054,.46,.45)
 for(let k of [-.17,.17])for(let q of [-.17,.17])b(metal,i*.71+k,.235,q,.04,.47,.04)
 }
 if(j%2){b(plata,0,1.25,0,.05,2.5,.05,cylinder);b(0xeae3d6,0,2,0,.51,1.53,.5,cone)}
 }
 for(let i=0;i<7;i++){
 const x=i<4?647+i*1.25:753,z=i<4?1460:1396+(i-4)*1.27,a=i<4?1.29:.22
 const [b]=marco(x,z,a)
 for(let k of [-.61,.61])add(cylinder,0x151820,x+k*Math.cos(a),suelo(x,z)+.23,z-k*Math.sin(a),.455,.14,.455,a,pi/2)
 b(0x29333a,0,.45,0,1.56,.46,.57,sphere)
 b(0x161719,-.24,.69,0,.79,.17,.51,sphere)
 b(0x31343a,.5,.69,0,.19,.86,.41,box,.29)
 b(metal,.38,1.06,0,.06,.064,.74)
 b(0x22272b,-.62,.92,0,.49,.43,.65)
 b(0xc03322,-.878,.85,0,.028,.11,.41)
 }
 // Bahía de taxis
 for(const u of [-5,0]){
 const a=1.23,x=766.8+u*Math.cos(a),z=1458-u*Math.sin(a)
 const [b,,pos]=marco(x,z,a,32.063)
 vehicleBody((g,c,i,j,k,w,h,d,az=0,m=painted,rx=0,rz=0)=>{
 const [px,pz]=pos(i,k)
 add(g,c,px,32.063+j,pz,w,h,d,a+az,rx,rz,m)
 },0xf7f6ec)
 b(0xefb843,0,1.64,0,.42,.16,.68)
 for(const side of [-1,1])b(0xd52f23,.02,.71,.87*side,1.17,.37,.045)
 }
 for(const x of [765.17,766.8]){
 const [b,r]=marco(x,x<766?1462.715:1458,1.23,32.063)
 for(const i of [-1,1])r('TAXI',0,1.64,.35*i,.415,.153,'#f8bc3d','#23211e')
 }
 const taxi=label('pintura9',c=>{c.fillStyle='#ffcd5c';c.font='bold 124px Arial';c.fillText('TAXI',12,110,490)})
 add(leafPlane,0xffffff,768.4,32.078,1453.4,3.54,.93,1,1.23,-pi/2,0,taxi)
 const [hidr]=marco(654,1461,.2)
 hidr(0xb22d27,0,.46,0,.24,.89,.24,cylinder)
 hidr(0xdd4032,0,.76,0,.35,.42,.35,sphere)
 hidr(0xb53223,0,.5,0,.45,.17,.17)
 for(const [x,z,a] of [[640,1462,.13],[738,1406,1.54],[668,1478,3.27]]){
 const [b]=marco(x,z,a)
 for(const i of [-1,1])b(metal,i*.81,.38,0,.084,.79,.53)
 for(let j=0;j<5;j++)b(0x875338,0,.46,j*.107-.214,2,.084,.094)
 for(let j=0;j<3;j++)b(0x875338,0,.62+j*.13,-.25,2,.11,.08)
 }
 // Marquesina y surtidores de Notario Gómez Acebo
 {
 const [b,r]=marco(799,1411,.36)
 b(0xe1e0d9,0,4.47,0,13,.4,7)
 b(0x22262b,0,4.95,0,13.2,.72,7.15)
 for(let u of [-4,0,4]){
 for(const i of [-1,1])b(0xb6b8b8,u+i*.64,2.4,0,.24,4.37,.25,cylinder,-i*.33)
 b(0xdbdad5,u,.15,0,2.63,.32,1.78)
 b(0xe97821,u,1,0,1,.28,.59)
 b(0x374043,u,1.58,0,.94,.88,.57)
 b(0xcfdccb,u,1.7,.3,.71,.32,.034)
 }
 r('REPSOL',1.7,4.94,3.59,4.26,.68,'#20242a',white,'italic bold 83px Arial')
 for(const [v,col] of [[.18,0xf18119],[-.17,0xe83220]])b(col,-1.69,4.96+v,3.61,1.06,.69,.15,sphere)
 b(0xeeeeec,-1.69,4.96,3.7,1.34,.145,.045)
 }
 // Emblemas redondos
 const circular=label('rotonda9',t=>{
 t.fillStyle='white';t.beginPath();t.arc(256,256,255,0,2*pi);t.fill()
 t.fillStyle='#124689';t.beginPath();t.arc(256,256,236,0,2*pi);t.fill()
 t.translate(256,256)
 for(let i=0;i<3;i++){
 t.rotate(2*pi/3);t.beginPath();t.arc(0,0,142,-1.29,.17,false);t.lineWidth=37;t.strokeStyle='white';t.stroke()
 t.fillStyle='white';t.beginPath();t.moveTo(76,-132);t.lineTo(-20,-144);t.lineTo(66,-204);t.fill()
 }
 },true)
 for(const a of [-.14,1.94,3.63]){
 const [b]=marco(X,Z,a,Y)
 b(plata,0,.58,6.45,.055,1,.055,cylinder)
 b(0xffffff,0,1,6.5,.71,.71,1,leafPlane,0,0,circular)
 }
 for(const [id,x,z,tx,tz,p] of [
 ['exFuente',753.1,1464.35,748.6,1457,.013],['exBanco',750,1450,740,1439,.21],['exTaxi',761,1467,779,1460,.095],['exPizza',652,1466,651,1456,.155],['exTorre',751,1432,760,1420,.31],['exFlags',757,1468,777,1485,.12]]){
 $(id)?.addEventListener('click',()=>{enter(x,z,Math.atan2(x-tx,z-tz));pitch=p})
 }
 }
 const barrioHC=construirHuerta({part,stone,ivy,frond,green,oct})
 for(const {g,parent,mat,items} of batches.values()){
 const mesh=new T.InstancedMesh(g,mat,items.length)
 items.forEach(([c,x,y,z,w,h,d,a,rx,rz],i)=>{
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,a,rz,'YXZ');dummy.updateMatrix()
 mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(c).convertSRGBToLinear())
 })
 finish(mesh,parent)
 }
 dummy.rotation.set(0,0,0)
 const open=(u,v,angle,pitch7)=>{enter(...world7(u,v),angle);pitch=pitch7}
 $('templo7').onclick=()=>open(-5,-33,Math.PI-.335+.245,.447)
 $('rampa7').onclick=()=>open(-14,-67,Math.PI-.335,.27)
 $('jardin7').onclick=()=>open(-2,-46,Math.PI-.335,.28)
 $('lago7').onclick=()=>{enter(791,1684,-1.14);pitch=-.085}
 $('skate7').onclick=()=>{enter(685,1665,Math.PI);pitch=-.09}
 $('juegos7').onclick=()=>{enter(776,1720,-2.61);pitch=-.03}
 $('vista7').onclick=()=>{enter(713,1614,Math.PI-.335);pitch=-.12}
 return {root,planted,update(p){
 const minutes=Number($('clock').value.slice(0,2))*60+Number($('clock').value.slice(-2))
 hands.forEach((g,i)=>g.rotation.z=-Math.PI*2*minutes/(i%2?60:720))
 cam.updateMatrixWorld();frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 barrioHC(p,frustum)
 glorieta.visible=Math.hypot(p.x-735,p.z-1440,p.y-33)<610
 if(glorieta.visible){
 const t=performance.now()*.002
 if(agua.userData.clock)agua.userData.clock.value=t
 for(const [g,k,offset] of telas){
 const {position:l,uv}=g.attributes
 for(let j=0;j<l.count;j++){
 const u=uv.getX(j),v=uv.getY(j),a=u*8-t+offset
 l.setXYZ(j,k*1.52*u,k*(v-1-u*.21+.063*u*Math.sin(a)),k*u*.18*Math.cos(a+v*.65))
 }
 l.needsUpdate=true;g.computeVertexNormals()
 }
 }
 paseo.visible=Math.hypot(p.x-679,p.z-1545,p.y-33)<710
 root.visible=frustum.intersectsBox(bounds)&&Math.hypot(p.x-720,p.z-1650)<5200
 }}
})()




const manager=T.DefaultLoadingManager
let assetsReady=true,worldReady=false
manager.onStart=()=>{assetsReady=false}
manager.onProgress=(url,n,total)=>loadStep(69+25*n/total,'Preparando las texturas')
manager.onError=loadError
manager.onLoad=()=>{assetsReady=true;dirty=true}
go(0)
loadStep(63,'Construyendo los edificios')
requestAnimationFrame(async()=>{
 try{
 poniente=crearPoniente()
 buildings()
 terrenoBase=await baseTiles
 detail()
 guardarTerreno()
 loadStep(94,'Preparando la primera vista')
 inicioMotril.shaders(r,scene,cam)
 await Promise.all(inicioMotril.pending)
 inicioMotril.terminar()
 worldReady=true
 requestAnimationFrame(prepararVista)
 }catch(error){console.error(error);loadError()}
})
function prepararVista(now){startViewer(now).catch(error=>{console.error(error);loadError()})}
async function startViewer(now){
 // El navegador puede pintar antes de ejecutar los últimos scripts diferidos.
 if(!window.motrilGameFrame && document.readyState!=='complete'){
  requestAnimationFrame(prepararVista)
  return
 }
 if(loadFailed)return
 if(!assetsReady||!worldReady){requestAnimationFrame(prepararVista);return}
 loadStep(98,'Dibujando el mapa')

 // Preparar los programas y texturas de la calle bajo la pantalla inicial.
 const sample=new V(510,height(510,1270)+1.7,1270)
 streetDetail=true;rebuild(sample,true);architecture(sample);while(buildTrim)architecture(sample);forest(sample)
 r.shadowMap.needsUpdate=true
 const saved=cam.position.clone(),rotation=cam.quaternion.clone()
 cam.position.copy(sample);cam.lookAt(510,sample.y,1200)
 atmosphere(sample)
 // Incluir también los materiales no instanciados fuera de la zona piloto.
 const photoWarm=new T.Mesh(leafPlane,new T.MeshStandardMaterial({map:townPhoto,transparent:true,opacity:.01,depthWrite:false,roughness:.89}))
 photoWarm.position.copy(sample);photoWarm.position.z-=4;photoWarm.receiveShadow=true;scene.add(photoWarm)
 const previews=[metal,glass,wood].map((mat,i)=>{
 const m=new T.Mesh(box,soften(mat))
 m.position.copy(sample);m.position.z-=6+i;m.castShadow=m.receiveShadow=true
 scene.add(m);return m
 })
 inicioMotril.shaders(r,scene,cam)
 // Solapar las transferencias con los enlaces pendientes sin subir dos veces la misma textura.
 const uploads=new Set([...Object.values(pbr).map(t=>t.value),...Object.values(textures),
  litoral.costaOeste.value,litoral.costaEste.value,cubiertaVega.value])
 const wait=inicioMotril.waitGPU(r)
 for(const tex of uploads)r.initTexture(tex)
 await wait
 // Calentar geometrías, sombras y estados con los materiales reales sin rellenar toda la pantalla.
 r.setScissor(0,0,1,1);r.setScissorTest(true)
 try{r.render(scene,cam)}finally{r.setScissorTest(false)}
 for(const m of previews)scene.remove(m);scene.remove(photoWarm)
 cam.position.copy(saved);cam.quaternion.copy(rotation)
 streetDetail=false;dirty=changed=true
 const destinosCosta=['puerto','golf','poniente','varadero','santa-adela','azucenas','carchuna']
 const destinoCosta=destinosCosta.indexOf(location.hash.slice(1))
 if(destinoCosta>=0)go(destinoCosta===0?2:8+destinoCosta)
 if(location.hash==="#estadio")go(estadioIndex)
 if(location.hash==="#080")go(garvayoIndex)
 if(location.hash==="#glorieta")go(glorietaIndex)
 if(location.hash==="#mercado")go(mercadoIndex)
 if(location.hash==="#aurora")go(auroraIndex)
 if(location.hash==="#lagos")go(lagosIndex)
 if(location.hash==="#barranco-lagos")go(lagosIndex+2)
 if(location.hash==="#molinos")go(lagosIndex+1)
 if(location.hash==="#puchilla")go(15)
 if(location.hash==="#santa-ana")go(8)
 window.dispatchEvent(new Event("motril-ready"))
 frame(now)
 requestAnimationFrame(()=>{
 loadStep(100,'Mapa listo')
 requestAnimationFrame(()=>{
 const cover=$('boot')
 cover.style.opacity='0'
 setTimeout(()=>cover.remove(),340)
 })
 })
}
