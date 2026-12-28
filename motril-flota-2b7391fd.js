// Las geometrías se comparten. Cada vehículo conserva sus propios pivotes.
window.flotaMotril=(()=>{
 const T=THREE, catalog=window.motrilModelos, slots=new Map(),moving=new Map();
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.63,metalness:.12,side:T.DoubleSide});
 const brake=new T.MeshBasicMaterial({color:0xff2717}),lens=new T.BoxGeometry(.31,.075,.038);
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 function geometry([pivot,data,index]){
  const buf=bytes(data),dv=new DataView(buf.buffer),count=buf.length/12;
  const pos=new Float32Array(count*3),norm=new Float32Array(count*3),rgb=new Float32Array(count*3);
  for(let i=0;i<count;i++)for(let j=0;j<3;j++){
   pos[i*3+j]=dv.getInt16(i*12+j*2,true)/3500;
   norm[i*3+j]=(buf[i*12+6+j]-127)/127;
   rgb[i*3+j]=(buf[i*12+9+j]/255)**2;
  }
  const geo=new T.BufferGeometry();
  for(const [key,a] of [['position',pos],['normal',norm],['color',rgb]])geo.setAttribute(key,new T.BufferAttribute(a,3));
  const Index=count>65535?Uint32Array:Uint16Array;
  geo.setIndex(new T.BufferAttribute(new Index(bytes(index).buffer),1));
  geo.computeBoundingSphere();return {geo,pivot};
 }
 for(const [i,m] of catalog.entries()){
  const z=m.meshes.slice(1).map(a=>a[0][2]);
  Object.assign(m,{index:i,halfLength:m.L/2,halfWidth:m.W/2,wheelbase:Math.max(...z)-Math.min(...z),
   maxSpeed:m.type==='bike'?14:m.type==='moto'?m.sport?38:24:m.long?19:m.sport?45:28,reverse:m.type==='car'?6:0});
 }
 function specs(m){
  const {type,label,halfLength,halfWidth,wheelbase,maxSpeed,reverse}=m;
  return {type,label,halfLength,halfWidth,wheelbase,maxSpeed,reverse,asset:m};
 }
 function create(m){
  if(!m.parts){m.parts=m.meshes.map(geometry);delete m.meshes}
  const root=new T.Group(),body=new T.Group(),marker=new T.Group(),wheels=[],lights=new T.Group();
  root.add(body,marker);body.add(lights);lights.visible=false;
  for(const [i,{geo,pivot}] of m.parts.entries()){
   const spin=new T.Mesh(geo,paint);spin.castShadow=spin.receiveShadow=true;
   if(!i){body.add(spin);continue}
   const steerPivot=new T.Group();steerPivot.position.fromArray(pivot);body.add(steerPivot);steerPivot.add(spin);
   wheels.push({spin,steerPivot,front:pivot[2]<-m.L*.12,radius:Math.max(.14,pivot[1])});
  }
  if(m.type==='car')for(const side of [-1,1]){
   const light=new T.Mesh(lens,brake);light.position.set(side*m.W*.31,Math.min(.85,m.H*.5),m.L*.5+.015);lights.add(light);
  }
  const frontFork=new T.Group(),tailPivot=new T.Group(),crank=new T.Group();
  if(m.type!=='car')body.add(frontFork,tailPivot,crank);
  return {...specs(m),root,body,marker,wheels,lights,lamps:[],resources:[],wheelRadius:wheels[0].radius,
    ...(m.type==='car'?{}:{frontFork,tailPivot,crank,bmxHead:new T.Vector3(0,.84,-.43),motoHead:new T.Vector3(0,.98,-.49)})};
 }
 function animate(v,distance,turn,stop){
  for(const w of v.wheels){
   w.spin.rotation.x=(w.spin.rotation.x-distance/w.radius)%(2*Math.PI);
   if(w.front)w.steerPivot.rotation.y=turn;
  }
  v.lights.visible=stop;
 }
 const compact=catalog.filter(m=>m.type==='car'&&!m.long&&m.L<=4.6&&!/tractor|race|police/.test(m.name));
 const regular=compact.filter(m=>!m.sport&&m.W<=1.91);
 function choose(seed){return seed%8===0?compact[(seed>>>3)%compact.length]:regular[seed%regular.length]}
 function register(x,z,a,taxi=false){
  const key=x.toFixed(2)+'/'+z.toFixed(2);
  if(slots.has(key))return;
  const bikes=catalog.filter(m=>m.type==='moto');
  const m=taxi==='moto'?bikes[slots.size%bikes.length]:taxi?catalog.find(m=>m.name==='taxi'):choose(Math.abs(Math.round(x*2137+z*479)));
  slots.set(key,{x,z,heading:a-Math.PI/2,asset:m,id:30000+slots.size});
 }
 function draw(a,dt,group){
  let v=moving.get(a);
  if(!v){v=create(a.asset);group.add(v.root);moving.set(a,v)}
  v.root.position.set(a.x,height(a.x,a.z)+.045,a.z);
  const sx=Math.sin(a.angle),sz=Math.cos(a.angle),slope=Math.atan((height(a.x+sx,a.z+sz)-height(a.x-sx,a.z-sz))/2);
  const t=1-Math.exp(-dt*7);
  v.root.rotation.set(0,a.heading,0);
  v.body.rotation.x+=(slope+T.MathUtils.clamp((a.accel||0)*.007,-.065,.04)-v.body.rotation.x)*t;
  v.body.rotation.z+=(T.MathUtils.clamp((a.turnRate||0)*a.pace*.012,-.09,.09)-v.body.rotation.z)*t;
  animate(v,a.pace*dt,T.MathUtils.clamp(a.turnRate*.34||0,-.55,.55),a.accel<-.8||a.pace<.25);
 }
 function release(a){const v=moving.get(a);if(v){v.root.parent.remove(v.root);moving.delete(a)}return v}
 function sync(agents){for(const a of moving.keys())if(!agents.includes(a))release(a)}
 return {catalog,slots,specs,create,animate,choose,register,draw,release,sync};
})();
