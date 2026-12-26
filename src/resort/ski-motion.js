/* Terrain frames, individual ski lines and a small articulated downhill pose. */
window.LiftCoSkiMotion=(()=>{
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a||1),0,1);return t*t*(3-2*t);},damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt));
 function random(seed){let h=seed|0;return()=>{h=(h+0x6D2B79F5)|0;let t=Math.imul(h^h>>>15,1|h);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296;};}
 function personality(s){
  if(s.skiPersonality)return s.skiPersonality;const seed=s.skiSeed??=Math.floor(Math.random()*4294967296),rng=random(seed),pick=(seed>>>0)%10,style=pick<2?'direct':pick<5?'cruiser':pick<8?'carver':'short-turns',ability=clamp(s.ability??1,0,3);
  const profile={direct:[.06,.12,70,105],cruiser:[.43,.63,36,56],carver:[.64,.81,53,81],'short-turns':[.29,.47,22,35]}[style];
  return s.skiPersonality={style,amplitude:mix(profile[0],profile[1],rng()),wavelength:mix(profile[2],profile[3],rng()),phase:rng()*Math.PI*2,bias:(rng()-.5)*.20,pace:4.8+ability*1.3+rng()*1.3+(style==='direct'?1.5:0),seed};
 }
 function create(ctx){
  const T=ctx.THREE,up=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3(),normal=new T.Vector3(),basis=new T.Matrix4();
  function centre(r,d){d=clamp(d,0,r.length);let lo=0,hi=r.distances.length-1;while(lo+1<hi){const mid=(lo+hi)>>1;if(r.distances[mid]<=d)lo=mid;else hi=mid;}const a=r.samples[lo],b=r.samples[hi],u=(d-r.distances[lo])/(r.distances[hi]-r.distances[lo]||1),range=r.sourceRange||[0,1],v=(range[0]+(range[1]-range[0])*d/(r.length||1))*Math.max(1,(r.points?.length||2)-1),i=Math.min((r.points?.length||2)-2,Math.floor(v)),t=v-i;
   return{x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),width:r.points?.length>1?mix(r.points[i]?.width||r.width,r.points[i+1]?.width||r.width,t):r.width};
  }
  function line(r,d,p,push,reverse){
   const c=centre(r,d),a=centre(r,d-2),b=centre(r,d+2),dx=b.x-a.x,dz=b.z-a.z,ds=Math.hypot(dx,dz)||1;
   const before=centre(r,d-4),after=centre(r,d+4),ax=c.x-before.x,az=c.z-before.z,bx=after.x-c.x,bz=after.z-c.z,curvature=Math.abs(Math.atan2(az*bx-ax*bz,ax*bx+az*bz))/(Math.hypot(ax,az)+Math.hypot(bx,bz)||1)*2;
   const half=Math.max(0,c.width/2-1.25),room=Math.min(half,.30/Math.max(.001,curvature)),envelope=smooth(0,Math.min(18,r.length*.24),d)*smooth(0,Math.min(24,r.length*.24),r.length-d),phase=d*Math.PI*2/p.wavelength+p.phase+.12*Math.sin(d*.012+p.phase),offset=push?0:room*envelope*(p.bias+p.amplitude*(.88*Math.sin(phase)+.12*Math.sin(phase*.47+p.phase)));
   const x=c.x+dz/ds*offset,z=c.z-dx/ds*offset,height=push&&ctx.skierSurfaceY?ctx.skierSurfaceY:ctx.terrainY;
   return{x,z,y:height(x,z),offset:reverse?-offset:offset,width:c.width,room,envelope,reverse};
  }
  function frame(r,d,p,push,reverse){
   const at=line(r,d,p,push,reverse),a=line(r,Math.max(0,d-.45),p,push,reverse),b=line(r,Math.min(r.length,d+.45),p,push,reverse),sign=reverse?-1:1,dx=(b.x-a.x)*sign,dz=(b.z-a.z)*sign,ds=Math.hypot(dx,dz)||1,span=Math.min(r.length,d+.45)-Math.max(0,d-.45),height=push&&ctx.skierSurfaceY?ctx.skierSurfaceY:ctx.terrainY;
   // The contact frame averages the ski footprint instead of locking the body to world up.
   const fx=dx/ds,fz=dz/ds,along=(height(at.x+fx*.85,at.z+fz*.85)-height(at.x-fx*.85,at.z-fz*.85))/1.7,across=(height(at.x+fz*.32,at.z-fx*.32)-height(at.x-fz*.32,at.z+fx*.32))/.64;
   const gx=along*fx+across*fz,gz=along*fz-across*fx;normal.set(-gx,1,-gz).normalize();forward.set(fx,along,fz).normalize();right.crossVectors(normal,forward).normalize();up.crossVectors(forward,right).normalize();basis.makeBasis(right,up,forward);
   return{...at,fx,fz,along,ratio:Math.max(.6,Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/(span||1)),basis,normal};
  }
  // Leave a ski length behind the person in front, slow down for them, or pass with room.
  function spaced(s,desired,m){const lead=s.snowLead;if(!lead||Math.abs(lead.across)>1.25)return desired;return clamp(lead.speed+(lead.gap-2.7)*.9,0,desired);}
  function passing(s,width,dt){const lead=s.snowLead,m=s.skiMotion,limit=Math.max(0,width/2-1.1);let aim=0;if(lead&&!m.push&&lead.gap<15&&lead.gap>-1&&Math.abs(lead.across)<2.1&&m.speed>lead.speed-.8){m.passSide??=(lead.across||((personality(s).seed&1)?1:-1))>0?1:-1;aim=m.passSide*2.1;}else if(!lead||lead.gap>18)m.passSide=null;const offset=s.lateralOffset||0;aim=clamp(offset+aim,-limit,limit)-offset;m.dodge=(m.dodge||0)+clamp(aim-(m.dodge||0),-1.3*dt,1.3*dt);s.dodge=m.push?0:m.dodge;s.lateralOffset=offset+s.dodge;}
  let powder=null,powderMaterial=null;const particles=Array.from({length:256},()=>({life:0})),dummy=new T.Object3D();let nextParticle=0;
  if(ctx.scene){powderMaterial=new T.MeshBasicMaterial({color:0xecf0e9,transparent:true,opacity:.18,depthWrite:false});powder=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),powderMaterial,particles.length);powder.name='Turn powder';powder.visible=false;powder.frustumCulled=false;ctx.scene.add(powder);}
  function advance(s,r,dt,push=false,reverse=false){
   if(!Number.isFinite(dt)||dt<=0)return;const p=personality(s);
   if(s.skiMotion?.route!==r||s.skiMotion.push!==push||s.skiMotion.reverse!==reverse){const run=s.skiRuns||0;s.skiMotion={route:r,push,reverse,speed:Math.min(push?2.6:3.2,Math.max(.6,s.crowd?.rate??3)),lean:0,emission:0,phase:p.phase,skate:push?1:0,profile:{...p,phase:p.phase+run*.91,wavelength:p.wavelength*(1+.09*Math.sin(run*2.3+p.phase))}};if(!push)s.skiRuns=run+1;s.lastTrack=null;}
   const m=s.skiMotion,steps=Math.max(1,Math.ceil(dt/.05)),h=dt/steps;let contact;
   for(let step=0;step<steps;step++){
    const d=reverse?r.length-s.distance:s.distance,current=frame(r,d,m.profile,push,reverse),look=line(r,clamp(d+(reverse?-2:2),0,r.length),m.profile,push,reverse),far=line(r,clamp(d+(reverse?-4:4),0,r.length),m.profile,push,reverse),aHeading=Math.atan2(current.fx,current.fz),bHeading=Math.hypot(far.x-look.x,far.z-look.z)>.1?Math.atan2(far.x-look.x,far.z-look.z):aHeading,angle=Math.atan2(Math.sin(bHeading-aHeading),Math.cos(bHeading-aHeading)),curvature=angle/Math.max(2,Math.hypot(far.x-current.x,far.z-current.z));
    const turning=clamp(Math.abs(curvature)*26,0,1),remaining=r.length-s.distance,pace=push?2.6:clamp((p.pace-current.along*7)/(1+turning*.45),2.8,13.5),desired=push?pace:mix(2.8,pace,smooth(0,24,remaining));
    m.speed=Math.max(0,m.speed+clamp(spaced(s,desired,m)-m.speed,-5.5*h,2.2*h));s.distance=Math.min(r.length,s.distance+m.speed*h/current.ratio);m.phase+=m.speed*h*(push?2.5:1.65);
    const nextD=reverse?r.length-s.distance:s.distance;contact=frame(r,nextD,m.profile,push,reverse);m.lean=damp(m.lean,push?0:clamp(-Math.atan(m.speed*m.speed*curvature/9.81)*.75,-.48,.48),9,h);m.turn=turning;m.skate=damp(m.skate,push||contact.along>-.035&&m.speed<6?1:0,6,h);
   }
   s.actualSpeed=m.speed;s.x=contact.x;s.z=contact.z;s.heading=Math.atan2(contact.fx,contact.fz);s.lateralOffset=contact.offset;passing(s,contact.width||r.width||10,dt);s.walking=false;
   s.g.quaternion.setFromRotationMatrix(contact.basis);s.g.position.set(contact.x-contact.normal.x*.035,contact.y-contact.normal.y*.035,contact.z-contact.normal.z*.035);
   s.skiPose={lean:m.lean,turn:m.turn,speed:m.speed,push,skating:m.skate,phase:m.phase,brake:push?0:1-smooth(0,24,r.length-s.distance),novice:(s.ability??1)<2,normal:contact.normal.clone(),crouch:push?.12:clamp(.16+m.speed*.024+m.turn*.23,.15,.65)};
   if(powder&&!push&&m.turn>.28&&m.speed>4&&s.distance>8&&s.distance<r.length-12){m.emission+=dt*(2+m.turn*3);while(m.emission>=1){m.emission--;const part=particles[nextParticle++%particles.length],side=m.lean<0?1:-1,x=s.x-contact.fz*side*.28-contact.fx*.65,z=s.z+contact.fx*side*.28-contact.fz*.65;Object.assign(part,{x,z,y:ctx.terrainY(x,z)+.08,vx:-contact.fx*.5-contact.fz*side*.5,vz:-contact.fz*.5+contact.fx*side*.5,vy:.55,life:.65,size:.06+m.turn*.09});}}
  }
  // Hips low and inside the turn, chest over the front of the boots, both skis on their edges.
  function pose(s){
   const p=s.skiPose;if(!p||!s.feet)return;const skating=p.skating,phase=p.phase,stroke=Math.sin(phase),lean=p.lean+stroke*.10*skating,crouch=p.crouch,brake=p.brake,wedge=brake*(p.novice?.22:.10),pulse=Math.max(0,Math.cos(phase))*skating;
   for(const foot of s.feet){
    const side=foot.side,kick=Math.max(0,stroke*side)*skating,slide=stroke*side*.13*skating,outside=clamp(-lean*side*2,-1,1),stance=.120+crouch*.035+brake*.065;
    foot.at.set(side*(stance+kick*.10),.064+kick*.035,slide-outside*.05*(1-skating));foot.pitch=kick*.035;foot.yaw=-side*(wedge+kick*.14);foot.roll=lean*.62;
   }
   s.upperBody.position.set(-lean*.24,.775-crouch*.25-Math.abs(lean)*.05+Math.cos(phase*2)*.014*skating,-.02-crouch*.15);s.upperBody.rotation.set(.16+crouch*.62+pulse*.12,lean*.24,lean*.42);s.head.rotation.set(-.10-pulse*.04,-lean*.45,-lean*.15);
   for(const {arm,elbow,side}of s.arms){
    const inside=Math.sign(lean)===side,plant=Math.max(0,Math.abs(lean)-.10)*(inside?1:-.4),relax=Math.sin(s.t*1.4+side)*.04;
    arm.rotation.set(mix(-.62-crouch*.25+plant*.55+relax,-.42+stroke*.48,skating),0,side*(.46+crouch*.12+brake*.08));elbow.rotation.set(-.62-crouch*.20-pulse*.18,0,-side*.16);
   }
  }
  function clear(s){s.skiMotion=null;s.skiPose=null;s.actualSpeed=0;s.lateralOffset=0;s.dodge=0;}
  function tick(dt){if(!powder||dt<=0)return;let visible=false;for(let i=0;i<particles.length;i++){const p=particles[i];p.life=Math.max(0,p.life-dt);if(p.life>0){visible=true;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=Math.max(p.y+p.vy*dt,ctx.terrainY(p.x,p.z)+.025);p.vy-=dt*.65;const size=p.size*(1.8-p.life)*p.life/.65;dummy.position.set(p.x,p.y,p.z);dummy.scale.set(size*1.5,size*.7,size);dummy.rotation.set(0,p.life,0);}else{dummy.position.set(0,-1000,0);dummy.scale.setScalar(0);}dummy.updateMatrix();powder.setMatrixAt(i,dummy.matrix);}powder.visible=visible;powder.instanceMatrix.needsUpdate=true;}
  return{advance,pose,clear,tick,personality,dispose(){powder?.removeFromParent();powder?.dispose();powder?.geometry.dispose();powderMaterial?.dispose();}};
 }
 return{create,personality};
})();
