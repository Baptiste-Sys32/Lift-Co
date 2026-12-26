/* Lift lines that people form themselves. A line is a strip of snow behind the
   gate, not a row of numbered places. Guests stand where there is room, close up
   when the person ahead has really moved, and never occupy the same spot. */
window.LiftCoGuestQueue=(()=>{
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a||1),0,1);return t*t*(3-2*t);};
 const STEP=.25,LENGTH=90;
 function create(ctx,crowd){
  const {THREE:T,lifts,skiers,cabinInterior}=ctx,trait=window.LiftCoGuestCrowd.trait,lanes=new Map(),seat=new T.Vector3(),grip=new T.Vector3(),way=new T.Vector3(),spare={};let clock=0;
  function obstacles(lift){const boxes=[];for(const other of lifts){const d=other.def,spec=window.LiftCoLiftTypes.find(t=>t.id===(d.type||'gondola'));if(!spec||!ctx.stationSettings)continue;for(const box of window.LiftCoPlacement.terminalBoxes(d,spec,ctx.stationSettings(d)))boxes.push({box,own:other===lift});}return boxes;}
  // Straight beside the station, then an easy bend across open snow.
  function trace(origin,back,bend,straight){
   const points=[];let x=origin.x,z=origin.z,yaw=Math.atan2(back.x,back.z);
   for(let i=0;i*STEP<=LENGTH;i++){points.push({x,z,tx:Math.sin(yaw),tz:Math.cos(yaw)});const u=i*STEP;yaw+=bend*smooth(straight,straight+5,u)*(1-smooth(straight+20,straight+30,u))*STEP;x+=Math.sin(yaw)*STEP;z+=Math.cos(yaw)*STEP;}
   return points;
  }
  function make(id,lift,end,dest,station){
   const a=station.queuePoint(0),b=station.queuePoint(1),d=Math.hypot(b.x-a.x,b.z-a.z)||1,back={x:(b.x-a.x)/d,z:(b.z-a.z)/d};
   // +v points right of someone facing the gate. Away from the rope is the open side.
   const right={x:back.z,z:-back.x},gateSide=(station.load.x-a.x)*right.x+(station.load.z-a.z)*right.z,open=Math.abs(gateSide)<.4?0:-Math.sign(gateSide);
   const reversible=lift.LIFT.reversible,skis=!!lift.LIFT.isChair,next=!!window.LiftCoNextAlignment?.isNext(lift.def),fixed=!!lift.LIFT.fixedGrip;
   // Room on the platform between the riders at the gate and the outer railing.
   const near=skis?(next?(fixed?0:-.2):-.35):next?.45:.05,far=next?(fixed?2.4:1.2):fixed?1.45:1.4,deck=reversible?(lift.LIFT.funitel?[-1.25,1.25]:[-2.5,2.5]):open>0?[near,far]:[-far,-near];
   let straight=2;for(let u=0;u<34;u+=1){const x=a.x+back.x*u,z=a.z+back.z*u;if(Math.abs(crowd.surface(x,z)-ctx.terrainY(x,z))>.1)straight=u+3;}
   const boxes=obstacles(lift),towers=(lift.supports||[]).filter(s=>s.number!==undefined&&lift.worldPoint).map(s=>lift.worldPoint(0,s.z));let best=null;
   for(const bend of [.045,.028,0,-.028,-.045]){
    const points=trace(a,back,bend*(open||1)*-1,straight),heights=[];let cost=Math.abs(bend-.045)*20;
    for(let u=straight;u<straight+32;u+=2){const p=points[Math.round(u/STEP)];heights.push(ctx.terrainY(p.x,p.z));
     for(const {box,own}of boxes){const distance=window.LiftCoPlacement.boxDistance(box,p.x,p.z);if(!own&&distance<4||own&&u>straight+8&&distance<2)cost+=25;}
     for(const t of towers)if(Math.hypot(t.x-p.x,t.z-p.z)<3.2)cost+=20;
     for(const b of ctx.doc.buildings||[])if(window.LiftCoVillage.contains(window.LiftCoVillage.footprint(b),p,3))cost+=40;}
    for(let i=1;i<heights.length;i++)cost+=Math.max(0,Math.abs(heights[i]-heights[i-1])/2-.10)*8;
    if(!best||cost<best.cost)best={cost,points};
   }
   return{id,lift,end,dest,station,points:best.points,open,deck,straight,skis,members:[],stamp:-1,flow:new Map(),length:skis?2.1:.66,side:skis?.70:.72,back};
  }
  function lane(lift,end,dest,station){
   const id=lift.def.id+':'+end+(end==='mid'?':'+dest:'');let l=lanes.get(id);if(!l||l.lift!==lift){l=make(id,lift,end,dest,station);lanes.set(id,l);}l.station=station;return l;
  }
  function bounds(l,u){const t=smooth(l.straight-1,l.straight+5,u),wide=l.open?(l.open>0?[-1.2,2.4]:[-2.4,1.2]):[-2.2,2.2];return[mix(l.deck[0],wide[0],t),mix(l.deck[1],wide[1],t)];}
  function at(l,u,v,out={}){const f=clamp(u/STEP,0,l.points.length-1.001),i=Math.floor(f),t=f-i,a=l.points[i],b=l.points[i+1],tx=mix(a.tx,b.tx,t),tz=mix(a.tz,b.tz,t);out.x=mix(a.x,b.x,t)+tz*v;out.z=mix(a.z,b.z,t)-tx*v;out.yaw=Math.atan2(-tx,-tz);return out;}
  function project(l,x,z){let best=null;for(let i=0;i<l.points.length;i+=2){const p=l.points[i],d=(p.x-x)**2+(p.z-z)**2;if(!best||d<best.d)best={d,i};}const p=l.points[best.i],dx=x-p.x,dz=z-p.z;return{u:best.i*STEP+dx*p.tx+dz*p.tz,v:dx*p.tz-dz*p.tx};}
  const space=(l,s)=>l.length+(l.skis?.05+.55*trait(s,11):.10+.62*trait(s,11)**1.5);
  const clearSide=(l,m,v,u=m.u)=>l.members.every(o=>o===m||Math.abs(o.u-u)>=l.length-.02||Math.abs(o.v-v)>=l.side-.01||Math.abs(o.v-v)>Math.abs(o.v-m.v));
  const tail=l=>l.members.reduce((n,m)=>Math.max(n,m.u),-l.length);
  function add(l,s,u,v){const line=s.line={lane:l,joined:true,u:Math.max(0,u),v,s,speed:0,moving:false,wait:0,think:.2+trait(s,12),wish:v,friend:null,since:clock};
   // Some guests arrive together and like to stand side by side.
   const last=l.lastJoin;if(last&&last.s.line===last&&clock-last.since<9&&!last.friend&&trait(s,13)<.48){line.friend=last;last.friend=line;}l.lastJoin=line;l.members.push(line);return line;}
  function leave(s){const m=s.line;if(!m)return;if(m.joined){const i=m.lane.members.indexOf(m);if(i>=0)m.lane.members.splice(i,1);if(m.friend?.friend===m)m.friend.friend=null;}s.line=null;}
  function tailPoint(l,s){const u=Math.min(LENGTH-4,Math.max(.8,tail(l)+space(l,s)+.9)),[lo,hi]=bounds(l,u),p=at(l,u,mix(lo,hi,.15+.7*trait(s,14)));return new T.Vector3(p.x,crowd.surface(p.x,p.z),p.z);}
  function tryJoin(l,s,patience=0){
   const end=tail(l),need=space(l,s),p=project(l,s.x,s.z),behind=p.u>end+need*.6||!l.members.length&&p.u>-1.5,reach=behind?1.9:.7,u=clamp(p.u,0,LENGTH-1),[lo,hi]=bounds(l,u);
   at(l,u,p.v,way);if(Math.hypot(way.x-s.x,way.z-s.z)>1.6)return false;
   const taken=v=>l.members.some(m=>Math.abs(m.u-u)<l.length&&Math.abs(m.v-v)<l.side);let v=clamp(p.v,lo,hi);
   // Late in a long wait, accept any free side of the line instead of circling it.
   if(patience>20&&taken(v))for(let k=0;k<=6;k++){const other=mix(lo,hi,k/6);if(Math.abs(other-p.v)<1.6&&!taken(other)){v=other;break;}}
   if(Math.abs(p.v-v)>reach||taken(v)||l.members.filter(m=>m.u>u+.3).length>(patience>20?4:1))return false;
   place(s,l,add(l,s,u,v));return true;
  }
  // One pass per frame, front to back, so a gap travels down the line as people notice it.
  function advance(l,dt){
   l.members=l.members.filter(m=>m.s.line===m&&m.s.state==='queue'&&!m.s.retired);l.members.sort((a,b)=>a.u-b.u||a.since-b.since);
   for(let i=0;i<l.members.length;i++){const m=l.members[i],s=m.s,need=space(l,s);
    let room=m.u-.18*trait(s,15);for(let j=i-1;j>=0;j--){const o=l.members[j];if(Math.abs(o.v-m.v)<l.side-.02)room=Math.min(room,m.u-o.u-need);}
    m.think-=dt;
    if(m.think<=0){m.think=.8+1.6*trait(s,16);const [lo,hi]=bounds(l,Math.max(0,m.u-1.5));let best=Infinity;
     for(let k=0;k<=8;k++){const v=mix(lo,hi,k/8);let stop=0;for(let j=0;j<i;j++){const o=l.members[j];if(Math.abs(o.v-v)<l.side)stop=Math.max(stop,o.u+need);}
      let cost=stop+Math.abs(v-m.v)*.7+Math.abs(v-mix(lo,hi,trait(s,14)))*.25;if(m.friend&&Math.abs(m.friend.u-m.u)<3)cost+=Math.abs(Math.abs(v-m.friend.v)-l.side*1.08)*.55;if(cost<best){best=cost;m.wish=v;}}}
    // Nobody reacts at once, and small gaps are not worth a step.
    const slack=(l.skis?.40:.22)+.55*trait(s,17);
    if(m.moving){if(room<.03){m.moving=false;m.wait=0;}}else if(room>slack||room>.12&&i===0){m.wait+=dt;if(m.wait>.12+.75*trait(s,18))m.moving=true;}else m.wait=0;
    const pace=(l.skis?.85:1.0)*(.85+.4*trait(s,19))+Math.min(.6,Math.max(0,room-2)*.25),want=m.moving?Math.min(pace,Math.sqrt(2*1.5*Math.max(0,room))):0;
    m.speed=Math.max(0,m.speed+clamp(want-m.speed,-3*dt,1.5*dt));let step=Math.min(Math.max(0,room),m.speed*dt),u=m.u-step;
    const [lo,hi]=bounds(l,u),slide=(l.skis?.35:.55)*Math.max(step,m.speed*dt*.5),target=clamp(m.wish,lo,hi),v=m.v+clamp(target-m.v,-slide,slide);
    if(Math.abs(v-m.v)>1e-5&&clearSide(l,m,v,u))m.v=v;
    if(m.v<lo-.02||m.v>hi+.02){const fit=m.v+clamp(clamp(m.v,lo,hi)-m.v,-.7*dt,.7*dt);if(clearSide(l,m,fit,u))m.v=fit;else u=m.u;}
    m.step=m.u-u;m.u=u;
   }
  }
  function delta(lift,c,gate){const total=lift.LOOP?.total;if(!total||!Number.isFinite(gate))return null;return((c.s-gate+total/2)%total+total)%total-total/2;}
  // Where each rider waits: a row under the chair seats, or a loose cluster at the door.
  function spot(l,c,index){
   const {lift,station}=l,cap=c.riders.length;
   if(lift.LIFT.reversible){const p=lift.boardingPoint?lift.boardingPoint(index,c).clone():station.load.clone();if(!lift.endInfo&&l.end==='top'){p.x+=lift.def.top[0]-lift.def.base[0];p.z+=lift.def.top[1]-lift.def.base[1];}return{x:p.x,z:p.z,yaw:null};}
   if(lift.LIFT.isChair){
    l.row??=(()=>{lift.LOOP.pos(station.gate,grip);const p=lift.root.localToWorld(grip.clone());lift.LOOP.dir(station.gate,grip);const yaw=Math.atan2(grip.x,grip.z)+lift.root.rotation.y;return{x:p.x,z:p.z,yaw};})();
    cabinInterior(c,index,seat);c.g.getWorldPosition(grip);const yaw=c.yaw+lift.root.rotation.y,across=(seat.x-grip.x)*Math.cos(yaw)-(seat.z-grip.z)*Math.sin(yaw),r=l.row,lead=.35;
    return{x:r.x+Math.cos(r.yaw)*across+Math.sin(r.yaw)*lead,z:r.z-Math.sin(r.yaw)*across+Math.cos(r.yaw)*lead,yaw:r.yaw,across};
   }
   const away={x:(station.queuePoint(0).x-station.load.x),z:(station.queuePoint(0).z-station.load.z)},along=away.x*l.back.x+away.z*l.back.z;away.x-=l.back.x*along;away.z-=l.back.z*along;const n=Math.hypot(away.x,away.z)||1,single=!!window.LiftCoNextAlignment?.isNext(lift.def),row=single?index:Math.floor(index/2),rows=single?cap:Math.ceil(cap/2),col=single?1.75:index%2;
   return{x:station.load.x+l.back.x*(row*.68-.34*(rows-1))+away.x/n*col*.66,z:station.load.z+l.back.z*(row*.68-.34*(rows-1))+away.z/n*col*.66,yaw:null};
  }
  function dispatch(l){
   const {lift,station,end}=l;if(!lift.operations.running||!lift.operations.open||!l.members.length)return;
   const carriers=[];for(let i=0;i<lift.cabins.length;i++){const c=lift.cabins[i];if(c.cameraOnly||!c.riders.includes(null))continue;
    if(lift.LIFT.reversible){if(c.station===end&&c.door>.8&&c.dwellRemaining>3.4)carriers.push({c,i,time:c.dwellRemaining-2.9});continue;}
    const d=delta(lift,c,station.gate);if(d===null)continue;const speed=Math.max(.15,Math.abs(c.speed||0)),last=lift.LIFT.isChair?-.1:-.35,lead=Math.max(4,speed*4.6);if(d<-lead||d>last)continue;if(!lift.LIFT.isChair&&c.door<.8)continue;carriers.push({c,i,time:(last-d)/speed});}
   carriers.sort((a,b)=>a.time-b.time);
   const zone=lift.LIFT.reversible?30:l.length*Math.max(1.4,Math.ceil(lift.LIFT.capacity/Math.max(1,Math.floor((l.deck[1]-l.deck[0])/l.side)+1))-.4)+.5;
   for(const {c,i,time}of carriers){
    const ready=l.members.filter(m=>m.u<=zone&&!m.s.playerControlled||m.u<1.2);if(!ready.length)break;
    let free=c.riders.map((r,n)=>r?null:n).filter(n=>n!==null);const spots=free.map(n=>({n,...spot(l,c,n)})),front=at(l,0,0);
    // The far seat goes first, so later guests never have to step through a row.
    if(lift.LIFT.isChair)spots.sort((a,b)=>Math.hypot(b.x-front.x,b.z-front.z)-Math.hypot(a.x-front.x,a.z-front.z));
    let sent=0;const group=ready.slice(0,spots.length);
    // A chair that is not full loads the seats nearest the line, side by side.
    const choice=lift.LIFT.isChair?spots.slice(spots.length-group.length):spots;
    for(let k=0;k<group.length;k++){const m=group[k],s=m.s,p=choice[k],distance=Math.hypot(p.x-s.g.position.x,p.z-s.g.position.z),pace=window.LiftCoGuestWalking.speed(s,3.4);if(distance/pace+.35+(lift.LIFT.reversible?sent*.25:0)>time)continue;
     c.riders[p.n]=s;leave(s);s.chair=i;s.seat=p.n;s.state='load';s.t=0;s.seatedCabin=!!c.seatedCabin;s.loadRank=sent++;s.loadSpot=p;s.loadHold=(lift.LIFT.isChair?.28:.12)*(sent-1)+.2*trait(s,20);s.stationWalk=null;s.boardLane=l;}
   }
  }
    function place(s,l,m){
   const p=at(l,m.u,m.v,spare),settled=crowd.body(s);s.x=p.x;s.z=p.z;s.g.position.set(p.x,crowd.surface(p.x,p.z),p.z);s.qi=l.members.indexOf(m);
   let yaw=p.yaw;if(m.speed<.05){const t=clock*.13+trait(s,21)*9;yaw+=l.skis?.05*Math.sin(t):.30*Math.sin(t)*Math.sin(t*.37+2)+.14*(trait(s,22)-.5);if(!l.skis&&m.friend&&Math.abs(m.friend.u-m.u)<1.2)yaw-=Math.sign(m.friend.v-m.v)*-.42;}
   s.g.rotation.set(0,yaw,0);s.walking=m.step>.0005;settled.used=true;settled.rate=m.speed;
  }
  // Places one waiting guest. Returns false while they are still walking up.
  function wait(s,l,dt){
   if(l.stamp!==clock){l.stamp=clock;advance(l,dt);dispatch(l);}
   if(s.state!=='queue')return true;const m=s.line;if(!m?.joined||m.lane!==l)return false;
   place(s,l,m);return true;
  }
  return{lane,wait,tryJoin,leave,tailPoint,spot,delta,at,tick:dt=>{clock+=dt;},clear:()=>{for(const l of lanes.values())for(const m of l.members)if(m.s.line===m)m.s.line=null;lanes.clear();},lanes};
 }
 return{create};
})();
