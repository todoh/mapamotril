(() => {
  const width=.91,length=2.14;
  const clamp=T.MathUtils.clamp;
  const angle=value=>Math.atan2(Math.sin(value),Math.cos(value));
  function axes(heading) {const c=Math.cos(heading),s=Math.sin(heading);return [[c,-s],[s,c]];}
  function heading(body){return body.heading??angle((body.angle||0)+Math.PI);}
  function contains(body,x,z,padding=0) {
    const dx=x-body.x,dz=z-body.z, [side,forward]=axes(heading(body));
    return Math.abs(dx*side[0]+dz*side[1])<(body.halfWidth??width)+padding&&Math.abs(dx*forward[0]+dz*forward[1])<(body.halfLength??length)+padding;
  }
  // Separating-axis test supplies a contact normal pointing away from the other car.
  function overlap(a,b,padding=0) {
    const dx=a.x-b.x,dz=a.z-b.z;
    if(Math.abs(dx)>5.5||Math.abs(dz)>5.5)return null;
    if(a.dynamics?.airborne||b.dynamics?.airborne){
      const ay=a.dynamics?.y??height(a.x,a.z),by=b.dynamics?.y??height(b.x,b.z);
      if(Math.abs(ay-by)>1.65)return null;
    }
    const aa=axes(heading(a)),bb=axes(heading(b));let depth=Infinity,nx=0,nz=0;
    for(const axis of [...aa,...bb]){
      const [x,z]=axis;
      const ar=(a.halfWidth??width)*Math.abs(x*aa[0][0]+z*aa[0][1])+(a.halfLength??length)*Math.abs(x*aa[1][0]+z*aa[1][1]);
      const br=(b.halfWidth??width)*Math.abs(x*bb[0][0]+z*bb[0][1])+(b.halfLength??length)*Math.abs(x*bb[1][0]+z*bb[1][1]);
      const dot=dx*x+dz*z,penetration=ar+br+padding-Math.abs(dot);
      if(penetration<=0)return null;
      if(penetration<depth){depth=penetration;const sign=dot<0?-1:1;nx=x*sign;nz=z*sign;}
    }
    return {nx,nz,depth,other:b};
  }
  function bodies(except) {
    const local=window.motrilVehicles?.collisionBodies()||[];
    return [...local,...simulation.agents.filter(a=>a.car&&!a.hit)].filter(a=>a!==except);
  }
  function contact(body,x,z,h,padding=0,allowEscape=true) {
    const candidate={x,z,heading:h,halfWidth:body?.halfWidth,halfLength:body?.halfLength,dynamics:body?.dynamics};let result=null;
    for(const other of bodies(body)){
      const hit=overlap(candidate,other,padding);
      if(!hit)continue;
      if(body&&allowEscape){const before=overlap(body,other,padding);if(before&&hit.depth<before.depth-.0005)continue;}
      if(!result||hit.depth>result.depth)result=hit;
    }
    return result;
  }
  function carAt(x,z,except,padding=.12) {
    return bodies(except).find(body=>(!body.dynamics?.airborne||body.dynamics.y-height(x,z)<1.55)&&contains(body,x,z,padding));
  }
  function pointClear(x,z) {
    return Math.abs(x)<11977&&Math.abs(z)<9977&&height(x,z)>0&&!blocked(x,z)&&!obstacles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.13);
  }
  function staticClear(x,z,h,body) {
    const c=Math.cos(h),s=Math.sin(h),center=height(x,z);
    if(body?.dynamics&&center-body.dynamics.y>1.25)return false;
    const w=body?.halfWidth??.90,l=body?.halfLength??2.12;
    for(const side of [-w,0,w])for(const end of [-l,-l/2,0,l/2,l]) {
      const a=x+c*side+s*end,b=z-s*side+c*end;
      if(!pointClear(a,b))return false;
      const ground=height(a,b);
      if(body?.dynamics){if(ground-center>1.3&&ground-body.dynamics.y>.9)return false;}
      else if(Math.abs(ground-center)>.85)return false;
    }
    return true;
  }
  function canMove(body,x,z,h) {return staticClear(x,z,h,body)&&!contact(body,x,z,h);}
  function response(vx,vz,hit,restitution=.23) {
    const dot=vx*hit.nx+vz*hit.nz;
    if(dot>=0)return {vx,vz,strength:0};
    const tangentX=vx-dot*hit.nx,tangentZ=vz-dot*hit.nz,bounce=Math.min(4.2,-dot*restitution);
    return {vx:tangentX*.87+hit.nx*bounce,vz:tangentZ*.87+hit.nz*bounce,strength:-dot};
  }
  function separate(body,hit,h,distance=.30) {
    for(const d of [Math.min(.55,Math.max(distance,hit.depth+.04)),.28,.14,.06]){
      const x=body.x+hit.nx*d,z=body.z+hit.nz*d;
      if(canMove(body,x,z,h)){body.x=x;body.z=z;return true;}
    }
    return false;
  }
  function impactNpc(body,hit,otherStrength) {
    const velocity=body.pace||0, h=heading(body),vx=-Math.sin(h)*velocity,vz=-Math.cos(h)*velocity;
    const bounce=response(vx,vz,hit),force=Math.min(2.2,Math.max(.7,otherStrength*.18));
    // Even a stationary NPC receives a modest separation impulse when struck.
    body.recoilX=bounce.vx+hit.nx*force;body.recoilZ=bounce.vz+hit.nz*force;
    body.recoilTime=.30;body.pace=0;body.wait=0;body.bumpCooldown=.35;
    separate(body,hit,h,.20);
  }
  function notifyOther(other,hit,strength) {
    if(!other||strength<.35)return;
    const reverse={nx:-hit.nx,nz:-hit.nz,depth:hit.depth,other:null};
    if(other.car){if(!other.bumpCooldown)impactNpc(other,reverse,strength);}
    else window.motrilVehicles?.receiveImpact(other,reverse,strength);
  }
  function npcImpact(body,hit,vx,vz) {
    const result=response(vx,vz,hit);
    if(!body.bumpCooldown) {
      impactNpc(body,hit,result.strength);notifyOther(hit.other,hit,result.strength);
    } else {body.pace=0;separate(body,hit,heading(body),.12);}
    return result;
  }
  function headway(body,headingValue,range=18) {
    const fx=-Math.sin(headingValue),fz=-Math.cos(headingValue);let nearest=Infinity;
    for(const other of bodies(body)){
      const dx=other.x-body.x,dz=other.z-body.z,along=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);
      if(along<=0||along>range||side>1.8)continue;
      const otherHeading=heading(other),align=Math.abs(Math.cos(otherHeading-headingValue));
      const radius=length*align+width*Math.sqrt(Math.max(0,1-align*align));
      nearest=Math.min(nearest,along-length-radius);
    }
    return nearest;
  }
  function hitPedestrians(body) {
    for(const person of simulation.agents)if(!person.car&&!person.hit&&Math.hypot(person.x-body.x,person.z-body.z)<3&&contains(body,person.x,person.z,.24))person.hit=true;
    window.motrilVehicles?.checkPlayerHit(body);
  }
  window.motrilTrafficPhysics={angle,heading,contains,overlap,bodies,contact,carAt,pointClear,staticClear,canMove,response,separate,notifyOther,npcImpact,headway,hitPedestrians};
})();
