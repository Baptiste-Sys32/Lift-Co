/* Winter guests at human proportions. Joints, seats and contact points stay driven by the rig. */
window.LiftCoGuestModel=(()=>{
 'use strict';
 const caches=new WeakMap();
 // jacket / yoke (shoulders and sleeves' accent) / hem, trousers, headwear, goggle lens, neck warmer, skis.
 const styles=Object.freeze([
  {id:'spruce',name:'Spruce',jacket:0x2f6f69,yoke:0x1f4b4b,trim:0xd8a13c,pants:0x26343b,headwear:'helmet',hat:0xd08a2a,band:0x2b3337,lens:0xd98a3d,buff:0x1f4b4b,skis:[0xe7e2d4,0x2f6f69],cut:'trim'},
  {id:'ember',name:'Ember',jacket:0xc4532f,yoke:0x7d2f22,trim:0xefd9a8,pants:0x272c36,headwear:'pom',hat:0x2f4a66,band:0xe4ca9a,lens:0x6fb0c4,buff:0x2f4a66,skis:[0x23303a,0xe07b3a],cut:'roomy'},
  {id:'alpine',name:'Alpine',jacket:0x3f7fae,yoke:0x1f3a57,trim:0xe9edf0,pants:0x1f2c3b,headwear:'helmet',hat:0x20313f,band:0xc9d2d6,lens:0x8fa8d8,buff:0xe2e6e6,skis:[0x1d3f63,0xf0f0ea],cut:'regular'},
  {id:'berry',name:'Berry',jacket:0x7c3a62,yoke:0x4d2443,trim:0xe6b590,pants:0xb9b3a2,headwear:'beanie',hat:0x5b2442,band:0xc78565,lens:0xd77b8d,buff:0xe6d5c3,skis:[0xf0e9dd,0x9b3e6b],cut:'trim'},
  {id:'sun',name:'Sun',jacket:0xe0a72e,yoke:0x2c3a45,trim:0x2c3a45,pants:0x2c3a45,headwear:'helmet',hat:0xe8e4d8,band:0x2c3a45,lens:0x4f9c8c,buff:0x2c3a45,skis:[0xe0a72e,0x22292e],cut:'regular'},
  {id:'patrol',name:'Signal',jacket:0xb42a2f,yoke:0x24282d,trim:0xf0f0ea,pants:0x24282d,headwear:'helmet',hat:0xb42a2f,band:0x24282d,lens:0xe0b04a,buff:0x24282d,skis:[0xc4262c,0xf2f0ea],cut:'trim'},
  {id:'moss',name:'Moss',jacket:0x6d7a46,yoke:0x46502f,trim:0xd6cfae,pants:0x59483a,headwear:'beanie',hat:0xc25d34,band:0xc25d34,lens:0xc9a15a,buff:0xc25d34,skis:[0x3a4a34,0xd9c98f],cut:'roomy'},
  {id:'dusk',name:'Dusk',jacket:0x3a3f66,yoke:0xd46a5e,trim:0xd46a5e,pants:0x4a4f58,headwear:'helmet',hat:0x343a4b,band:0xd46a5e,lens:0xcf7bb0,buff:0xd46a5e,skis:[0x2d315a,0xe98a72],cut:'regular'},
  {id:'glacier',name:'Glacier',jacket:0x7fc0c4,yoke:0x2b5d74,trim:0xf4f1e8,pants:0x2b3f52,headwear:'pom',hat:0xd9543f,band:0xf0ece0,lens:0x5f86c9,buff:0xd9543f,skis:[0xf0f2f0,0x3b9aa3],cut:'trim'},
  {id:'graphite',name:'Graphite',jacket:0x3b4147,yoke:0x24292e,trim:0x9fc24a,pants:0x6f7468,headwear:'helmet',hat:0x272c31,band:0x9fc24a,lens:0x9fc24a,buff:0x24292e,skis:[0x24292e,0x9fc24a],cut:'roomy'}
 ].map(Object.freeze));
 const skins=[0xefc9a8,0xdba47c,0xc08a60,0x8f5f42,0x6b4430,0xf3d6bd],hairs=[0x2c211c,0x5a3a25,0x8f6237,0xc99e5e,0x1b1a1c,0x8c8780];
 function appearanceKey(ticket){let n=(ticket>>>0)^0x9e3779b9;n=Math.imul(n^(n>>>16),0x85ebca6b);n=Math.imul(n^(n>>>13),0xc2b2ae35);return(n^(n>>>16))>>>0;}
 function library(T){
  if(caches.has(T))return caches.get(T);
  function merge(parts){
   const positions=[],normals=[],colors=[];
   for(const [source,color]of parts){
    const g=source.index?source.toNonIndexed():source,c=new T.Color(color??0xffffff),p=g.attributes.position,n=g.attributes.normal,own=g.attributes.color;
    for(let i=0;i<p.count;i++){positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));if(own&&color==null)colors.push(own.getX(i),own.getY(i),own.getZ(i));else colors.push(c.r,c.g,c.b);}
    if(g!==source)g.dispose();source.dispose();
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingBox();g.computeBoundingSphere();return g;
  }
  // Rounded garment sections. Colour changes fall on real seams, not blurred across a face.
  function loft(rings,paint,{segments=14,power=2.5,cap=true}={}){
   const at=(r,j)=>{const a=j/segments*Math.PI*2,s=Math.sin(a),c=Math.cos(a),k=(Math.abs(s)**power+Math.abs(c)**power)**(-1/power),depth=c>0?r.front??r.d:r.back??r.d;return new T.Vector3((r.x||0)+s*k*r.w,r.y,(r.z||0)+c*k*depth);};
   const grid=rings.map(r=>Array.from({length:segments},(_,j)=>at(r,j))),normal=grid.map(row=>row.map(()=>new T.Vector3())),u=new T.Vector3(),v=new T.Vector3();
   const quads=[];for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){const k=(j+1)%segments;quads.push([[i,j],[i,k],[i+1,j]],[[i,k],[i+1,k],[i+1,j]]);}
   for(const tri of quads){const [a,b,c]=tri.map(([i,j])=>grid[i][j]);u.subVectors(b,a);v.subVectors(c,a);const n=u.clone().cross(v);for(const [i,j]of tri)normal[i][j].add(n);}
   const positions=[],normals=[],colors=[],color=new T.Color();const push=(p,n)=>{positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);colors.push(color.r,color.g,color.b);};
   for(const row of normal)for(const n of row)n.normalize();
   for(const tri of quads){const i=tri[0][0],mid=tri.reduce((s,[a,b])=>s.add(grid[a][b]),new T.Vector3()).multiplyScalar(1/3);color.set(typeof paint==='function'?paint(i,mid,rings):paint);for(const [a,b]of tri)push(grid[a][b],normal[a][b]);}
   if(cap)for(const [i,sign]of [[0,-1],[rings.length-1,1]]){const n=new T.Vector3(0,sign,0),centre=new T.Vector3(rings[i].x||0,rings[i].y,rings[i].z||0);color.set(typeof paint==='function'?paint(Math.min(i,rings.length-2),centre,rings):paint);for(let j=0;j<segments;j++){const a=grid[i][j],b=grid[i][(j+1)%segments];push(centre,n);push(sign>0?a:b,n);push(sign>0?b:a,n);}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g;
  }
  const ball=(x,y,z,px=0,py=0,pz=0,a=10,b=8)=>{const g=new T.SphereGeometry(1,a,b);g.scale(x,y,z);g.translate(px,py,pz);return g;};
  // A strip bent around the head: goggle frame, lens, strap and helmet trim.
  function wrap(rx,rz,y0,y1,from,to,lift=0,steps=12,notch=0){
   const positions=[],indices=[];for(let i=0;i<=steps;i++){const a=from+(to-from)*i/steps,s=Math.sin(a),c=Math.cos(a),n=notch*Math.exp(-((a/.16)**2));for(const [y,out]of [[y0+n,0],[y0+n+.006,lift],[y1-.006,lift],[y1,0]])positions.push(s*(rx+out),y,c*(rz+out));if(i<steps){const k=i*4;for(let j=0;j<3;j++)indices.push(k+j,k+j+4,k+j+1,k+j+1,k+j+4,k+j+5);}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
  }
  const memo=new Map(),once=(key,make)=>{if(!memo.has(key))memo.set(key,make());return memo.get(key);};
  // Origin at the hip joint. The jacket drops over the hips and narrows to the collar.
  const jacket=look=>once('jacket:'+look.id,()=>{
   const k=look.cut==='roomy'?1.07:look.cut==='trim'?.96:1,w=v=>v*k;
   const rings=[{y:-.185,w:w(.194),d:w(.146)},{y:-.170,w:w(.207),d:w(.160)},{y:-.120,w:w(.205),d:w(.158)},{y:-.02,w:w(.186),d:w(.138)},{y:.08,w:w(.176),d:w(.129)},{y:.20,w:w(.190),d:w(.134)},{y:.285,w:w(.203),d:w(.138)},{y:.30,w:w(.205),d:w(.138)},{y:.39,w:w(.207),d:w(.130)},{y:.445,w:w(.187),d:w(.112)},{y:.49,w:.130,d:.092},{y:.515,w:.088,d:.080},{y:.575,w:.082,d:.080},{y:.590,w:.070,d:.070}];
   const body=loft(rings,(i,p)=>i<=1?look.yoke:i>=6&&i<=9?look.yoke:i>=11?look.trim:look.jacket);
   // Curve the zip over the chest so it never floats off the jacket.
   const line=[];for(let i=1;i<rings.length-1;i++)line.push(new T.Vector3(0,rings[i].y,rings[i].d+.0015));
   const zipper=(()=>{const pos=[],idx=[];line.forEach((p,i)=>{pos.push(-.006,p.y,p.z,.006,p.y,p.z);if(i<line.length-1){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;})();
   const pockets=[-1,1].map(side=>{const g=new T.BoxGeometry(.062,.009,.006);g.rotateZ(side*.75);g.rotateY(side*.42);g.translate(side*w(.118),-.005,w(.121));return g;});
   const parts=[[body,null],[zipper,look.trim],[pockets[0],look.yoke],[pockets[1],look.yoke]];return merge(parts);
  });
  const pack=color=>once('pack:'+color,()=>{
   const bag=loft([{y:.02,w:.10,d:.05,z:-.185},{y:.05,w:.125,d:.068,z:-.19},{y:.30,w:.125,d:.066,z:-.19},{y:.40,w:.105,d:.05,z:-.178},{y:.43,w:.07,d:.03,z:-.17}],(i)=>i>=2?0x2b3136:color,{segments:10});
   const straps=[-1,1].flatMap(side=>{const a=new T.BoxGeometry(.028,.30,.008);a.rotateX(-.05);a.translate(side*.105,.27,.138);const b=new T.BoxGeometry(.030,.012,.23);b.translate(side*.105,.435,.02);return[[a,0x2b3136],[b,0x2b3136]];});return merge([[bag,null],...straps]);
  });
  // Skull, jaw, ears, nose, goggles and neck. Origin at the middle of the head.
  const head=(skin,hair,look,tail)=>once(['head',skin,hair,look.id,tail].join(':'),()=>{
   const skull=ball(.078,.108,.094,0,0,0,14,10),jaw=ball(.058,.055,.066,0,-.066,.022,10,7),neck=new T.CylinderGeometry(.050,.056,.13,9);neck.translate(0,-.145,-.012);
   const nose=ball(.0125,.020,.017,0,-.030,.096,6,5),ears=[-1,1].map(s=>ball(.012,.022,.016,s*.079,-.012,-.004,6,5));
   const helmeted=look.headwear==='helmet',lens=wrap(helmeted?.093:.088,helmeted?.108:.104,-.022,.034,-.98,.98,.010,14,.018),frame=wrap(helmeted?.090:.085,helmeted?.105:.101,-.031,.043,-1.10,1.10,.007,14,.016),strap=wrap(helmeted?.112:.089,helmeted?.127:.106,-.006,.022,1.02,Math.PI*2-1.02,.003,18);
   const parts=[[skull,skin],[jaw,skin],[neck,skin],[nose,skin],[ears[0],skin],[ears[1],skin],[frame,0x20262a],[lens,look.lens],[strap,0x2a3136]];
   const mouth=new T.BoxGeometry(.026,.004,.004);mouth.translate(0,-.074,.0865);parts.push([mouth,0x8c4a3c]);
   parts.push([loft([{y:-.20,w:.062,d:.062,z:-.004},{y:-.138,w:.066,d:.068,z:-.002},{y:-.112,w:.068,d:.074,z:.003},{y:-.096,w:.061,d:.067,z:.005}],look.buff,{segments:12,cap:false}),null]);
   // Hair shows below a hat or helmet.
   const back=ball(.080,.066,.060,0,-.030,-.040,10,7);parts.push([back,hair]);
   if(tail){const lock=loft([{y:-.05,w:.026,d:.024,z:-.098},{y:-.12,w:.030,d:.026,z:-.118},{y:-.20,w:.024,d:.021,z:-.125},{y:-.26,w:.008,d:.008,z:-.120}],hair,{segments:8});parts.push([lock,null]);}
   return merge(parts);
  });
  const hat=look=>once('hat:'+look.id,()=>{
   const dome=(rings,color)=>{const g=loft(rings,color,{segments:16,power:2.05});return g;};
   if(look.headwear==='helmet'){
    // Lower at the back and ears, cut above the goggles at the front.
    const shell=dome([{y:-.030,w:.099,d:.113},{y:.000,w:.108,d:.122},{y:.045,w:.111,d:.126},{y:.085,w:.102,d:.116},{y:.118,w:.080,d:.092},{y:.138,w:.047,d:.054},{y:.145,w:.012,d:.014}],(i)=>i===0?look.band:look.hat),p=shell.attributes.position;
    for(let i=0;i<p.count;i++){const z=p.getZ(i),y=p.getY(i),front=T.MathUtils.smoothstep(z,.015,.075),low=1-T.MathUtils.smoothstep(y,.0,.10);p.setY(i,y+.066*front*low-.026*(1-T.MathUtils.smoothstep(z,-.09,.0))*low);}
    shell.computeVertexNormals();
    const ears=[-1,1].map(s=>ball(.014,.042,.036,s*.094,-.040,-.010,8,6)),vents=[-1,0,1].map(s=>{const g=new T.BoxGeometry(.011,.006,.052);g.rotateX(-.10);g.translate(s*.034,.1385-Math.abs(s)*.008,.005);return g;}),brim=wrap(.112,.127,.037,.050,-.95,.95,.006,12);
    return merge([[shell,null],[ears[0],0x262c30],[ears[1],0x262c30],[brim,look.band],...vents.map(v=>[v,0x1d2226])]);
   }
   const knit=dome([{y:.026,w:.090,d:.106},{y:.060,w:.093,d:.108},{y:.095,w:.084,d:.098},{y:.128,w:.060,d:.070},{y:.146,w:.028,d:.032},{y:.150,w:.008,d:.009}],look.hat),cuff=dome([{y:.004,w:.090,d:.106},{y:.010,w:.099,d:.115},{y:.046,w:.100,d:.116},{y:.054,w:.092,d:.107}],look.band);
   for(const g of [knit,cuff]){const p=g.attributes.position;for(let i=0;i<p.count;i++){const front=T.MathUtils.smoothstep(p.getZ(i),.02,.09),low=1-T.MathUtils.smoothstep(p.getY(i),.05,.13);p.setY(i,p.getY(i)+.036*front*low-.020*(1-front)*low);}g.computeVertexNormals();}
   const parts=[[knit,null],[cuff,null]];if(look.headwear==='pom')parts.push([new T.IcosahedronGeometry(.036,1).translate(0,.172,-.004),look.band]);return merge(parts);
  });
  // Shoulder at the origin; the elbow sits .27 below.
  const sleeve=look=>once('sleeve:'+look.id,()=>merge([[loft([{y:-.285,w:.050,d:.052},{y:-.20,w:.056,d:.058},{y:-.10,w:.063,d:.066},{y:-.02,w:.069,d:.072},{y:.035,w:.057,d:.062},{y:.062,w:.026,d:.030}],(i)=>i>=2?look.yoke:look.jacket,{segments:10,power:2.1}),null],[ball(.049,.047,.051,0,-.27,0,8,6),look.jacket]]));
  const forearm=look=>once('forearm:'+look.id,()=>loft([{y:-.235,w:.042,d:.044},{y:-.215,w:.045,d:.047},{y:-.12,w:.048,d:.050},{y:-.02,w:.050,d:.052},{y:.02,w:.040,d:.042}],(i)=>i===0?look.trim:look.jacket,{segments:10,power:2.1}));
  const gloves=[-1,1].map(side=>merge([[loft([{y:-.105,w:.018,d:.024},{y:-.085,w:.031,d:.040,z:.004},{y:-.045,w:.036,d:.046,z:.004},{y:-.005,w:.036,d:.038},{y:.012,w:.046,d:.047},{y:.045,w:.050,d:.051}],(i)=>i>=3?0x3a4247:0x23292d,{segments:9,power:2.2}),null],[ball(.014,.032,.016,-side*.034,-.038,.026,6,5),0x23292d]]));
  const limb=(top,bottom,length,offset=0)=>new T.CylinderGeometry(top,bottom,length,9,1).translate(0,offset,0);
  const thighDetail=limb(.070,.077,1),shinDetail=(()=>{const g=loft([{y:-.50,w:.069,d:.071},{y:-.30,w:.066,d:.070},{y:.12,w:.066,d:.070},{y:.38,w:.073,d:.080},{y:.46,w:.071,d:.078}],0xffffff,{segments:9,power:2.1});return g;})(),knee=ball(.071,.073,.074,0,0,0,8,6);
  const thigh=(()=>{const g=new T.CylinderGeometry(.086,.072,.50,9);g.rotateX(Math.PI/2);g.scale(1,.92,1);return g;})(),shin=(()=>{const g=new T.CylinderGeometry(.070,.076,.52,9);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+(.28-p.getY(i))/.55*.04);g.computeVertexNormals();return g;})(),leg=new T.CylinderGeometry(.088,.074,.74,7);
  const boot=window.LiftCoGuestBoots.geometry(T),bp=boot.attributes.position;
  for(let i=0;i<bp.count;i++){const amount=T.MathUtils.smoothstep(bp.getY(i),.052,.10),z=bp.getZ(i);bp.setX(i,bp.getX(i)*(.86-.10*amount));bp.setZ(i,z*(.93-(z>0?.50:.16)*amount));if(bp.getY(i)>.052)bp.setY(i,.052+(bp.getY(i)-.052)*.6);}
  boot.computeVertexNormals();boot.computeBoundingBox();boot.computeBoundingSphere();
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
  const data={jacket,pack,head,hat,sleeve,forearm,gloves,thigh,shin,leg,thighDetail,shinDetail,knee,boot,ski,pole};caches.set(T,data);return data;
 }
 function dress(T,s,{helmet,style}){
  s.seatVisualLift=.17;
  const key=(s.appearanceKey??=appearanceKey(s.ticket)),look=styles.find(look=>look.id===(style||s.outfitStyle))||styles[key%styles.length];s.outfitStyle=look.id;
  const a=library(T),pick=(shift,n)=>(key>>>shift)%n,replace=(mesh,geometry)=>{if(mesh.geometry!==geometry){mesh.geometry.dispose();mesh.geometry=geometry;}},paint=(material,roughness=.86)=>{material.color.set(0xffffff);material.vertexColors=true;material.roughness=roughness;material.needsUpdate=true;};
  // Everyone keeps the same joints; height varies a little around them.
  s.heightScale=.93+.13*(((key>>>5)%97)/96);
  s.torso.position.set(0,0,0);replace(s.torso,a.jacket(look));paint(s.torso.material);
  s.head.position.set(0,.708,.012);replace(s.head,a.head(skins[pick(8,skins.length)],hairs[pick(13,hairs.length)],look,pick(17,5)<2));paint(s.head.material,.72);
  replace(helmet,a.hat(look));paint(helmet.material,look.headwear==='helmet'?.42:.92);if(helmet.parent!==s.head)s.head.add(helmet);helmet.position.set(0,.008,-.004);
  if(!s.pack&&pick(21,10)<3){s.pack=new T.Mesh(a.pack([0x5b6b3e,0x9a4a34,0x34607a][pick(24,3)]),s.torso.material);s.pack.castShadow=true;s.upperBody.add(s.pack);}
  const originalBoot=s.bootGeometry;s.g.traverse(mesh=>{if(mesh.geometry===originalBoot)mesh.geometry=a.boot;});s.bootGeometry=a.boot;if(originalBoot!==a.boot)originalBoot.dispose();
  for(const {arm,elbow,side}of s.arms){
   arm.position.set(side*.197,.425,0);elbow.position.y=-.27;arm.children[0].position.set(0,0,0);elbow.children[0].position.set(0,0,0);elbow.children[1].position.set(0,-.255,0);
   replace(arm.children[0],a.sleeve(look));paint(arm.children[0].material);replace(elbow.children[0],a.forearm(look));replace(elbow.children[1],a.gloves[side>0?1:0]);paint(elbow.children[1].material);
  }
  const rig=s.skiRig,poleMaterial=rig.poles[0].material;for(const pole of rig.poles){pole.position.y=-.30;replace(pole,a.pole(look.skis[1]));}paint(poleMaterial,.5);
  rig.parts[0].thigh.material.color.set(look.pants);
  for(const part of rig.parts){replace(part.thigh,a.thighDetail);replace(part.shin,a.shinDetail);replace(part.kneecap,a.knee);}
  for(let i=0;i<rig.original.children.length;i+=2)replace(rig.original.children[i],a.leg);
  for(let i=0;i<s.seatedLegs.children.length;i+=3){replace(s.seatedLegs.children[i],a.thigh);replace(s.seatedLegs.children[i+1],a.shin);}
  for(const ski of s.skis.children)replace(ski,a.ski(look.skis));paint(s.skis.children[0].material,.38);
 }
 return{dress,styles};
})();
