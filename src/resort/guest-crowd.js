/* Guests as people with bodies: smooth steps, personal space and gradual turns.
   Logical positions stay with the network. This layer only keeps bodies apart,
   continuous between states, and free to step around one another. */
window.LiftCoGuestCrowd=(()=>{
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const GROUND=new Set(['queue','load','networkWalk','networkExit','networkIdle','skiPush','ski','playerWalk','busQueue']);
 // Stable per-guest numbers. Separate salts keep unrelated habits uncorrelated.
 function trait(s,salt){let n=window.LiftCoSkiMotion.personality(s).seed^Math.imul(salt+1,0x9e3779b1);n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return((n^(n>>>16))>>>0)/4294967296;}
 const onSkis=s=>(s.equipmentCarried??1)<.5;
 function create(ctx){
  const T=ctx.THREE,{skiers}=ctx,surface=(x,z)=>ctx.skierSurfaceY?ctx.skierSurfaceY(x,z):ctx.terrainY(x,z),forward=new T.Vector3();
  const body=s=>s.crowd||(s.crowd={x:s.g.position.x,z:s.g.position.z,ox:0,oz:0,key:null,yaw:s.g.rotation.y,rate:0,used:false,hold:false});
  // Route followers and people standing in line are placed by their route or line.
  // Everyone else walks freely, so a nudge simply becomes their new position.
  const lockKey=s=>s.state==='queue'&&s.line?.joined?'line:'+s.line.lane.id:s.state==='ski'||s.state==='skiPush'||s.state==='networkWalk'&&s.edge?.route?s.state+':'+s.edge?.route?.id+(s.edge?.reverse?':r':''):s.state==='networkIdle'?'idle':null;
  function settle(s){const c=body(s);if(c.ox||c.oz){s.x+=c.ox;s.z+=c.oz;c.ox=c.oz=0;}return c;}
  // Accelerate, brake near the target, and report arrival within a human tolerance.
  function steer(s,target,dt,{pace=2.8,radius=.08,stop=true}={}){
   const c=settle(s),dx=target.x-s.x,dz=target.z-s.z,d=Math.hypot(dx,dz),top=window.LiftCoGuestWalking.speed(s,pace);c.used=true;
   if(dt>0){const want=stop?Math.min(top,Math.sqrt(2*2.4*Math.max(0,d-radius*.5))):top;c.rate+=clamp(want-c.rate,-4*dt,2.6*dt);c.rate=Math.max(0,c.rate);}
   const step=Math.min(d,c.rate*dt);if(d>.03&&step>0){s.x+=dx/d*step;s.z+=dz/d*step;if(d>.12)s.g.rotation.y=Math.atan2(dx,dz);}
   s.walking=step>.0005;s.g.rotation.x=s.g.rotation.z=0;s.g.position.set(s.x,surface(s.x,s.z),s.z);return d<=radius;
  }
  // Pedestrians keep right, each at their own distance from the middle of the path.
  function pathOffset(s,route,distance,dirX,dirZ){
   const half=Math.max(0,(route.width||3)/2-.55),along=Math.min(distance,route.length-distance),fade=clamp(along/5,0,1),ease=fade*fade*(3-2*fade);
   const side=half*(.22+.70*trait(s,3)+.08*Math.sin(distance*.11+trait(s,4)*6.28))*ease;return{x:-dirZ*side,z:dirX*side};
  }
  function idleOffset(s){const a=trait(s,5)*Math.PI*2,r=.5+3.8*Math.sqrt(trait(s,6));return{x:Math.sin(a)*r,z:Math.cos(a)*r};}
  function begin(){for(const s of skiers){const c=body(s);c.used=false;c.hold=false;}follow();}
  // On snow, watch the person in front: hold back behind them or pass with room.
  const lanes=new Map();
  function follow(){
   lanes.clear();for(const s of skiers){s.snowLead=null;if(s.retired||s.away||!['ski','skiPush'].includes(s.state)||!s.edge?.route)continue;const key=s.state+':'+s.edge.route.id+(s.edge.reverse?':r':'');if(!lanes.has(key))lanes.set(key,[]);lanes.get(key).push(s);}
   // The slow approach at the bottom is part of the same descent.
   const entries=[...lanes.values()];for(const list of entries){const r=list[0].edge.route,ahead=list[0].state==='ski'&&r.stationAccess?.[1]&&lanes.get('skiPush:'+r.stationAccess[1].id);list.ahead=(ahead||[]).map(o=>({distance:r.length+o.distance,lateralOffset:0,actualSpeed:o.actualSpeed,ticket:o.ticket}));}
   for(const list of entries){if(list.ahead.length)list.push(...list.ahead);list.sort((a,b)=>b.distance-a.distance||a.ticket-b.ticket);
    for(let i=1;i<list.length;i++){const s=list[i];if(!s.g)continue;for(let j=i-1;j>=0;j--){const o=list[j],gap=o.distance-s.distance;if(gap>16)break;const across=(s.lateralOffset||0)-(o.lateralOffset||0);if(!s.snowLead||gap-Math.abs(across)*1.5<s.snowLead.gap-Math.abs(s.snowLead.across)*1.5)s.snowLead={gap,across,speed:o.actualSpeed||0};}}
   }
  }
  const weight=s=>s.playerControlled||s.state==='playerWalk'?0:s.state==='queue'&&s.line?.joined?0:s.state==='ski'?.35:s.state==='skiPush'?.5:s.state==='load'?.6:1;
  const cells=new Map(),list=[];
  function separate(dt){
   cells.clear();list.length=0;
   for(const s of skiers){if(s.retired||s.away||!GROUND.has(s.state)||!s.g.visible)continue;const c=s.crowd;c.w=weight(s);c.px=s.g.position.x+c.ox;c.pz=s.g.position.z+c.oz;c.py=s.g.position.y;c.sx=c.px;c.sz=c.pz;
    const skis=onSkis(s);if(s.skiPose){forward.set(0,0,1).applyQuaternion(s.g.quaternion);c.fx=forward.x;c.fz=forward.z;}else{c.fx=Math.sin(c.yaw);c.fz=Math.cos(c.yaw);}c.h=skis?.82:0;c.r=skis?.27:.31;list.push(s);
    const key=Math.floor(c.px/3)*73856093^Math.floor(c.pz/3)*19349663;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(s);}
   for(let pass=0;pass<4;pass++)for(const s of list){const a=s.crowd,gx=Math.floor(a.sx/3),gz=Math.floor(a.sz/3);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const near=cells.get((gx+i)*73856093^(gz+j)*19349663);if(!near)continue;for(const o of near){
     const b=o.crowd,total=a.w+b.w;if(o===s||!total||s.ticket>o.ticket||s.ticket===o.ticket&&list.indexOf(s)>list.indexOf(o)||Math.abs(a.py-b.py)>2)continue;
     const limit=a.r+b.r+.06;if(Math.hypot(a.px-b.px,a.pz-b.pz)>limit+a.h+b.h)continue;
     // Closest points between the two footprints (a point in boots, a line on skis).
     let u=0,v=0;const rx=a.px-b.px,rz=a.pz-b.pz,dot=a.fx*b.fx+a.fz*b.fz;
     if(a.h||b.h){const da=a.fx*rx+a.fz*rz,db=b.fx*rx+b.fz*rz,den=1-dot*dot;u=a.h&&b.h&&den>.001?clamp((dot*db-da)/den,-a.h,a.h):a.h?clamp(-da,-a.h,a.h):0;v=clamp(dot*u+db,-b.h,b.h);u=clamp(dot*v-da,-a.h,a.h);}
     let nx=rx+a.fx*u-b.fx*v,nz=rz+a.fz*u-b.fz*v,d=Math.hypot(nx,nz);if(d>=limit)continue;
     if(d<.02){const t=trait(s,7)*6.28;nx=Math.sin(t);nz=Math.cos(t);d=1;const push=limit*.5;a.px+=nx*push*a.w/total;a.pz+=nz*push*a.w/total;b.px-=nx*push*b.w/total;b.pz-=nz*push*b.w/total;continue;}
     const push=(limit-d)*.65/d;a.px+=nx*push*a.w/total;a.pz+=nz*push*a.w/total;b.px-=nx*push*b.w/total;b.pz-=nz*push*b.w/total;
    }}
   }
   for(const s of list){const c=s.crowd,dx=c.px-c.sx,dz=c.pz-c.sz,d=Math.hypot(dx,dz);if(d<1e-5)continue;const k=Math.min(1,(s.state==='ski'?2.2:1.5)*dt/d);c.ox+=dx*k;c.oz+=dz*k;}
  }
  function finish(dt){
   if(!(dt>0))return;
   for(const s of skiers){const c=body(s);if(s.retired||s.away||!GROUND.has(s.state)||s.state==='playerWalk'){c.x=s.g.position.x;c.z=s.g.position.z;c.ox=c.oz=0;c.key=null;c.yaw=s.g.rotation.y;c.rate=0;continue;}
    const key=lockKey(s),p=s.g.position;
    if(key!==c.key){if(key){const dx=c.x-p.x,dz=c.z-p.z;if(Math.hypot(dx,dz)<7){c.ox=dx;c.oz=dz;}else{c.ox=c.oz=0;c.yaw=s.g.rotation.y;}}c.key=key;}
    if(key){const wish=key==='idle'?idleOffset(s):c.wish||{x:0,z:0},dx=wish.x-c.ox,dz=wish.z-c.oz,d=Math.hypot(dx,dz),rate=(s.state==='ski'?2.4:s.state==='skiPush'?1.4:.9)*dt;if(d>1e-5){const k=Math.min(1,rate/d);c.ox+=dx*k;c.oz+=dz*k;}}c.wish=null;
    if(!c.used)c.rate=key&&s.walking?window.LiftCoGuestWalking.speed(s):Math.max(0,c.rate-4*dt);
   }
   separate(dt);
   for(const s of skiers){const c=s.crowd;if(!c||s.retired||s.away||!GROUND.has(s.state)||s.state==='playerWalk')continue;const p=s.g.position;
    if(c.ox||c.oz){const before=surface(p.x,p.z);p.x+=c.ox;p.z+=c.oz;p.y+=surface(p.x,p.z)-before;if(!c.key){s.x=p.x;s.z=p.z;c.ox=c.oz=0;}}
    const moved=Math.hypot(p.x-c.x,p.z-c.z);
    if(!s.skiPose){const want=s.g.rotation.y,limit=(onSkis(s)?2.4:4.2)*dt,turn=wrap(want-c.yaw);c.yaw=wrap(c.yaw+clamp(turn*Math.min(1,(onSkis(s)?5:8)*dt),-limit,limit));s.g.rotation.y=c.yaw;s.walking=moved>.12*dt;}
    else c.yaw=s.heading??s.g.rotation.y;
    c.x=p.x;c.z=p.z;
   }
  }
  function forget(s){s.crowd=null;s.line=null;s.snowLead=null;}
  return{begin,finish,steer,settle,pathOffset,forget,body,surface};
 }
 return{create,trait,onSkis};
})();
