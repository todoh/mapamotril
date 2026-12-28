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
    const reach=(a.halfLength??length)+(b.halfLength??length)+(a.halfWidth??width)+(b.halfWidth??width)+padding;
    if(Math.abs(dx)>reach||Math.abs(dz)>reach)return null;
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
    const sections=Math.max(4,Math.ceil(l*1.6));
    for(const side of [-w,0,w])for(let i=0;i<=sections;i++) {
      const end=l*(2*i/sections-1);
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
  // Espacio entre parachoques y tiempo de llegada a la intersección.
  function scan(a,h){
    const fx=-Math.sin(h),fz=-Math.cos(h);
    let gap=Infinity,lead=null,pace=0;
    function observe(other,pedestrian=false){
      const dx=other.x-a.x,dz=other.z-a.z,u=dx*fx+dz*fz,v=dx*fz-dz*fx;
      if(u<=0||u>32||Math.abs(v)>18)return;
      const diff=pedestrian?0:heading(other)-h,c=Math.cos(diff),s=Math.sin(diff);
      const w=pedestrian?.35:other.halfWidth??width,l=pedestrian?.35:other.halfLength??length;
      const speed=pedestrian?0:other.car?other.pace:other.speed||0;
      const ahead=u-a.halfLength-l*Math.abs(c)-w*Math.abs(s);
      const lateral=a.halfWidth+w*Math.abs(c)+l*Math.abs(s)+.12;
      if(Math.abs(v)>lateral){
        // El vehículo que entra primero tiene prioridad. El ID desempata llegadas simultáneas.
        if(Math.abs(speed*s)<.4||!Number.isFinite(speed))return;
        const arrival=-v/(speed*s),mine=u/Math.max(2,a.pace);
        if(arrival<0||arrival>2.7||Math.abs(arrival-mine)>1.25)return;
        if(other.car&&(mine+.38<arrival||Math.abs(mine-arrival)<=.38&&a.id<other.id))return;
      }else if(ahead<0&&Math.abs(v)>a.halfWidth+w&&Math.abs(c)>.93)return;
      if(ahead<gap){gap=ahead;lead=other;pace=Math.max(0,c*speed);}
    }
    for(const o of bodies(a))observe(o);
    for(const o of simulation.agents)if(!o.car&&!o.hit){
      observe(o,true);
      // Ceder antes de llegar al paso, sin frenar encima de las franjas.
      const goal=o.route?.[0]?.to;
      if(!goal||(!o.crossing&&o.activity!=='esperar paso'))continue;
      const dx=o.x-a.x,dz=o.z-a.z,ex=goal.x-o.x,ez=goal.z-o.z;
      const det=fx*ez-fz*ex;
      if(Math.abs(det)<.01)continue;
      const u=(dx*ez-dz*ex)/det,t=(dx*fz-dz*fx)/det;
      const room=u-a.halfLength-.64;
      if(t>=0&&t<=1&&room>.15&&room<gap&&room<24&&
         (o.crossing||room>a.pace*a.pace/11)){
        gap=room;lead=o;pace=0;
      }
    }
    if(walking&&!window.motrilVehicles.driving)observe(cam.position,true);
    return {gap,lead,pace};
  }
  // Traza la salida lateral, el rebase y la vuelta antes de abandonar el carril.
  function aroundWall(a,span){
    const {dx,dz,width:w,offset}=a.e;
    for(const v of [-.65,.65,-1.25,1.25,-2,2]){
      if(Math.abs(offset+v)+a.halfWidth>w/2+.24)continue;
      const path=[];
      for(let u=1;u<=span;u++){
        const side=v*Math.min(1,u/2);
        const point={x:a.x+dx*u-dz*side,z:a.z+dz*u+dx*side};
        if(!canMove(a,point.x,point.z,a.heading))break;
        if(u===2||u===Math.floor(span))path.push(point);
      }
      if(path.length===2)return path;
    }
  }
  function detour(a,lead){
    if(!lead||a.join||a.bypass||!lead.halfWidth||lead.car&&lead.pace>.3||!lead.car&&!lead.parked)return;
    const {dx,dz,width:w,offset}=a.e;
    const end=(lead.x-a.x)*dx+(lead.z-a.z)*dz+a.halfLength+lead.halfLength+.7;
    if(a.e.l-a.d<end+3)return;
    for(const side of [-1,1]){
      const shift=(lead.z-a.z)*dx-(lead.x-a.x)*dz;
      const lateral=shift+side*(a.halfWidth+lead.halfWidth+.31);
      if(side*lateral<=0)continue;
      if(Math.abs(offset+lateral)+a.halfWidth>w/2+.25)continue;
      const path=[[4,lateral],[end,lateral],[Math.min(a.e.l-a.d,end+5),0]].map(([u,v])=>({x:a.x+dx*u-dz*v,z:a.z+dz*u+dx*v}));
      let from=a,ok=true;
      for(const to of path){
        const x=to.x-from.x,z=to.z-from.z,n=Math.ceil(Math.hypot(x,z)/.65),h=Math.atan2(-x,-z);
        for(let i=1;i<=n;i++)if(!canMove(a,from.x+x*i/n,from.z+z*i/n,h)){ok=false;break;}
        if(!ok)break;
        from=to;
      }
      if(ok)return path;
    }
  }
  function hitPedestrians(body) {
    for(const person of simulation.agents)if(!person.car&&!person.hit&&Math.hypot(person.x-body.x,person.z-body.z)<(body.halfLength??length)+1&&contains(body,person.x,person.z,.24))person.hit=true;
    window.motrilVehicles?.checkPlayerHit(body);
  }
  window.motrilTrafficPhysics={angle,heading,contains,overlap,bodies,contact,carAt,pointClear,staticClear,canMove,response,separate,notifyOther,npcImpact,scan,detour,aroundWall,hitPedestrians};
})();
