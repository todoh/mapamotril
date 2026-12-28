(() => {
  const cars = new Map(), remoteCars = new Set();
  const colors = [0x1669e5,0x0895ac,0xe09529,0x4168b7,0x277fbd,0x3784a3];
  const vehicleTypes = {
    car:{label:'Coche',id:1000,halfWidth:.91,halfLength:2.14,maxSpeed:27.8,reverse:7.8,wheelbase:2.63},
    moto:{label:'Moto motocross',id:1001,halfWidth:.42,halfLength:1.08,maxSpeed:25,reverse:0,wheelbase:1.43},
    bike:{label:'Bicicleta BMX',id:1002,halfWidth:.34,halfLength:.86,maxSpeed:10.6,reverse:0,wheelbase:1.04},
    skate:{label:'Skate',id:1003,halfWidth:.17,halfLength:.43,maxSpeed:11.1,reverse:0,wheelbase:.52}
  };
  const fleet=window.flotaMotril;
  let selectedVehicle=null,nextTaken=100000,lastScan=null;
  function parkedNear(p,reset){
    if(!reset&&lastScan&&Math.hypot(p.x-lastScan.x,p.z-lastScan.z)<9)return;
    lastScan={x:p.x,z:p.z};
    for(const [id,car] of cars)if(car.slot&&!car.used&&!car.dynamics&&Math.hypot(car.x-p.x,car.z-p.z)>105){
      scene.remove(car.root);cars.delete(id);
    }
    for(const slot of fleet.slots.values()){
      if(slot.claimed||cars.has(slot.id)||Math.hypot(slot.x-p.x,slot.z-p.z)>88)continue;
      if(physics.contains({...slot,...fleet.specs(slot.asset)},p.x,p.z,.4))continue;
      const body={...slot,...fleet.specs(slot.asset)};
      // Retirar las plazas del carril útil cuando el trazado del mapa invade el bordillo.
      let shift=0,nx=0,nz=0;
      for(const [kind,w,,line,area] of roadIndex.query(slot.x,slot.z,9)){
        if(area||kind===2||w<3.6)continue;
        for(let j=1;j<line.length;j++){
          const [x,z]=line[j-1],dx=line[j][0]-x,dz=line[j][1]-z,len=Math.hypot(dx,dz);
          if(len<.1)continue;
          const along=((slot.x-x)*dx+(slot.z-z)*dz)/len;
          if(along<-.6||along>len+.6)continue;
          const lateral=((slot.z-z)*dx-(slot.x-x)*dz)/len;
          const side=Math.abs((Math.sin(slot.heading)*dx+Math.cos(slot.heading)*dz)/len);
          const edge=body.halfWidth*side+body.halfLength*Math.sqrt(Math.max(0,1-side*side));
          const amount=Math.min(1.75,w*.235)+1.08+edge-Math.abs(lateral);
          if(amount>shift){shift=amount;nx=-dz/len*Math.sign(lateral);nz=dx/len*Math.sign(lateral);}
        }
      }
      if(shift>0&&shift<2.1&&carClear(body,slot.x+nx*shift,slot.z+nz*shift,slot.heading)){
        body.x+=nx*shift;body.z+=nz*shift;
      }
      if(!carClear(body,body.x,body.z,slot.heading)||physics.contains(body,p.x,p.z,.4))continue;
      const car={...body,...fleet.create(slot.asset),slot,used:false,parked:true,speed:0};
      car.root.userData.drivable=car.id;scene.add(car.root);cars.set(car.id,car);renderCar(car);
    }
  }
  function takeTraffic(a){
    const index=simulation.agents.indexOf(a);
    if(index<0)return null;
    simulation.agents.splice(index,1);
    const car={...(fleet.release(a)||fleet.create(a.asset)),id:nextTaken++,x:a.x,z:a.z,heading:a.heading,speed:a.pace};
    car.body.rotation.set(0,0,0);car.root.userData.drivable=car.id;
    scene.add(car.root);cars.set(car.id,car);return car;
  }
  const materials = new Map();
  let driven = null, jumpHeight = 0, jumpVelocity = 0, lookOffset = 0;
  let footVX = 0, footVZ = 0, lastYaw = 0;
  const clamp = T.MathUtils.clamp;
  const approach = (value,target,amount) => value < target ? Math.min(value+amount,target) : Math.max(value-amount,target);
  function material(color,base) {
    const key = `${color}:${base.id}`;
    if (!materials.has(key)) {
      const mat = base.clone(); mat.color.setHex(color); materials.set(key,mat);
    }
    return materials.get(key);
  }
  function part(parent,g,color,x,y,z,sx,sy,sz,a=0,base=painted,tilt=0,roll=0) {
    const mesh = new T.Mesh(g,material(color,base));
    mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz); mesh.rotation.set(tilt,a,roll,'YXZ');
    mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  }
  const glassMaterial=new T.MeshPhysicalMaterial({color:0x9caeb7,metalness:.1,roughness:.08,transparent:true,opacity:.055,side:T.DoubleSide,depthWrite:false});
  glassMaterial.onBeforeCompile=reflectSky;
  const grainCanvas=document.createElement('canvas');grainCanvas.width=grainCanvas.height=128;
  const grainContext=grainCanvas.getContext('2d'),grainPixels=grainContext.createImageData(128,128);
  for(let i=0;i<grainPixels.data.length;i+=4){const n=214+Math.random()*40;grainPixels.data[i]=grainPixels.data[i+1]=grainPixels.data[i+2]=n;grainPixels.data[i+3]=255;}
  grainContext.putImageData(grainPixels,0,0);const grain=new T.CanvasTexture(grainCanvas);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(3,3);
  const leather=new T.MeshStandardMaterial({roughness:.82,map:grain});
  const satin=new T.MeshStandardMaterial({roughness:.37,metalness:.48});
  const lightMaterial=new T.MeshStandardMaterial({roughness:.28,emissive:0xfff0cc,emissiveIntensity:.3});
  const rearLight=new T.MeshStandardMaterial({roughness:.25,emissive:0xaa170c,emissiveIntensity:.35});
  const wheelGeometry=new T.TorusGeometry(.164,.027,16,40);
  function loft(sections) {
    const positions=[],indices=[];
    for(const [x,w,low,top] of sections){
      const rise=top-low,shoulder=top-Math.min(.10,rise*.23),lower=low+Math.min(.09,rise*.21),edge=top-Math.min(.015,rise*.10);
      const ring=[[-w*.78,low],[-w,lower],[-w,shoulder],[-w*.82,edge],[-w*.43,top],[0,top+.018],[w*.43,top],[w*.82,edge],[w,shoulder],[w,lower],[w*.78,low]];
      for(const [z,y] of ring)positions.push(x,y,z);
    }
    const n=11;
    for(let i=0;i<sections.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=(i+1)*n+j,d=(i+1)*n+(j+1)%n;indices.push(a,b,c,b,d,c);}
    for(let j=1;j<n-1;j++){indices.push(0,j+1,j);const a=(sections.length-1)*n;indices.push(a,a+j,a+j+1);}
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
  }
  const shell=loft([[-2.15,.62,.40,.65],[-2.06,.79,.37,.77],[-1.88,.86,.39,.86],[-1.45,.89,.53,.90],[-1.10,.88,.53,.92],[-.65,.88,.34,.92],[0,.87,.32,.92],[.65,.88,.34,.91],[1.10,.89,.52,.88],[1.42,.89,.53,.84],[1.87,.85,.39,.79],[2.06,.77,.36,.72],[2.16,.62,.40,.61]]);
  const roofShell=loft([[-1.33,.68,.85,.94],[-.96,.68,1.12,1.39],[-.67,.66,1.30,1.48],[-.10,.65,1.33,1.50],[.35,.64,1.29,1.47],[.95,.69,.88,1.00]]);
  function surface(points) {
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return g;
  }
  const roofCap=loft([[-.81,.50,1.385,1.405],[-.65,.60,1.43,1.48],[-.12,.62,1.44,1.50],[.29,.58,1.42,1.47],[.46,.49,1.38,1.40]]);
  const exteriorGlass=new T.MeshPhysicalMaterial({color:0x263e49,metalness:.18,roughness:.18,clearcoat:1,clearcoatRoughness:.09,side:T.DoubleSide});
  const tireGeometry=new T.TorusGeometry(.252,.087,16,36),rimGeometry=new T.CylinderGeometry(.225,.225,.025,32),hubGeometry=new T.CylinderGeometry(.075,.075,.042,20);
  const paintMaterial=new T.MeshPhysicalMaterial({roughness:.25,metalness:.53,clearcoat:1,clearcoatRoughness:.14,side:T.DoubleSide});
  const trafficTireGeometry=new T.TorusGeometry(.252,.087,8,18),trafficRimGeometry=new T.CylinderGeometry(.225,.225,.025,16);
  function trafficBody(part,color) {
    // Same body proportions for ambient traffic, using the atlas's existing instanced batches.
    part(shell,color,0,0,0,1,1,1,0,enamel);
    part(roofShell,0x263e49,0,0,0,1,1,1,0,enamel);
    part(roofCap,color,0,.041,0,1,1,1,0,enamel);
    for(const side of [-1,1]){
      for(const x of [-1.34,1.33]){
        part(trafficTireGeometry,0x181b1e,x,.34,side*.80,1,1,1,0,painted);
        part(trafficRimGeometry,0xbec5c8,x,.34,side*.90,1,1,1,0,enamel,Math.PI/2);
        for(let i=0;i<5;i++){const angle=i*Math.PI*2/5;part(box,0x424e53,x+Math.cos(angle)*.10,.34+Math.sin(angle)*.10,side*.95,.18,.024,.014,0,painted,0,angle);}
      }
      part(box,0x243139,-.16,1.23,side*.688,.055,.36,.027);
      part(sphere,color,.78,1.12,side*.91,.28,.135,.22,0,enamel);
      part(box,0xfff6d7,2.14,.72,side*.56,.048,.075,.36);
      part(box,0xb4211c,-2.116,.72,side*.56,.055,.08,.42);
    }
    part(box,0x192329,2.157,.59,0,.062,.17,.79);
    part(box,0xe3e5e3,2.20,.49,0,.024,.10,.39);
    part(box,0xe3e5e3,-2.169,.59,0,.035,.09,.38);
  }
  window.motrilTrafficBody=trafficBody;
  function model(color) {
    const root=new T.Group(), body=new T.Group(), wheels=[],resources=[];
    root.add(body);body.rotation.order='YXZ';body.rotation.y=Math.PI/2;
    part(body,shell,color,0,0,0,1,1,1,0,paintMaterial);
    part(body,roofShell,0x263c48,0,0,0,1,1,1,0,exteriorGlass);
    part(body,roofCap,color,0,.041,0,1,1,1,0,paintMaterial);
    part(body,box,0x151719,0,.26,0,3.8,.14,1.42,0,leather);
    for(const x of [-1.34,1.33])for(const side of [-1,1]){
      const steerPivot=new T.Group(),spin=new T.Group();steerPivot.position.set(x,.34,side*.80);steerPivot.add(spin);body.add(steerPivot);wheels.push({steerPivot,spin,x,side});
      part(spin,tireGeometry,0x171b1c,0,0,0,1,1,1,0,leather);
      part(spin,rimGeometry,0x869196,0,0,side*.075,1,1,1,0,satin,Math.PI/2);
      part(spin,rimGeometry,0x303a40,0,0,side*.092,.83,1,.83,0,satin,Math.PI/2);
      for(let i=0;i<10;i++){const a=i*Math.PI/5;const spoke=part(spin,box,0xcbcdd0,Math.cos(a)*.12,Math.sin(a)*.12,side*.11,.17,.025,.023,0,satin);spoke.rotation.z=a;}
      part(spin,hubGeometry,0xc0c7ca,0,0,side*.117,1,1,1,0,satin,Math.PI/2);
      for(let i=0;i<5;i++){const a=i*Math.PI*2/5;part(spin,sphere,0x2a3033,Math.cos(a)*.045,Math.sin(a)*.045,side*.143,.025,.025,.018,0,satin);}
    }
    const frontGlass=surface([[.47,1.425,-.55],[.95,1.035,-.66],[.95,1.035,.66],[.47,1.425,.55]]);
    const rearGlass=surface([[-1.29,.94,-.65],[-.96,1.36,-.56],[-.96,1.36,.56],[-1.29,.94,.65]]);
    body.add(new T.Mesh(frontGlass,exteriorGlass),new T.Mesh(rearGlass,exteriorGlass));resources.push(frontGlass,rearGlass);
    const lamps=[];
    for(const side of [-1,1]){
      const z=side;
      const sideFront=surface([[.42,1.43,.646*z],[.86,1.055,.687*z],[-.13,1.055,.688*z],[-.13,1.45,.656*z]]);
      const sideRear=surface([[-.20,1.45,.657*z],[-.20,1.055,.688*z],[-1.22,1.055,.685*z],[-.93,1.36,.673*z]]);
      body.add(new T.Mesh(sideFront,exteriorGlass),new T.Mesh(sideRear,exteriorGlass));resources.push(sideFront,sideRear);
      part(body,box,0x1d282c,-.16,1.245,.694*z,.062,.395,.035,0,satin);
      part(body,box,0x21292d,-.14,.68,.885*z,.018,.39,.012,0,satin);
      for(const [a,b] of [[[.42,1.43,.646*z],[.86,1.055,.687*z]],[[-.93,1.36,.673*z],[-1.22,1.055,.685*z]]]){const direction=new V(...b).sub(new V(...a));const frame=part(body,box,color,...new V(...a).add(new V(...b)).multiplyScalar(.5).toArray(),.048,direction.length(),.044,0,paintMaterial);frame.quaternion.setFromUnitVectors(new V(0,1,0),direction.normalize());}
      part(body,box,0x21292d,.86,.68,.881*z,.018,.34,.012,0,satin);
      part(body,box,0x333e43,-.14,.46,.88*z,1.73,.062,.027,0,leather);
      part(body,box,color,-.66,.84,.891*z,.19,.035,.035,0,paintMaterial);
      part(body,box,color,.42,.84,.891*z,.19,.035,.035,0,paintMaterial);
      part(body,sphere,color,.78,1.12,.91*z,.28,.135,.22,0,paintMaterial);
      part(body,box,0xa0b0b4,.78,1.115,1.008*z,.20,.076,.02,0,satin);
      part(body,box,0x20272c,2.095,.69,.57*z,.095,.15,.43,0,satin);
      part(body,box,0xf5ebd6,2.148,.724,.57*z,.048,.045,.36,0,lightMaterial);
      part(body,box,0xe5f0f3,2.146,.671,.67*z,.055,.064,.13,0,lightMaterial);
      const lamp=part(body,box,0xff3f29,-2.116,.72,.56*z,.055,.08,.42,0,rearLight);lamp.material=lamp.material.clone();lamps.push(lamp);resources.push(lamp.material);
      part(body,box,0xffcc6b,-2.145,.664,.66*z,.021,.027,.17,0,rearLight);
      part(body,box,0x1a2328,1.98,.43,.63*z,.14,.12,.32,0,satin);
    }
    part(body,box,0x192329,2.157,.59,0,.062,.19,.79,0,satin);
    for(let i=0;i<4;i++)part(body,box,0x626e74,2.195,.524+i*.039,0,.018,.012,.74,0,satin);
    part(body,box,0xe3e5e3,2.201,.49,0,.024,.10,.39,0,satin);
    part(body,box,0xe3e5e3,-2.169,.59,0,.035,.09,.38,0,satin);
    part(body,box,0x182024,-2.12,.43,0,.14,.10,1.3,0,satin);
    part(body,cylinder,0x90999e,-2.11,.34,-.53,.125,.23,.125,0,satin,0,Math.PI/2);
    const marker=part(root,cone,color,0,2.1,0,.32,.27,.32);marker.rotation.z=Math.PI;
    scene.add(root);
    return {root,body,marker,wheels,lamps,resources,spinAngle:0};
  }
  function animateWheels(car,dt,steering=0) {
    if(car.asset)return fleet.animate(car,car.speed*dt,car.frontFork?.rotation.y??steering,car===driven&&braking);
    if(car.type==='skate'){for(const wheel of car.wheels)wheel.spin.rotation.x-=car.speed*dt/car.wheelRadius;return;}
    if(car.type==='bike'&&car.frontFork){for(const wheel of car.wheels)wheel.spin.rotation.x-=car.speed*dt/car.wheelRadius;if(!car.bmx)car.frontFork.rotation.y=-steering;return;}
    if(car.type==='moto'&&car.frontFork){for(const wheel of car.wheels){wheel.spin.rotation.x-=car.speed*dt/car.wheelRadius;const neutral=wheel.front?car.wheelRadius-car.motoHead.y:car.wheelRadius;wheel.steerPivot.position.y=neutral+(car.motocross?.compression||0)*(wheel.front?1:.65);}return;}
    if(car.type&&car.type!=='car'){
      for(const wheel of car.wheels){wheel.spin.rotation.x-=car.speed*dt/car.wheelRadius;wheel.steerPivot.rotation.y=wheel.front?-steering:0;wheel.steerPivot.position.y+=(car.wheelRadius+(car.dynamics?.airborne?-.055:0)-wheel.steerPivot.position.y)*Math.min(1,dt*12);}
      if(!car.dynamics)car.body.rotation.z+=(clamp(steering*Math.abs(car.speed)*.035,-.25,.25)-car.body.rotation.z)*Math.min(1,dt*7);
      return;
    }
    car.spinAngle=(car.spinAngle-(car.speed||0)*dt/.33)%(Math.PI*2);
    for(const w of car.wheels){w.spin.rotation.z=car.spinAngle*w.side;w.steerPivot.rotation.y=w.x>0?steering:0;
      const c=Math.cos(car.heading),s=Math.sin(car.heading),x=car.x+c*w.side*.8-s*w.x,z=car.z-s*w.side*.8-c*w.x;
      const d=car.dynamics;
      const suspension=d?.airborne?-.12:d?clamp(floor(x,z)-d.ground-Math.sin(d.pitch)*w.x-Math.sin(d.roll)*w.side*.8-d.heave,-.13,.13):clamp(floor(x,z)-floor(car.x,car.z),-.13,.13);
      const target=.34+suspension;w.steerPivot.position.y+=(target-w.steerPivot.position.y)*(1-Math.exp(-dt*12));}
    const c=Math.cos(car.heading),s=Math.sin(car.heading),front=floor(car.x-s*1.35,car.z-c*1.35),rear=floor(car.x+s*1.35,car.z+c*1.35);
    const left=floor(car.x-c*.8,car.z+s*.8),right=floor(car.x+c*.8,car.z-s*.8);
    if(!car.dynamics){const alpha=1-Math.exp(-dt*7);car.body.rotation.z+=(clamp(Math.atan2(front-rear,2.7),-.2,.2)-car.body.rotation.z)*alpha;
    car.body.rotation.x+=(clamp(Math.atan2(left-right,1.6)+steering*Math.min(.10,Math.abs(car.speed||0)*.006),-.16,.16)-car.body.rotation.x)*alpha;}
    for(const lamp of car.lamps)lamp.material.emissiveIntensity=car===driven&&braking?1.8:.35;
  }
  const bmxPaint={classic:0x26a68d,street:0xd15231,pro:0x345ec6};
  function bmxModel(){
    const root=new T.Group(),body=new T.Group(),wheels=[],resources=[];root.add(body);scene.add(root);
    const radius=.27,base=.52,head=new V(0,.84,-.36),tailPivot=new T.Group(),frame=new T.Group(),frontFork=new T.Group(),crank=new T.Group();
    body.add(tailPivot,frontFork);tailPivot.position.copy(head);frame.position.copy(head).multiplyScalar(-1);tailPivot.add(frame);frontFork.position.copy(head);
    const frameMaterial=new T.MeshStandardMaterial({color:bmxPaint.classic,roughness:.48,metalness:.24});resources.push(frameMaterial);
    function tube(parent,a,b,width,color,paint=false){const start=new V(...a),end=new V(...b),delta=end.clone().sub(start),mid=start.clone().add(end).multiplyScalar(.5);const mesh=part(parent,cylinder,color,mid.x,mid.y,mid.z,width,delta.length(),width,0,satin);if(paint)mesh.material=frameMaterial;mesh.quaternion.setFromUnitVectors(new V(0,1,0),delta.normalize());return mesh;}
    for(const front of [true,false]){
      const parent=front?frontFork:frame,steerPivot=new T.Group(),spin=new T.Group();steerPivot.position.set(0,radius,front?-base:base);if(front)steerPivot.position.sub(head);parent.add(steerPivot);steerPivot.add(spin);
      const geometry=new T.TorusGeometry(radius-.034,.034,12,32);resources.push(geometry);part(spin,geometry,0x15191c,0,0,0,1,1,1,Math.PI/2,leather);
      for(let i=0;i<12;i++){const spoke=part(spin,box,0xb6b8bb,0,0,0,.014,radius*1.72,.012,0,satin);spoke.rotation.x=i*Math.PI/12;}
      part(spin,sphere,0x747b80,0,0,0,.11,.08,.08,0,satin);
      for(const side of [-1,1])part(steerPivot,cylinder,0x51575b,side*.14,0,0,.052,.18,.052,0,satin,0,Math.PI/2);
      wheels.push({steerPivot,spin,front});
    }
    const rear=[0,radius,base],seat=[0,.73,.19],bottom=[0,.32,.045],top=head.toArray();
    for(const [a,b,width] of [[rear,seat,.042],[rear,bottom,.048],[seat,bottom,.055],[seat,top,.048],[bottom,top,.060]])tube(frame,a,b,width,bmxPaint.classic,true);
    part(frame,sphere,0x202426,0,.74,.19,.15,.062,.24,0,leather);
    const forkWheel=[0,radius-head.y,-base-head.z];
    for(const side of [-1,1]){tube(frontFork,[side*.07,-.04,0],[side*.07,forkWheel[1],forkWheel[2]],.036,0x8c969d);tube(frontFork,[0,0,0],[side*.23,.14,-.035],.032,0x292f33);tube(frontFork,[side*.23,.14,-.035],[side*.32,.18,-.045],.041,0x1b2024);}
    crank.position.set(0,.32,.045);frame.add(crank);
    for(const side of [-1,1]){tube(crank,[side*.09,0,0],[side*.14,0,side*.13],.024,0x8b9296);part(crank,box,0x22272a,side*.16,0,side*.13,.13,.035,.085,0,leather);}
    part(frame,cylinder,0x44494c,0,.32,.045,.145,.025,.145,0,satin,0,Math.PI/2);
    const marker=part(root,cone,bmxPaint.classic,0,1.8,0,.25,.25,.25);marker.rotation.z=Math.PI;
    return {root,body,marker,wheels,resources,lamps:[],wheelRadius:radius,frameMaterial,frontFork,tailPivot,crank,bmxHead:head};
  }
  function updateBmxBike(){const bike=cars.get(vehicleTypes.bike.id);if(bike?.frameMaterial)bike.frameMaterial.color.setHex(bmxPaint[window.motrilProfile?.bmx.bike]||bmxPaint.classic);}
  const motocrossPaint={classic:0xe5472d,enduro:0x36a052,pro:0x295ab5};
  function motocrossModel(){
    const root=new T.Group(),body=new T.Group(),frontFork=new T.Group(),wheels=[],resources=[];root.add(body);body.add(frontFork);scene.add(root);
    const radius=.34,base=.715,head=new V(0,.98,-.49);frontFork.position.copy(head);
    const frameMaterial=new T.MeshStandardMaterial({color:motocrossPaint.classic,roughness:.48,metalness:.20});resources.push(frameMaterial);
    const paintedPart=(parent,g,x,y,z,w,h,d)=>{const mesh=part(parent,g,motocrossPaint.classic,x,y,z,w,h,d,0,painted);mesh.material=frameMaterial;return mesh;};
    function tube(parent,a,b,width,color){const start=new V(...a),end=new V(...b),delta=end.clone().sub(start),mid=start.clone().add(end).multiplyScalar(.5),mesh=part(parent,cylinder,color,mid.x,mid.y,mid.z,width,delta.length(),width,0,satin);mesh.quaternion.setFromUnitVectors(new V(0,1,0),delta.normalize());return mesh;}
    for(const front of [true,false]){
      const parent=front?frontFork:body,steerPivot=new T.Group(),spin=new T.Group();steerPivot.position.set(0,radius,front?-base:base);if(front)steerPivot.position.sub(head);parent.add(steerPivot);steerPivot.add(spin);
      const tire=new T.TorusGeometry(radius-.06,.06,12,32);resources.push(tire);part(spin,tire,0x151719,0,0,0,1,1,1,Math.PI/2,leather);
      for(let i=0;i<18;i++){const angle=i*Math.PI*2/18;for(const side of [-1,1])part(spin,box,0x25282b,side*.038,Math.cos(angle)*radius,Math.sin(angle)*radius,.064,.045,.072,0,leather,angle);}
      for(let i=0;i<12;i++){const spoke=part(spin,box,0xb7bdc0,0,0,0,.015,radius*1.58,.013,0,satin);spoke.rotation.x=i*Math.PI/12;}
      part(spin,sphere,0x697176,0,0,0,.16,.12,.12,0,satin);wheels.push({steerPivot,spin,front});
    }
    const rear=[0,radius,base],bottom=[0,.41,.05],seat=[0,.85,.22];
    tube(body,rear,bottom,.10,0x71777a);tube(body,bottom,seat,.075,0x333b40);tube(body,seat,head.toArray(),.085,0x333b40);tube(body,bottom,head.toArray(),.09,0x333b40);
    paintedPart(body,sphere,0,.77,-.16,.37,.31,.65);paintedPart(body,box,0,.65,.25,.32,.20,.53);
    part(body,sphere,0x1d2123,0,.90,.25,.30,.095,.60,0,leather);
    part(body,box,0x343b3e,0,.50,.02,.36,.33,.40,0,satin);for(let i=0;i<5;i++)part(body,box,0x9ca4a7,0,.40+i*.054,-.02,.37,.023,.24,0,satin);
    part(body,cylinder,0x72787b,.20,.65,.48,.12,.50,.12,0,satin,Math.PI/2);part(body,cylinder,0x242729,.20,.65,.74,.085,.035,.085,0,satin,Math.PI/2);
    paintedPart(body,sphere,0,.72,.68,.30,.085,.57);paintedPart(frontFork,sphere,0,-.17,-.18,.25,.07,.53);
    for(const side of [-1,1]){tube(frontFork,[side*.09,0,0],[side*.09,radius-head.y,-base-head.z],.065,0xb5babd);tube(frontFork,[0,0,0],[side*.27,.15,-.035],.045,0x30363a);tube(frontFork,[side*.27,.15,-.035],[side*.35,.19,-.045],.055,0x181b1e);part(body,box,0x33393b,side*.23,.43,.06,.20,.045,.10,0,satin);}
    paintedPart(frontFork,box,0,-.025,-.075,.23,.25,.055);part(frontFork,box,0xe9e9dc,0,-.025,-.11,.17,.18,.035,0,painted);part(body,sphere,0xbb302d,0,.77,.91,.15,.07,.06,0,rearLight);
    const marker=part(root,cone,motocrossPaint.classic,0,1.9,0,.25,.25,.25);marker.rotation.z=Math.PI;
    return {root,body,marker,wheels,resources,lamps:[],wheelRadius:radius,frameMaterial,frontFork,motoHead:head};
  }
  function updateMotocrossBike(){const moto=cars.get(vehicleTypes.moto.id);if(moto?.frameMaterial)moto.frameMaterial.color.setHex(motocrossPaint[window.motrilProfile?.motocross.moto]||motocrossPaint.classic);}
  const skatePaint={classic:0xdc7a36,street:0x25a995,pro:0x2466bd};
  function skateboardModel(){
    const root=new T.Group(),body=new T.Group(),wheels=[],resources=[];root.add(body);scene.add(root);
    const deck=new T.BoxGeometry(.235,.035,.83,8,1,20),positions=deck.attributes.position;
    for(let i=0;i<positions.count;i++){const z=positions.getZ(i),x=positions.getX(i),tip=Math.max(0,(Math.abs(z)-.27)/.145);positions.setX(i,x*Math.sqrt(1-tip*tip*.84));positions.setY(i,positions.getY(i)+tip*tip*.063+Math.pow(Math.abs(x)/.118,2)*.012);}
    positions.needsUpdate=true;deck.computeVertexNormals();resources.push(deck);
    const deckMaterial=new T.MeshStandardMaterial({color:skatePaint.classic,roughness:.65});
    const deckMesh=new T.Mesh(deck,deckMaterial);deckMesh.position.y=.105;deckMesh.castShadow=deckMesh.receiveShadow=true;body.add(deckMesh);
    const grip=new T.Mesh(deck,new T.MeshStandardMaterial({color:0x25282b,roughness:1}));grip.position.y=.12;grip.scale.y=.35;body.add(grip);
    for(const z of [-.26,.26]){
      part(body,box,0xb8b8b8,0,.065,z,.21,.03,.045,0,satin);
      for(const x of [-.115,.115]){const steerPivot=new T.Group(),spin=new T.Group();steerPivot.position.set(x,.045,z);steerPivot.add(spin);body.add(steerPivot);part(spin,cylinder,0xe8e5ce,0,0,0,.09,.047,.09,0,leather,0,Math.PI/2);part(spin,cylinder,0x44484a,0,0,0,.038,.052,.038,0,satin,0,Math.PI/2);wheels.push({steerPivot,spin});}
    }
    const marker=part(root,cone,0xe5a34b,0,1.05,0,.24,.25,.24);marker.rotation.z=Math.PI;
    return {root,body,marker,wheels,resources,lamps:[],wheelRadius:.045,deckMaterial};
  }
  function updateSkateBoard(){const board=cars.get(vehicleTypes.skate.id);if(board)board.deckMaterial.color.setHex(skatePaint[window.motrilProfile?.skate.board]||skatePaint.classic);}
  // Full-scale interior, anchored to the car rather than glued to the camera.
  const cockpit=new T.Group(); cockpit.visible=false;scene.add(cockpit);
  const headlightRig=new T.Group();headlightRig.visible=false;scene.add(headlightRig);
  for(const side of [-1,1]){
    const beam=new T.SpotLight(0xffe6bc,1.8,43,.32,.55,1.6);beam.position.set(side*.55,.72,-2.14);
    beam.target.position.set(side*.9,.05,-23);headlightRig.add(beam,beam.target);
  }
  function panel(w,h,depth,radius,color,x,y,z,rotation=0,base=leather) {
    const shape=new T.Shape(),a=w/2,b=h/2,r=Math.min(radius,a,b);
    shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r);shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b);shape.lineTo(-a+r,b);shape.quadraticCurveTo(-a,b,-a,b-r);shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b);
    const geometry=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.014,bevelThickness:.014,bevelSegments:2,steps:1,curveSegments:8});
    return part(cockpit,geometry,color,x,y,z,1,1,1,0,base,rotation);
  }
  panel(1.62,.24,.31,.10,0x0d1114,0,.91,-.76,-.10);
  panel(1.58,.075,.17,.035,0x171d20,0,1.025,-.67,-.06);
  panel(1.53,.022,.035,.01,0x606a6e,0,.895,-.44,0,satin);
  panel(.44,.07,.025,.018,0x101619,.42,.94,-.422,0,leather);
  for(let i=0;i<4;i++)part(cockpit,box,0x626e71,.42,.917+i*.016,-.382,.37,.006,.008,0,satin);
  panel(.34,.10,.018,.018,0x131a1e,.43,.785,-.423,0,leather);
  panel(.44,.21,.10,.095,0x0b1115,-.37,1.16,-.79,-.09);
  const interiorDisplay=document.createElement('canvas');interiorDisplay.width=512;interiorDisplay.height=200;
  const displayTexture=new T.CanvasTexture(interiorDisplay);displayTexture.encoding=T.sRGBEncoding;
  const display=new T.Mesh(new T.PlaneGeometry(.397,.155),new T.MeshBasicMaterial({map:displayTexture}));display.position.set(-.37,1.16,-.664);display.rotation.x=-.09;cockpit.add(display);
  panel(.30,.23,.09,.028,0x12191e,.20,.975,-.47,-.15);
  const screen=document.createElement('canvas');screen.width=256;screen.height=180;const sx=screen.getContext('2d');sx.fillStyle='#182a31';sx.fillRect(0,0,256,180);sx.strokeStyle='#40545a';sx.lineWidth=7;for(let i=-1;i<6;i++){sx.beginPath();sx.moveTo(i*56,0);sx.lineTo(i*56+80,180);sx.stroke();}sx.strokeStyle='#729586';sx.lineWidth=5;sx.beginPath();sx.moveTo(20,25);sx.lineTo(120,90);sx.lineTo(195,70);sx.stroke();sx.fillStyle='#a7f5d6';sx.beginPath();sx.arc(120,90,9,0,Math.PI*2);sx.fill();sx.font='bold 24px sans-serif';sx.fillStyle='#e2f5ec';sx.fillText('MOTRIL',15,160);
  const displayMap=new T.CanvasTexture(screen);displayMap.encoding=T.sRGBEncoding;const navScreen=new T.Mesh(new T.PlaneGeometry(.263,.165),new T.MeshBasicMaterial({map:displayMap}));navScreen.position.set(.20,.991,-.365);navScreen.rotation.x=-.15;cockpit.add(navScreen);
  for(const x of [-.67,.61]){
    panel(.19,.09,.04,.025,0x0e1518,x,1.0,-.52,0,satin);
    for(let i=0;i<4;i++)part(cockpit,box,0x656e70,x,.972+i*.017,-.465,.14,.006,.009,0,satin);
  }
  panel(.20,.38,.22,.07,0x20272a,.04,.64,-.40,-.22);
  for(const side of [-1,1]){
    // Door cards, windshield frame and narrow A-pillars leave a wide sight line.
    part(cockpit,box,0x1b2227,side*.84,.74,.05,.10,.48,1.15,0,leather);
    part(cockpit,box,0x181d21,side*.81,.984,.15,.12,.064,1.1,0,leather);
    const pillarA=new V(side*.80,1.03,-.89),pillarB=new V(side*.70,1.64,-.30);
    const axis=pillarB.clone().sub(pillarA);const pillar=part(cockpit,box,0x242c31,...pillarA.clone().add(pillarB).multiplyScalar(.5).toArray(),.045,axis.length(),.042,0,leather);pillar.quaternion.setFromUnitVectors(new V(0,1,0),axis.normalize());
    part(cockpit,box,0x182226,side*.86,1.08,-.24,.15,.095,.23,0,satin);
  }
  const windscreen=new T.Mesh(new T.PlaneGeometry(1.47,.72),glassMaterial);windscreen.position.set(0,1.275,-.60);windscreen.rotation.x=.88;cockpit.add(windscreen);
  panel(1.45,.042,.035,.01,0x22292c,0,1.64,-.30,0,leather);
  const hood=part(cockpit,box,0x1669e5,0,.80,-1.45,1.58,.11,1.13,0,enamel,-.035);hood.material=hood.material.clone();
  part(cockpit,box,0x1e2b30,0,.81,-.92,1.58,.035,.08,0,satin);
  const wheelMount=new T.Group();wheelMount.position.set(-.38,.965,-.43);wheelMount.rotation.x=-.34;cockpit.add(wheelMount);
  const wheel=new T.Group();wheelMount.add(wheel);
  const rim=new T.Mesh(wheelGeometry,material(0x151b1e,leather));wheel.add(rim);
  for(const angle of [2.8,-.25,-Math.PI/2]){
    const spoke=part(wheel,box,0x727d80,Math.cos(angle)*.095,Math.sin(angle)*.095,-.005,.13,.033,.026,0,satin);spoke.rotation.z=angle;
  }
  part(wheel,sphere,0x273238,0,0,.013,.148,.115,.049,0,leather);part(wheel,sphere,0xb7c1bd,0,0,.038,.045,.041,.012,0,satin);
  cockpit.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
  const gauges=$('speedGauge').getContext('2d'),rpmTrack=$('rpmTrack');
  for(let i=0;i<18;i++){const tick=document.createElement('i');if(i>=14)tick.className='hot';rpmTrack.append(tick);}
  let displayStamp=-1, thirdPerson=false, chasePosition=null, steering=0, throttleLevel=0,lateralSpeed=0,rpm=850,gear=1,shiftTime=0,impact=0,braking=false,footDistance=0,landed=false;
  function drawSpeed(speed) {
    const kph=Math.round(Math.abs(speed)*3.6),g=gauges;g.clearRect(0,0,368,306);g.save();g.translate(184,147);
    const start=Math.PI*.76,end=Math.PI*2.24,range=end-start,radius=126,value=clamp(kph/110,0,1);
    g.lineWidth=13;g.lineCap='round';g.strokeStyle='#ffffff18';g.beginPath();g.arc(0,0,radius,start,end);g.stroke();
    if(value>.001){g.strokeStyle='#a7f5d6';g.beginPath();g.arc(0,0,radius,start,start+range*value);g.stroke();}
    for(let i=0;i<=22;i++){const a=start+range*i/22,major=i%2===0;g.strokeStyle=major?'#d2e0de':'#7b8b8b';g.lineWidth=major?2.1:1.2;g.beginPath();g.moveTo(Math.cos(a)*105,Math.sin(a)*105);g.lineTo(Math.cos(a)*(major?91:98),Math.sin(a)*(major?91:98));g.stroke();if(major&&i%4===0){g.fillStyle='#b8c5c6';g.font='17px ui-monospace,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(String(i*5),Math.cos(a)*77,Math.sin(a)*77);}}
    const angle=start+range*value;g.strokeStyle='#a7f5d6';g.lineWidth=3.5;g.beginPath();g.moveTo(Math.cos(angle)*83,Math.sin(angle)*83);g.lineTo(Math.cos(angle)*115,Math.sin(angle)*115);g.stroke();
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f0f7f4';g.font='600 88px ui-monospace,monospace';g.fillText(String(kph),0,3);g.font='16px sans-serif';g.fillStyle='#b7c8c8';g.fillText('km/h',0,51);g.restore();
    const ictx=interiorDisplay.getContext('2d');ictx.fillStyle='#101719';ictx.fillRect(0,0,512,200);ictx.strokeStyle='#3f7772';ictx.lineWidth=8;ictx.beginPath();ictx.arc(112,114,83,Math.PI*.78,Math.PI*2.22);ictx.stroke();ictx.strokeStyle='#83edcb';ictx.beginPath();ictx.arc(112,114,83,Math.PI*.78,Math.PI*.78+Math.PI*1.44*Math.max(.001,kph/110));ictx.stroke();ictx.font='bold 55px monospace';ictx.fillStyle='#d5fff2';ictx.textAlign='center';ictx.fillText(String(kph),112,124);ictx.font='22px sans-serif';ictx.fillText('km/h',112,155);ictx.font='bold 47px monospace';ictx.fillText(gear===-1?'R':String(gear),365,85);ictx.font='25px monospace';ictx.fillText(Math.round(rpm)+' RPM',365,132);displayTexture.needsUpdate=true;
  }
  function updateDash() {
    const stamp=Math.round(Math.abs(driven.speed)*3.6)*100+Math.round(rpm/100);
    if(stamp!==displayStamp){drawSpeed(driven.speed);$("compactSpeed").textContent=Math.round(Math.abs(driven.speed)*3.6)+" km/h";displayStamp=stamp;}
    $('gearNumber').textContent=gear<0?'R':gear===0?'N':String(gear);$('rpmValue').textContent=String(Math.round(rpm/50)*50);
    $('parkFlag').classList.toggle('active',driven.parked);$('brakeFlag').classList.toggle('active',braking);
    const segments=Math.round(clamp((rpm-650)/5900,0,1)*18);[...rpmTrack.children].forEach((tick,i)=>tick.classList.toggle('lit',i<segments));
  }
  function floor(x,z) { return height(x,z); }
  const skateRails=[{a:[690,1670],b:[690,1676],height:.45},{a:[703,1670],b:[706.5,1670],height:.32}];
  const skateRailGroup=new T.Group();scene.add(skateRailGroup);
  for(const rail of skateRails){
    const [ax,az]=rail.a,[bx,bz]=rail.b,start=new V(ax,floor(ax,az)+rail.height,az),end=new V(bx,floor(bx,bz)+rail.height,bz),delta=end.clone().sub(start),mid=start.clone().add(end).multiplyScalar(.5);
    const mesh=part(skateRailGroup,cylinder,0x69757a,mid.x,mid.y,mid.z,.065,delta.length(),.065,0,satin);mesh.quaternion.setFromUnitVectors(new V(0,1,0),delta.normalize());
    for(const t of [.08,.5,.92]){const x=ax+(bx-ax)*t,z=az+(bz-az)*t;part(skateRailGroup,cylinder,0x69757a,x,floor(x,z)+rail.height/2,z,.06,rail.height,.06,0,satin);}
  }
  function skateFloor(x,z){
    return Math.max(floor(x,z)+rise(codeAt(x,z)),skateRampSurface(x,z));
  }
  function atSkatepark(car){return Math.hypot(car.x-692,car.z-1675)<40;}
  // Four tire contact samples define the local road plane. All motion is in metres and seconds.
  function terrainPose(car) {
    const c=Math.cos(car.heading),s=Math.sin(car.heading),halfWheelbase=(car.wheelbase??2.63)*.5,track=car.type==='moto'||car.type==='bike'?.22:1.55;
    const sample=(side,end)=>{
      const x=car.x+c*side+s*end,z=car.z-s*side+c*end;
      return floor(x,z)+rise(codeAt(x,z));
    };
    const fl=sample(-track/2,-halfWheelbase),fr=sample(track/2,-halfWheelbase),rl=sample(-track/2,halfWheelbase),rr=sample(track/2,halfWheelbase);
    return {ground:(fl+fr+rl+rr)/4,pitch:clamp(Math.atan2((fl+fr-rl-rr)/2,halfWheelbase*2),-.65,.65),roll:clamp(Math.atan2((fr+rr-fl-rl)/2,track),-.55,.55)};
  }
  function prepareDynamics(car) {
    const terrain=terrainPose(car),twoWheels=car.type==='moto'||car.type==='bike';
    if(!car.suspensionPivot){
      const pivot=new T.Group();car.root.add(pivot);pivot.add(car.body);
      car.centerOfMass=car.type==='skate'?.08:twoWheels?.56:.71;pivot.position.y=car.centerOfMass;car.body.position.y=-car.centerOfMass;car.suspensionPivot=pivot;
    }
    car.body.rotation.x=car.body.rotation.z=0;
    car.dynamics={...terrain,y:terrain.ground,vy:0,groundVelocity:0,heave:0,heaveVelocity:0,pitchRate:0,rollRate:0,yawRate:0,airborne:false,recovering:false,airTime:0};
    car.recoilX=car.recoilZ=0;
  }
  function resetDynamics(car) {
    if(!car.dynamics)return;
    car.dynamics=null;car.recoilX=car.recoilZ=0;
    car.suspensionPivot.rotation.set(0,0,0);car.body.rotation.x=car.body.rotation.z=0;
    if(car.type==='skate'||car.type==='bike'||car.type==='moto')car.body.rotation.y=0;
    if(car.frontFork)car.frontFork.rotation.y=0;if(car.tailPivot)car.tailPivot.rotation.y=0;
    if(car.asset){fleet.animate(car,0,0,false);return;}
    for(const wheel of car.wheels)wheel.steerPivot.position.y=car.frontFork&&wheel.front?car.wheelRadius-(car.bmxHead||car.motoHead).y:car.wheelRadius??.34;
  }
  function collisionImpulse(car,hit,strength) {
    if(strength<.5)return;
    const d=car.dynamics;if(!d)return;
    const side=hit.nx*Math.cos(car.heading)-hit.nz*Math.sin(car.heading),front=-hit.nx*Math.sin(car.heading)-hit.nz*Math.cos(car.heading);
    d.rollRate+=side*Math.min(6,strength*.32);d.pitchRate-=front*Math.min(5,strength*.23);
    d.yawRate+=side*front*Math.min(2,strength*.10);
    d.heaveVelocity+=Math.min(.8,strength*.08);
    if(strength>9){
      if(!d.airborne)d.airTime=0;
      d.airborne=true;d.vy=Math.max(d.vy,Math.min(6,(strength-7)*.32));
    }
    if(strength>14)d.recovering=true;
  }
  function updateDynamics(car,dt,longitudinal=0,lateral=0) {
    if(dt<=0)return 0;
    const d=car.dynamics,terrain=terrainPose(car),speed=Math.abs(car.speed),oldGround=d.ground;
    const groundVelocity=clamp((terrain.ground-oldGround)/dt,-15,15);
    const release=d.groundVelocity-groundVelocity;
    if(!d.airborne&&!d.recovering&&speed>4.5&&release>Math.max(1.1,dt*12)&&((d.groundVelocity>1.5)||(groundVelocity<-2.8&&oldGround-terrain.ground>.12))){
      d.airborne=true;d.airTime=0;d.vy=Math.max(0,d.groundVelocity);
      d.pitchRate+=Math.min(2.8,Math.max(0,release)*.26)*Math.sign(car.speed||1);
      d.rollRate+=clamp(lateral*.12,-2.0,2.0);
      if(d.vy>4)d.rollRate+=(Math.sign(d.rollRate)||Math.sign(steering)||1)*Math.min(3.2,d.vy*.45);
    }
    d.groundVelocity+=(groundVelocity-d.groundVelocity)*Math.min(1,dt*20);d.ground=terrain.ground;
    const twoWheels=car.type==='moto'||car.type==='bike';
    let landingImpact=0;
    const steps=Math.max(1,Math.ceil(dt/.012)),step=dt/steps;
    for(let i=0;i<steps;i++){
      const pitchError=physics.angle(d.pitch-terrain.pitch),rollError=physics.angle(d.roll-terrain.roll);
      if(Math.abs(pitchError)>1.05||Math.abs(rollError)>1.05)d.recovering=true;
      // Approximate the lowest corner of the rotated chassis relative to the road plane.
      const support=Math.max(0,(car.halfLength??2.14)*Math.abs(Math.sin(pitchError))+(car.halfWidth??.91)*Math.abs(Math.sin(rollError))*.85-car.centerOfMass*(1-Math.abs(Math.cos(pitchError)*Math.cos(rollError))));
      const ground=oldGround+(terrain.ground-oldGround)*(i+1)/steps;
      if(d.airborne){
        if(d.airTime<.65&&d.airTime+step>=.65&&d.y-ground>1.3&&Math.abs(d.rollRate)+Math.abs(d.pitchRate)<2){
          d.rollRate+=(Math.sign(d.rollRate)||Math.sign(lateral)||1)*2.8;
        }
        d.airTime+=step;d.vy-=9.81*step;d.y+=d.vy*step;
        d.pitch+=d.pitchRate*step;d.roll+=d.rollRate*step;
        d.pitchRate*=Math.exp(-step*.26);d.rollRate*=Math.exp(-step*.26);
        if(d.y<=ground+support&&d.vy>0)d.y=ground+support;
        if(d.y<=ground+support&&d.vy<=0){
          landingImpact=Math.max(landingImpact,-d.vy);
          d.y=ground+support;d.heave=0;d.heaveVelocity=-Math.min(1.6,landingImpact*.24);
          car.speed*=clamp(1-landingImpact*.045,.38,1);
          if(landingImpact>4.2||d.recovering){d.recovering=true;d.vy=Math.min(2.8,landingImpact*.27);d.airborne=d.vy>.65;}
          else d.airborne=false;
          if(!d.airborne)d.vy=0;
          d.pitchRate*=.62;d.rollRate*=.62;
        }
        continue;
      }
      const pitchTarget=terrain.pitch+clamp(longitudinal*.014,-.15,.15);
      const rollTarget=terrain.roll+clamp(lateral*(twoWheels?-.025:.011),twoWheels?-.36:-.18,twoWheels?.36:.18);
      if(d.recovering){
        const pitchDifference=physics.angle(terrain.pitch-d.pitch),rollDifference=physics.angle(terrain.roll-d.roll);
        d.pitchRate+=(pitchDifference*10-d.pitchRate*3.7)*step;
        d.rollRate+=(rollDifference*10-d.rollRate*3.7)*step;
        car.speed*=Math.exp(-step*2.7);
        if(Math.abs(pitchDifference)<.12&&Math.abs(rollDifference)<.12&&Math.abs(d.pitchRate)+Math.abs(d.rollRate)<.6)d.recovering=false;
      }else{
        d.pitchRate+=(physics.angle(pitchTarget-d.pitch)*32-d.pitchRate*8)*step;
        d.rollRate+=(physics.angle(rollTarget-d.roll)*36-d.rollRate*8)*step;
      }
      d.pitch=physics.angle(d.pitch+d.pitchRate*step);d.roll=physics.angle(d.roll+d.rollRate*step);
      d.heaveVelocity+=(-d.heave*62-d.heaveVelocity*11)*step;d.heave=clamp(d.heave+d.heaveVelocity*step,-.13,.21);
      const requiredSupport=d.recovering?support:0;
      d.y=ground+requiredSupport+d.heave;d.vy=0;
    }
    d.yawRate*=Math.exp(-dt*(d.airborne?.55:3.2));
    return landingImpact;
  }
  const physics=window.motrilTrafficPhysics;
  let respawnRemaining=0,protectionRemaining=0,hitOrigin=null,safeFoot=null,pendingImpact=0;
  function pointClear(x,z,traffic=true) {
    return physics.pointClear(x,z)&&(!traffic||!simulation.collision(x,z));
  }
  function collisionBodies() {return [...cars.values()].filter(car=>!car.carried).concat([...remoteCars].filter(car=>car.root.visible));}
  function otherCarAt(x,z,except,padding=.12) {return physics.carAt(x,z,except,padding);}
  function carClear(car,x,z,heading,traffic=true) {
    return physics.staticClear(x,z,heading,car)&&!physics.contact(car,x,z,heading,traffic?.035:0,false);
  }
  function resetLife() {respawnRemaining=0;protectionRemaining=0;hitOrigin=null;safeFoot=null;$('respawnOverlay').hidden=true;document.body.classList.remove('respawning');}
  function hitPlayer() {
    if(driven||respawnRemaining>0||protectionRemaining>0||!walking)return false;
    stopItemUse();
    window.motrilProfile?.damage(10000);
    hitOrigin=cam.position.clone();respawnRemaining=.90;resetMotion();keys.clear();drag=null;
    $('respawnOverlay').hidden=false;document.body.classList.add('respawning');window.motrilGameAudio?.pedestrianHit();
    return true;
  }
  function checkPlayerHit(body) {
    if((body.pace??Math.abs(body.speed))>2.2&&!driven&&walking&&jumpHeight<1.55&&Math.abs(cam.position.y-height(body.x,body.z))<4&&physics.contains(body,cam.position.x,cam.position.z,.23))hitPlayer();
  }
  function safePosition(x,z) {
    return physics.pointClear(x,z)&&!physics.carAt(x,z,null,1.15)&&!simulation.collision(x,z);
  }
  function findRespawn(origin) {
    let fallback=null;
    for(let distance=3.5;distance<=30;distance+=1.75)for(let i=0;i<24;i++){
      const a=i*Math.PI/12,x=origin.x+Math.cos(a)*distance,z=origin.z+Math.sin(a)*distance;
      if(!safePosition(x,z)||Math.abs(height(x,z)-height(origin.x,origin.z))>4)continue;
      const point=new V(x,height(x,z)+1.7,z);
      if(codeAt(x,z)>=200)return point;
      if(!fallback)fallback=point;
    }
    if(safeFoot&&safePosition(safeFoot.x,safeFoot.z))return safeFoot.clone();
    return fallback;
  }
  function finishRespawn(p) {
    const origin=hitOrigin||p;let point=findRespawn(origin);
    if(!point){enter(502,1272,-1.38);point=findRespawn(cam.position);}
    if(point)p.copy(point);
    resetMotion();keys.clear();respawnRemaining=0;protectionRemaining=3;hitOrigin=null;
    window.motrilProfile?.recover();
    $('respawnOverlay').hidden=true;document.body.classList.remove('respawning');
  }
  function velocityOf(car) {const c=Math.cos(car.heading),s=Math.sin(car.heading);return {vx:-s*car.speed+c*lateralSpeed,vz:-c*car.speed-s*lateralSpeed};}
  function setVelocity(car,vx,vz) {const c=Math.cos(car.heading),s=Math.sin(car.heading);car.speed=clamp(-vx*s-vz*c,-(car.reverse??7.8),car.maxSpeed??27.8);lateralSpeed=clamp(vx*c-vz*s,-5,5);}
  function receiveImpact(car,hit,strength) {
    if(car===driven&&car.type==='skate'){if(strength>2)fallSkate(car,strength);return;}
    if(car===driven&&car.type==='bike'){if(strength>2.3)fallBmx(car,strength);return;}
    if(car===driven&&car.type==='moto'){if(strength>3.0)fallBmx(car,strength);return;}
    if(car!==driven){
      if(!cars.has(car.id)||cars.get(car.id)!==car||strength<1)return;
      if(!car.dynamics)prepareDynamics(car);
      car.recoilX+=hit.nx*Math.min(5,strength*.24);car.recoilZ+=hit.nz*Math.min(5,strength*.24);
      collisionImpulse(car,hit,strength);physics.separate(car,hit,car.heading,.24);return;
    }
    if(car.contactCooldown>0)return;
    const {vx,vz}=velocityOf(car),response=physics.response(vx,vz,hit);
    const recoil=Math.min(2.4,Math.max(.7,strength*.19));
    setVelocity(car,response.vx+hit.nx*recoil,response.vz+hit.nz*recoil);
    physics.separate(car,hit,car.heading,.24);car.contactCooldown=.38;car.contactNormal=hit;car.contactHold=1.1;
    pendingImpact=Math.max(pendingImpact,strength);collisionImpulse(car,hit,strength);
  }
  function placeCar(id,p,mobile=false) {
    const existing=cars.get(id);
    if(existing&&(!mobile||Math.hypot(existing.x-p.x,existing.z-p.z)<45))return;
    if(mobile&&nearest())return;
    parkedNear(p,true);
    if([...cars.values()].some(c=>!c.carried&&c.type==='car'&&Math.hypot(c.x-p.x,c.z-p.z)<16))return;
    const asset=existing?.asset||fleet.choose(id);
    const candidates=[];
    for(const [kind,width,,line,area] of roadIndex.query(p.x,p.z,70)) {
      if(area||kind===2||width<3.6)continue;
      for(let j=1;j<line.length;j++) {
        const [ax,az]=line[j-1],[bx,bz]=line[j], dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
        if(len<5)continue;
        const ux=dx/len,uz=dz/len,near=clamp((p.x-ax)*ux+(p.z-az)*uz,2.5,len-2.5);
        for(const offset of [0,5,-5,10,-10,20,-20,30,-30]) {
          const d=near+offset; if(d<2.5||d>len-2.5)continue;
          for(const side of [1,-1]) {
            const x=ax+ux*d-uz*side*(width*.5+.65),z=az+uz*d+ux*side*(width*.5+.65);
            const distance=Math.hypot(x-p.x,z-p.z); if(distance<7||distance>68)continue;
            candidates.push({x,z,heading:Math.atan2(-ux,-uz),score:distance+(side===0?8:0)});
          }
        }
      }
    }
    // The regional relief sometimes lacks road geometry (for example Salobreña).
    for(let distance=10;distance<=42;distance+=4)for(let i=0;i<16;i++) {
      const heading=i*Math.PI/8,x=p.x+Math.sin(heading)*distance,z=p.z+Math.cos(heading)*distance;
      candidates.push({x,z,heading,score:distance+90});
    }
    candidates.sort((a,b)=>a.score-b.score);
    const spot=candidates.find(c=>![0,1.8,-1.8].some(t=>{
      const surface=codeAt(c.x+Math.sin(c.heading)*t,c.z+Math.cos(c.heading)*t);
      return surface>=100&&surface<200;
    })&&carClear(existing||asset,c.x,c.z,c.heading,false)&&[2.2,-2.2].some(side=>pointClear(c.x+Math.cos(c.heading)*side,c.z-Math.sin(c.heading)*side,false)));
    if(!spot)return false;
    if(existing){
      resetDynamics(existing);Object.assign(existing,spot,{speed:0,parked:true,used:false});
      renderCar(existing);return true;
    }
    const visual=fleet.create(asset);scene.add(visual.root);
    const car={id,...spot,...visual,speed:0,parked:true,used:false};
    car.root.userData.drivable=id; cars.set(id,car); renderCar(car); return true;
  }
  function renderCar(car) {
    if(car.carried)return;
    const d=car.dynamics;
    car.root.position.set(car.x,d?d.y:car.type==='skate'||car.type==='bike'||car.type==='moto'?skateFloor(car.x,car.z):floor(car.x,car.z),car.z);car.root.rotation.y=car.heading;
    if(car.asset&&!d){
      const pose=terrainPose(car);
      car.root.position.y=pose.ground;
      car.root.rotation.set(pose.pitch,car.heading,pose.roll,'YXZ');
    }else if(car.asset)car.root.rotation.set(0,car.heading,0);
    if(d)car.suspensionPivot.rotation.set(d.pitch,0,d.roll,'XYZ');
    car.root.visible=car!==driven||thirdPerson; car.marker.visible=car!==driven&&!car.used&&!car.slot;
  }
  function spawnVehicle(type,index) {
    const m=type==='catalog'?fleet.catalog[index]:type==='car'?fleet.catalog.find(m=>m.name==='sedan'):null;
    if(m)type=m.type;
    const config=m?{...fleet.specs(m),id:2000+m.index}:vehicleTypes[type];
    if(!config||!walking||flight||respawnRemaining>0)return {ok:false,message:'Selecciona una zona transitable.'};
    const p=cam.position,existing=cars.get(config.id),body=existing||config;
    if(existing&&existing===driven)return {ok:false,message:'Ya estás utilizando este vehículo.'};
    let spot=null;
    for(let distance=type==='car'?Math.max(3.5,config.halfLength+1.6):2.4;distance<=72&&!spot;distance+=1.2){
      for(let i=0;i<16&&!spot;i++){
        const heading=yaw+i*Math.PI/8,x=p.x-Math.sin(heading)*distance,z=p.z-Math.cos(heading)*distance;
        if(Math.abs(floor(x,z)-floor(p.x,p.z))>2.5)continue;
        if(!carClear(body,x,z,yaw)||simulation.collision(x,z))continue;
        const door=config.halfWidth+.69,px=x+Math.cos(yaw)*door,pz=z-Math.sin(yaw)*door;
        if(pointClear(px,pz)&&!otherCarAt(px,pz,existing,.32)&&Math.abs(floor(px,pz)-floor(x,z))<1.4)spot={x,z,heading:yaw};
      }
    }
    if(!spot)return {ok:false,message:'No hay espacio libre cerca. Acércate a una calle o plaza.'};
    const car=existing||{...config,type,id:config.id,...(m?fleet.create(m):type==='car'?model(colors[0]):type==='skate'?skateboardModel():type==='bike'?bmxModel():motocrossModel())};
    if(m&&!existing)scene.add(car.root);
    if(car.carried){scene.add(car.root);car.carried=false;car.root.rotation.set(0,0,0);}
    resetDynamics(car);Object.assign(car,spot,{speed:0,parked:true,used:false});
    car.root.userData.drivable=car.id;car.root.userData.vehicleType=type;
    cars.set(car.id,car);selectedVehicle=car;if(type==='skate')updateSkateBoard();if(type==='bike')updateBmxBike();if(type==='moto')updateMotocrossBike();renderCar(car);dirty=true;
    return {ok:true,message:`${config.label} disponible a ${Math.round(Math.hypot(p.x-car.x,p.z-car.z))} m.`};
  }
  function nearest() {
    let candidate=null,distance=2.65;
    for(const car of [...cars.values(),...simulation.agents.filter(a=>a.car&&!a.hit)]){
      if(car.carried||Math.abs(cam.position.y-floor(car.x,car.z))>3.5)continue;
      const dx=car.x-cam.position.x,dz=car.z-cam.position.z,c=Math.cos(car.heading),s=Math.sin(car.heading);
      const side=Math.abs(dx*c-dz*s)-(car.halfWidth??.91),end=Math.abs(dx*s+dz*c)-(car.halfLength??2.14);
      const d=Math.hypot(Math.max(0,side),Math.max(0,end));
      const facing=(-dx*Math.sin(yaw)-dz*Math.cos(yaw))/Math.max(.01,Math.hypot(dx,dz));
      const score=d-.65*facing-(car===selectedVehicle ? .32 : 0);
      if(car===selectedVehicle&&d<1.1&&facing>.45)return car;
      if(d<2.8&&score<distance){candidate=car;distance=score;}
    }
    return candidate;
  }
  function park() {
    if(!driven)return;
    if(driven.type==='skate')finishSkateSession(driven);
    if(driven.type==='bike'||driven.type==='moto')finishBmxSession(driven);
    driven.speed=0; driven.parked=true; const previous=driven; driven=null;resetDynamics(previous);
    thirdPerson=false; chasePosition=null; renderCar(previous); cockpit.visible=false; headlightRig.visible=false; lookOffset=0; steering=throttleLevel=lateralSpeed=pendingImpact=impact=0; rpm=850;gear=1;shiftTime=0;cam.fov=65; cam.updateProjectionMatrix();
  }
  function resetMotion() { jumpHeight=jumpVelocity=footVX=footVZ=footDistance=walkDirection=landingBlend=0; }
  function toggle() {
    if(!walking||respawnRemaining>0)return;
    if(driven) {
      if(Math.abs(driven.speed)>1.2||driven.dynamics?.airborne||driven.dynamics?.recovering) { $('vehicleStatus').textContent='Espera a que el vehículo esté detenido y estable'; return; }
      const car=driven,c=Math.cos(car.heading),s=Math.sin(car.heading);
      let exit=null;
      const sideDistance=(car.halfWidth??.91)+.69,endDistance=(car.halfLength??2.14)+.76;
      for(const [side,end] of [[-sideDistance,0],[sideDistance,0],[-sideDistance-.6,0],[sideDistance+.6,0],[0,endDistance],[0,-endDistance]]) {
        const x=car.x+c*side+s*end,z=car.z-s*side+c*end;
        if(pointClear(x,z)&&!otherCarAt(x,z,null,.25)&&Math.abs(floor(x,z)-floor(car.x,car.z))<1.5) {exit={x,z};break;}
      }
      if(!exit) { $('vehicleStatus').textContent='No hay espacio para salir. Mueve el coche.'; return; }
      park(); resetMotion(); yaw=car.heading; pitch=0; cam.position.set(exit.x,floor(exit.x,exit.z)+1.7,exit.z);protectionRemaining=1.5; return;
    }
    let car=nearest();
    if(!car||car.dynamics?.airborne||car.dynamics?.recovering)return;
    if(jumpHeight>.08)return;
    stopItemUse();
    const speed=car.car?car.pace:0;
    if(car.car)car=takeTraffic(car);
    if(!car)return;
    if(car.slot)car.slot.claimed=true;
    selectedVehicle=null;
    resetMotion(); driven=car; car.used=true; car.parked=false; car.speed=speed;car.contactCooldown=0;car.contactNormal=null;car.contactHold=0;thirdPerson=true;chasePosition=null;steering=throttleLevel=lateralSpeed=0;rpm=850;gear=1;shiftTime=0;displayStamp=-1;hood.material.color.setHex(colors[car.id%colors.length]);
    prepareDynamics(car);if(car.type==='skate')startSkate(car);if(car.type==='bike'||car.type==='moto')startBmx(car);lookOffset=0; yaw=lastYaw=car.heading; pitch=0; cam.fov=65; cam.updateProjectionMatrix();
    cam.position.set(car.x,floor(car.x,car.z)+1.33,car.z); cockpit.visible=false; renderCar(car);
    $('cameraToggle').textContent='V · Exterior';
  }
  function jumpOrBrake() {
    if(driven?.type==='skate'){if(!driven.dynamics.airborne&&!driven.skate.fall&&!driven.skate.charge)driven.skate.charge=.001;return;}
    if(driven?.type==='bike'||driven?.type==='moto'){const s=rideState(driven);if(!driven.dynamics.airborne&&!s.fall&&!s.charge)s.charge=.001;return;}
    if(!driven&&respawnRemaining<=0&&jumpHeight===0)jumpVelocity=6.1;
  }
  function parkingBrake() {
    if(!driven)return;
    driven.parked=!driven.parked;
  }
  function viewChange() {
    if(!driven||(driven.type&&driven.type!=='car'))return;
    thirdPerson=!thirdPerson;chasePosition=null;lookOffset=0;pitch=0;lastYaw=yaw=driven.heading;
    cam.fov=thirdPerson?65:76;cam.updateProjectionMatrix();renderCar(driven);cockpit.visible=!thirdPerson;
    $('cameraToggle').textContent=thirdPerson?'V · Exterior':'V · Cabina';
  }
  function startSkate(car){
    const d=car.dynamics,ground=skateFloor(car.x,car.z);d.ground=d.y=ground;d.pitch=d.roll=0;
    car.skate={charge:0,pushTime:0,pushDelay:0,fall:0,jump:null,spin:0,flip:0,manual:0,grind:null,balance:0,surfaceVelocity:0,combo:0,multiplier:0,comboTime:0,comboPark:false,distance:0,saveTime:0,lastTrick:'',lastTrickTime:0,stance:1};
  }
  function bankSkateCombo(car){
    const s=car.skate;if(!s?.combo)return;
    window.motrilProfile?.skateProgress({points:s.combo,combo:s.combo,challenges:s.combo>=1200&&s.comboPark?['park']:[]});
    s.combo=0;s.multiplier=0;s.comboTime=0;s.comboPark=false;
  }
  function finishSkateSession(car){
    if(!car.skate)return;
    if(!car.dynamics?.airborne&&!car.skate.fall)bankSkateCombo(car);
    if(car.skate.distance>0)window.motrilProfile?.skateProgress({distance:car.skate.distance});
    car.skate=null;
  }
  function flushSkateProgress(){
    if(driven?.type!=='skate'||!driven.skate)return;
    const s=driven.skate;if(!driven.dynamics.airborne&&!s.fall)bankSkateCombo(driven);
    if(s.distance>0){window.motrilProfile?.skateProgress({distance:s.distance});s.distance=0;s.saveTime=0;}
  }
  function scoreSkate(car,name,points,challenges=[]){
    const s=car.skate;s.multiplier=Math.min(8,s.multiplier+1);s.combo+=Math.round(points*s.multiplier);s.comboTime=3;s.comboPark||=atSkatepark(car);s.lastTrick=name;s.lastTrickTime=2.2;
    for(const [id,x,z,radius] of [['plaza',502,1272,45],['puerto',164,3610,85],['poniente',-629,3694,85]])if(Math.hypot(car.x-x,car.z-z)<radius)challenges.push(id);
    window.motrilProfile?.skateProgress({tricks:[name],challenges});
  }
  function fallSkate(car,strength=3){
    const s=car.skate,d=car.dynamics;if(!s||s.fall)return;
    s.fall=1.35;s.charge=0;s.jump=null;s.grind=null;s.manual=0;s.combo=s.multiplier=s.comboTime=0;s.comboPark=false;s.lastTrick='Caída · combo perdido';s.lastTrickTime=2;d.airborne=false;d.recovering=true;d.vy=0;car.speed*=.23;
    window.motrilProfile?.skateProgress({fall:true});window.motrilProfile?.damage(Math.max(100,Math.round(strength*180)));impact=Math.max(impact,strength);
  }
  function finishManual(car){const s=car.skate;if(s.manual>.55)scoreSkate(car,'Manual',Math.round(s.manual*90),s.manual>=4?['balance']:[]);s.manual=0;s.balance=0;}
  function endGrind(car,launch=true){
    const s=car.skate;if(!s.grind)return;
    const grinding=s.grind;if(grinding.time>.30)scoreSkate(car,grinding.kind,Math.round(grinding.time*120)+100,['rail']);
    s.grind=null;s.balance=0;
    if(launch){car.dynamics.airborne=true;car.dynamics.vy=1.35;s.jump={base:null,flipTarget:0,spinTarget:0,shove:false,elapsed:0};s.spin=s.flip=0;}
  }
  function releaseSkateJump(){
    const car=driven;if(car?.type!=='skate')return;
    const s=car.skate,d=car.dynamics;if(!s.charge||s.fall||d.airborne){s.charge=0;return;}
    if(s.manual)finishManual(car);if(s.grind)endGrind(car,false);
    const charge=clamp(s.charge/.65,0,1);s.charge=0;s.spin=s.flip=0;
    s.jump={base:keys.has('KeyS')?'Nollie':'Ollie',flipTarget:0,spinTarget:0,shove:false,elapsed:0};
    d.airborne=true;d.vy=3.6+charge*2.7;d.y=Math.max(d.y,skateFloor(car.x,car.z)+.015);s.balance=0;
  }
  function cancelSkateCharge(){if(driven?.skate)driven.skate.charge=0;}
  function skateAction(code){
    const car=driven;if(code==='KeyR'){collectSkate();return;}
    if(car?.type!=='skate'||!car.skate?.jump||!car.dynamics.airborne||car.skate.fall)return;
    const jump=car.skate.jump;
    if(code==='KeyZ'||code==='KeyX'){if(!jump.flipTarget)jump.flipTarget=code==='KeyZ'?Math.PI*2:-Math.PI*2;}
    if(code==='KeyQ'||code==='KeyE'){
      const direction=code==='KeyQ'?-1:1;jump.shove=jump.shove||keys.has('ShiftLeft');
      jump.spinTarget=clamp(jump.spinTarget+direction*(jump.shove&&jump.flipTarget?Math.PI*2:Math.PI),-Math.PI*2,Math.PI*2);
    }
  }
  function collectSkate(){
    const board=cars.get(vehicleTypes.skate.id);if(!board)return;
    if(board.carried){spawnVehicle('skate');return;}
    if(driven===board){if(board.dynamics.airborne||board.skate.fall||Math.abs(board.speed)>1.3)return;toggle();if(driven)return;}
    else if(driven||Math.hypot(board.x-cam.position.x,board.z-cam.position.z)>2.8)return;
    board.carried=true;board.root.visible=true;board.marker.visible=false;avatarLimbs[0].forearm.add(board.root);board.root.position.set(-.16,-.19,0);board.root.rotation.set(Math.PI/2,0,-.15);selectedVehicle=null;dirty=true;
  }
  function closestRail(car){
    if(!keys.has('KeyF')||car.speed<1.3)return null;
    const d=car.dynamics;
    for(const rail of skateRails){
      const [ax,az]=rail.a,[bx,bz]=rail.b,dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,t=clamp((car.x-ax)*ux+(car.z-az)*uz,0,length),x=ax+ux*t,z=az+uz*t;
      if(Math.hypot(car.x-x,car.z-z)<.66&&Math.abs(d.y-floor(x,z)-rail.height)<.65)return {ax,az,ux,uz,length,t,height:rail.height,direction:(-Math.sin(car.heading)*ux-Math.cos(car.heading)*uz)>=0?1:-1,time:0,kind:keys.has('ShiftLeft')?'Boardslide':'50-50 grind'};
    }
    const c=Math.cos(car.heading),s=Math.sin(car.heading),left=codeAt(car.x-c*.36,car.z+s*.36),right=codeAt(car.x+c*.36,car.z-s*.36);
    if((left>=200)!==(right>=200)&&d.y-d.ground<.70)return {ax:car.x,az:car.z,ux:-s,uz:-c,length:4,t:0,height:.175,direction:1,time:0,kind:keys.has('ShiftLeft')?'Boardslide':'50-50 grind',curb:true};
    return null;
  }
  function landSkate(car,verticalSpeed){
    const s=car.skate,d=car.dynamics,jump=s.jump;d.airborne=false;d.vy=0;s.jump=null;
    if(jump){
      const error=Math.abs(s.flip-jump.flipTarget)+Math.abs(s.spin-jump.spinTarget);
      if(error>.48||verticalSpeed>8.6){fallSkate(car,Math.max(3,verticalSpeed));s.flip=s.spin=0;return;}
      let name=jump.base,points=100;
      if(jump.flipTarget&&jump.shove&&Math.abs(jump.spinTarget)>5){name='Tre flip';points=800;}
      else if(jump.flipTarget){name=jump.flipTarget>0?'Kickflip':'Heelflip';points=350;if(jump.spinTarget){name+=' + '+(Math.abs(jump.spinTarget)>5?'360':'180');points+=Math.abs(jump.spinTarget)>5?500:250;}}
      else if(jump.spinTarget){name=jump.shove?'Pop shove-it':Math.abs(jump.spinTarget)>5?'360':'180';points=jump.shove?300:Math.abs(jump.spinTarget)>5?500:250;}
      if(name)scoreSkate(car,name,points);if(!jump.shove&&Math.abs(jump.spinTarget)>2&&Math.abs(jump.spinTarget)<4)s.stance*=-1;
    }
    s.flip=s.spin=0;impact=Math.max(impact,verticalSpeed*.45);
  }
  function skateMotion(p,dt){
    const car=driven,s=car.skate,d=car.dynamics,steps=Math.max(1,Math.ceil(dt/.012)),step=dt/steps;impact=pendingImpact;pendingImpact=0;
    braking=keys.has('KeyS');steering=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));throttleLevel=Number(keys.has('KeyW'));
    for(let i=0;i<steps;i++){
      s.lastTrickTime=Math.max(0,s.lastTrickTime-step);s.saveTime+=step;s.pushTime=Math.max(0,s.pushTime-step);s.pushDelay=Math.max(0,s.pushDelay-step);
      if(s.comboTime>0&&!d.airborne&&!s.manual&&!s.grind){s.comboTime-=step;if(s.comboTime<=0)bankSkateCombo(car);}
      if(s.fall){s.fall=Math.max(0,s.fall-step);car.speed=approach(car.speed,0,step*7);d.ground=skateFloor(car.x,car.z);d.y=approach(d.y,d.ground,step*7);d.roll=Math.sin(s.fall/1.35*Math.PI/2)*1.25;d.pitch=-d.roll*.23;if(!s.fall){d.recovering=false;d.roll=d.pitch=0;d.y=d.ground;}continue;}
      const forwardX=-Math.sin(car.heading),forwardZ=-Math.cos(car.heading),ground=skateFloor(car.x,car.z);
      const slope=(skateFloor(car.x+forwardX*.5,car.z+forwardZ*.5)-skateFloor(car.x-forwardX*.5,car.z-forwardZ*.5));
      if(s.charge){if(!keys.has('Space')){releaseSkateJump();}else s.charge=Math.min(.65,s.charge+step);}
      if(!d.airborne&&!s.grind){
        if(keys.has('KeyW')&&s.pushDelay<=0&&!s.manual){s.pushTime=.34;s.pushDelay=.58;car.speed=Math.min(car.maxSpeed,car.speed+1.26);}
        const road=codeAt(car.x,car.z),drag=(road>=200?.25:road>=100?.16:.65)*(keys.has('ShiftLeft')?.68:1);
        car.speed=clamp(car.speed-step*(slope*5.2+drag+(braking?4.7:0)),0,car.maxSpeed);
        const manual=keys.has('KeyM')&&car.speed>.7;
        if(manual){s.manual+=step;s.balance+=step*(Math.sin(s.manual*2.3)*.65+Math.min(.6,s.manual*.16)+slope*.4+steering*1.35);if(Math.abs(s.balance)>1){fallSkate(car);continue;}}
        else if(s.manual)finishManual(car);
        if(!s.manual)car.heading=physics.angle(car.heading-steering*step*(.46+Math.min(car.speed,5)*.24));
        d.roll+=(clamp(steering*car.speed*.055,-.42,.42)-d.roll)*Math.min(1,step*8);
      }
      if(s.grind){
        const g=s.grind;g.time+=step;s.balance+=step*(Math.sin(g.time*2.7)*.8+Math.min(.7,g.time*.18)+steering*1.6);
        if(Math.abs(s.balance)>1){fallSkate(car);continue;}
        const previous=g.t;g.t+=g.direction*car.speed*step;car.speed=Math.max(.6,car.speed-step*.48);
        car.x=g.ax+g.ux*clamp(g.t,0,g.length);car.z=g.az+g.uz*clamp(g.t,0,g.length);d.y=floor(car.x,car.z)+g.height;d.ground=skateFloor(car.x,car.z);s.distance+=Math.abs(g.t-previous);d.roll=s.balance*.24;
        if(!keys.has('KeyF')||g.t<=0||g.t>=g.length)endGrind(car);continue;
      }
      const dx=-Math.sin(car.heading)*car.speed*step,dz=-Math.cos(car.heading)*car.speed*step,x=car.x+dx,z=car.z+dz;
      const contact=physics.contact(car,x,z,car.heading);
      const pedestrian=!d.airborne&&simulation.agents.some(person=>!person.car&&!person.hit&&Math.hypot(person.x-x,person.z-z)<.48);
      const nextGround=skateFloor(x,z),highStep=nextGround-ground>.23&&(!d.airborne||d.y<nextGround-.16);
      if(contact||pedestrian||highStep||!physics.staticClear(x,z,car.heading,car)){if(car.speed>2.1)fallSkate(car,car.speed);else car.speed=0;continue;}
      car.x=x;car.z=z;s.distance+=Math.hypot(dx,dz);
      const surfaceVelocity=(nextGround-ground)/step;
      if(!d.airborne&&car.speed>.4&&(ground-nextGround>.09||(car.speed>3&&s.surfaceVelocity>1.4&&s.surfaceVelocity-surfaceVelocity>.9))){d.airborne=true;d.vy=clamp(s.surfaceVelocity,.45,4.2);d.y=ground;s.jump={base:null,flipTarget:0,spinTarget:0,shove:false,elapsed:0};s.spin=s.flip=0;}
      if(!d.airborne)s.surfaceVelocity+=(surfaceVelocity-s.surfaceVelocity)*Math.min(1,step*20);
      if(d.airborne){
        d.vy-=9.81*step;d.y+=d.vy*step;
        const jump=s.jump;if(jump){jump.elapsed+=step;s.spin=approach(s.spin,jump.spinTarget,step*8.6);s.flip=approach(s.flip,jump.flipTarget,step*12.7);}
        const rail=closestRail(car);if(rail){s.grind=rail;s.jump=null;s.spin=s.flip=0;s.balance=0;d.airborne=false;d.vy=0;car.heading=physics.angle(Math.atan2(-rail.ux*rail.direction,-rail.uz*rail.direction));continue;}
        if(d.y<=nextGround&&d.vy<=0){const velocity=-d.vy;d.y=nextGround;landSkate(car,velocity);}
      }else{
        d.y=nextGround;d.pitch+=(clamp(Math.atan2(slope,1)+(s.manual?.24:0),-.65,.65)-d.pitch)*Math.min(1,step*12);
      }
      d.ground=nextGround;
    }
    if(s.saveTime>=4&&s.distance>0){window.motrilProfile?.skateProgress({distance:s.distance});s.distance=0;s.saveTime=0;}
    lookOffset=clamp(lookOffset,-1.3,1.3);yaw=car.heading+lookOffset;pitch=clamp(pitch,-.62,.50);p.set(car.x,d.y+1.48,car.z);cam.fov+=(65+Math.min(4,car.speed*.27)-cam.fov)*Math.min(1,dt*4);
    renderCar(car);car.body.rotation.y=s.spin+(s.grind?.kind==='Boardslide'?Math.PI/2:0);car.body.rotation.z=s.flip;car.body.rotation.x=s.jump?Math.sin(Math.min(Math.PI,s.jump.elapsed*8))*.30*(s.jump.base==='Nollie'?-1:1):s.charge?s.charge*(keys.has('KeyS')?.12:-.12):0;animateWheels(car,dt);cockpit.visible=headlightRig.visible=false;
  }
  function rideState(car){return car?.bmx||car?.motocross;}
  function rideProgress(car,event){if(car.type==='moto')window.motrilProfile?.motocrossProgress(event);else window.motrilProfile?.bmxProgress(event);}
  function startBmx(car){
    const d=car.dynamics,ground=skateFloor(car.x,car.z);d.ground=d.y=ground;d.pitch=d.roll=0;
    const state={charge:0,fall:0,jump:null,spin:0,bar:0,tail:0,flip:0,whip:0,table:0,compression:0,wheelie:0,wheeliePower:false,stoppie:0,drift:0,grind:null,balance:0,lift:0,slip:0,pedal:0,fakie:false,surfaceVelocity:0,combo:0,multiplier:0,comboTime:0,comboPark:false,distance:0,saveTime:0,lastTrick:'',lastTrickTime:0};
    if(car.type==='moto')car.motocross=state;else car.bmx=state;
  }
  function bankBmxCombo(car){const s=rideState(car);if(!s?.combo)return;rideProgress(car,{points:s.combo,combo:s.combo,challenges:s.combo>=(car.type==='moto'?1500:1200)&&s.comboPark?['park']:[]});s.combo=s.multiplier=s.comboTime=0;s.comboPark=false;}
  function flushBmxProgress(){const s=rideState(driven);if(!s)return;if(!driven.dynamics.airborne&&!s.fall)bankBmxCombo(driven);if(s.distance>0){rideProgress(driven,{distance:s.distance});s.distance=0;s.saveTime=0;}}
  function finishBmxSession(car){const s=rideState(car);if(!s)return;if(!car.dynamics.airborne&&!s.fall){finishBmxBalance(car);finishBmxDrift(car);if(s.grind)endBmxGrind(car,false);}flushBmxProgress();car.bmx=null;car.motocross=null;}
  function scoreBmx(car,name,points,challenges=[]){
    const s=rideState(car);s.multiplier=Math.min(8,s.multiplier+1);s.combo+=Math.round(points*s.multiplier);s.comboTime=3;s.comboPark||=atSkatepark(car);s.lastTrick=name;s.lastTrickTime=2.2;
    for(const [id,x,z,radius] of [['plaza',502,1272,45],['puerto',164,3610,85],['poniente',-629,3694,85]])if(Math.hypot(car.x-x,car.z-z)<radius)challenges.push(id);
    rideProgress(car,{tricks:[name],challenges});
  }
  function fallBmx(car,strength=3){
    const s=rideState(car),d=car.dynamics;if(!s||s.fall)return;
    s.fall=1.45;s.charge=0;s.jump=null;s.grind=null;s.wheelie=s.stoppie=s.drift=s.lift=s.spin=s.bar=s.tail=s.flip=s.whip=s.table=0;s.combo=s.multiplier=s.comboTime=0;s.comboPark=false;s.lastTrick='Caída · combo perdido';s.lastTrickTime=2;d.airborne=false;d.recovering=true;d.vy=0;car.speed*=.23;
    rideProgress(car,{fall:true});window.motrilProfile?.damage(Math.max(100,Math.round(strength*(car.type==='moto'?240:190))));impact=Math.max(impact,strength);
  }
  function finishBmxBalance(car){
    const s=rideState(car);
    if(s.wheelie>.55)scoreBmx(car,car.type==='moto'||s.wheeliePower?'Caballito':'Manual BMX',Math.round(s.wheelie*115)+80,s.wheelie>=4?['wheelie']:[]);
    if(s.stoppie>.35)scoreBmx(car,car.type==='moto'?'Invertido':'Stoppie',Math.round(s.stoppie*150)+100,car.type==='moto'&&s.stoppie>=1?['stoppie']:[]);
    s.wheelie=s.stoppie=0;s.wheeliePower=false;s.balance=0;
  }
  function finishBmxDrift(car){const s=rideState(car);if(s.drift>.45)scoreBmx(car,'Derrape',Math.round(s.drift*140)+80,s.drift>=2?['drift']:[]);s.drift=0;}
  function endBmxGrind(car,launch=true){const s=car.bmx;if(!s.grind)return;if(s.grind.time>.3)scoreBmx(car,'Peg grind',Math.round(s.grind.time*140)+120,['rail']);s.grind=null;s.balance=0;if(launch){car.dynamics.airborne=true;car.dynamics.vy=1.6;s.jump={base:null,spinTarget:0,barTarget:0,tailTarget:0,flipTarget:0,noHands:false,elapsed:0};}}
  function releaseBmxJump(){
    const car=driven,s=rideState(car);if(!s)return;
    const d=car.dynamics;if(!s.charge||s.fall||d.airborne){s.charge=0;return;}
    finishBmxBalance(car);finishBmxDrift(car);if(s.grind)endBmxGrind(car,false);
    const charge=clamp(s.charge/.65,0,1);s.charge=0;s.spin=s.bar=s.tail=s.flip=0;s.lift=0;
    s.jump={base:car.type==='moto'?'Salto':'Bunny hop',spinTarget:0,barTarget:0,tailTarget:0,flipTarget:0,noHands:false,elapsed:0};d.airborne=true;d.vy=car.type==='moto'?2.9+charge*2.8+Math.min(1.0,car.speed*.06):3.35+charge*2.7;d.y=Math.max(d.y,skateFloor(car.x,car.z)+.015);s.balance=0;s.whip=s.table=0;
  }
  function cancelBmxCharge(){const s=rideState(driven);if(s)s.charge=0;}
  function bmxAction(code){
    const car=driven,s=rideState(car);if(!s?.jump||!car.dynamics.airborne||s.fall)return;
    const jump=s.jump;
    if(car.type==='moto'){
      if((code==='KeyQ'||code==='KeyE')&&!jump.whipAt){jump.whipAt=jump.elapsed||.001;jump.whipDirection=code==='KeyQ'?-1:1;}
      if(code==='KeyZ'&&!jump.tableAt)jump.tableAt=jump.elapsed||.001;
      if((code==='KeyC'||code==='KeyX')&&!jump.flipTarget)jump.flipTarget=code==='KeyC'?Math.PI*2:-Math.PI*2;
      if(code==='KeyH'&&!jump.noHands){jump.noHands=true;jump.noHandsAt=jump.elapsed;}
      if(code==='KeyF'&&!jump.supermanAt)jump.supermanAt=jump.elapsed||.001;
      if(code==='KeyG'&&!jump.nacAt)jump.nacAt=jump.elapsed||.001;
      return;
    }
    if(code==='KeyQ'||code==='KeyE')jump.spinTarget=clamp(jump.spinTarget+(code==='KeyQ'?-Math.PI:Math.PI),-Math.PI*2,Math.PI*2);
    if(code==='KeyZ'&&!jump.barTarget)jump.barTarget=Math.PI*2;
    if(code==='KeyX'&&!jump.tailTarget)jump.tailTarget=Math.PI*2;
    if(code==='KeyC'&&!jump.flipTarget)jump.flipTarget=Math.PI*2;
    if(code==='KeyH'&&!jump.noHands){jump.noHands=true;jump.noHandsAt=jump.elapsed;}
  }
  function landBmx(car,verticalSpeed){
    const s=rideState(car),d=car.dynamics,jump=s.jump;d.airborne=false;d.vy=0;s.jump=null;
    if(jump){
      const error=Math.abs(s.spin-jump.spinTarget)+Math.abs(s.bar-jump.barTarget)+Math.abs(s.tail-jump.tailTarget)+Math.abs(s.flip-jump.flipTarget);
      const unfinished=[['whipAt',.52],['tableAt',.56],['supermanAt',.60],['nacAt',.55]].some(([name,duration])=>jump[name]&&jump.elapsed-jump[name]<duration);
      if(error>.55||verticalSpeed>(car.type==='moto'?10.2:8.6)||unfinished||(jump.noHands&&jump.elapsed-jump.noHandsAt<(car.type==='moto'?.58:.32))){fallBmx(car,Math.max(3,verticalSpeed));return;}
      const names=[];let points=0;
      if(jump.barTarget){names.push('Barspin');points+=350;}if(jump.tailTarget){names.push('Tailwhip');points+=600;}if(jump.flipTarget){names.push(jump.flipTarget>0?'Backflip':'Frontflip');points+=800;}if(jump.noHands){names.push('No-hander');points+=300;}
      if(jump.whipAt){names.push('Whip');points+=350;}if(jump.tableAt){names.push('Tabletop');points+=400;}if(jump.supermanAt){names.push('Superman');points+=600;}if(jump.nacAt){names.push('Nac-nac');points+=450;}
      if(jump.spinTarget){const full=Math.abs(jump.spinTarget)>5;names.push(full?'360':'180');points+=full?500:250;}
      if(!names.length&&jump.base){names.push(jump.base);points=100;}
      if(names.length)scoreBmx(car,names.join(' + '),points,car.type==='moto'&&jump.flipTarget?['flip']:[]);
      if(Math.abs(jump.spinTarget)>2&&Math.abs(jump.spinTarget)<4){car.heading=physics.angle(car.heading+jump.spinTarget);s.fakie=!s.fakie;}
    }
    s.spin=s.bar=s.tail=s.flip=s.whip=s.table=0;s.compression=Math.min(.14,verticalSpeed*.019);impact=Math.max(impact,verticalSpeed*.45);
  }
  function bmxMotion(p,dt){
    const car=driven,s=rideState(car),d=car.dynamics,moto=car.type==='moto',steps=Math.max(1,Math.ceil(dt/.012)),step=dt/steps;impact=pendingImpact;pendingImpact=0;
    steering=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));braking=keys.has('KeyS')||keys.has('ShiftLeft')||keys.has('KeyN');throttleLevel=moto?approach(throttleLevel,Number(keys.has('KeyW')),dt*3.5):Number(keys.has('KeyW'));
    for(let i=0;i<steps;i++){
      s.lastTrickTime=Math.max(0,s.lastTrickTime-step);s.saveTime+=step;
      if(s.comboTime>0&&!d.airborne&&!s.wheelie&&!s.stoppie&&!s.drift&&!s.grind){s.comboTime-=step;if(s.comboTime<=0)bankBmxCombo(car);}
      if(s.fall){s.fall=Math.max(0,s.fall-step);car.speed=approach(car.speed,0,step*6);d.ground=skateFloor(car.x,car.z);d.y=approach(d.y,d.ground,step*7);d.roll=Math.sin(s.fall/1.45*Math.PI/2)*1.3;d.pitch=0;if(!s.fall){d.recovering=false;d.roll=0;d.y=d.ground;}continue;}
      const direction=s.fakie?-1:1,forwardX=-Math.sin(car.heading)*direction,forwardZ=-Math.cos(car.heading)*direction,ground=skateFloor(car.x,car.z),halfBase=car.wheelbase*.5,slope=skateFloor(car.x+forwardX*halfBase,car.z+forwardZ*halfBase)-skateFloor(car.x-forwardX*halfBase,car.z-forwardZ*halfBase);
      if(s.charge){if(!keys.has('Space'))releaseBmxJump();else s.charge=Math.min(.65,s.charge+step);}
      if(!d.airborne&&!s.grind){
        const cruising=keys.has('KeyW')&&!keys.has('KeyN')&&!(moto&&car.parked),drifting=keys.has('ShiftLeft')&&car.speed>(moto?4:2.7)&&Math.abs(steering)>.5&&!s.wheelie&&!s.stoppie;
        const road=codeAt(car.x,car.z),drag=moto?(road>=100?.42:.75)+car.speed*.036+car.speed*car.speed*.0015:road>=200?.33:road>=100?.23:.85;
        const pedalForce=cruising?(s.fakie?-2.8:moto?Math.max(2.4,8.5-car.speed*.22)*throttleLevel:Math.max(.7,3.8-car.speed*.25)):0;
        car.speed=clamp(car.speed+step*(pedalForce-slope*(moto?3.5:4.4)-drag-(keys.has('KeyS')?(moto?7.4:4.7):0)-(drifting?(moto?1.45:.65):0)-(moto&&car.parked?10:0)),0,car.maxSpeed);
        if(s.fakie&&cruising&&car.speed<.25)s.fakie=false;
        if(cruising)s.pedal+=step*(3.7+Math.min(car.speed,9)*.58);
        const wheelie=keys.has('KeyM')&&car.speed>(moto?2.0:1.0),stoppie=keys.has('KeyN')&&car.speed>(moto?1.6:1.1)&&!wheelie;
        if(wheelie||stoppie){
          if((wheelie&&s.stoppie)||(stoppie&&s.wheelie))finishBmxBalance(car);
          if(wheelie){s.wheelie+=step;s.wheeliePower||=cruising;}else {s.stoppie+=step;car.speed=Math.max(0,car.speed-step*(moto?4.2:1.65));}
          const time=wheelie?s.wheelie:s.stoppie;s.balance+=step*(Math.sin(time*2.6)*.52+Math.min(.6,time*.14)+slope*.35+steering*1.35);
          if(Math.abs(s.balance)>1){fallBmx(car);continue;}
          s.lift=approach(s.lift,wheelie?(moto?.76:.66):moto?-.58:-.45,step*(moto?1.9:2.5));
        }else{if(s.wheelie||s.stoppie)finishBmxBalance(car);s.lift=approach(s.lift,0,step*2.8);}
        if(drifting){s.drift+=step;s.slip=approach(s.slip,steering*(moto?.78:.62),step*2.1);}else{if(s.drift)finishBmxDrift(car);s.slip=approach(s.slip,0,step*2.7);}
        if(!wheelie&&!stoppie)car.heading=physics.angle(car.heading-direction*steering*step*(moto?(.34+Math.min(car.speed,8)*.13)/(1+Math.max(0,car.speed-12)*.035):.40+Math.min(car.speed,5)*.24)*(drifting?.72:1));
        d.roll=approach(d.roll,clamp(-steering*car.speed*(moto?.045:.063)+(wheelie||stoppie?s.balance*.22:0),moto?-.63:-.47,moto?.63:.47),step*2.9);
      }
      if(s.grind){
        const g=s.grind;g.time+=step;s.balance+=step*(Math.sin(g.time*2.7)*.8+Math.min(.7,g.time*.18)+steering*1.6);
        if(Math.abs(s.balance)>1){fallBmx(car);continue;}
        const old=g.t;g.t+=g.direction*car.speed*step;car.speed=Math.max(.6,car.speed-step*.55);car.x=g.ax+g.ux*clamp(g.t,0,g.length);car.z=g.az+g.uz*clamp(g.t,0,g.length);d.y=floor(car.x,car.z)+Math.max(0,g.height-car.wheelRadius);d.ground=skateFloor(car.x,car.z);s.distance+=Math.abs(g.t-old);d.roll=s.balance*.20;
        if(!keys.has('KeyF')||g.t<=0||g.t>=g.length)endBmxGrind(car);continue;
      }
      const movement=car.heading+(d.airborne?0:s.slip),dx=-Math.sin(movement)*car.speed*step*direction,dz=-Math.cos(movement)*car.speed*step*direction,x=car.x+dx,z=car.z+dz,nextGround=skateFloor(x,z);
      const pedestrian=!d.airborne&&simulation.agents.some(person=>!person.car&&!person.hit&&Math.hypot(person.x-x,person.z-z)<.55),highStep=nextGround-ground>.26&&(!d.airborne||d.y<nextGround-.16);
      if(physics.contact(car,x,z,car.heading)||pedestrian||highStep||!physics.staticClear(x,z,car.heading,car)){if(car.speed>(moto?3:2.3))fallBmx(car,car.speed);else car.speed=0;continue;}
      car.x=x;car.z=z;s.distance+=Math.hypot(dx,dz);
      const surfaceVelocity=(nextGround-ground)/step;
      if(!d.airborne&&car.speed>.6&&(ground-nextGround>.10||(car.speed>3&&s.surfaceVelocity>1.5&&s.surfaceVelocity-surfaceVelocity>1))){finishBmxBalance(car);finishBmxDrift(car);s.lift=0;d.airborne=true;d.vy=clamp(s.surfaceVelocity,.45,moto?6.5:4.2);d.y=ground;s.jump={base:null,spinTarget:0,barTarget:0,tailTarget:0,flipTarget:0,noHands:false,elapsed:0};s.spin=s.bar=s.tail=s.flip=s.whip=s.table=0;}
      if(!d.airborne)s.surfaceVelocity+=(surfaceVelocity-s.surfaceVelocity)*Math.min(1,step*20);
      if(d.airborne){
        d.vy-=9.81*step;d.y+=d.vy*step;
        const jump=s.jump;if(jump){jump.elapsed+=step;s.spin=approach(s.spin,jump.spinTarget,step*8.6);s.bar=approach(s.bar,jump.barTarget,step*13.8);s.tail=approach(s.tail,jump.tailTarget,step*9.5);s.flip=approach(s.flip,jump.flipTarget,step*(moto?8.2:7.9));
          if(moto){s.whip=jump.whipAt?Math.sin(Math.PI*clamp((jump.elapsed-jump.whipAt)/.52,0,1))*jump.whipDirection*1.15:0;s.table=jump.tableAt?Math.sin(Math.PI*clamp((jump.elapsed-jump.tableAt)/.56,0,1))*1.18:0;}}
        const rail=moto?null:closestRail(car);if(rail){s.grind=rail;s.jump=null;s.spin=s.bar=s.tail=s.flip=0;s.balance=0;d.airborne=false;d.vy=0;car.heading=physics.angle(Math.atan2(-rail.ux*rail.direction,-rail.uz*rail.direction));continue;}
        if(d.y<=nextGround&&d.vy<=0){const velocity=-d.vy;d.y=nextGround;landBmx(car,velocity);}
      }else{
        const terrainPitch=Math.atan2(slope*direction,car.wheelbase);d.pitch=approach(d.pitch,clamp(terrainPitch+s.lift,-.95,.95),step*3.1);
        const lift=d.pitch-terrainPitch;d.y=nextGround+Math.max(0,halfBase*Math.abs(Math.sin(lift))-(car.centerOfMass-car.wheelRadius)*(1-Math.cos(lift)))-(moto?s.compression*.82:0);
      }
      if(moto)s.compression=approach(s.compression,s.charge?.10*s.charge/.65:0,step*.24);
      d.ground=nextGround;
    }
    if(s.saveTime>=4&&s.distance>0){rideProgress(car,{distance:s.distance});s.distance=0;s.saveTime=0;}
    lateralSpeed=car.speed*Math.sin(s.slip);lookOffset=clamp(lookOffset,-1.3,1.3);yaw=car.heading+lookOffset;pitch=clamp(pitch,-.62,.50);p.set(car.x,d.y+1.48,car.z);cam.fov+=(65+Math.min(5,car.speed*.3)-cam.fov)*Math.min(1,dt*4);
    renderCar(car);car.suspensionPivot.rotation.x=d.pitch+s.flip;car.suspensionPivot.rotation.z=d.roll+s.table;car.body.rotation.y=s.spin+s.whip;car.frontFork.rotation.y=s.bar-steering*(moto?.28:.35);
    if(moto){gear=Math.min(5,1+Math.floor(car.speed/5.5));rpm+=(clamp(1200+car.speed/(gear*5.5)*5100+throttleLevel*500,1200,6800)-rpm)*Math.min(1,dt*7);}
    else {car.tailPivot.rotation.y=s.tail;car.crank.rotation.x=s.pedal;}
    animateWheels(car,dt);cockpit.visible=headlightRig.visible=false;
  }
  function drive(p,dt) {
    const car=driven,d=car.dynamics,grip=d.airborne?0:d.recovering?.12:1,input=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
    const previousSpeed=car.speed;
    const steerInput=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),speed=Math.abs(car.speed);
    // Smooth steering at low speeds, progressively reduce maximum lock at speed.
    const steerTarget=steerInput*(.64/(1+speed*.048));
    steering=approach(steering,steerTarget,dt*(steerInput?3.1:4.7));
    const opposite=input!==0&&car.speed*input<-.28;
    braking=keys.has('Space')||car.parked||opposite;
    const desired=braking?0:input;
    throttleLevel=approach(throttleLevel,desired,dt*(desired===0?5.0:3.2));
    const forwardLimit=car.maxSpeed??27.8,reverseLimit=car.reverse??7.8,wheelbase=car.wheelbase??2.63;
    const ratios=[0,5.0,9.3,14.4,20.2,27.8].map(v=>v*forwardLimit/27.8);
    if(car.speed<-.25||desired<0&&speed<.28)gear=-1;
    else if(gear<1)gear=1;
    shiftTime=Math.max(0,shiftTime-dt);
    if(gear>0&&shiftTime===0){
      if(gear<5&&speed>ratios[gear]*(.83+.10*Math.max(0,throttleLevel))){gear++;shiftTime=.14;}
      else if(gear>1&&speed<ratios[gear-1]*.70){gear--;shiftTime=.10;}
    }
    const ratio=gear<0?reverseLimit:ratios[gear],motorRpm=850+5200*speed/ratio;
    const targetRpm=clamp(motorRpm+Math.abs(throttleLevel)*350,850,6500);
    rpm+= (targetRpm-rpm)*(1-Math.exp(-dt*(shiftTime?16:6)));
    const grade=(floor(car.x-Math.sin(car.heading)*1.6,car.z-Math.cos(car.heading)*1.6)-floor(car.x+Math.sin(car.heading)*1.6,car.z+Math.cos(car.heading)*1.6))/3.2;
    const drag=.65+speed*.045+speed*speed*.0021;
    const power=(car.asset?.long ? .58 : car.asset?.sport ? 1.65 : 1)*(gear<0?5.9:[0,8.2,6.7,5.4,4.35,3.8][gear])*(shiftTime?.47:1)*(car.type==='bike'?.34:1);
    if(d.airborne)car.speed*=Math.exp(-dt*.035);
    else if(braking)car.speed=approach(car.speed,0,dt*(car.parked?10:keys.has('Space')?8.8:8.1)*grip);
    else {
      if(Math.abs(throttleLevel)>.03)car.speed+=dt*(throttleLevel*power-clamp(grade,-.6,.6)*3.2)*grip;
      if(speed>.015)car.speed=approach(car.speed,0,dt*drag);
      car.speed=clamp(car.speed,-reverseLimit,forwardLimit);
    }
    if(!d.airborne&&car.parked&&Math.abs(car.speed)<.10)car.speed=0;
    // Bicycle steering model gives coherent forward/reverse turning.
    const lateralForce=Math.tan(steering)*car.speed*car.speed/wheelbase;
    const slipTarget=clamp(-lateralForce*(keys.has('Space')?.065:.036),-3.5,3.5)*Math.min(1,speed/5);
    if(!d.airborne)lateralSpeed+=(slipTarget-lateralSpeed)*(1-Math.exp(-dt*(braking?4:5.5)));
    if(speed<.15)lateralSpeed=0;
    const turn=-Math.tan(steering)*car.speed/wheelbase/(1+Math.abs(lateralForce)*.017)*grip+d.yawRate*(d.airborne?.35:1);
    car.contactCooldown=Math.max(0,(car.contactCooldown||0)-dt);
    car.contactHold=Math.max(0,(car.contactHold||0)-dt);
    if(car.contactHold&&car.contactNormal){
      const v=velocityOf(car),n=car.contactNormal,dot=v.vx*n.nx+v.vz*n.nz;
      if(dot<0){const speed=Math.hypot(v.vx,v.vz);if(speed>.02&&physics.canMove(car,car.x+v.vx/speed*.75,car.z+v.vz/speed*.75,car.heading)){car.contactHold=0;}
        else setVelocity(car,v.vx-dot*n.nx,v.vz-dot*n.nz);}
    }
    const steps=Math.max(1,Math.ceil(Math.hypot(car.speed,lateralSpeed)*dt/.19)),step=dt/steps;
    impact=pendingImpact;pendingImpact=0;
    for(let i=0;i<steps;i++) {
      const heading=physics.angle(car.heading+turn*step),movementHeading=d.airborne?car.heading:heading,vx=-Math.sin(movementHeading)*car.speed+Math.cos(movementHeading)*lateralSpeed,vz=-Math.cos(movementHeading)*car.speed-Math.sin(movementHeading)*lateralSpeed;
      const x=car.x+vx*step,z=car.z+vz*step,hit=physics.contact(car,x,z,heading);
      if(hit){
        const result=physics.response(vx,vz,hit);
        if(!car.contactCooldown){impact=Math.max(impact,result.strength);collisionImpulse(car,hit,result.strength);physics.notifyOther(hit.other,hit,result.strength);car.contactCooldown=.38;car.contactHold=1.1;car.contactNormal=hit;}
        setVelocity(car,result.vx,result.vz);physics.separate(car,hit,car.heading,.18);break;
      }
      if(!physics.staticClear(x,z,heading,car)) {
        // Keep the part of the movement parallel to a wall when there is room.
        const straightX=car.x-Math.sin(car.heading)*car.speed*step,straightZ=car.z-Math.cos(car.heading)*car.speed*step;
        if(turn&&physics.canMove(car,straightX,straightZ,car.heading)){car.x=straightX;car.z=straightZ;car.speed*=.85;lateralSpeed*=.4;continue;}
        const slideX=physics.canMove(car,x,car.z,car.heading),slideZ=physics.canMove(car,car.x,z,car.heading);
        if(slideX&&Math.abs(vx)>.12){car.x=x;setVelocity(car,vx*.78,0);}
        else if(slideZ&&Math.abs(vz)>.12){car.z=z;setVelocity(car,0,vz*.78);}
        else {
          const strength=Math.hypot(vx,vz),nx=strength? -vx/strength:0,nz=strength? -vz/strength:0;
          if(!car.contactCooldown){impact=Math.max(impact,strength);collisionImpulse(car,{nx,nz},strength);car.contactCooldown=.32;car.contactHold=.8;car.contactNormal={nx,nz};}
          const rebound=Math.min(3.2,strength*.23);setVelocity(car,nx*rebound,nz*rebound);
          const bx=car.x+nx*.13,bz=car.z+nz*.13;if(physics.canMove(car,bx,bz,car.heading)){car.x=bx;car.z=bz;}
        }
        break;
      }
      car.x=x;car.z=z;car.heading=heading;if(d.airborne)setVelocity(car,vx,vz);if(!d.airborne||d.y-d.ground<.8)physics.hitPedestrians(car);
    }
    lookOffset=clamp(lookOffset,-1.30,1.30);yaw=car.heading+lookOffset;
    pitch=clamp(pitch,-.62,.50);wheel.rotation.z=-steering*2.7;
    cam.fov+=((thirdPerson?65:76)+Math.min(6,Math.abs(car.speed)*.22)-cam.fov)*Math.min(1,dt*4);
    const landingImpact=updateDynamics(car,dt,(car.speed-previousSpeed)/Math.max(dt,.001),lateralForce*grip);impact=Math.max(impact,landingImpact);
    p.set(car.x,d.y+1.33,car.z);
    renderCar(car);animateWheels(car,dt,-steering);
    const tilt=new T.Euler(d.pitch,car.heading,d.roll,'YXZ'),centerOfMass=new V(0,car.centerOfMass,0);
    const bodyOrigin=car.root.position.clone().add(centerOfMass).sub(centerOfMass.clone().applyEuler(tilt));
    cockpit.position.copy(bodyOrigin);cockpit.rotation.copy(tilt);cockpit.visible=!thirdPerson;
    headlightRig.position.copy(bodyOrigin);headlightRig.rotation.copy(tilt);headlightRig.visible=cycle.daylight.value<.42;
  }
  // The foot position stays independent of the camera used for rendering.
  const playerRig=window.personasMotril.make(0,true);
  const {root:avatar,torso:avatarTorso,face:headPivot,limbs:avatarLimbs,top:shirtMeshes}=playerRig;
  const footShadow=window.personasMotril.shadow();scene.add(footShadow);
  avatar.name='Jugador Motril';avatar.visible=false;scene.add(avatar);
  const avatarPart=(parent,color,x,y,z,w,h,d)=>part(parent,sphere,color,x,y,z,w,h,d);
  const genericShirt=shirtMeshes[0].material;
  const jerseyCanvas=document.createElement('canvas');jerseyCanvas.width=256;jerseyCanvas.height=128;
  const jerseyContext=jerseyCanvas.getContext('2d');
  jerseyContext.fillStyle='#f8f8f3';jerseyContext.fillRect(0,0,256,128);
  jerseyContext.fillStyle='#2462ad';for(let x=0;x<256;x+=64)jerseyContext.fillRect(x,0,32,128);
  const jerseyTexture=new T.CanvasTexture(jerseyCanvas);jerseyTexture.encoding=T.sRGBEncoding;
  const jerseyMaterial=new T.MeshStandardMaterial({map:jerseyTexture,roughness:.86});
  // El dorsal sigue la curvatura de la camiseta. La costura UV está en el pecho.
  const jerseyBack=document.createElement('canvas');jerseyBack.width=1024;jerseyBack.height=512;
  const print=jerseyBack.getContext('2d');print.drawImage(jerseyCanvas,0,0,1024,512);
  print.translate(1024,0);print.scale(-1,1);
  print.textAlign='center';print.lineJoin='round';print.fillStyle='#fff';print.strokeStyle='#143875';
  for(const [text,font,y,stroke] of [['CF MOTRIL','bold 42px sans-serif',144,10],['10','900 225px sans-serif',368,19]]){
    print.font=font;print.lineWidth=stroke;print.strokeText(text,512,y);print.fillText(text,512,y);
  }
  const jerseyPrint=new T.CanvasTexture(jerseyBack);jerseyPrint.encoding=T.sRGBEncoding;
  const numberedShirt=new T.MeshStandardMaterial({map:jerseyPrint,roughness:.86});
  const helmet=new T.Group();helmet.position.set(0,.23,0);headPivot.add(helmet);helmet.visible=false;
  const helmetShell=new T.Mesh(new T.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI*.60),new T.MeshStandardMaterial({color:0x245e9e,roughness:.44}));
  helmetShell.scale.set(.115,.115,.135);helmetShell.castShadow=true;helmet.add(helmetShell);
  for(const x of [-.045,0,.045])part(helmet,sphere,0x151d27,x,.083,0,.025,.018,.16);
  for(const side of [-1,1])part(helmet,box,0x25282b,side*.09,-.09,.005,.012,.16,.022,0,leather,0,side*.22);
  const heldObject=new T.Group();heldObject.position.set(.085,-.23,.035);avatarLimbs[1].forearm.add(heldObject);
  const fan=new T.Group();heldObject.add(fan);fan.visible=false;fan.rotation.z=-.66;
  const fanShape=new T.Shape();fanShape.moveTo(0,0);
  for(let i=0;i<=24;i++){const angle=.25+i*(Math.PI-.5)/24;fanShape.lineTo(Math.cos(angle)*.23,Math.sin(angle)*.23);}
  fanShape.lineTo(0,0);const fanLeaf=new T.Mesh(new T.ShapeGeometry(fanShape),new T.MeshStandardMaterial({color:0xbd384d,side:T.DoubleSide,roughness:.86}));fanLeaf.castShadow=true;fan.add(fanLeaf);
  for(let i=0;i<9;i++){const angle=.25+i*(Math.PI-.5)/8;const rib=part(fan,box,0xe3c68c,Math.cos(angle)*.112,Math.sin(angle)*.112,.004,.012,.224,.013);rib.rotation.z=angle-Math.PI/2;}
  avatarPart(fan,0x936a44,0,0,0,.045,.045,.035);
  const water=new T.Group();water.position.set(0,.01,0);heldObject.add(water);water.visible=false;
  const cupMaterial=new T.MeshPhysicalMaterial({color:0xc9e7ef,transparent:true,opacity:.37,roughness:.12,metalness:.06,side:T.DoubleSide,depthWrite:false});
  const cup=new T.Mesh(new T.CylinderGeometry(.047,.036,.13,20,1,true),cupMaterial);cup.position.y=.065;water.add(cup);
  part(water,cylinder,0x8acbe4,0,.044,0,.071,.085,.071,0,new T.MeshStandardMaterial({transparent:true,opacity:.8,roughness:.19}));
  part(water,new T.TorusGeometry(.046,.004,8,24),0xe6f7ff,0,.13,0,1,1,1,0,leather,Math.PI/2);
  const trumpet=new T.Group();heldObject.add(trumpet);trumpet.visible=false;
  trumpet.position.set(.03,.025,0);trumpet.rotation.z=.10;
  const brass=new T.MeshStandardMaterial({color:0xd9a438,metalness:.73,roughness:.27,side:T.DoubleSide});
  function trumpetTube(points,radius){
    const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new V(x,y,z)));
    const mesh=new T.Mesh(new T.TubeGeometry(curve,Math.max(12,points.length*5),radius,10,false),brass);
    mesh.castShadow=true;trumpet.add(mesh);
  }
  trumpetTube([[-.24,.04,0],[-.13,.04,0],[.02,.04,0],[.17,.04,0]],.013);
  trumpetTube([[.12,.04,0],[.17,.025,.026],[.15,-.065,.026],[.05,-.065,.026],[-.12,-.065,.026],[-.17,-.03,.026],[-.12,.04,.026],[.05,.04,.026],[.19,.04,0]],.013);
  trumpetTube([[-.14,-.02,-.026],[-.11,-.075,-.026],[.02,-.075,-.026],[.08,-.035,-.026],[.08,.04,-.026]],.009);
  const bellProfile=[[.013,0],[.016,.05],[.022,.09],[.038,.13],[.061,.158],[.077,.17]].map(([r,y])=>new T.Vector2(r,y));
  const bell=new T.Mesh(new T.LatheGeometry(bellProfile,32),brass);bell.position.set(.17,.04,0);bell.rotation.z=-Math.PI/2;bell.castShadow=true;trumpet.add(bell);
  part(trumpet,new T.TorusGeometry(.077,.0035,8,28),0xe5b74d,.34,.04,0,1,1,1,Math.PI/2,brass);
  const mouthpiece=new T.Mesh(new T.CylinderGeometry(.016,.009,.033,14),brass);mouthpiece.rotation.z=Math.PI/2;mouthpiece.position.set(-.252,.04,0);trumpet.add(mouthpiece);
  const trumpetValves=[];
  for(const x of [-.055,0,.055]){
    part(trumpet,cylinder,0xd9a438,x,.024,0,.032,.105,.032,0,brass);
    part(trumpet,cylinder,0xd9a438,x,.091,0,.012,.032,.012,0,brass);
    trumpetValves.push(part(trumpet,cylinder,0xf0d89d,x,.108,0,.035,.012,.035,0,brass));
  }
  let previousClothing,previousObject;
  const useActions={trumpet:{duration:2.85,label:'Tocando la trompeta'},fan:{duration:2.5,label:'Abanicándose'},water:{duration:1.75,label:'Bebiendo agua'}};
  let itemUse=null;
  function useEquippedItem(){
    const id=window.motrilProfile?.equipped.object;
    if(!walking||flight||driven||respawnRemaining>0||!useActions[id]||itemUse)return false;
    itemUse={id,started:performance.now()};
    window.motrilGameAudio?.playItem(id);dirty=true;return true;
  }
  function stopItemUse(){
    if(!itemUse)return;
    itemUse=null;window.motrilGameAudio?.stopItem();dirty=true;
  }
  function armHandPosition(limb){
    return new V(0,-.24,0).applyQuaternion(limb.forearm.quaternion).add(limb.forearm.position).applyQuaternion(limb.arm.quaternion).add(limb.arm.position);
  }
  function poseArm(limb,target){
    const shoulder=limb.arm.position,delta=target.clone().sub(shoulder);
    const upper=.25,lower=.24,distance=clamp(delta.length(),.02,upper+lower-.002),direction=delta.normalize();
    const along=(upper*upper-lower*lower+distance*distance)/(2*distance);
    const bend=new V(limb.side*.7,-1,.18);bend.addScaledVector(direction,-bend.dot(direction)).normalize();
    const elbowDirection=direction.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
    const forearmDirection=direction.clone().multiplyScalar(distance).sub(elbowDirection);
    const down=new V(0,-1,0);
    limb.arm.quaternion.setFromUnitVectors(down,elbowDirection.normalize());
    const forearmRotation=new T.Quaternion().setFromUnitVectors(down,forearmDirection.normalize());
    limb.forearm.quaternion.copy(limb.arm.quaternion).conjugate().multiply(forearmRotation);
  }
  function poseBmxLeg(limb,target){
    const hip=limb.leg.position,delta=target.clone().sub(hip),upper=.43,lower=.41,distance=clamp(delta.length(),.04,upper+lower-.002),direction=delta.normalize();
    const along=(upper*upper-lower*lower+distance*distance)/(2*distance),bend=new V(limb.side*.16,0,-1);bend.addScaledVector(direction,-bend.dot(direction)).normalize();
    const kneeDirection=direction.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along))),ankleDirection=direction.clone().multiplyScalar(distance).sub(kneeDirection),down=new V(0,-1,0);
    limb.leg.quaternion.setFromUnitVectors(down,kneeDirection.normalize());limb.knee.quaternion.copy(limb.leg.quaternion).conjugate().multiply(new T.Quaternion().setFromUnitVectors(down,ankleDirection.normalize()));
  }
  function poseBmxAvatar(car){
    const s=car.bmx,d=car.dynamics,tilt=new T.Quaternion().setFromEuler(new T.Euler(d.pitch+s.flip,car.heading,d.roll,'YXZ')),up=new V(0,1,0),pivot=new V(0,car.centerOfMass,0);
    resetHeldPose();avatar.visible=true;avatar.position.copy(car.root.position).add(pivot).sub(pivot.clone().applyQuaternion(tilt));avatar.quaternion.copy(tilt).multiply(new T.Quaternion().setFromAxisAngle(up,s.spin));
    const crouch=s.charge?.14+s.charge*.12:s.wheelie?.08:s.stoppie?.15:d.airborne?.12:.12;
    avatarTorso.position.set(0,-crouch,0);avatarTorso.rotation.set(-.24+s.lift*.22-(s.stoppie?.15:0),0,s.balance*.14);
    const inverse=avatarTorso.quaternion.clone().conjugate(),local=point=>point.sub(avatarTorso.position).applyQuaternion(inverse),pedalAxis=new V(1,0,0);
    for(const limb of avatarLimbs){
      const {side}=limb,grip=new V(side*.32,.18,-.045).applyAxisAngle(up,car.frontFork.rotation.y).add(car.bmxHead);
      const noHands=s.jump?.noHands&&s.jump.elapsed-s.jump.noHandsAt<.68;
      poseArm(limb,local(noHands?new V(side*.56,1.37,-.10):grip));
      let pedal=new V(side*.16,0,side*.13).applyAxisAngle(pedalAxis,s.pedal).add(new V(0,.32,.045));
      if(s.jump?.tailTarget&&Math.abs(s.tail-s.jump.tailTarget)>.40)pedal=new V(side*.22,.46,.10);
      else pedal.sub(car.bmxHead).applyAxisAngle(up,car.tailPivot.rotation.y).add(car.bmxHead);
      poseBmxLeg(limb,local(pedal));
    }
    heldObject.rotation.x=-.8;
    if(s.fall){avatar.rotation.z+=s.fall/1.45*.35;avatarTorso.rotation.x=.45;}
  }
  function poseMotocrossAvatar(car){
    const s=car.motocross,d=car.dynamics,tilt=new T.Quaternion().setFromEuler(new T.Euler(d.pitch+s.flip,car.heading,d.roll+s.table,'YXZ')),up=new V(0,1,0),pivot=new V(0,car.centerOfMass,0);
    resetHeldPose();avatar.visible=true;avatar.position.copy(car.root.position).add(pivot).sub(pivot.clone().applyQuaternion(tilt));avatar.quaternion.copy(tilt).multiply(new T.Quaternion().setFromAxisAngle(up,s.whip));
    const jump=s.jump;
    const poseWeight=(at,duration)=>at&&jump?Math.sin(Math.PI*clamp((jump.elapsed-at)/duration,0,1)):0;
    const superman=poseWeight(jump?.supermanAt,.65),nac=poseWeight(jump?.nacAt,.60),noHands=jump?.noHands?Math.sin(Math.PI*clamp((jump.elapsed-jump.noHandsAt)/.65,0,1)):0;
    const crouch=s.charge?.10+s.charge*.20:s.stoppie?.15:d.airborne?.12:.035;
    avatarTorso.position.set(0,-crouch+superman*.23,superman*.30);avatarTorso.rotation.set(-.21+s.lift*.24-(s.stoppie?.18:0)-superman*.62,0,s.balance*.16);
    const inverse=avatarTorso.quaternion.clone().conjugate(),local=point=>point.sub(avatarTorso.position).applyQuaternion(inverse);
    for(const limb of avatarLimbs){
      const {side}=limb,grip=new V(side*.35,.19,-.045).applyAxisAngle(up,car.frontFork.rotation.y).add(car.motoHead);
      grip.lerp(new V(side*.60,1.36,-.10),noHands);poseArm(limb,local(grip));
      const peg=new V(side*.23,.43,.06);peg.lerp(new V(side*.25,.82,1.08),superman);
      if(side===1)peg.lerp(new V(-.21,.57,.52),nac);else peg.lerp(new V(-.26,.51,.28),nac*.3);
      poseBmxLeg(limb,local(peg));
    }
    heldObject.rotation.x=-.8;
    if(s.fall){avatar.rotation.z+=s.fall/1.45*.35;avatarTorso.rotation.x=.45;}
  }
  function resetHeldPose(){
    headPivot.rotation.set(0,0,0);
    for(const limb of avatarLimbs){limb.forearm.rotation.set(0,0,0);limb.knee.rotation.set(0,0,0);limb.leg.position.x=limb.side*.10;limb.leg.rotation.set(0,0,0);limb.ankle.rotation.set(0,0,0);limb.arm.rotation.order="XYZ";}
    heldObject.position.set(.085,-.23,.035);heldObject.rotation.set(0,0,0);
    for(const valve of trumpetValves)valve.position.y=.108;
  }
  function animateItemUse(){
    if(!itemUse)return;
    if(itemUse.id!==window.motrilProfile?.equipped.object){stopItemUse();return;}
    const {id,started}=itemUse,duration=useActions[id].duration,elapsed=(performance.now()-started)/1000;
    if(elapsed>=duration){stopItemUse();return;}
    const weight=T.MathUtils.smoothstep(elapsed,0,.32)*(1-T.MathUtils.smoothstep(elapsed,duration-.35,duration));
    const right=avatarLimbs[1],left=avatarLimbs[0],restRight=armHandPosition(right),restLeft=armHandPosition(left);
    let target,orientation;
    if(id==='trumpet'){
      target=new V(.08,1.55,-.34);
      orientation=new T.Euler(.03,1.18,.02);
      poseArm(left,restLeft.lerp(new V(-.055,1.52,-.30),weight));
      const playing=Math.max(0,elapsed-.32);
      if(elapsed>.32&&elapsed<duration-.4){const valve=Math.floor(playing*5)%trumpetValves.length;trumpetValves[valve].position.y=.108-.012*weight;}
    }else if(id==='fan'){
      const wave=Math.sin(elapsed*18);
      target=new V(.26+wave*.045,1.37+wave*.035,-.23);
      orientation=new T.Euler(.12,wave*.85,-.16+wave*.28);
      headPivot.rotation.z=-.08*weight;
    }else{
      const sip=T.MathUtils.smoothstep(elapsed,.38,.72)*(1-T.MathUtils.smoothstep(elapsed,1.07,1.32));
      target=new V(.045,1.49+sip*.012,-.22);
      orientation=new T.Euler(.12+sip*.86,0,-.08);
      headPivot.rotation.x=sip*.22;
    }
    const restRotation=heldObject.quaternion.clone();
    poseArm(right,restRight.lerp(target,weight));
    const wrist=right.arm.quaternion.clone().multiply(right.forearm.quaternion);
    const localOrientation=wrist.conjugate().multiply(new T.Quaternion().setFromEuler(orientation));
    heldObject.position.lerp(new V(0,-.24,0),weight);
    heldObject.quaternion.copy(restRotation).slerp(localOrientation,weight);
  }
  function updateAvatarEquipment(){
    const equipment=window.motrilProfile?.equipped||{};
    if(previousClothing!==equipment.clothing){
      previousClothing=equipment.clothing;helmet.visible=equipment.clothing==='helmet';
      for(const mesh of shirtMeshes)mesh.material=equipment.clothing==='jersey'?(mesh===shirtMeshes[0]?numberedShirt:jerseyMaterial):genericShirt;
    }
    if(previousObject!==equipment.object){previousObject=equipment.object;fan.visible=equipment.object==='fan';water.visible=equipment.object==='water';trumpet.visible=equipment.object==='trumpet';}
  }
  let landingBlend=0,walkDirection=0;
  function renderFootView(dt) {
    const original = cam.position.clone(), quaternion = cam.quaternion.clone();
    avatar.position.set(original.x,original.y-1.7+rise(codeAt(original.x,original.z)),original.z);
    resetHeldPose();
    const ahead=-Math.sin(yaw)*footVX-Math.cos(yaw)*footVZ;
    const side=Math.cos(yaw)*footVX-Math.sin(yaw)*footVZ;
    const target=footDistance>.12?Math.atan2(-side,ahead):0;
    walkDirection=physics.angle(walkDirection+physics.angle(target-walkDirection)*(1-Math.exp(-dt*13)));
    avatar.rotation.set(0,yaw+walkDirection,0,'YXZ');
    landingBlend=landed?1:landingBlend*Math.exp(-dt*10);
    window.personasMotril.pose(playerRig,dt,footDistance,{air:jumpHeight>.01,land:landingBlend,look:clamp(-walkDirection*.4,-.54,.54)});
    if(fan.visible||water.visible||trumpet.visible){avatarLimbs[1].arm.rotation.x=.12;avatarLimbs[1].arm.rotation.z=.42;avatarLimbs[1].forearm.rotation.x=.12;heldObject.rotation.x=-.12;heldObject.rotation.z=-.42;}
    animateItemUse();
    const back = 3.2, shoulder = .72;
    const offset = new V(shoulder, .48, back).applyAxisAngle(new V(0,1,0),yaw);
    let fraction = 1;
    // Keep the camera on the accessible side of walls and terrain.
    for (let t=.1;t<=1;t+=.1) {
      const x=original.x+offset.x*t,z=original.z+offset.z*t;
      if(blocked(x,z)||height(x,z)+.3>original.y+offset.y*t){fraction=Math.max(.12,t-.1);break;}
    }
    avatar.visible = fraction>.3 && respawnRemaining<=0;
    footShadow.visible=avatar.visible;
    footShadow.position.copy(avatar.position);footShadow.position.y+=.018-jumpHeight;
    footShadow.material.opacity=.53/(1+jumpHeight*2);
    cam.position.copy(original).addScaledVector(offset,fraction);
    cam.rotation.set(clamp(pitch-.28,-1.2,1.2),yaw,0,'YXZ');
    cam.updateMatrixWorld(true);
    return ()=>{cam.position.copy(original);cam.quaternion.copy(quaternion);cam.updateMatrixWorld(true);};
  }
  function renderView(dt) {
    avatar.visible = footShadow.visible = false;
    if(!walking||flight){stopItemUse();return;}
    updateAvatarEquipment();
    if(!driven)return renderFootView(dt);
    const original=cam.position.clone(),quaternion=cam.quaternion.clone(),car=driven;
    const center=car.root.position,angle=car.heading,d=car.dynamics;
    const skating=car.type==='skate',bmx=car.type==='bike',motocross=car.type==='moto',twoWheels=motocross||bmx;
    if(bmx)poseBmxAvatar(car);
    if(motocross)poseMotocrossAvatar(car);
    if(skating){
      const state=car.skate,spin=state.grind?.kind==='Boardslide'?Math.PI/2:state.jump&&!state.jump.shove?state.spin:0,crouch=state.fall?.25:state.charge?.13+state.charge*.31:d.airborne?.19:state.manual?.12:keys.has('ShiftLeft')?.16:.06;
      resetHeldPose();avatar.visible=true;avatar.position.copy(center);avatar.position.y+=.13;avatar.rotation.set(0,angle+Math.PI*.5*state.stance+spin,0,'YXZ');
      avatarTorso.rotation.set(.13+(state.charge?state.charge*.35:0),0,state.balance*.19+steering*.10-(state.manual?.13:0));avatarTorso.position.set(0,-crouch,0);
      for(const {arm,leg,knee,side} of avatarLimbs){
        leg.position.x=side*.19;leg.rotation.set(crouch*2.7,0,side*.09);knee.rotation.x=-crouch*5.2;
        arm.rotation.set(-.20,0,side*(.66+Math.abs(state.balance)*.30));
        if(side===1&&state.pushTime>0&&!d.airborne){const push=Math.sin((1-state.pushTime/.34)*Math.PI);leg.rotation.x=-push*.82;leg.rotation.z=.33*push;knee.rotation.x=-push*.48;arm.rotation.x=push*.65;}
      }
      if(state.fall){avatar.rotation.z=state.fall/1.35*1.40;avatar.position.y-=.10;avatarTorso.rotation.x=.45;}
    }
    if(thirdPerson){
      const heading=angle+lookOffset*.7;
      const stuntView=motocross&&d.airborne&&car.motocross.jump;
      const offset=new V(stuntView?1.85:twoWheels||skating?.78:1.25,skating?2.10:twoWheels?2.45:2.85,(skating?3.6:twoWheels?3.9:6.1)+Math.min(1.1,Math.abs(car.speed)*.04));
      offset.y-=pitch*1.1;
      if(car.asset?.long){offset.z+=car.halfLength-1.6;offset.y+=car.asset.H*.65;}
      offset.applyAxisAngle(new V(0,1,0),heading);
      const desired=center.clone().add(offset);
      if(!chasePosition||chasePosition.distanceTo(desired)>9)chasePosition=desired.clone();else chasePosition.lerp(desired,1-Math.exp(-dt*9));
      // Recheck the interpolated position so the camera never eases through a wall.
      const anchor=center.clone().add(new V(0,1.5,0));
      const ray=chasePosition.clone().sub(anchor);
      let fraction=1;
      for(let t=.1;t<=1;t+=.1){
        const x=anchor.x+ray.x*t,z=anchor.z+ray.z*t,y=anchor.y+ray.y*t;
        if(blocked(x,z)||floor(x,z)+.3>y){fraction=Math.max(.08,t-.1);break;}
      }
      cam.position.copy(anchor).addScaledVector(ray,fraction);
      cam.position.y=Math.max(cam.position.y,center.y+2.15,floor(cam.position.x,cam.position.z)+.4);
      const focus=new V(.55,1.15+pitch*.85,twoWheels||skating?-.65:-1.7).applyAxisAngle(new V(0,1,0),heading).add(center);
      cam.lookAt(focus);
    }else{
      // Driver sits on the left, above the dashboard, facing the real windshield.
      cam.position.copy(cockpit.position).add(new V(-.36,1.36,.245).applyEuler(cockpit.rotation));
      cam.rotation.set(pitch+d.pitch,yaw,d.roll,'YXZ');
    }
    cam.updateMatrixWorld(true);
    return ()=>{cam.position.copy(original);cam.quaternion.copy(quaternion);cam.updateMatrixWorld(true);};
  }
  function walkFast(p,dt) {
    if(respawnRemaining>0){respawnRemaining-=dt;if(respawnRemaining<=0)finishRespawn(p);footDistance=0;return;}
    const oldX=p.x,oldZ=p.z;landed=false;
    const danger=physics.carAt(p.x,p.z,null,.19);if(danger?.pace>2.2&&hitPlayer())return;
    if(safePosition(p.x,p.z)&&codeAt(p.x,p.z)>=200)safeFoot=p.clone();
    const speed=keys.has('ShiftLeft')?7.2:1.88;
    const axis=window.motrilWalkAxis;
    const a=(axis?.forward||0)+Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
    const b=(axis?.right||0)+Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    const norm=1/Math.max(1,Math.hypot(a,b)),acceleration=jumpHeight>0?16:42;
    footVX=approach(footVX,(b*Math.cos(yaw)-a*Math.sin(yaw))*norm*speed,acceleration*dt);
    footVZ=approach(footVZ,-(a*Math.cos(yaw)+b*Math.sin(yaw))*norm*speed,acceleration*dt);
    const steps=Math.max(1,Math.ceil(Math.hypot(footVX,footVZ)*dt/.18));
    for(let i=0;i<steps;i++) {
      const x=p.x+footVX*dt/steps,z=p.z+footVZ*dt/steps;
      if(!physics.carAt(x,p.z,null,.21))move(p,footVX*dt/steps,0);
      if(!physics.carAt(p.x,z,null,.21))move(p,0,footVZ*dt/steps);
    }
    if(jumpVelocity!==0||jumpHeight>0) {
      jumpHeight+=jumpVelocity*dt; jumpVelocity-=17*dt;
      if(jumpHeight<=0){landed=jumpVelocity< -2;jumpHeight=0;jumpVelocity=0;}
    }
    clampPoint(p); p.y+=1.7+jumpHeight;footDistance=dt>0?Math.hypot(p.x-oldX,p.z-oldZ)/dt:0;
  }
  function motion(p,dt) {
    protectionRemaining=Math.max(0,protectionRemaining-dt);
    for(const car of cars.values()){
      if(car===driven||!car.dynamics)continue;
      const d=car.dynamics;
      const heading=physics.angle(car.heading+d.yawRate*dt),x=car.x+car.recoilX*dt,z=car.z+car.recoilZ*dt;
      if(physics.canMove(car,x,z,heading)){car.x=x;car.z=z;car.heading=heading;}
      else {car.recoilX*=.2;car.recoilZ*=.2;d.yawRate*=.4;}
      car.recoilX*=Math.exp(-dt*3.2);car.recoilZ*=Math.exp(-dt*3.2);
      car.speed=-Math.sin(car.heading)*car.recoilX-Math.cos(car.heading)*car.recoilZ;
      updateDynamics(car,dt);renderCar(car);animateWheels(car,dt);
      if(!d.airborne&&!d.recovering&&Math.hypot(car.recoilX,car.recoilZ)<.04&&Math.abs(d.pitchRate)+Math.abs(d.rollRate)<.1){car.speed=0;resetDynamics(car);renderCar(car);}
    }
    if(driven) {
      // Account for pointer drag as well as pointer lock, without steering the car.
      lookOffset+=Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw));
      if(driven.type==='skate')skateMotion(p,dt);else if(driven.type==='bike'||driven.type==='moto')bmxMotion(p,dt);else drive(p,dt);
      if(impact>3&&driven.type!=='skate'&&driven.type!=='bike'&&driven.type!=='moto')window.motrilProfile?.damage(Math.round(impact*200));
      if(window.motrilProfile?.health===0){park();protectionRemaining=0;hitPlayer();}
    } else walkFast(p,dt);
    lastYaw=yaw;
    window.motrilGameAudio?.update({driving:!!driven,engine:driven?.type!=='bike'&&driven?.type!=='skate',skate:driven?.type==='skate',grinding:!!(driven?.skate?.grind||driven?.bmx?.grind),speed:driven?.speed||0,rpm,gear,load:Math.abs(throttleLevel),steer:steering,braking,impact,footSpeed:footDistance,grounded:driven?!driven.dynamics.airborne:jumpHeight===0,landed},dt);
  }
  let lastHud='';
  const skateHud=document.createElement('section');skateHud.id='skateHud';skateHud.hidden=true;
  skateHud.innerHTML='<div class="skateHudTop"><strong id="skateSpeed">0 km/h</strong><strong id="skateCombo">0 pts</strong></div><div id="skateMotor" hidden></div><div id="skateFeedback" aria-live="polite">Listo</div><div id="skateBalanceWrap" hidden><small>Equilibrio</small><div class="skateBalance"><i id="skateBalance"></i></div></div><div id="skateChargeWrap" hidden><small>Impulso de salto</small><progress id="skateCharge" max=".65" value="0"></progress></div>';
  $('gameHud').append(skateHud);
  function frame() {
    if(!walking)return;
    const mode=$('gameMode'), action=$('vehicleAction'), status=$('vehicleStatus');
    const car=driven||nearest();
    mode.textContent=driven?'MOTRIL / '+(driven.label||vehicleTypes[driven.type]?.label||'Coche').toUpperCase():'MOTRIL / A PIE';
    const skating=driven?.type==='skate',bmx=driven?.type==='bike',motocross=driven?.type==='moto',sport=skating||bmx||motocross;document.body.classList.toggle('driving',!!driven);document.body.classList.toggle('skating',skating);document.body.classList.toggle('bmxMode',bmx);document.body.classList.toggle('motocrossMode',motocross);$('dashCluster').hidden=!driven||sport;skateHud.hidden=!sport;$('skateMotor').hidden=!motocross;
    if(driven&&!sport)updateDash();
    if(sport){const s=skating?driven.skate:rideState(driven);$('skateSpeed').textContent=`${Math.round(driven.speed*3.6)} km/h`;$('skateCombo').textContent=`${s.combo} pts · ×${Math.max(1,s.multiplier)}`;if(motocross)$('skateMotor').textContent=`Marcha ${gear} · ${Math.round(rpm)} rpm`;$('skateFeedback').textContent=s.fall?'Caída':s.grind?bmx?'Peg grind':s.grind.kind:s.wheelie?'Caballito':s.stoppie?motocross?'Invertido':'Stoppie':s.drift?'Derrape':s.manual?'Manual':s.lastTrickTime>0?s.lastTrick:driven.dynamics.airborne?'En el aire':s.fakie?'Fakie':'Listo para un truco';$('skateBalanceWrap').hidden=!s.manual&&!s.grind&&!s.wheelie&&!s.stoppie;$('skateBalance').style.left=`${50+clamp(s.balance,-1,1)*46}%`;$('skateChargeWrap').hidden=!s.charge;$('skateCharge').value=s.charge;}
    action.disabled=!car||respawnRemaining>0; action.textContent=skating?'Bajar':driven?'E · Salir':car?.car?'E · Tomar vehículo':'E · Entrar';
    $('cameraToggle').hidden=!!driven&&driven.type!=='car'&&!!driven.type;
    document.body.classList.toggle('cycling',driven?.type==='bike');
    let guide='Vehículo no disponible en esta zona';
    if(!car) {
      let closest=null,distance=Infinity;
      for(const candidate of cars.values()) {
        if(candidate.carried)continue;
        const d=Math.hypot(candidate.x-cam.position.x,candidate.z-cam.position.z);
        if(d<distance){closest=candidate;distance=d;}
        if(candidate===selectedVehicle&&d<75){closest=candidate;distance=d;break;}
      }
      if(closest) {
        const angle=Math.atan2(-(closest.x-cam.position.x),-(closest.z-cam.position.z))-yaw;
        const arrows=['↑','↖','←','↙','↓','↘','→','↗'];
        const sector=(Math.round(angle/(Math.PI/4))%8+8)%8;
        guide=`${arrows[sector]} ${closest.label||vehicleTypes[closest.type]?.label||'Coche'} a ${Math.round(distance)} m`;
      }
    }
    const text=respawnRemaining>0?'Reapareciendo':itemUse?useActions[itemUse.id].label:sport?(driven.skate||rideState(driven)).fall?'Recuperando el equilibrio':motocross?'En motocross':bmx?'En BMX':'En skate':protectionRemaining>0?`Protección · ${Math.ceil(protectionRemaining)} s`:driven?driven.dynamics?.airborne?'En el aire':driven.dynamics?.recovering?'Recuperando estabilidad':driven.parked?'Freno de estacionamiento':'En conducción':car?`${car.label||vehicleTypes[car.type]?.label||'Coche'} disponible`:guide;
    if(text!==lastHud){status.textContent=text;lastHud=text;}
    const helpMode=driven?(driven.type||'car'):'foot';
    if($('gameHelp').dataset.mode!==helpMode){
      $('gameHelp').dataset.mode=helpMode;
      const hints=skating?[['W/S','Impulsar/frenar'],['A/D','Girar/equilibrio'],['Espacio','Cargar y soltar ollie'],['Q/E','Girar'],['Z/X','Flips'],['Mayús + Q/E','Shove-it'],['M','Manual'],['F','Grind'],['R','Recoger'],['Esc','Cursor']]:bmx?[['W/S','Pedalear/frenar'],['A/D','Girar/equilibrio'],['Espacio','Cargar y soltar bunny hop'],['M','Caballito/manual'],['N','Stoppie'],['Mayús + A/D','Derrape'],['Q/E','180/360'],['Z','Barspin'],['X','Tailwhip'],['C','Backflip'],['H','No-hander'],['F','Grind']]:motocross?[['W/S','Acelerar/frenar'],['A/D','Girar/equilibrio'],['Espacio','Cargar y soltar salto'],['M','Caballito'],['N','Invertido'],['Mayús + A/D','Derrape'],['Q/E','Whip'],['Z','Tabletop'],['X/C','Frontflip/backflip'],['H','No-hander'],['F','Superman'],['G','Nac-nac']]:driven?[['W/S','Acelerar/frenar'],['A/D','Girar'],['Espacio','Freno'],['P','Estacionar'],...(helpMode==='car'?[['V','Cámara']]:[]),['Esc','Cursor'],['Rueda ↑↓','Mapa']]:[['WASD','Mover'],['Mayús','Correr'],['Espacio','Saltar'],['Clic izq.','Usar objeto'],['R','Recoger skate'],['Ratón','Mirar'],['Esc','Cursor'],['Rueda ↑↓','Mapa']];
      $('gameHelp').replaceChildren(...hints.map(([key,label])=>{const span=document.createElement('span'),kbd=document.createElement('kbd');kbd.textContent=key;span.append(kbd,document.createTextNode(label));return span;}));
    }
  }
  function snapshot() {
    return [driven?.id??-1,[...cars.values()].filter(c=>c.used).map(c=>[c.id,c.x,c.root.position.y,c.z,c.heading,c.speed,Number(c.parked),c.asset?.index??-1]),Number(respawnRemaining<=0)];
  }
  function removeRemoteModel(car){scene.remove(car.root);remoteCars.delete(car);for(const resource of car.resources)resource.dispose();}
  function remoteFleet() {
    const fleet=new Map();
    return {
      update(states) {
        for(const state of states) {
          const [id,x,y,z,heading,speed,parked,modelIndex]=state;
          let car=fleet.get(id);
          if(!car) {
            const m=window.flotaMotril.catalog[modelIndex];
            car={id,...(m?window.flotaMotril.create(m):model(colors[id%colors.length])),x,z,heading};
            if(m)scene.add(car.root);
            car.marker.visible=false; fleet.set(id,car); remoteCars.add(car); car.root.position.set(x,y,z);car.root.rotation.y=heading;}
          car.x=x;car.z=z;car.heading=heading;car.speed=speed;car.target=[x,y,z,heading];car.root.visible=true;
        }
        for(const [id,car] of fleet)if(!states.some(s=>s[0]===id)){removeRemoteModel(car);fleet.delete(id);}
      },
      frame(dt,visible) {
        for(const car of fleet.values()) {
          car.root.visible=visible;
          if(!visible)continue;
          const [x,y,z,heading]=car.target, target=new V(x,y,z);
          if(car.root.position.distanceTo(target)>20)car.root.position.copy(target);else car.root.position.lerp(target,1-Math.exp(-14*dt));
          const diff=heading-car.root.rotation.y;car.root.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-14*dt));animateWheels(car,dt);
        }
      },
      close(){for(const car of fleet.values())removeRemoteModel(car);fleet.clear();}
    };
  }
  window.motrilVehicles={parkedNear,placeCar,spawnVehicle,park,resetMotion,resetLife,collisionBodies,receiveImpact,checkPlayerHit,toggle,jumpOrBrake,parkingBrake,viewChange,motion,frame,snapshot,remoteFleet,useEquippedItem,stopItemUse,skateAction,releaseSkateJump,cancelSkateCharge,flushSkateProgress,updateSkateBoard,bmxAction,releaseBmxJump,cancelBmxCharge,flushBmxProgress,updateBmxBike,updateMotocrossBike,get telemetry(){const d=driven?.dynamics,s=driven?.skate,b=driven?.bmx,m=driven?.motocross;return {speed:driven?.speed||0,type:driven?.type||'car',rpm,gear,steering,lateralSpeed,braking,impact,thirdPerson,respawnRemaining,protectionRemaining,airborne:!!d?.airborne,recovering:!!d?.recovering,altitude:d?Math.max(0,d.y-d.ground):0,verticalSpeed:d?.vy||0,pitch:d?.pitch||0,roll:d?.roll||0,itemUse:itemUse?.id||null,skate:s?{combo:s.combo,multiplier:s.multiplier,charge:s.charge,flip:s.flip,spin:s.spin,manual:s.manual,grind:s.grind?.kind||null,balance:s.balance,fall:s.fall,lastTrick:s.lastTrick}:null,bmx:b?{combo:b.combo,multiplier:b.multiplier,charge:b.charge,wheelie:b.wheelie,stoppie:b.stoppie,drift:b.drift,grind:!!b.grind,balance:b.balance,spin:b.spin,bar:b.bar,tail:b.tail,flip:b.flip,fall:b.fall,lastTrick:b.lastTrick}:null,motocross:m?{combo:m.combo,multiplier:m.multiplier,charge:m.charge,wheelie:m.wheelie,stoppie:m.stoppie,drift:m.drift,balance:m.balance,whip:m.whip,table:m.table,flip:m.flip,fall:m.fall,lastTrick:m.lastTrick}:null};},get driving(){return !!driven;}};
  window.motrilGameMotion=motion;
  window.motrilGameRender=renderView;
})();
