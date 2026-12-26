/* Winter guests: one sculpted skin on thirteen flat bones, posed from where the feet, hips and hands belong. */
window.LiftCoGuestModel=(()=>{
 'use strict';
 const caches=new WeakMap(),mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
 // jacket / yoke (shoulders and sleeves' accent) / hem, trousers, headwear, goggle lens, neck warmer, skis.
 const styles=Object.freeze([
  {id:'spruce',name:'Spruce',jacket:0x2f6f69,yoke:0x24565a,trim:0xd8a13c,pants:0x55656a,headwear:'helmet',hat:0xd08a2a,band:0x2b3337,lens:0xd98a3d,buff:0x1f4b4b,skis:[0xe7e2d4,0x2f6f69],cut:'trim'},
  {id:'ember',name:'Ember',jacket:0xc4532f,yoke:0x7d2f22,trim:0xefd9a8,pants:0x6b5f52,headwear:'pom',hat:0x2f4a66,band:0xe4ca9a,lens:0x6fb0c4,buff:0x2f4a66,skis:[0x23303a,0xe07b3a],cut:'roomy'},
  {id:'alpine',name:'Alpine',jacket:0x3f7fae,yoke:0x1f3a57,trim:0xe9edf0,pants:0x8f9aa0,headwear:'helmet',hat:0x20313f,band:0xc9d2d6,lens:0x8fa8d8,buff:0xe2e6e6,skis:[0x1d3f63,0xf0f0ea],cut:'regular'},
  {id:'berry',name:'Berry',jacket:0x7c3a62,yoke:0x4d2443,trim:0xe6b590,pants:0xb9b3a2,headwear:'beanie',hat:0x5b2442,band:0xc78565,lens:0xd77b8d,buff:0xe6d5c3,skis:[0xf0e9dd,0x9b3e6b],cut:'trim'},
  {id:'sun',name:'Sun',jacket:0xe0a72e,yoke:0x3b4d5a,trim:0x3b4d5a,pants:0x3f5262,headwear:'helmet',hat:0xe8e4d8,band:0x2c3a45,lens:0x4f9c8c,buff:0x2c3a45,skis:[0xe0a72e,0x22292e],cut:'regular'},
  {id:'patrol',name:'Signal',jacket:0xb42a2f,yoke:0x3a4046,trim:0xf0f0ea,pants:0x434a51,headwear:'helmet',hat:0xb42a2f,band:0x24282d,lens:0xe0b04a,buff:0x24282d,skis:[0xc4262c,0xf2f0ea],cut:'trim'},
  {id:'moss',name:'Moss',jacket:0x6d7a46,yoke:0x46502f,trim:0xd6cfae,pants:0x59483a,headwear:'beanie',hat:0xc25d34,band:0xc25d34,lens:0xc9a15a,buff:0xc25d34,skis:[0x3a4a34,0xd9c98f],cut:'roomy'},
  {id:'dusk',name:'Dusk',jacket:0x3a3f66,yoke:0xd46a5e,trim:0xd46a5e,pants:0x4a4f58,headwear:'helmet',hat:0x343a4b,band:0xd46a5e,lens:0xcf7bb0,buff:0xd46a5e,skis:[0x2d315a,0xe98a72],cut:'regular'},
  {id:'glacier',name:'Glacier',jacket:0x7fc0c4,yoke:0x2b5d74,trim:0xf4f1e8,pants:0x2b3f52,headwear:'pom',hat:0xd9543f,band:0xf0ece0,lens:0x5f86c9,buff:0xd9543f,skis:[0xf0f2f0,0x3b9aa3],cut:'trim'},
  {id:'graphite',name:'Graphite',jacket:0x3b4147,yoke:0x33393f,trim:0x9fc24a,pants:0x6f7468,headwear:'helmet',hat:0x272c31,band:0x9fc24a,lens:0x9fc24a,buff:0x24292e,skis:[0x24292e,0x9fc24a],cut:'roomy'}
 ].map(Object.freeze));
 const skins=[0xefc9a8,0xdba47c,0xc08a60,0x8f5f42,0x6b4430,0xf3d6bd],hairs=[0x2c211c,0x5a3a25,0x8f6237,0xc99e5e,0x1b1a1c,0x8c8780];
 function appearanceKey(ticket){let n=(ticket>>>0)^0x9e3779b9;n=Math.imul(n^(n>>>16),0x85ebca6b);n=Math.imul(n^(n>>>13),0xc2b2ae35);return(n^(n>>>16))>>>0;}
 const NEAR=34,PACKS=[0x5b6b3e,0x9a4a34,0x34607a],keep=()=>{};
 function library(T){
  if(caches.has(T))return caches.get(T);
  const memo=new Map(),once=(key,make)=>{if(!memo.has(key)){const g=make();g.dispose=keep;memo.set(key,g);}return memo.get(key);};
  function merge(parts){
   const positions=[],normals=[],colors=[];
   for(const [source,color]of parts){
    const g=source.index?source.toNonIndexed():source,c=new T.Color(color??0xffffff),p=g.attributes.position,n=g.attributes.normal,own=g.attributes.color;
    for(let i=0;i<p.count;i++){positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));if(own&&color==null)colors.push(own.getX(i),own.getY(i),own.getZ(i));else colors.push(c.r,c.g,c.b);}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingSphere();return g;
  }
  // Shaped skis with a tail kick, upturned tip, edges and bindings.
  const ski=pair=>once('ski:'+pair.join(':'),()=>{
   const rows=[[-.86,.034,.030],[-.80,.046,.006],[-.45,.040,0],[0,.034,0],[.45,.040,0],[.68,.049,.010],[.79,.043,.045],[.865,.020,.092]],positions=[],colors=[],idx=[],c=new T.Color(),quad=(a,b,d,e,hex)=>{c.set(hex);const k=positions.length/3;for(const p of [a,b,d,e]){positions.push(...p);colors.push(c.r,c.g,c.b);}idx.push(k,k+1,k+2,k,k+2,k+3);};
   for(let i=0;i<rows.length-1;i++){const [z0,w0,y0]=rows[i],[z1,w1,y1]=rows[i+1],lo=-.025,hi=-.005,top=i<=1?pair[1]:i>=5?pair[1]:pair[0];
    quad([-w0,y0+hi,z0],[-w1,y1+hi,z1],[w1,y1+hi,z1],[w0,y0+hi,z0],top);quad([-w0,y0+lo,z0],[w0,y0+lo,z0],[w1,y1+lo,z1],[-w1,y1+lo,z1],0x23282b);
    quad([w0,y0+lo,z0],[w0,y0+hi,z0],[w1,y1+hi,z1],[w1,y1+lo,z1],0x3b4246);quad([-w0,y0+hi,z0],[-w0,y0+lo,z0],[-w1,y1+lo,z1],[-w1,y1+hi,z1],0x3b4246);}
   const deck=new T.BufferGeometry();deck.setAttribute('position',new T.Float32BufferAttribute(positions,3));deck.setAttribute('color',new T.Float32BufferAttribute(colors,3));deck.setIndex(idx);deck.computeVertexNormals();
   const box=(w,h,d,y,z)=>new T.BoxGeometry(w,h,d).translate(0,y,z);return merge([[deck,null],[box(.058,.020,.075,.006,.235),0x20262a],[box(.058,.030,.090,.010,-.145),0x20262a],[box(.062,.007,.40,.000,.045),0x555d61]]);
  });
  const pole=color=>once('pole:'+color,()=>merge([[new T.CylinderGeometry(.0085,.006,1.0,6).translate(0,-.47,0),color],[new T.CylinderGeometry(.015,.014,.12,7).translate(0,.01,0),0x20262a],[new T.CylinderGeometry(.043,.036,.010,8).translate(0,-.90,0),0x20262a]]));

  // ---- the sculpted figure
  const pack=window.LIFT_GUEST_ASSETS,bytes=text=>{const raw=atob(text),out=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);return out.buffer;},pivots=pack.pivots.map(p=>new T.Vector3(...p)),inverses=pivots.map(p=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z));
  const chunk=(name,level)=>once('chunk:'+name+level,()=>{const c=pack.chunks[name][level],q=new Uint16Array(bytes(c.position)),n=new Int8Array(bytes(c.normal)),position=new Float32Array(q.length),normal=new Float32Array(n.length);for(let i=0;i<q.length;i++){position[i]=q[i]/65535*pack.span+pack.low[i%3];normal[i]=n[i]/127;}return{position,normal,region:new Uint8Array(bytes(c.region)),bone:new Uint8Array(bytes(c.bone)),weight:new Uint8Array(bytes(c.weight)),index:new Uint16Array(bytes(c.index))};});
  // Clothing colours sit in a vertex attribute; its fourth value is how matt the surface is.
  const matt={boot:.45,sole:.9,lens:.16,frame:.6,skin:.7,glove:.75,cuff:.75,hair:.7};
  const figure=(names,level,key,colours,hatMatt)=>once('figure:'+level+key,()=>{
   const chunks=names.map(n=>chunk(n,level)),count=chunks.reduce((s,c)=>s+c.region.length,0),g=new T.BufferGeometry(),position=new Float32Array(count*3),normal=new Float32Array(count*3),bone=new Uint8Array(count*4),weight=new Uint8Array(count*4),color=new Uint16Array(count*4),index=[],c=new T.Color();let v=0;
   const table=pack.regions.map(r=>{c.set(colours[r]);const q=x=>Math.round(clamp(x,0,1)*65535);return[q(c.r),q(c.g),q(c.b),q(r==='hat'||r==='band'?hatMatt:matt[r]??.86)];});
   for(const p of chunks){position.set(p.position,v*3);normal.set(p.normal,v*3);bone.set(p.bone,v*4);weight.set(p.weight,v*4);for(let i=0;i<p.region.length;i++)color.set(table[p.region[i]],(v+i)*4);for(const i of p.index)index.push(i+v);v+=p.region.length;}
   g.setAttribute('position',new T.BufferAttribute(position,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));g.setAttribute('color',new T.BufferAttribute(color,4,true));g.setAttribute('skinIndex',new T.BufferAttribute(bone,4));g.setAttribute('skinWeight',new T.BufferAttribute(weight,4,true));g.setIndex(index);g.boundingSphere=new T.Sphere(new T.Vector3(0,.85,.1),1.15);return g;
  });
  const cloth=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.86});cloth.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n#ifdef USE_COLOR_ALPHA\nroughnessFactor=vColor.a;\n#endif');};cloth.customProgramCacheKey=()=>'liftco-guest-cloth';cloth.dispose=keep;
  const gear=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.40});gear.dispose=keep;
  const data={ski,pole,figure,pivots,inverses,cloth,gear};caches.set(T,data);return data;
 }
 /* Joints the rest of the game drives, all in the guest's own space:
    upperBody (hip point and torso rotation), arms, head rotation, feet (sole points) and carried equipment. */
 function build(T){
  const a=library(T),g=new T.Group(),bones=a.pivots.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;return b;}),skeleton=new T.Skeleton(bones,a.inverses),placeholder=new T.BufferGeometry();
  const body=new T.SkinnedMesh(placeholder,a.cloth);body.bindMode='detached';body.bind(skeleton,new T.Matrix4());body.castShadow=body.receiveShadow=true;g.add(body);
  const head=new T.Object3D(),upperBody=new T.Object3D(),skis=new T.Group(),poles=[];g.add(head,skis);
  for(const side of [-1,1]){const ski=new T.Mesh(placeholder,a.gear);ski.castShadow=true;ski.scale.setScalar(.95);skis.add(ski);const pole=new T.Mesh(placeholder,a.gear);pole.visible=false;pole.scale.setScalar(.887);g.add(pole);poles.push(pole);}
  const arms=[-1,1].map(side=>({side,arm:new T.Object3D(),elbow:new T.Object3D()})),feet=[-1,1].map(side=>({side,at:new T.Vector3(side*.123,0,0),pitch:0,yaw:side*.15,roll:0}));
  upperBody.position.set(0,.758,0);
  return{g,body,head,upperBody,arms,skis,feet,poles,bones,dispose(){skeleton.dispose();}};
 }
 function dress(T,s,{style}={}){
  const key=(s.appearanceKey??=appearanceKey(s.ticket)),look=styles.find(look=>look.id===(style||s.outfitStyle))||styles[key%styles.length],pick=(shift,n)=>(key>>>shift)%n,a=library(T);s.outfitStyle=look.id;
  // Everyone keeps the same joints; height and build vary a little around them.
  s.heightScale=.93+.13*(((key>>>5)%97)/96);s.girth=(look.cut==='roomy'?1.05:look.cut==='trim'?.96:1)*(.97+.06*pick(11,7)/6);
  const tail=pick(17,5)<2,bag=pick(21,10)<3,skin=skins[pick(8,skins.length)],hair=hairs[pick(13,hairs.length)],bagColour=PACKS[pick(24,3)],names=['body','hair'];
  if(tail)names.push('tail');if(look.headwear==='helmet')names.push('helmet');else{names.push('beanie');if(look.headwear==='pom')names.push('pom');}if(bag)names.push('pack');
  const colours={...look,boot:0x46545c,sole:0x1d2124,glove:0x262d32,cuff:0x414b51,skin,frame:0x22282c,dark:0x272d31,hair,pack:bagColour},id=[look.id,skin,hair,tail,bag&&bagColour].join(':'),hatMatt=look.headwear==='helmet'?.40:.95;
  s.figures=['near','far'].map(level=>a.figure(names,level,id,colours,hatMatt));s.body.geometry=s.figures[0];
  for(const ski of s.skis.children)ski.geometry=a.ski(look.skis);for(const pole of s.poles)pole.geometry=a.pole(look.skis[1]);
  poser(T)(s);
 }
 const posers=new WeakMap();
 function poser(T){
  if(posers.has(T))return posers.get(T);
  const {pivots:P}=library(T),V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),one=Q(),unit=new T.Vector3(1,1,1),wide=V(),basis=new T.Matrix4(),x=V(),y=V(),z=V(),t=V(),u=V(),w=V(),hint=V(),euler=new T.Euler();
  const qp=Q(),qc=Q(),qh=Q(),qa=Q(),qb=Q(),qf=Q(),qCarry=Q(),qWorn=Q(),hip=V(),waist=V(),neck=V(),joint=V(),mid=V(),end=V(),aim=V(),carry=V();
  const THIGH=P[7].distanceTo(P[9]),SHIN=P[9].distanceTo(P[11]),UPPER=P[3].distanceTo(P[5]),FORE=pack().hand.L.distanceTo(P[5]);
  function pack(){const f=side=>{const e=P[side<0?5:6];return new T.Vector3(side*Math.sin(.42),-Math.cos(.42),.22).normalize().multiplyScalar((.215+.065)*1.1).add(e);};return{hand:{L:f(-1),R:f(1)}};}
  const hands=[pack().hand.L,pack().hand.R];
  // Orientation of a limb: along its length, with the second direction deciding the twist.
  function frame(along,side,out){y.copy(along).normalize();z.copy(side).addScaledVector(y,-side.dot(y));if(z.lengthSq()<1e-8)z.set(1,0,0).addScaledVector(y,-y.x);z.normalize();x.crossVectors(y,z);return out.setFromRotationMatrix(basis.makeBasis(x,y,z));}
  const rest=(a,b,side)=>frame(t.subVectors(b,a),side,Q()).invert(),ahead=new T.Vector3(0,0,1);
  const R={thigh:[rest(P[7],P[9],ahead),rest(P[8],P[10],ahead)],shin:[rest(P[9],P[11],ahead),rest(P[10],P[12],ahead)],upper:[rest(P[3],P[5],ahead),rest(P[4],P[6],ahead)],fore:[rest(P[5],hands[0],ahead),rest(P[6],hands[1],ahead)]};
  const put=(s,i,p,q,scale=unit)=>s.bones[i].matrixWorld.compose(p,q,scale);
  // Two bones to a target. mid receives the joint, end the point actually reached.
  function reach(from,to,l1,l2,towards){t.subVectors(to,from);const L=clamp(t.length(),Math.abs(l1-l2)+.01,(l1+l2)*.9995);t.normalize();const a=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-a*a));u.copy(towards).addScaledVector(t,-towards.dot(t)).normalize();mid.copy(from).addScaledVector(t,a).addScaledVector(u,h);end.copy(from).addScaledVector(t,L);}
  function pose(s,far=false){
   const seated=ease(s.seatPoseAmount||0),carried=s.skis.visible?s.equipmentCarried??0:0,over=s.shoulderEase||0,skiing=!!s.skiPose&&(s.state==='ski'||s.state==='skiPush'),moving=s.bodyMotion?.amount||0,girth=s.girth||1,geometry=s.figures[far?1:0];
   if(s.body.geometry!==geometry)s.body.geometry=geometry;
   // Torso: the hips take part of the lean, the chest the rest, and the head stays level.
   qc.copy(s.upperBody.quaternion);qp.slerpQuaternions(one,qc,.45);if(seated){qa.setFromEuler(euler.set(-.17,0,0));qc.slerp(qa,seated);qp.slerp(one,seated);}
   hip.copy(s.upperBody.position);if(seated){t.set(0,s.seatHeight??1.135,.185);hip.lerp(t,seated);}
   wide.set(girth,1,girth);put(s,0,hip,qp,wide);
   waist.subVectors(P[1],P[0]).applyQuaternion(qp).add(hip);put(s,1,waist,qc,wide);
   neck.subVectors(P[2],P[1]).applyQuaternion(qc).add(waist);qh.slerpQuaternions(one,qc,.30).multiply(s.head.quaternion);put(s,2,neck,qh);
   s.head.position.set(0,.2035,.02).applyQuaternion(qh).add(neck);
   for(let i=0;i<2;i++){
    const side=i?1:-1,foot=s.feet[i],L=i;
    // ---- leg: from the hip to where the boot stands; it turns on its toe or heel
    qf.setFromEuler(euler.set(foot.pitch,foot.yaw,foot.roll,'YXZ'));t.set(0,0,foot.pitch>0?.13:-.15);u.copy(t).applyQuaternion(qf);aim.copy(foot.at).add(t).sub(u);
    joint.subVectors(P[7+L],P[0]);joint.x*=mix(1,girth,.6);joint.applyQuaternion(qp).add(hip);
    if(seated){w.set(side*.112,hip.y-.50,hip.z+.37);aim.lerp(w,seated);qa.setFromEuler(euler.set(.05,side*.03,0));qf.slerp(qa,seated);}
    // the bone sits at the ankle
    t.set(0,.1265,-.022).applyQuaternion(qf).add(aim);hint.set(side*.12,mix(0,.9,seated),1).applyQuaternion(qa.setFromEuler(euler.set(0,foot.yaw*(1-seated),0)));
    reach(joint,t,THIGH,SHIN,hint);w.copy(end);
    qa.multiplyQuaternions(frame(t.subVectors(mid,joint),hint,qb),R.thigh[L]);put(s,7+L,joint,qa);const kneeX=mid.x,kneeY=mid.y,kneeZ=mid.z;
    qa.multiplyQuaternions(frame(t.subVectors(w,mid),hint,qb),R.shin[L]);put(s,9+L,mid,qa);put(s,11+L,w,qf);
    // ---- ski: under the boot, or paired in the right hand
    const ski=s.skis.children[i];if(s.skis.visible){
     t.set(0,-.1265,.022).applyQuaternion(qf).add(w);ski.position.copy(t);ski.quaternion.copy(qf);
     if(carried>0){
      qCarry.setFromEuler(euler.set(-Math.PI/2+.03,0,.55,'XYZ'));qb.setFromEuler(euler.set(.30,-.06,0,'XYZ'));qCarry.slerp(qb,over);if(i)qCarry.multiply(qb.setFromAxisAngle(ahead,Math.PI));
      carry.set(mix(.385*girth,.262,over),mix(.835,1.295,over),mix(.145,-.02,over));t.set(0,.028,0).applyQuaternion(qCarry);ski.position.lerp(t.add(carry),carried);ski.quaternion.slerp(qCarry,carried);
     }
    }
    // ---- arm: swings from the shoulder, then the hand goes to what it holds
    joint.subVectors(P[3+L],P[1]);joint.x*=girth;joint.applyQuaternion(qc).add(waist);
    const {arm,elbow}=s.arms[i];qa.copy(qc).multiply(arm.quaternion);mid.set(0,-UPPER,0).applyQuaternion(qa).add(joint);qb.copy(qa).multiply(elbow.quaternion);aim.set(0,-FORE,0).applyQuaternion(qb).add(mid);hint.subVectors(mid,joint).addScaledVector(t.subVectors(aim,joint),-.5);hint.x+=side*.05;hint.z-=.05;
    const pole=s.poles[i],polesOut=!far&&s.skis.visible&&!s.polesAway,planted=polesOut&&!skiing?(1-moving)*(1-seated):0,holding=i?carried:0,still=planted*(i?1-carried:1);
    if(still>0){t.set(side*.345*girth,.80,.20);aim.lerp(t,still);}
    if(holding>0){t.set(mix(.335*girth,.245,over),mix(.86,1.175,over),mix(.13,.26,over));aim.lerp(t,holding);}
    if(seated>0){t.set(side*.125,kneeY+.155,kneeZ-.07);aim.lerp(t,seated);hint.x+=side*.25*seated;}
    reach(joint,aim,UPPER,FORE,hint);
    t.subVectors(mid,joint);u.copy(ahead).applyQuaternion(qc);if(Math.abs(t.y)<t.length()*.55)u.lerp(z.set(0,1,0),.6);qa.multiplyQuaternions(frame(t,w.copy(u),qb),R.upper[L]);put(s,3+L,joint,qa);
    t.subVectors(end,mid);u.set(-side*.2,.9,.45);qa.multiplyQuaternions(frame(t,w.copy(u),qb),R.fore[L]);put(s,5+L,mid,qa);
    // ---- pole: both go in the left hand while the right one carries the skis
    pole.visible=polesOut&&!(i&&carried>.5&&s.state==='takeOff');if(pole.visible){
     if(i&&carried>.5){pole.position.copy(s.poles[0].position);pole.position.x+=.018;pole.position.z+=.02;pole.quaternion.copy(s.poles[0].quaternion);}
     else{pole.position.copy(end);const fall=clamp((end.y-.01)/.86,.2,1),slant=skiing?Math.min(fall,.86):fall;t.set(side*(skiing?.20:.05),-slant,-Math.sqrt(Math.max(0,1-slant*slant))*(moving>.05||skiing?1:-.4));if(seated)t.lerp(w.set(0,-1,.14),seated);t.normalize();pole.quaternion.setFromUnitVectors(w.set(0,-1,0),t);}
    }
   }
  }
  posers.set(T,pose);return pose;
 }
 return{build,dress,styles,pose:(T,s,far)=>poser(T)(s,far),detail:(s,distance)=>s.farBody=distance>(s.farBody?NEAR:NEAR+5)};
})();
