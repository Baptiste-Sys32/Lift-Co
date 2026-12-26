/* Local body animation only. Route positions, boarding gates and seat ownership stay authoritative. */
window.LiftCoGuestAnimation=(()=>{
 'use strict';
 const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function create(ctx){
  const T=ctx.THREE,model=window.LiftCoGuestModel,world=new T.Vector3(),direction=new T.Vector3(),TAU=Math.PI*2;
  // Boot soles, hips, torso and arms for walking, shuffling on skis and standing about.
  function move(s,dt,far){
   const p=s.g.position,seed=window.LiftCoSkiMotion.personality(s).seed,u=(seed>>>0)/4294967296,turned=((seed>>>9)&255)/255;
   let m=s.bodyMotion;if(!m)m=s.bodyMotion={x:p.x,z:p.z,phase:u*TAU,clock:u*17,amount:0,stride:.5};
   const distance=Math.hypot(p.x-m.x,p.z-m.z);m.x=p.x;m.z=p.z;m.clock+=dt;
   if(s.skiPose&&(s.state==='ski'||s.state==='skiPush')){m.amount=0;return;}
   const carried=s.equipmentCarried??1,onSkis=carried<.3&&s.skis.visible,aboard=['board','ride','unload','busBoard','busRide','busUnload','networkAway'].includes(s.state);
   const moving=!aboard&&s.walking&&distance>.00001&&distance<Math.max(3,dt*6),speed=moving?distance/dt:0;
   m.stride=mix(m.stride,onSkis?.30:clamp(.32+speed*.12,.36,s.playerSprinting?.80:.66),1-Math.exp(-6*dt));
   if(moving)m.phase+=distance/m.stride*Math.PI; // one footfall per stride, independent of frame rate
   m.amount=mix(m.amount,moving?clamp(speed/1.3,.25,1):0,1-Math.exp(-10*dt));
   const amount=m.amount,rest=1-amount,ground=!far&&!aboard&&ctx.height,rootHeight=ground?ctx.height(p.x,p.z):p.y;let slope=0;
   // Weight settles on one leg, then slowly moves to the other.
   const shift=Math.sin(m.clock*.23+u*9)*.020*rest*(onSkis?.5:1);let hipY=.762-.004*rest-(onSkis?.028:0)+(Math.abs(Math.cos(m.phase))-.6)*.022*amount*(onSkis?.3:1);
   if(ground){direction.set(0,0,1).applyQuaternion(s.g.quaternion);slope=clamp(-Math.atan((ctx.height(p.x+direction.x*.18,p.z+direction.z*.18)-ctx.height(p.x-direction.x*.18,p.z-direction.z*.18))/.36),-.30,.30);}
   for(const foot of s.feet){
    const side=foot.side,q=((m.phase+(side>0?Math.PI:0))%TAU+TAU)%TAU,plant=clamp(q/Math.PI,0,1),swing=clamp((q-Math.PI)/Math.PI,0,1),z=(q<=Math.PI?m.stride*(.5-plant):m.stride*(-.5+swing*swing*(3-2*swing)))*amount;
    const heel=onSkis?0:(q<=Math.PI?.62*Math.max(0,(plant-.62)/.38)**2-.22*Math.max(0,1-plant/.16):.62*(1-clamp(swing/.55,0,1))-.22*clamp((swing-.55)/.45,0,1))*amount;
    foot.at.set(side*(onSkis?.125:mix(.128,.100,amount)),(onSkis?.034:0)+Math.sin(swing*Math.PI)*(onSkis?.018:s.playerSprinting?.12:.06)*amount,z+(onSkis?0:side*(turned-.5)*.07*rest));
    if(ground){world.copy(foot.at).setY(0).applyQuaternion(s.g.quaternion).add(p);foot.at.y+=clamp(ctx.height(world.x,world.z)-rootHeight,-.16,.16);}
    foot.pitch=slope+heel;foot.yaw=side*(onSkis?0:mix(.12+.22*(side>0?turned:1-turned),.05,amount));foot.roll=0;
    // Hips drop so that both boots stay within reach of the legs on slopes and long steps.
    const heelUp=Math.max(0,heel)*.13;hipY=Math.min(hipY,foot.at.y+heelUp+.137+Math.sqrt(Math.max(.01,.638*.638-z*z)));
   }
   const bend=['takeOff','putOn'].includes(s.state)?Math.sin(Math.PI*clamp(s.t/1.15,0,1)):0;
   s.upperBody.position.set(shift+Math.sin(m.phase)*.012*amount,hipY-bend*.10,-bend*.10);
   s.upperBody.rotation.set(bend*.85+(s.playerSprinting?.20:.075)*amount+.02*Math.sin(m.clock*.9+u*7)*rest,Math.sin(m.phase)*(onSkis?.03:.09)*amount+(turned-.5)*.16*rest*(onSkis?.3:1),-shift*2.2+Math.sin(m.phase)*.03*amount);
   s.head.rotation.set(-.03*rest,Math.sin(m.clock*.43+u*5)*.30*rest*Math.max(0,Math.sin(m.clock*.17+u*3)),0);
   for(const {arm,elbow,side}of s.arms){
    const phase=m.phase+(side>0?Math.PI:0),swing=Math.cos(phase)*amount*(onSkis?.35:1);
    arm.rotation.set(swing*.46+.04*rest,0,side*(.30-.04*amount));elbow.rotation.set(-.30-.28*amount-Math.max(0,-swing)*.35,0,-side*.10);
   }
  }
  function update(s,dt){
   if(!s.figures||dt<=0||!Number.isFinite(dt)||s.retired||s.away||!s.g.visible)return;
   const far=model.detail(s,ctx.camera?ctx.camera.position.distanceTo(s.g.position):0);move(s,dt,far);model.pose(T,s,far);
  }
  return{update};
 }
 return{create};
})();
