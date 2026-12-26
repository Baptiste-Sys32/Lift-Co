/* Replaceable footpath surfaces. Walking connectivity stays in the route graph. */
window.LiftCoFootpaths=(()=>{
 'use strict';
 const style=f=>f?.surface==='timber'?'timber':'snow';
 function sample(r,d){d=Math.max(0,Math.min(r.length,d));let lo=0,hi=r.distances.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(r.distances[mid]<=d)lo=mid;else hi=mid;}const a=r.samples[lo],b=r.samples[hi],t=(d-r.distances[lo])/(r.distances[hi]-r.distances[lo]||1),dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)||1,u=(lo+t)/(r.samples.length-1),v=u*(r.points.length-1),i=Math.min(r.points.length-2,Math.floor(v)),f=v-i;let width=(r.points[i].width||r.width)*(1-f)+(r.points[i+1].width||r.width)*f;for(const end of [0,1])if(r.stationEnds?.[end])width=Math.min(width,Math.min(3,width)+(width-Math.min(3,width))*Math.min(1,(end?r.length-d:d)/6));return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,dx:dx/length,dz:dz/length,width};}
 const deck=(r,d)=>.045+.175*Math.max(0,Math.min(1,d/1.5,(r.length-d)/1.5));
 function walkY(r,d,height){const p=sample(r,d);return height(p.x,p.z)+(style(r)==='timber'?deck(r,d):.045);}
 // Distance from a point to the edge of any other walking surface. Banks stop there,
 // so crossings and forks open into one trodden area.
 function index(strips){
  const cells=new Map(),step=6,key=(i,j)=>i+','+j;
  for(const r of strips)for(let i=1;i<r.samples.length;i++){const a=r.samples[i-1],b=r.samples[i],half=(r.width||3)/2,pad=half+3,segment={a,b,half,id:r.id};
   for(let z=Math.floor((Math.min(a.z,b.z)-pad)/step);z<=Math.floor((Math.max(a.z,b.z)+pad)/step);z++)for(let x=Math.floor((Math.min(a.x,b.x)-pad)/step);x<=Math.floor((Math.max(a.x,b.x)+pad)/step);x++){const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(segment);}}
  return(x,z,id)=>{let gap=Infinity;for(const s of cells.get(key(Math.floor(x/step),Math.floor(z/step)))||[]){if(s.id===id)continue;const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,t=Math.max(0,Math.min(1,((x-s.a.x)*dx+(z-s.a.z)*dz)/(dx*dx+dz*dz||1)));gap=Math.min(gap,Math.hypot(x-s.a.x-t*dx,z-s.a.z-t*dz)-s.half);}return gap;};
 }
 const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
 // Shovelled path: a trodden floor between two continuous, uneven snow banks that
 // melt into the surrounding snow. One mesh, coloured and faded per vertex.
 function snowMesh(T,r,height,{seed,random,bad,opacity,gap}){
  const wave=(d,scale,offset)=>Math.sin(d/scale+offset)*.6+Math.sin(d/scale*2.37+offset*1.7)*.4,phases=Array.from({length:8},()=>random()*Math.PI*2);
  const connected=[0,1].map(end=>!!r.connections?.[end]||!!r.approach),rows=[],n=Math.max(2,Math.min(5000,Math.ceil(r.length/.8))),capSteps=5;
  function row(d,extra=0,end=0){
   const p=sample(r,d);let half=p.width/2*(1+.07*wave(d,5.3,phases[0]));
   for(const e of [0,1]){const from=e?r.length-d:d;if(connected[e])half*=1+.28*Math.exp(-((from/3.2)**2));}
   if(extra){const sign=end?1:-1,reach=half*extra;p.x+=p.dx*sign*reach;p.z+=p.dz*sign*reach;half*=Math.sqrt(Math.max(.0004,1-extra*extra));}
   const a=sample(r,d-.9),b=sample(r,d+.9),turn=Math.atan2(a.dx*b.dz-a.dz*b.dx,a.dx*b.dx+a.dz*b.dz),run=Math.max(.3,Math.min(r.length,d+.9)-Math.max(0,d-.9));
   rows.push({p,half,d:d+(end?extra:-extra),cap:extra,end,inner:extra||Math.abs(turn)<.01?0:-Math.sign(turn),limit:Math.max(.25,run/Math.max(.01,Math.abs(turn))*.88)});
  }
  for(let i=capSteps;i>0;i--)row(0,i/capSteps,0);for(let i=0;i<=n;i++)row(r.length*i/n);for(let i=1;i<=capSteps;i++)row(r.length,i/capSteps,1);
  // [distance outside the floor edge, bank height, opacity, bank colour amount]
  const bank=[[1.55,-.03,0,1],[1.12,.12,.8,1],[.72,.33,1,1],[.42,.3,1,.96],[.16,.13,1,.42],[-.08,.035,1,.06]],floor=[.66,.33,0,-.33,-.66],columns=bank.length*2+floor.length;
  const position=[],colour=[],uv=[],indices=[],tread=new T.Color(bad?0xd85b4b:0xd6d8d3),worn=new T.Color(bad?0xc24a3c:0xc6c9c5),foot=new T.Color(bad?0xa8402f:0xaab3b6),edge=new T.Color(0xfdfcf8),c=new T.Color();
  rows.forEach((q,i)=>{
   const {p,half,d}=q;
   function put(side,rise,alpha,mix){
    // The inside of a tight bend has less room than the bank wants. Never fold it over.
    if(q.inner&&side*q.inner>q.limit){side=q.inner*q.limit;rise=Math.min(rise,.035);}
    const x=p.x+p.dz*side,z=p.z-p.dx*side,near=mix>.05&&gap?smooth(-.1,.9,gap(x,z,r.id)):1,capped=q.cap&&connected[q.end]?0:1,keep=near*capped;
    position.push(x,height(x,z)+.035+(rise-.035)*(rise>.035?keep:1),z);uv.push(x/2.6,z/2.6);
    c.copy(tread).lerp(worn,Math.max(0,.55-Math.abs(side)/Math.max(.5,half)*.6)*(.75+.25*wave(d,3.1,phases[1]))).lerp(foot,keep*Math.max(0,1-Math.abs(mix-.3)/.3)*.75).lerp(edge,mix);colour.push(c.r,c.g,c.b,(mix>.05?alpha*keep:1)*opacity);}
   for(const s of [-1,1]){
    const heap=.72+.34*wave(d,2.3,phases[s>0?2:3])+.16*wave(d,.83,phases[s>0?4:5]),spread=1+.2*wave(d,3.7,phases[s>0?6:7]),side=()=>bank.map(([out,rise,alpha,mix])=>[s*(half+(out>0?out*spread:out*Math.min(1,half))),rise>.05?.035+rise*Math.max(.15,heap):rise,alpha,mix]);
    if(s<0)for(const v of side())put(...v);else{for(const f of floor)put(-f*half,.025,1,0);for(const v of side().reverse())put(...v);}
   }
   if(i)for(let j=0;j<columns-1;j++){const a=(i-1)*columns+j,b=i*columns+j;indices.push(a,b,a+1,a+1,b,b+1);}
  });
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colour,4));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  const size=64,pixels=new Uint8Array(size*size*4);for(let i=0;i<size*size;i++){const v=238+(random()-.5)*26;pixels[i*4]=pixels[i*4+1]=pixels[i*4+2]=v;pixels[i*4+3]=255;}
  const map=new T.DataTexture(pixels,size,size);map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({map,vertexColors:true,roughness:1,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));mesh.name='Trodden snow and banks';mesh.receiveShadow=true;return mesh;
 }
 function build(T,r,height,{bad=false,gap=null}={}){
  const root=new T.Group(),timber=style(r)==='timber',closed=r.open===false,opacity=closed?.3:1;root.name=timber?'Timber footpath':'Packed snow footpath';root.userData.featureId=r.id;let seed=871;for(const c of r.id)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const position=(p,side=0,offset=0)=>{const x=p.x+p.dz*side,z=p.z-p.dx*side;return new T.Vector3(x,height(x,z)+offset,z);};
  function matrixAt(p,side,y,sx,sy,sz){const at=position(p,side,y),a=position(p,side-.2),b=position(p,side+.2),along=new T.Vector3(p.dx,(height(at.x+p.dx*.2,at.z+p.dz*.2)-height(at.x-p.dx*.2,at.z-p.dz*.2))/.4,p.dz).normalize(),across=b.sub(a).normalize(),up=new T.Vector3().crossVectors(along,across).normalize();along.crossVectors(across,up).normalize();const m=new T.Matrix4().makeBasis(across,up,along);m.scale(new T.Vector3(sx,sy,sz));m.setPosition(at);return m;}
  function instances(name,geometry,material,list,shadow=false){if(!list.length){geometry.dispose();material.dispose();return;}const mesh=new T.InstancedMesh(geometry,material,list.length);mesh.name=name;list.forEach((v,i)=>{mesh.setMatrixAt(i,v.matrix);if(v.color)mesh.setColorAt(i,v.color);});mesh.receiveShadow=true;mesh.castShadow=shadow;mesh.computeBoundingSphere();root.add(mesh);}
  if(!timber){
   root.add(snowMesh(T,r,height,{seed,random,bad,opacity,gap}));
   const shape=new T.Shape();shape.moveTo(-.065,-.11);shape.quadraticCurveTo(-.085,-.18,0,-.18);shape.quadraticCurveTo(.085,-.18,.065,-.05);shape.lineTo(.06,.13);shape.quadraticCurveTo(0,.18,-.06,.13);shape.closePath();const sole=new T.ShapeGeometry(shape);sole.rotateX(-Math.PI/2);const prints=[],trails=Math.max(2,Math.min(5,Math.round((r.width||3)*1.1))),spacing=Math.max(.62,r.length*trails/2600);
   // Separate people, each with their own line, pace and gaps. No printed pattern.
   for(let trail=0;trail<trails;trail++){const at=random()*6.28,heading=random()<.5?1:-1,centre=(trail+.5)/trails*2-1;let left=trail%2?1:-1;
    for(let d=.4+random()*spacing;d<r.length-.4;d+=spacing*(.88+random()*.26)){left*=-1;if(Math.sin(d/6.1+at)+Math.sin(d/2.7+at*2)*.5<-.55)continue;const p=sample(r,d),turn=(random()-.5)*.3,side=(centre*.5+.2*Math.sin(d/7+at))*p.width*.5+left*.11,c=Math.cos(turn)*heading,q=Math.sin(turn)*heading,step={...p,x:p.x+p.dz*side,z:p.z-p.dx*side,dx:p.dx*c-p.dz*q,dz:p.dz*c+p.dx*q};prints.push({matrix:matrixAt(step,0,.045,1,1,1)});}}
   instances('Bootprints',sole,new T.MeshBasicMaterial({color:0x6f7f86,transparent:true,opacity:.24*opacity,depthWrite:false,side:T.DoubleSide}),prints);
  }else{
   const planks=[],kerbs=[],snow=[],step=Math.max(.29,r.length/6000);for(let d=step/2;d<r.length;d+=step){const p=sample(r,d),a=position(p,-p.width/2),b=position(p,p.width/2),span=a.distanceTo(b),run=Math.hypot(step,height(p.x+p.dx*step/2,p.z+p.dz*step/2)-height(p.x-p.dx*step/2,p.z-p.dz*step/2));planks.push({matrix:matrixAt(p,0,deck(r,d)-.09,span,.16,Math.min(run-.012,(r.length-d+step/2)*run/step)),color:new T.Color().setHSL(.083,.23,.36+random()*.1)});for(const s of [-1,1]){const rim=position(p,s*p.width/2);if(gap&&gap(rim.x,rim.z,r.id)<.15)continue;kerbs.push({matrix:matrixAt(p,s*(p.width/2+.02),deck(r,d)+.02,.13,.18,run+.02)});if(random()>.3)snow.push({matrix:matrixAt(p,s*(p.width/2-.13),deck(r,d)+.025,.18+random()*.15,.045,run*.85)});}}
   instances('Larch boards',new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:bad?0xd85b4b:0xffffff,roughness:.91,transparent:closed,opacity}),planks);instances('Low timber edges',new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0x6d5b45,roughness:.95,transparent:closed,opacity}),kerbs);instances('Snow on timber',new T.SphereGeometry(1,7,4),new T.MeshStandardMaterial({color:0xf0f3ef,roughness:1,transparent:closed,opacity}),snow);
  }
  root.traverse(o=>{o.userData.featureId=r.id;});return root;
 }
 return{style,sample,walkY,build,index};
})();
