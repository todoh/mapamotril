// El arranque sólo usa datos precalculados cuando coinciden las versiones del ZIP.
const inicioMotril=(()=>{
 const scripts=Array.from(document.scripts,s=>s.getAttribute('src')||'')
 const versions=scripts.filter(s=>/-[0-9a-f]{8}\.js$/.test(s))
 const pending=[],queue=[]
 let active=0,db
 const limit=Math.max(1,Math.min(3,(navigator.hardwareConcurrency||3)-1))
 const stats={workers:0,hits:[],parallel:false}
 const ready=new Promise(resolve=>{
  if(!versions.length||location.protocol==='file:')return resolve()
  try{
   const req=indexedDB.open('motril-inicio',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('mapas')
   req.onsuccess=()=>{db=req.result;db.onversionchange=()=>db.close();resolve()}
   req.onerror=req.onblocked=()=>resolve()
   setTimeout(resolve,20000)
  }catch{resolve()}
 })
 function record(key,data){
  if(!db)return Promise.resolve()
  return new Promise(resolve=>{
   try{
    const store=db.transaction('mapas',data?'readwrite':'readonly').objectStore('mapas')
    const req=data?store.put(data,key):store.get(key)
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>resolve()
    setTimeout(resolve,20000)
   }catch{resolve()}
  })
 }
 function version(deps){return versions.filter(s=>deps.test(s)||s.startsWith('arranque-')).join('|')}
 // Pedir los registros al abrir la conexión, mientras llegan los scripts grandes.
 const prefetched=new Map()
 ready.then(()=>{
  if(!db)return
  for(const key of ['calleInicial','terreno','costa-4800','costa4096','agro4096',...['asphalt_02','pavement_01','concrete_pavement_02','grey_plaster','grass_ground','old_stone_wall','clay_roof_tiles'].map(k=>'material/'+k)]){
   prefetched.set(key,record(key))
  }
 })
 async function read(key,deps){
  await ready
  const stored=await (prefetched.get(key)||record(key))
  prefetched.delete(key)
  if(stored&&stored.version===version(deps)){stats.hits.push(key);return stored.data}
 }
 async function save(key,deps,data){await ready;return record(key,{version:version(deps),data})}
 // Un grupo pequeño, exclusivo del arranque. Nunca queda trabajo en segundo plano durante la partida.
 const libres=[]
 let tareas=[]
 function preparar(...funciones){
  tareas=funciones
  if(typeof Worker==='undefined')return
  const code='const tasks=['+funciones.map(f=>f.toString()).join(',')+'];onmessage=e=>{const out=tasks[e.data.id](...e.data.args);postMessage(out,[out.buffer])}'
  for(let i=0;i<limit;i++){
   let url
   try{
    url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
    const worker=new Worker(url)
    const slot={worker,url}
    worker.onmessage=e=>complete(slot,e.data)
    worker.onerror=e=>{e.preventDefault();complete(slot)}
    worker.onmessageerror=()=>complete(slot)
    libres.push(slot)
   }catch{if(url)URL.revokeObjectURL(url);break}
  }
 }
 function close(slot){
  slot.worker.terminate()
  URL.revokeObjectURL(slot.url)
 }
 function complete(slot,value){
  if(slot.closed)return
  clearTimeout(slot.timer)
  const resolve=slot.resolve
  if(resolve){slot.resolve=null;active--}
  if(value){stats.workers++;libres.push(slot)}
  else{
   slot.closed=true
   const index=libres.indexOf(slot)
   if(index>=0)libres.splice(index,1)
   close(slot)
  }
  resolve?.(value);pump()
 }
 function pump(){
  while(queue.length&&libres.length){
   const slot=libres.pop(),job=queue.shift()
   slot.resolve=job.resolve;active++
   slot.timer=setTimeout(()=>complete(slot),12000)
   try{slot.worker.postMessage({id:job.id,args:job.args})}catch{complete(slot)}
  }
  if(!active&&!libres.length)while(queue.length)queue.shift().resolve()
 }
 function run(fn,args){
  return new Promise(resolve=>{queue.push({id:tareas.indexOf(fn),args,resolve});pump()})
 }
 function terminar(){
  for(const slot of libres)close(slot)
  libres.length=0;pending.length=0;prefetched.clear()
 }
 function mask(key,deps,fn,args,tex,length){
  pending.push((async()=>{
   let bytes=await read(key,deps)
   if(!(bytes instanceof Uint8Array)||bytes.length!==length){
    bytes=fn(...args)
    save(key,deps,bytes)
   }
   tex.image.data=bytes;tex.needsUpdate=true
  })())
  return tex
 }
 function shaders(renderer,scene,camera){
  const gl=renderer.getContext(),ext=gl.getExtension('KHR_parallel_shader_compile')
  if(!ext||renderer.compile.length<3)return
  stats.parallel=true
  // Sólo enlazar. Consultar uniformes o registros ahora serializaría el trabajo.
  scene.updateMatrixWorld();camera.updateMatrixWorld()
  const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const visible=new Set(),seen=new Set()
  scene.traverseVisible(o=>{
   if(!o.material||!o.layers.test(camera.layers)||!o.geometry)return
   if(o.frustumCulled&&!frustum.intersectsObject(o))return
   const key=[o.material.id,o.isInstancedMesh,!!o.instanceColor,!!o.geometry.attributes.color,o.isSkinnedMesh].join('/')
   if(!Array.isArray(o.material)&&seen.has(key))return
   seen.add(key);visible.add(o)
  })
  const check=renderer.debug.checkShaderErrors
  renderer.debug.checkShaderErrors=false
  try{renderer.compile(scene,camera,o=>visible.has(o))}finally{renderer.debug.checkShaderErrors=check}
  gl.flush()
 }
 async function waitGPU(renderer){
  if(!stats.parallel)return
  const gl=renderer.getContext(),ext=gl.getExtension('KHR_parallel_shader_compile')
  const programs=renderer.info.programs.map(p=>p.program),start=performance.now()
  while(ext&&performance.now()-start<10000&&!gl.isContextLost()){
   if(programs.every(p=>gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR)))break
   await new Promise(resolve=>setTimeout(resolve,12))
  }
  for(const p of programs)if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(gl.getProgramInfoLog(p))
 }
 // En el ZIP se inicia el suelo al llegar el relieve. El HTML autónomo lo incorpora directamente.
 function cargarSuelo(url){
  if(!url)return
  inicioMotril.suelo=new Promise(resolve=>{
   const script=document.createElement('script')
   script.onload=()=>resolve(true)
   script.onerror=()=>resolve(false)
   script.src=url
   document.head.appendChild(script)
  })
 }
 return {preparar,terminar,pending,run,read,save,mask,shaders,waitGPU,stats,cargarSuelo}
})()
