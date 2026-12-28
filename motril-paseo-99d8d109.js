// Red peatonal local. Los enlaces sobre calzada solo se crean en pasos señalizados.
window.paseoMotril=function({people,free,distance}){
 const limit=THREE.MathUtils.clamp,turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
 const road=(x,z)=>{const c=codeAt(x,z);return c>=95&&c<195};
 let graph=[],cells=new Map(),revision=0;
 const index=(x,z)=>Math.floor(x/4)*100000+Math.floor(z/4);
 function near(q,r=4){
   const list=[];
   for(let x=q.x-r;x<=q.x+r+4;x+=4)for(let z=q.z-r;z<=q.z+r+4;z+=4)
     for(const n of cells.get(index(x,z))||[])if(distance(n,q)<=r)list.push(n);
   return list;
 }
 function point(q){
   const old=near(q,.59)[0];if(old)return old;
   const node={x:q.x,z:q.z,links:[],index:graph.length},k=index(q.x,q.z);
   if(!cells.has(k))cells.set(k,[]);
   cells.get(k).push(node);graph.push(node);return node;
 }
 function safe(a,b,cross=false){
   const count=Math.ceil(distance(a,b)/.36);
   for(let i=1;i<=count;i++){
     const x=a.x+(b.x-a.x)*i/count,z=a.z+(b.z-a.z)*i/count;
     if(codeAt(x,z)<(cross?95:195)||!free(x,z,.12))return false;
   }
   return true;
 }
 function link(a,b,cross=false){
   if(a===b||a.links.some(l=>l.to===b)||!safe(a,b,cross))return;
   a.links.push({to:b,cross});b.links.push({to:a,cross});
 }
 function crossing(x,z){
   if(!road(x,z))return;
   let closest=4,normal;
   for(const [type,w,,line,area] of roadIndex.query(x,z,10)){
     if(type!==1||area)continue;
     for(let i=1;i<line.length;i++){
       const [u,v]=line[i-1],dx=line[i][0]-u,dz=line[i][1]-v,len=Math.hypot(dx,dz);
       if(len<.1)continue;
       const t=limit(((x-u)*dx+(z-v)*dz)/(len*len),0,1),d=Math.hypot(x-u-t*dx,z-v-t*dz);
       if(d<closest){closest=d;normal=[-dz/len,dx/len,w]}
     }
   }
   if(!normal)return;
   const [nx,nz,w]=normal,ends=[];
   for(const side of [-1,1]){
     for(let d=.7;d<=Math.min(w+2,11);d+=.22){
       const u=x+side*d*nx,v=z+side*d*nz;
       if(codeAt(u,v)>=200&&codeAt(u+nx*side*.48,v+nz*side*.48)>=195&&free(u,v,.18)&&free(u+nx*side*.48,v+nz*side*.48,.18)){
         ends.push({x:u+nx*side*.48,z:v+nz*side*.48});break;
       }
     }
   }
   if(ends.length===2&&distance(...ends)>2)link(point(ends[0]),point(ends[1]),true);
 }
 function refresh(pool,p){
   revision++;graph=[];cells=new Map();
   for(const q of pool)point(q);
   const spots=localPOI(p,70);
   for(const [x,z,k] of spots)if(k==='crossing'&&distance({x,z},p)<66)crossing(x,z);
   for(const a of graph)for(const b of near(a,3.8))if(a.index<b.index)link(a,b);
   for(const [x,z,k] of spots)if(['bar','cafe','restaurant','shop','bakery','pharmacy','bench','bus_stop'].includes(k))
     for(const a of near({x,z},5))a.place=k;
   return graph.filter(n=>n.links.length);
 }
 function random(a){
   return (a.seed=Math.imul(a.seed,1664525)+1013904223>>>0)/4294967296;
 }
 function init(a,q){
   a.seed=1234+a.id*37101;a.speed=a.id%7===1?2.45+random(a)*.56:1.04+random(a)*.55;
   a.pace=0;a.activity='pasear';a.social=1+random(a)*6;a.greet=0;a.meet=random(a)*3;a.pause=0;a.look=0;
   a.node=q;a.rev=revision;a.route=[];a.pathTime=0;
   plan(a);
   if(a.route.length)a.angle=bearing(a,a.route[0].to);
 }
 // Búsqueda en anchura. Cada persona elige su propia meta y evita volver al último tramo.
 function plan(a,avoid){
   const start=a.node,from=new Map([[start,null]]),queue=[start];
   let best=start,score=-Infinity;
   for(let i=0;i<queue.length&&i<130;i++){
     const u=queue[i];
     for(const edge of u.links){
       const v=edge.to;
       if(from.has(v)||u===start&&v===avoid)continue;
       from.set(v,{u,edge});queue.push(v);
       const d=distance(v,start),ahead=(v.x-a.x)*Math.sin(a.angle)+(v.z-a.z)*Math.cos(a.angle);
       const value=Math.min(d,27)*.62+ahead*.16+random(a)*13+(v.place?7:0)+(edge.cross?8:0)-(v===a.last?11:0);
       if(value>score){best=v;score=value;}
     }
   }
   const path=[];
   while(best!==start){const {u,edge}=from.get(best);path.push(edge);best=u}
   a.route=path.reverse();a.pathTime=0;
 }
 function reconnect(a){
   const q=near(a,5).sort((u,v)=>distance(a,u)-distance(a,v)).find(n=>n.links.length&&safe(a,n));
   if(!q)return false;
   a.rev=revision;a.node=q;a.route=[];a.pathTime=0;
   if(distance(a,q)>.35)a.route.push({to:q,cross:false});else plan(a);
   return true;
 }
 function face(a,dir,dt){
   const diff=turn(dir-a.angle);
   a.angle=turn(a.angle+limit(diff,-3.9*dt,3.9*dt));return diff;
 }
 function stop(a,dt,activity){
   a.pace=Math.max(0,a.pace-dt*6);a.phase+=travel*4.68/a.size;a.activity=activity;
   return true;
 }
 function pause(a,mode,time,friend=null){
   a.activity=mode;a.pause=time;a.friend=friend;a.social=time+8+random(a)*14;
 }
 function clearCrossing(a,goal,traffic){
   const d=distance(a,goal),dx=(goal.x-a.x)/d,dz=(goal.z-a.z)/d;
   for(const b of traffic){
     const x=b.x-a.x,z=b.z-a.z;
     if(Math.abs(x)>34||Math.abs(z)>34)continue;
     const h=b.heading,speed=b.car?b.pace:b.speed||0,vx=-Math.sin(h)*speed,vz=-Math.cos(h)*speed;
     const across=x*dz-z*dx,rate=vx*dz-vz*dx,along=x*dx+z*dz;
     const t=Math.abs(rate)>.06?-across/rate:0;
     if(Math.abs(across)<(b.halfLength??2)+.55&&along>-.65&&along<d+.65)return false;
     if(t>0&&t<Math.min(4,d/a.speed+.6)){
       const conflict=along+t*(vx*dx+vz*dz);
       if(conflict>-.6&&conflict<d+.6&&Math.abs(conflict/Math.max(1.45,a.speed)-t)<1.9)return false;
     }
   }
   return true;
 }
 let traffic=[],walkers=[],player,trumpet;
 function begin(p){
   traffic=window.motrilTrafficPhysics.bodies(null);walkers=people.filter(a=>!a.car&&!a.hit);
   player=window.motrilVehicles.driving?null:p;
   trumpet=player&&window.motrilVehicles.telemetry.itemUse==='trumpet';
 }
 function step(a,dt,p){
   if(dt<=0)return true;
   const nearP=player?distance(a,player):Infinity;
   a.social-=dt;a.greet-=dt;a.meet-=dt;a.look=0;a.pathTime+=dt;
   const close=[],vehicles=[];
   for(const b of walkers)if(b!==a&&!b.hit&&distance(a,b)<3.5)close.push(b);
   if(nearP<3.5)close.push(player);
   let danger,urgency=0;
   for(const b of traffic){
     const x=a.x-b.x,z=a.z-b.z;
     if(Math.abs(x)>19||Math.abs(z)>19)continue;
     const c=Math.cos(b.heading),s=Math.sin(b.heading),speed=b.car?b.pace:b.speed||0;
     const u=(-x*s-z*c)*Math.sign(speed),l=b.halfLength??2.14,w=b.halfWidth??.91;
     if(Math.hypot(x,z)<l+3)vehicles.push(b);
     if(Math.abs(speed)>2&&u>0&&u<l+Math.abs(speed)*1.12&&Math.abs(x*c-z*s)<w+.53){
       const risk=1-(u-l)/(1.12*Math.abs(speed));
       if(risk>urgency){urgency=risk;danger=b}
     }
   }
   if(a.rev!==revision&&!a.crossing&&!reconnect(a)){
     if(distance(a,p)>42)return false;
     return stop(a,dt,'orientarse');
   }
   if(!a.route.length)plan(a);
   let edge=a.route[0];
   if(!edge)return distance(a,p)<35&&stop(a,dt,'descansar');
   if(danger){a.pause=0;a.friend=null;a.social=4}
   if(!danger&&!a.crossing&&!edge.cross&&a.pause<=0&&a.meet<=0&&a.speed<2&&a.id%3===1){
     const friend=close.find(b=>b!==player&&b.meet<=0&&b.pause<=0&&!b.crossing&&!b.route[0]?.cross&&b.speed<2&&distance(a,b)>.98&&distance(a,b)<1.9&&safe(a,b));
     if(friend){
       const seconds=3.4+random(a)*4;
       pause(a,'charlar',seconds,friend);pause(friend,'charlar',seconds,a);
       a.meet=friend.meet=30+random(a)*14;
     }
   }
   if(!danger&&!a.crossing&&a.pause<=0&&!road(a.x,a.z)){
     if(nearP>1.05&&a.greet<0&&(nearP<3&&a.id%3===0&&Math.abs(turn(bearing(a,player)-a.angle))<1.6||
        trumpet&&nearP<8&&a.id%3!==2&&safe(a,player))){
       a.greet=35;pause(a,'saludar',1.45);
     }else if(a.social<=0&&!edge.cross&&a.speed<2){
       if(random(a)<.29)pause(a,'móvil',2.4+random(a)*2.8);
       else a.social=1+random(a)*2;
     }
   }
   if(a.pause>0){
     a.pathTime-=dt;a.pause-=dt;
     const target=a.activity==='saludar'?player:a.friend;
     if(target)face(a,bearing(a,target),dt);
     if(a.friend&&(!walkers.includes(a.friend)||a.friend.friend!==a))a.pause=0;
     if(a.pause<=0)a.friend=null;
     else return stop(a,dt,a.activity);
   }
   if(edge.cross&&!a.crossing){
     a.pathTime-=dt;a.check=(a.check||0)+dt;
     face(a,bearing(a,edge.to),dt);
     a.look=.87*Math.sin(a.check*5.7);
     if(a.check<1.05||!clearCrossing(a,edge.to,traffic)){
       if(a.check>6){plan(a,edge.to);a.check=0}
       return stop(a,dt,'esperar paso');
     }
     a.check=0;a.crossing=true;
   }
   const goal=edge.to,dist=distance(a,goal);
   if(dist<.27){
     a.last=a.node;a.node=goal;a.route.shift();a.crossing=false;a.wait=0;a.pathTime=0;
     if(!a.route.length&&goal.place&&a.speed<2)pause(a,'descansar',1.5+random(a)*3.5);
     return true;
   }
   let dir=bearing(a,goal),speed=a.crossing?Math.max(1.59,a.speed):a.speed;
   let activity=a.crossing?'cruzar':speed>2?'correr':'pasear';
   if(danger){
     activity='esquivar';speed=2.95;
     if(!a.crossing){
       const s=Math.sin(danger.heading),c=Math.cos(danger.heading);
       const side=(a.x-danger.x)*c-(a.z-danger.z)*s>=0?1:-1;
       dir=Math.atan2(c*side,-s*side);
     }
   }
   if(nearP<3.3&&!a.crossing)a.look=limit(turn(bearing(a,player)-a.angle),-.7,.7);
   // Anticipar encuentros. La misma preferencia de paso a la derecha separa sentidos opuestos.
   let steer=0;
   for(const b of close){
     const dx=b.x-a.x,dz=b.z-a.z,u=dx*Math.sin(dir)+dz*Math.cos(dir),v=dx*Math.cos(dir)-dz*Math.sin(dir);
     if(u<-.25||u>2.25||Math.abs(v)>.88)continue;
     const pass=Math.abs(v)<.21?-1:-Math.sign(v);
     steer+=pass*(1-Math.max(0,u)/2.4)*(.95-Math.abs(v));
     if(u>.1&&u<1.42&&Math.abs(v)<.5&&!danger)speed=Math.min(speed,Math.max(.4,(u-.32)*1.55));
   }
   dir+=limit(steer,-.94,.94);
   const prefer=steer>0?1:-1;
   let selected=null;
   for(const offset of [0,.48,-.48,.95,-.95,1.42,-1.42]){
     const angle=dir+prefer*offset,dx=Math.sin(angle),dz=Math.cos(angle);
     const ahead=Math.min(dist,.39+.17*speed),x=a.x+dx*ahead,z=a.z+dz*ahead;
     if(codeAt(x,z)<(a.crossing?95:195)||!free(x,z,.17))continue;
     if(a.crossing&&Math.abs((x-goal.x)*(a.node.z-goal.z)-(z-goal.z)*(a.node.x-goal.x))>distance(a.node,goal)*.94)continue;
     const move=Math.min(.18,dt*Math.max(speed,a.pace));
     const nextX=a.x+dx*move,nextZ=a.z+dz*move;
     if(codeAt(nextX,nextZ)<(a.crossing?95:195)||!free(nextX,nextZ,.15))continue;
     if(close.some(b=>{
       const r=b===player?.65:.54,old=distance(a,b);
       return Math.hypot(nextX-b.x,nextZ-b.z)<Math.min(old,r)||Math.hypot(x-b.x,z-b.z)<Math.min(old,r*.93);
     }))continue;
     if(vehicles.some(b=>window.motrilTrafficPhysics.contains(b,nextX,nextZ,.22)||window.motrilTrafficPhysics.contains(b,x,z,.27)))continue;
     selected=angle;break;
   }
   if(selected===null||a.pathTime>Math.max(9,dist*2+5)&&!a.crossing){
     a.wait+=dt;
     if(a.wait>.6+(a.id%5)*.11&&!a.crossing){
       const old=goal;
       const alternate=near(a,3.8).filter(n=>n!==old&&n.links.length&&distance(n,a)>.65&&safe(a,n)&&
         !vehicles.some(b=>window.motrilTrafficPhysics.contains(b,n.x,n.z,.36))&&!close.some(b=>distance(b,n)<.6));
       if(alternate.length){
         a.last=old;a.route=[{to:alternate[Math.floor(random(a)*alternate.length)],cross:false}];
       }else if(reconnect(a)&&distance(a,a.node)<.41)plan(a,old);
       a.wait=0;a.pathTime=0;
     }
     if(a.crossing&&a.wait>1.6&&distance(a,a.node)<dist){
       const origin=a.node;a.node=goal;a.route=[{to:origin,cross:true}];a.wait=0;
     }
     return stop(a,dt,'ceder');
   }
   a.wait=0;
   const diff=face(a,selected,dt);
   speed*=limit(1.45-Math.abs(diff)*.82,0,1);
   a.pace+=limit(speed-a.pace,-dt*5.6,dt*(danger?7:2.9));
   const travel=Math.min(dist,.18,a.pace*dt)*limit(2.1-Math.abs(diff),0,1);
   a.x+=Math.sin(selected)*travel;a.z+=Math.cos(selected)*travel;
   a.phase+=travel*4.68/a.size;a.activity=activity;
   return true;
 }
 return {refresh,init,begin,step};
};

