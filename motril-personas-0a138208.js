// Personajes de Motril. Geometría y animación originales, sin clips ni texturas externas.
window.personasMotril=(()=>{
 const T=THREE,pi=Math.PI,clamp=T.MathUtils.clamp;
 const round=new T.SphereGeometry(.5,10,7),box=new T.BoxGeometry(),tube=new T.CylinderGeometry(.50,.45,1,10);
 // Perfiles elípticos con secciones distintas en hombros, cintura y mandíbula.
 function form(rows){
   const positions=[],uv=[],faces=[],n=12;
   for(let j=0;j<rows.length;j++){
     const [y,w,d,z=0]=rows[j];
     for(let i=0;i<=n;i++){
       const t=2*pi*i/n,k=j*(n+1)+i;
       positions.push(w*Math.sin(t)/2,y,z-d*Math.cos(t)/2);uv.push(i/n,y+.5);
       if(i<n&&j)faces.push(k-n-1,k,k+1,k-n-1,k+1,k-n);
     }
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(faces);g.computeVertexNormals();return g;
 }
 const trunk=form([[-.5,0,0],[-.49,.97,.94],[-.23,.9,.86],[.17,1,1],[.37,1,.92],[.5,.42,.56],[.5,0,0]]);
 const head=form([[-.5,.36,.48,-.1],[-.36,.79,.84,-.05],[-.06,1,.98],[.25,.98,.98],[.46,.65,.68],[.5,0,0]]);
 const shoe=form([[-.5,0,0],[-.48,1,1],[-.09,1,.99],[.3,.91,.7,.13],[.5,.73,.53,.18],[.5,0,0,.18]]);
 const mats=new Map(),paint=new T.MeshStandardMaterial({roughness:.84});
 const palette=[0x287a77,0xeaab45,0xba4b42,0x346490,0x38334a,0xf2e5cc,0x78894f,0x955578,0xd66a40,0x437999,0x254344,0x98bdb5];
 const skins=[0xb97954,0xe0aa80,0x975838,0xf0bc92,0x754530,0xca885d];
 function make(id,player=false){
   let seed=(id+57)*967;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const pick=list=>list[Math.floor(rand()*list.length)];
   const sporty=!player&&id%7===1,cap=!player&&id%5===3,longHair=!player&&id%3===0;
   const skin=player?0xc68a61:pick(skins),hair=player?0x362620:pick([0x33231e,0x4e3124,0x27212a,0xa67844,0x623826,0x918681]);
   const shirt=player?0x315e80:pick(palette),pants=player?0x233349:pick([0x283952,0x353544,0x736047,0x395b73,0x264342,0x4b3935]);
   const accent=player?0xf9fcf8:pick(palette),light=0xf5ebd9,dark=0x20232b;
   const width=player?1:.87+rand()*.28,short=sporty||(!player&&id%4===0);
   const root=new T.Group(),torso=new T.Group(),face=new T.Group(),top=[],pieces=[],eyes=[];
   root.add(torso);torso.add(face);face.position.y=1.49;
   function add(parent,g,c,x,y,z,w,h,d,lod=0,rx=0,rz=0){
     if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:.84}));
     const m=new T.Mesh(g,mats.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,0,rz);
     m.castShadow=m.receiveShadow=true;parent.add(m);pieces.push({m,lod});return m;
   }
   add(torso,round,pants,0,.899,0,.374*width,.231,.251);
   top.push(add(torso,trunk,shirt,0,1.197,0,.435*width,.54,.274));
   add(torso,tube,skin,0,1.49,0,.125,.146,.119);
   add(torso,tube,player?0x2257a0:accent,0,1.464,0,.18,.035,.16,1);
   add(torso,tube,player?0x203b5c:pants,0,.909,0,.374*width,.033,.245,1);
   if(!player&&id%4===2)for(const y of [1.223,1.282])add(torso,tube,light,0,y,0,.468*width,.022,.298,1);
   const backpack=!player&&(id%4===1||id%9===3);
   if(backpack){
     add(torso,trunk,accent,0,1.204,.17,.354,.425,.218);
     add(torso,box,dark,0,1.129,.278,.252,.117,.037,1);
     for(const k of [-1,1])add(torso,box,accent,k*.141,1.289,-.11,.036,.345,.056,1,0,k*.12);
   }
   add(face,head,skin,0,.138,-.012,.202,.258,.224);
   add(face,round,hair,0,.235,.001,.224,.128,.249);
   add(face,round,hair,0,.164,.061,.215,.187,.134);
   if(!cap)add(face,round,hair,.036,.232,-.083,.165,.075,.105,1,.08,-.2);
   if(longHair){
     add(face,trunk,hair,0,.073,.113,.219,.292,.148);
     add(face,round,hair,0,.273,.096,.159,.158,.155);
   }else if(!cap&&id%4===1){
     for(let k=-2;k<3;k++)add(face,round,hair,k*.042,.258-.009*k*k,-.05,.082,.084,.144,1);
   }
   if(cap){
     add(face,round,accent,0,.254,0,.244,.14,.278);
     add(face,round,accent,0,.234,-.113,.218,.032,.195);
   }
   const shades=!player&&id%6===4;
   if(shades)add(face,box,dark,0,.146,-.13,.14,.012,.013,2);
   for(const side of [-1,1]){
     add(face,round,skin,side*.098,.119,0,.04,.063,.046,1);
     if(shades)add(face,box,0x242839,side*.049,.14,-.121,.075,.043,.025,1);
     else{
       eyes.push(add(face,round,0x302320,side*.043,.139,-.116,.018,.024,.014,2));
       add(face,box,hair,side*.046,.167,-.116,.041,.007,.009,2,0,side*.095);
     }
   }
   add(face,round,skin,0,.112,-.124,.037,.046,.036,1);
   add(face,round,0x8c4a3d,0,.071,-.116,.052,.009,.009,2);
   const limbs=[-1,1].map(side=>{
     const arm=new T.Group(),forearm=new T.Group(),leg=new T.Group(),knee=new T.Group(),ankle=new T.Group();
     arm.position.set(.224*width*side,1.389,0);arm.add(forearm);forearm.position.y=-.25;
     leg.position.set(.094*side,.91,0);leg.add(knee);knee.position.y=-.43;knee.add(ankle);ankle.position.y=-.41;
     torso.add(arm,leg);
     top.push(add(arm,round,shirt,0,-.024,0,.146,.147,.165));
     top.push(add(arm,tube,shirt,0,-.095,0,.14,.183,.151));
     add(arm,tube,player?0x1e4b85:accent,0,-.186,0,.146,.026,.158,1);
     add(arm,tube,skin,0,-.214,0,.111,.095,.117);
     add(forearm,round,skin,0,0,0,.115,.119,.122,1);
     add(forearm,tube,skin,0,-.11,0,.102,.229,.109);
     add(forearm,round,skin,0,-.252,-.012,.087,.134,.109);
     if(player&&side<0)add(forearm,tube,dark,0,-.181,0,.108,.043,.114);
     add(leg,tube,pants,0,-.203,0,.176,.43,.207);
     add(knee,round,short?skin:pants,0,0,0,.156,.154,.172);
     add(knee,tube,short?skin:pants,0,-.182,0,.128,.391,.151);
     if(short)add(knee,tube,light,0,-.321,0,.125,.13,.148,1);
     add(ankle,shoe,player||sporty?0x215698:id%2?dark:light,0,-.016,-.053,.146,.125,.273);
     add(ankle,box,light,0,-.066,-.053,.142,.028,.255,1);
     add(ankle,box,accent,0,.017,-.101,.145,.024,.042,2,.22);
     return {side,arm,forearm,leg,knee,ankle};
   });
   const phone=player?null:add(limbs[1].forearm,box,dark,0,-.282,-.043,.081,.153,.017,1,-1.92);
   if(phone)phone.visible=false;
   return {id,root,torso,face,limbs,top,pieces,phone,eyes,sporty};
 }
 // El pie de apoyo recorre el suelo a la velocidad del cuerpo. La otra pierna se recoge.
 function pose(r,dt,speed,extra={}){
   const {torso,face,limbs}=r,t=r.time=(r.time||0)+dt;
   const mix=1-Math.exp(-dt*11);
   const blend=(key,value)=>r[key]=(r[key]||0)+(value-(r[key]||0))*mix;
   const motion=blend('walking',Math.min(1,speed/.88)),run=blend('running',clamp((speed-1.72)/1.44,0,1));
   const air=blend('jump',extra.air?1:0),land=extra.land||0;
   const swing=blend('gesture',extra.wave?1:0),talk=blend('talk',extra.talk?1:0),phone=blend('reading',extra.phone?1:0);
   const stride=.30+.16*run,cycle=clamp(speed/(4*stride),0,1.66+run*.48);
   const p=r.phase=((r.phase??r.id*.257)+cycle*dt*(1-air))%1;
   const breath=Math.sin(t*2.7+r.id),weight=Math.sin(t*1.35+r.id);
   const bob=.004*breath+motion*(-.034-.03*run-(.027+.023*run)*Math.cos(4*pi*p));
   torso.position.set(.018*weight*(1-motion)+.018*Math.sin(p*2*pi)*motion,bob-land*.108,0);
   torso.rotation.set(-run*.12-.08*land,-.077*Math.cos(p*2*pi)*motion,.016*weight*(1-motion)+.024*motion*Math.sin(2*pi*p),'YXZ');
   face.rotation.set(-.42*phone-.08*talk*Math.sin(t*5)+.028*breath+.10*run,blend('look',extra.look||0)+.054*weight,.029*weight,'YXZ');
   for(const eye of r.eyes)eye.scale.y=(t+r.id*.53)%3.87<.115?.003:.024;
   if(r.phone)r.phone.visible=phone>.53;
   for(const {side,arm,forearm,leg,knee,ankle} of limbs){
     const q=(p+(side===1?0:.5))%1;
     const support=.5-.13*run,flight=Math.max(0,(q-support)/(1-support));
     const swingFoot=Math.sin(pi*flight),reach=q<support?1-2*q/support:-Math.cos(pi*flight);
     const lift=(.124+.185*run)*swingFoot*motion;
     const forward=motion*stride*reach*(1-air)+air*(side===1?.26:-.2);
     const down=.83+torso.position.y-lift-air*(side===1?.235:.17);
     const length=clamp(Math.hypot(down,forward),.13,.8399);
     const thigh=Math.atan2(forward,down)+Math.acos(clamp((.43**2+length**2-.41**2)/(.86*length),-1,1));
     const bend=-Math.acos(clamp((length**2-.43**2-.41**2)/(2*.43*.41),-1,1));
     leg.rotation.set(thigh,extra.direction||0,side*(.028+.045*(1-motion)),'YXZ');
     knee.rotation.set(bend,0,0);
     ankle.rotation.x=-thigh-bend-.37*swingFoot-.24*air;
     const active=side===1?1:0,gesture=active*Math.max(swing,talk,phone);
     const natural=-motion*(.36+.32*run)*Math.cos(2*pi*q)-.095-.31*run;
     arm.rotation.set(natural*(1-gesture)+active*(.44*phone+.25*talk+.62*swing)-.2*air,0,
       side*(.086+.024*breath+.64*air+active*(swing*1.54+talk*.18)),'ZXY');
     forearm.rotation.set((.21+run*1.04+air*.52)*(1-gesture)+active*(1.84*phone+talk*(1.14+.41*Math.sin(t*5))+swing*1.26),0,active*swing*(.98+.38*Math.sin(t*12)));
   }
 }
 // Un lote por geometría, incluso si cambia el color o el vestuario.
 function shadow(count){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
   const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(32,32,1,32,32,32);
   fade.addColorStop(0,'rgba(24,16,24,.82)');fade.addColorStop(.52,'rgba(24,16,24,.38)');fade.addColorStop(1,'rgba(24,16,24,0)');
   ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
   const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),depthWrite:false,transparent:true,opacity:.48});
   const plane=new T.PlaneGeometry(.96,.75).rotateX(-pi/2);
   if(!count)return new T.Mesh(plane,material);
   const mesh=new T.InstancedMesh(plane,material,count);
   mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);return mesh;
 }
 function renderer(group){
   const shade=shadow(40),mat=new T.Matrix4();group.add(shade);
   const batches=new Map(),rigs=new WeakMap();
   function begin(){shade.count=0;for(const b of batches.values())b.count=0}
   function render(a,dt,p){
     let rig=rigs.get(a);if(!rig){rig=make(a.id);rigs.set(a,rig)}
     const dist=Math.hypot(a.x-p.x,a.z-p.z),lod=dist>29?0:dist>12?1:2;
     const root=rig.root;
     root.scale.setScalar(a.size);root.rotation.y=a.angle+pi;
     const floor=height(a.x,a.z)+rise(codeAt(a.x,a.z));
     a.footY=a.footY===undefined?floor:a.footY+(floor-a.footY)*(1-Math.exp(-dt*22));
     root.position.set(a.x,a.footY,a.z);
     if(dist<35)shade.setMatrixAt(shade.count++,mat.makeTranslation(a.x,floor+.018,a.z));
     pose(rig,dt,a.pace/a.size,{look:a.look,wave:a.activity==='saludar',talk:a.activity==='charlar',phone:a.activity==='móvil'});
     root.updateMatrixWorld(true);
     for(const {m,lod:min} of rig.pieces){
       if(!m.visible||min>lod)continue;
       let b=batches.get(m.geometry);
       if(!b){
         b=new T.InstancedMesh(m.geometry,paint,1536);b.instanceMatrix.setUsage(T.DynamicDrawUsage);
         // r128 dimensiona instanceColor con count al primer setColorAt.
         b.setColorAt(0,m.material.color);b.instanceColor.setUsage(T.DynamicDrawUsage);
         b.castShadow=b.receiveShadow=true;b.frustumCulled=false;b.count=0;group.add(b);batches.set(m.geometry,b);
       }
       b.setMatrixAt(b.count,m.matrixWorld);b.setColorAt(b.count++,m.material.color);
     }
   }
   function end(){
     shade.instanceMatrix.needsUpdate=true;
     for(const b of batches.values()){
       b.visible=b.count>0;
       if(!b.visible)continue;
       b.instanceMatrix.updateRange.count=b.count*16;b.instanceColor.updateRange.count=b.count*3;
       b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true;
     }
   }
   return {begin,render,end};
 }
 return {make,pose,renderer,shadow};
})();

