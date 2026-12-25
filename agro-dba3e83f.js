// Cobertura panorámica sobre la propia malla del relieve, sin corte de distancia.
// El filtrado de mipmaps conserva la fracción cubierta de cada píxel.
function panoramaAgro(T,renderer){
 const canvas=document.createElement('canvas')
 const size=Math.min(4096,renderer.capabilities.maxTextureSize)
 canvas.width=canvas.height=size
 const ctx=canvas.getContext('2d')
 ctx.setTransform(size/24000,0,0,size/20000,size/2,size/2)
 ctx.fillStyle='#fff'
 for(const [,x,z,,,a,rings] of huellasAgro){
  ctx.save();ctx.translate(x,z);ctx.rotate(a*Math.PI/180)
  ctx.beginPath()
  for(const ring of rings){
   ctx.moveTo(...ring[0])
   for(let i=1;i<ring.length;i++)ctx.lineTo(...ring[i])
   ctx.closePath()
  }
  ctx.fill('evenodd');ctx.restore()
 }
 // Un canal en lugar de RGBA para el mapa completo.
 const bytes=ctx.getImageData(0,0,size,size).data,mask=new Uint8Array(size*size)
 for(let i=0;i<mask.length;i++)mask[i]=bytes[4*i+3]
 canvas.width=canvas.height=1
 const map=new T.DataTexture(mask,size,size,renderer.capabilities.isWebGL2?T.RedFormat:T.LuminanceFormat)
 map.generateMipmaps=true;map.flipY=false
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
 map.needsUpdate=true
 return {value:map}
}
// Anillos en metros locales. El mismo contorno delimita fachadas, cubiertas y colisiones.
function crearAgro(T,scene,height){
 const root=new T.Group(),grid=new Map(),active=new Map()
 root.name='Vega · cubiertas agrícolas'
 scene.add(root)
 const material=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.7,vertexColors:true})
 // Pliegues finos del plástico y malla de ventilación, atenuados a distancia.
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 finca;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfinca=position;')
  shader.fragmentShader='varying vec3 finca;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float prox=1.-smoothstep(24.,105.,length(vViewPosition));
   float onda=sin(9.3*(finca.x+finca.z)+.6*sin(finca.y*2.+finca.x*.7));
   float fino=sin(finca.y*112.)*sin((finca.x+finca.z)*95.);
   diffuseColor.rgb*=1.+prox*(.033*onda+.02*sin(onda*4.+finca.y*3.));
   if(diffuseColor.g>diffuseColor.r*1.25)diffuseColor.rgb*=1.+.2*prox*fino;
  `)
 }
 const palette=[0xdde1d6,0xe3e5e3,0xd3dadb,0xd7d8c8,0xe5e2d5].map(v=>new T.Color(v))
 const farms=huellasAgro.map(([id,x,z,w,d,a,rings])=>{
  const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
  let radius=0
  const edges=[]
  for(const ring of rings){
   let [u,v]=ring[ring.length-1]
   for(const [U,V] of ring){
    radius=Math.max(radius,Math.hypot(U,V))
    edges.push({u,v,U,V,len:Math.hypot(U-u,V-v)})
    u=U;v=V
   }
  }
  function inside(u,v){
   let yes=false
   for(const e of edges){
    if((e.v>v)!==(e.V>v)&&u<at(e,v))yes=!yes
   }
   return yes
  }
  function hit(X,Z){return inside((X-x)*c+(Z-z)*s,(Z-z)*c-(X-x)*s)}
  const f={id,x,z,w,d,c,s,edges,inside,hit,radius}
  for(let i=Math.floor((x-radius)/80);i<=Math.floor((x+radius)/80);i++)
   for(let j=Math.floor((z-radius)/80);j<=Math.floor((z+radius)/80);j++){
    const k=i*1000+j
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push(f)
   }
  f.elevation=height(x,z)
  return f
 })
 function choca(x,z){
  return grid.get(Math.floor(x/80)*1000+Math.floor(z/80))?.some(f=>f.hit(x,z))||false
 }
 function at(e,v){return e.u+(e.U-e.u)*(v-e.v)/(e.V-e.v)}
 function build(f,lod){
  const {id,x,z,c,s,edges}=f
  const positions=[],colors=[],near=lod===2,far=lod===0
  const white=palette[id%palette.length],wall=new T.Color(0xb8c3b6),frame=new T.Color(0x67746b),vent=new T.Color(0x728a76)
  const H=3.12+(id%6)*.125,arch=id%5===0,flat=id%7===0
  function quad(a,b,c,d,col,shade=1){
   positions.push(...a,...b,...c,...a,...c,...d)
   for(let i=0;i<6;i++)colors.push(col.r*shade,col.g*shade,col.b*shade)
  }
  const base=f.elevation
  // Las líneas de cumbrera cortan los bordes inclinados en el punto exacto.
  const parts=near&&arch&&!flat?3:1,step=far?12:4/parts
  const cuts=new Set()
  let bottom=Infinity,top=-Infinity,gate,score=-Infinity
  for(const e of edges){
   cuts.add(e.v);bottom=Math.min(bottom,e.v);top=Math.max(top,e.v)
   const priority=Math.min(e.len,16)+.45*(e.v+e.V)-.27*Math.abs(e.u+e.U)
   if(e.len>=4.2&&priority>score){gate=e;score=priority}
  }
  for(let i=Math.ceil(bottom/step);i*step<top;i++)cuts.add(i*step)
  const levels=Array.from(cuts).sort((a,b)=>a-b)
  const profile=v=>far?.43:(flat?.12:arch?1.38:1.06)*Math.abs(1-Math.abs(((v%8)+8)%8-4)/4)
  const rise=v=>arch&&!flat&&!far?1.38*Math.abs(Math.sin(v*Math.PI/8)):profile(v)
  function pt(u,v,h){return [u,height(x+c*u-s*v,z+s*u+c*v)-base+h,v]}
  function roof(u,v){return pt(u,v,H+rise(v))}
  // Nodos compartidos por bandas adyacentes, también en las concavidades.
  const seams=[]
  const spacing=far?24:near?5:10
  const lines=levels.map(v=>{
   const xs=[]
   for(const e of edges){
    if(e.v===v)xs.push(e.u)
    if(v>Math.min(e.v,e.V)&&v<Math.max(e.v,e.V))xs.push(at(e,v))
   }
   const lo=Math.min(...xs),hi=Math.max(...xs)
   for(let i=Math.ceil(lo/spacing);i*spacing<hi;i++)xs.push(i*spacing)
   return xs.sort((a,b)=>a-b)
  })
  function segment(index,u,U){
   const v=levels[index],out=[roof(u,v)]
   for(const x of lines[index])if(x>out[out.length-1][0]+1e-6&&x<U-1e-6)out.push(roof(x,v))
   if(U-u>1e-6)out.push(roof(U,v))
   return out
  }
  function triangle(a,b,c,shade){
   positions.push(...a,...b,...c)
   for(let i=0;i<3;i++)colors.push(white.r*shade,white.g*shade,white.b*shade)
  }
  for(let k=1;k<levels.length;k++){
   const a=levels[k-1],b=levels[k],mid=(a+b)*.5
   if(b-a<1e-8)continue
   const hits=edges.filter(e=>(e.v>mid)!==(e.V>mid)).sort((l,r)=>at(l,mid)-at(r,mid))
   for(let j=0;j<hits.length;j+=2){
    const l=hits[j],r=hits[j+1]
    const A=segment(k-1,at(l,a),at(r,a)),B=segment(k,at(l,b),at(r,b))
    const shade=1-.022*Math.abs((id+Math.floor(mid/4))%4)
    let i=0,t=0
    while(i+1<A.length||t+1<B.length){
     if(t+1===B.length||i+1<A.length&&A[i+1][0]-B[t][0]<B[t+1][0]-A[i][0]){
      triangle(A[i],B[t],A[i+1],shade);i++
     }else{triangle(A[i],B[t],B[t+1],shade);t++}
    }
    if(near&&Math.abs(a%4)<.001){
     const lifted=(p,d)=>[p[0],p[1]+.018,p[2]+d]
     for(let q=1;q<A.length;q++)seams.push([lifted(A[q-1],0),lifted(A[q-1],.046),lifted(A[q],.046),lifted(A[q],0),frame])
    }
   }
  }
  const roofEnd=positions.length
  for(const seam of seams)quad(...seam)
  for(const e of edges){
   const {u,v,U,V,len}=e
   if(len<.001)continue
   const nx=(V-v)/len,nz=(u-U)/len
   const side=f.inside((u+U)/2+nx*.03,(v+V)/2+nz*.03)?-1:1
   const n=Math.max(1,Math.ceil(len/(near?3.8:far?20:8)))
   const knots=[0,1]
   if(V!==v)for(const y of levels){
    const t=(y-v)/(V-v)
    if(t>0&&t<1)knots.push(t)
   }
   if(V===v)for(const X of lines[levels.indexOf(v)]){
    const t=(X-u)/(U-u)
    if(t>0&&t<1)knots.push(t)
   }
   knots.sort((a,b)=>a-b)
   const joins=knots.map(t=>roof(u+t*(U-u),v+t*(V-v)))
   function point(t,h,offset=0){
    const X=u+t*(U-u),Z=v+t*(V-v)
    const p=pt(X,Z,h===null?H+rise(Z):h)
    if(h===null){
     let i=1
     while(i+1<knots.length&&knots[i]<t)i++
     const f=(t-knots[i-1])/(knots[i]-knots[i-1]||1)
     p[1]=joins[i-1][1]*(1-f)+joins[i][1]*f
    }
    p[0]+=side*nx*offset;p[2]+=side*nz*offset
    return p
   }
   function strip(a,b,h,g,col,offset){
    quad(point(a,h,offset),point(b,h,offset),point(b,g,offset),point(a,g,offset),col)
   }
   for(let i=1;i<knots.length;i++){
    const a=knots[i-1],b=knots[i]
    if(b-a<1e-8)continue
    strip(a,b,-.85,null,wall,0)
    if(!near)continue
    strip(a,b,1.58,2.52,vent,.018)
    for(const h of [.26,1.58,2.52,3.01])strip(a,b,h,h+.044,frame,.032)
   }
   if(!near)continue
   for(let j=0;j<n;j++)strip(j/n,Math.min(1,j/n+.069/len),-.4,null,frame,.043)
   if(e===gate){
    const a=.5-1.78/len,b=1-a
    strip(a,b,-.18,2.94,new T.Color(0x899f94),.082)
    for(const t of [a,.5,b])strip(t,t+.078/len,-.22,2.98,frame,.106)
    for(const h of [.1,1.45,2.85])strip(a,b,h,h+.09,frame,.111)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  mesh.name='Invernadero '+id;mesh.position.set(x,base,z);mesh.rotation.y=-Math.atan2(s,c)
  mesh.receiveShadow=!far;mesh.castShadow=near
  mesh.userData.lod=lod;mesh.userData.roofEnd=roofEnd
  return mesh
 }
 const last=new T.Vector3(Infinity,0,0)
 let loading=false
 function update(p){
  if(!loading&&last.distanceToSquared(p)<16)return false
  last.copy(p)
  const todo=[]
  for(const f of farms){
   const dist=Math.hypot(f.x-p.x,f.z-p.z,f.elevation-p.y)-f.radius
   const mesh=active.get(f),level=dist<100?2:dist<410?1:dist<1500?0:-1
   if(level<0){
    if(mesh){root.remove(mesh);mesh.geometry.dispose();active.delete(f)}
   }else if(mesh?.userData.lod!==level)todo.push({f,mesh,level,dist})
  }
  todo.sort((a,b)=>a.dist-b.dist)
  for(const {f,mesh,level} of todo.slice(0,6)){
   if(mesh){root.remove(mesh);mesh.geometry.dispose()}
   const m=build(f,level);root.add(m);active.set(f,m)
  }
  loading=todo.length>6
  return loading
 }
 return {farms,update,choca,root}
}
