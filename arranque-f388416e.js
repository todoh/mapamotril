// El arranque sólo usa datos precalculados cuando coinciden las versiones del ZIP.
const inicioMotril=(()=>{
 const scripts=Array.from(document.scripts,s=>s.getAttribute('src')||'')
 for(const link of document.querySelectorAll('link[data-inicio]'))scripts.push(link.getAttribute('href'))
 if(document.currentScript.dataset.relieve)scripts.push(document.currentScript.dataset.relieve)
 const versions=scripts.filter(s=>/-[0-9a-f]{8}\.(js|motril)$/.test(s))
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
  for(const key of ['poniente','calleInicial','terreno','costa-4800','costa4096','agro4096',...['asphalt_02','pavement_01','concrete_pavement_02','grey_plaster','grass_ground','old_stone_wall','clay_roof_tiles'].map(k=>'material/'+k)]){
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
 function terminar(final=true){
  for(const slot of libres)close(slot)
  libres.length=0;pending.length=0;if(final){prefetched.clear();capas.clear()}
 }
 const capas=new Map()
 function anticipar(key,deps,fn,args,length){
  if(!capas.has(key))capas.set(key,(async()=>{
   let bytes=await read(key,deps)
   if(!(bytes instanceof Uint8Array)||bytes.length!==length){
    bytes=fn(...args)
    save(key,deps,bytes)
   }
   return bytes
  })())
  return capas.get(key)
 }
 function mask(key,deps,fn,args,tex,length){
  pending.push(anticipar(key,deps,fn,args,length).then(bytes=>{
   tex.image.data=bytes;tex.needsUpdate=true
   capas.delete(key)
  }))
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
 // Un trabajador dedicado recibe el archivo mientras el hilo de la escena está ocupado.
 async function abrirSuelo(url,decode){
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

  const response=await fetch(url,{priority:'low'})
  if(!response.ok)throw Error('HTTP '+response.status)
  const buf=await response.arrayBuffer(),view=new DataView(buf)
  if(view.getUint32(0)!==0x4d4f5433)throw Error('Formato de suelo incorrecto')
  const zonas={}
  let pos=4
  for(let i=0;i<30;i++){
   const id=String.fromCharCode(...new Uint8Array(buf,pos,3))
   const len=view.getUint32(pos+3,true)
   pos+=7
   const raw=decode(new Uint8Array(buf,pos,len))
   const pixels=new Uint32Array(1048576)
   for(let j=0;j<raw.length;j++){
    const par=raw[j],k=(j<<1)^(1023<<10)
    pixels[k]=coloresSuelo[par&15];pixels[k+1]=coloresSuelo[par>>4]
   }
   zonas[id]=new Uint8Array(pixels.buffer)
   pos+=len
  }
  if(pos!==buf.byteLength||Object.keys(zonas).length!==30)throw Error('Archivo incompleto')
  return zonas
 }
 function cargarSuelo(path){
  if(!path)return
  const url=new URL(path,location.href).href
  inicioMotril.suelo=new Promise(resolve=>{
   let worker,blob,timer,closed=false
   function finish(data){
    if(closed)return
    closed=true;clearTimeout(timer);worker?.terminate()
    if(blob)URL.revokeObjectURL(blob)
    resolve(data||abrirSuelo(url,sueloV3))
   }
   try{
    const code='const decode='+sueloV3.toString()+';const load='+abrirSuelo.toString()+';onmessage=async e=>{try{const z=await load(e.data,decode);postMessage(z,Object.values(z).map(b=>b.buffer))}catch{postMessage(null)}}'
    blob=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
    worker=new Worker(blob)
    worker.onmessage=e=>finish(e.data)
    worker.onerror=e=>{e.preventDefault();finish()}
    timer=setTimeout(finish,60000)
    worker.postMessage(url)
   }catch{finish()}
  }).catch(e=>{console.error(e);return null})
 }
 return {anticipar,preparar,terminar,pending,run,read,save,mask,shaders,waitGPU,stats,cargarSuelo}
})()

// Sólo el paquete web utiliza las capas binarias. La versión de disco mantiene scripts autónomos.
async function activarV3({relieve,suelo},decode){
 try{
  const dom=new Promise(ok=>document.addEventListener('DOMContentLoaded',ok,{once:true}))
  const cached=inicioMotril.read('cotas',/^mdt-/)
  const response=await fetch(relieve,{priority:'high'})
  if(!response.ok)throw Error('HTTP '+response.status)
  const buf=await response.arrayBuffer(),view=new DataView(buf)
  if(view.getUint32(0)!==0x4d445433)throw Error('Cabecera del relieve')
  inicioMotril.cargarSuelo(suelo)
  let alturas=await cached
  if(!(alturas instanceof Int16Array)||alturas.length!==19200000){
  inicioMotril.preparar(decode)
  let pos=4
  alturas=new Int16Array(19200000)
  const jobs=[]
  for(let k=0;k<3;k++){
   const n=view.getUint32(pos,true);pos+=4
   const block=new Uint8Array(buf,pos,n).slice();pos+=n
   jobs.push(inicioMotril.run(decode,[block]).then(h=>alturas.set(h||decode(block),k*6400000)))
  }
  if(pos!==buf.byteLength)throw Error('Bloques del relieve')
  await Promise.all(jobs)
  inicioMotril.save("cotas",/^mdt-/,alturas)
  }
  await dom
  inicioMotril.alturas=alturas
  inicioMotril.terminar(false)
  loadStep(60,'Preparando Motril')
  for(const link of document.querySelectorAll('link[data-inicio]')){
   const script=document.createElement('script')
   script.async=false;script.src=link.href
   document.body.appendChild(script)
  }
 }catch(e){console.error(e);loadError()}
}

function sueloV3(input,encode=false,relieve=false){
 const counts=new Uint16Array(4096*17).fill(1)
 for(let i=16;i<counts.length;i+=17)counts[i]=16
 const output=new Uint8Array(encode?(relieve?12000000:1400000):(relieve?6400000:524288))
 let lo=0,hi=0xffffffff,code=0,p=0
 if(!encode)for(let i=0;i<4;i++)code=code*256+input[p++]
 const row=new Uint8Array(relieve?4800:1024)
 let left=0,diag=0
 for(let i=0;i<(relieve?6400000:1048576);i++){
  const x=relieve?i%4800:i&1023,up=row[x],base=((left<<8)|(up<<4)|diag)*17
  const total=counts[base+16],width=hi-lo+1
  let sum=0,sym=0
  if(encode){
   sym=relieve?input[i]:(input[i>>1]>>((i&1)*4))&15
   for(let j=0;j<sym;j++)sum+=counts[base+j]
  }else{
   const target=Math.floor(((code-lo+1)*total-1)/width)
   while(sym<15&&sum+counts[base+sym]<=target)sum+=counts[base+sym++]
   if(relieve)output[i]=sym
   else output[i>>1]|=sym<<((i&1)*4)
  }
  hi=lo+Math.floor(width*(sum+counts[base+sym])/total)-1
  lo+=Math.floor(width*sum/total)
  for(;;){
   if((lo>>>24)!==(hi>>>24)){
    if(hi-lo>=65536)break
    const split=(hi>>>24)*16777216
    if(split-lo>hi-split)hi=split-1
    else lo=split
   }
   if(encode)output[p++]=lo>>>24
   else code=((code<<8)|input[p++])>>>0
   lo=(lo<<8)>>>0;hi=((hi<<8)|255)>>>0
  }
  counts[base+sym]+=8
  if((counts[base+16]+=8)>8192){
   let n=0
   for(let j=0;j<16;j++)n+=(counts[base+j]=(counts[base+j]+1)>>1)
   counts[base+16]=n
  }
  diag=up;left=row[x]=sym
 }
 if(!encode){if(p!==input.length)throw Error('Bloque de suelo incompleto');return output}
 for(let i=3;i>=0;i--)output[p++]=lo>>>(i*8)
 return output.slice(0,p)
}
function leerRelieveV3(bytes){
function sueloV3(input,encode=false,relieve=false){
 const counts=new Uint16Array(4096*17).fill(1)
 for(let i=16;i<counts.length;i+=17)counts[i]=16
 const output=new Uint8Array(encode?(relieve?12000000:1400000):(relieve?6400000:524288))
 let lo=0,hi=0xffffffff,code=0,p=0
 if(!encode)for(let i=0;i<4;i++)code=code*256+input[p++]
 const row=new Uint8Array(relieve?4800:1024)
 let left=0,diag=0
 for(let i=0;i<(relieve?6400000:1048576);i++){
  const x=relieve?i%4800:i&1023,up=row[x],base=((left<<8)|(up<<4)|diag)*17
  const total=counts[base+16],width=hi-lo+1
  let sum=0,sym=0
  if(encode){
   sym=relieve?input[i]:(input[i>>1]>>((i&1)*4))&15
   for(let j=0;j<sym;j++)sum+=counts[base+j]
  }else{
   const target=Math.floor(((code-lo+1)*total-1)/width)
   while(sym<15&&sum+counts[base+sym]<=target)sum+=counts[base+sym++]
   if(relieve)output[i]=sym
   else output[i>>1]|=sym<<((i&1)*4)
  }
  hi=lo+Math.floor(width*(sum+counts[base+sym])/total)-1
  lo+=Math.floor(width*sum/total)
  for(;;){
   if((lo>>>24)!==(hi>>>24)){
    if(hi-lo>=65536)break
    const split=(hi>>>24)*16777216
    if(split-lo>hi-split)hi=split-1
    else lo=split
   }
   if(encode)output[p++]=lo>>>24
   else code=((code<<8)|input[p++])>>>0
   lo=(lo<<8)>>>0;hi=((hi<<8)|255)>>>0
  }
  counts[base+sym]+=8
  if((counts[base+16]+=8)>8192){
   let n=0
   for(let j=0;j<16;j++)n+=(counts[base+j]=(counts[base+j]+1)>>1)
   counts[base+16]=n
  }
  diag=up;left=row[x]=sym
 }
 if(!encode){if(p!==input.length)throw Error('Bloque de suelo incompleto');return output}
 for(let i=3;i>=0;i--)output[p++]=lo>>>(i*8)
 return output.slice(0,p)
}

 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const n=view.getUint32(0,true)
 const symbols=sueloV3(bytes.subarray(4,n+4),false,true)
 let prev=0,p=n+4
 const h=new Int16Array(symbols.length)
 for(let i=0;i<symbols.length;i++){
  const d=symbols[i]
  if(d===15){prev=view.getInt16(p,true);p+=2}
  else prev+=d-7
  h[i]=prev
 }
 if(p!==bytes.length)throw Error('Relieve incompleto')
 return h
}
activarV3(document.currentScript.dataset,leerRelieveV3)