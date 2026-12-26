/* Sculpts the guest body once and writes assets/generated/guest-pack.js.
   Run: node tools/build-guests.mjs
   Every garment is one continuous skin around a resting skeleton, reduced to two detail levels and
   weighted to thirteen flat bones. The game bends and colours it in src/resort/guest-model.js. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),temporary=fs.mkdtempSync(path.join(os.tmpdir(),'liftco-guests-'));
fs.copyFileSync(path.join(root,'assets/vendor/three/three.module.js'),path.join(temporary,'three.mjs'));
const T=await import(pathToFileURL(path.join(temporary,'three.mjs')));fs.rmSync(temporary,{recursive:true});

const SIZE=1.1; // finished figure, metres: about 1.62 with a helmet
const V=(x,y,z)=>new T.Vector3(x,y,z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
// ---- distance fields
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;},smax=(a,b,k)=>-smin(-a,-b,k);
function limb(a,b,ra,rb,flat=1){const ab=b.clone().sub(a),l2=ab.lengthSq();const f=p=>{const x=p.x-a.x,y=p.y-a.y,z=p.z-a.z,t=clamp((x*ab.x+y*ab.y+z*ab.z)/l2,0,1);f.t=t;return(Math.hypot(x-ab.x*t,y-ab.y*t,(z-ab.z*t)/flat)-mix(ra,rb,t))*Math.min(1,flat*1.15);};return f;}
function egg(x,y,z,rx,ry,rz,tilt=0){const c=Math.cos(tilt),s=Math.sin(tilt);return p=>{const dx=p.x-x,ey=p.y-y,ez=p.z-z,dy=c*ey+s*ez,dz=c*ez-s*ey,k=Math.hypot(dx/rx,dy/ry,dz/rz),g=Math.hypot(dx/rx/rx,dy/ry/ry,dz/rz/rz);return k<1e-6?-Math.min(rx,ry,rz):k*(k-1)/g;};}
const noise=(x,y,z)=>Math.sin(x*1.7+Math.sin(y*2.3+z))*Math.sin(y*1.9+Math.sin(z*1.3+x*.7))*Math.sin(z*2.1+Math.sin(x*1.1));
const crease=(p,f,seed)=>Math.pow(.5+.5*Math.sin(f+noise(p.x*9+seed,p.y*7,p.z*9-seed)*2.4),2.2);
function reach(a,b,l1,l2,hint){const d=b.clone().sub(a),L=Math.min(d.length(),(l1+l2)*.999);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x)),n=hint.clone().addScaledVector(d,-hint.dot(d)).normalize();return a.clone().addScaledVector(d,x).addScaledVector(n,h);}

// ---- the resting figure
const hip=V(0,.67,0),waist=V(0,.8194,0),chest=V(0,.9688,.004),neck=V(0,1.1182,-.008),head=V(0,1.3032,.010),HEAD=1.62;
const thigh=.295,shin=.29,upper=.235,fore=.215;
const sides=[-1,1].map(s=>{const o={s,hip:V(s*.088,.66,0),ankle:V(s*.112,.115,-.02),shoulder:V(s*.150,1.0482,-.012)};o.knee=reach(o.hip,o.ankle,thigh,shin,V(s*.1,0,1));
 const down=V(s*Math.sin(.50),-Math.cos(.50),.0).normalize();o.elbow=o.shoulder.clone().addScaledVector(down,upper);o.fd=V(s*Math.sin(.42),-Math.cos(.42),.22).normalize();o.wrist=o.elbow.clone().addScaledVector(o.fd,fore);o.hand=o.wrist.clone().addScaledVector(o.fd,.065);return o;});

// ---- regions: the game gives each one a colour
const R={jacket:0,yoke:1,trim:2,pants:3,boot:4,sole:5,glove:6,cuff:7,skin:8,frame:9,lens:10,hat:11,band:12,dark:13,hair:14,pack:15};

// Surface nets over a grid, then seams cut exactly where the region changes.
function carve(field,box,res,paint=()=>0){
 const n=['x','y','z'].map(k=>Math.ceil((box.max[k]-box.min[k])/res)+1),[nx,ny,nz]=n,g=new Float32Array(nx*ny*nz),p=V(0,0,0),id=(i,j,k)=>i+nx*(j+ny*k);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){p.set(box.min.x+i*res,box.min.y+j*res,box.min.z+k*res);g[id(i,j,k)]=field(p);}
 const cell=new Int32Array(nx*ny*nz).fill(-1),pos=[],E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const c=[];let m=0;for(let q=0;q<8;q++){c[q]=g[id(i+(q&1),j+((q>>1)&1),k+(q>>2))];if(c[q]<0)m|=1<<q;}if(m===0||m===255)continue;let x=0,y=0,z=0,s=0;for(const [a,b]of E){if((c[a]<0)===(c[b]<0))continue;const t=c[a]/(c[a]-c[b]);x+=mix(a&1,b&1,t);y+=mix((a>>1)&1,(b>>1)&1,t);z+=mix(a>>2,b>>2,t);s++;}cell[id(i,j,k)]=pos.length;const v=V(box.min.x+(i+x/s)*res,box.min.y+(j+y/s)*res,box.min.z+(k+z/s)*res),gr=slope(field,v,res*.6);v.addScaledVector(gr,-clamp(field(v),-res,res)*.8);pos.push(v);}
 const faces=[],quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)throw Error('surface leaves its box');faces.push(...(flip?[[a,c,b],[a,d,c]]:[[a,b,c],[a,c,d]]));};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=g[id(i,j,k)]<0;
  if(a!==(g[id(i+1,j,k)]<0))quad(cell[id(i,j-1,k-1)],cell[id(i,j,k-1)],cell[id(i,j,k)],cell[id(i,j-1,k)],!a);
  if(a!==(g[id(i,j+1,k)]<0))quad(cell[id(i-1,j,k-1)],cell[id(i-1,j,k)],cell[id(i,j,k)],cell[id(i,j,k-1)],!a);
  if(a!==(g[id(i,j,k+1)]<0))quad(cell[id(i-1,j-1,k)],cell[id(i,j-1,k)],cell[id(i,j,k)],cell[id(i-1,j,k)],!a);}
 const label=pos.map(v=>paint(v,slope(field,v,res*.6))),cuts=new Map(),out=[];
 const cut=(a,b)=>{const key=a<b?a+':'+b:b+':'+a;if(cuts.has(key))return cuts.get(key);let lo=pos[a].clone(),hi=pos[b].clone();for(let i=0;i<9;i++){const m=lo.clone().add(hi).multiplyScalar(.5);if(paint(m,slope(field,m,res*.6))===label[a])lo=m;else hi=m;}pos.push(lo.lerp(hi,.5));cuts.set(key,pos.length-1);return pos.length-1;};
 for(const [a,b,c]of faces){const A=label[a],B=label[b],C=label[c];if(A===B&&B===C){out.push([a,b,c,A]);continue;}
  if(A!==B&&B!==C&&A!==C){const x=cut(a,b),y=cut(b,c),z=cut(c,a);pos.push(pos[a].clone().add(pos[b]).add(pos[c]).divideScalar(3));const m=pos.length-1;out.push([a,x,m,A],[a,m,z,A],[b,y,m,B],[b,m,x,B],[c,z,m,C],[c,m,y,C]);continue;}
  const [i,j,k]=B===C?[a,b,c]:A===C?[b,c,a]:[c,a,b],x=cut(i,j),y=cut(k,i);out.push([i,x,y,label[i]],[x,j,k,label[j]],[x,k,y,label[j]]);}
 return{pos,faces:out,field};
}
function slope(field,v,e){const q=v.clone(),d=k=>{q.copy(v);q[k]+=e;const a=field(q);q[k]-=2*e;return a-field(q);};return V(d('x'),d('y'),d('z')).normalize();}

// Quadric edge collapse. Seams between regions stay seams and only shorten along themselves.
function reduce(mesh,target,seam=2,allowed=.005){
 const pos=mesh.pos.map(v=>v.clone()),faces=mesh.faces.map(f=>[...f]),alive=faces.map(()=>true),around=pos.map(()=>new Set()),Q=pos.map(()=>new Float64Array(11)),stamp=new Int32Array(pos.length),dead=new Uint8Array(pos.length);
 faces.forEach((f,i)=>{for(let k=0;k<3;k++)around[f[k]].add(i);});
 const plane=(q,n,d,w)=>{const {x:a,y:b,z:c}=n;[a*a,a*b,a*c,a*d,b*b,b*c,b*d,c*c,c*d,d*d].forEach((v,i)=>q[i]+=v*w);q[10]+=w;},error=(q,v)=>{const {x,y,z}=v;return q[0]*x*x+2*q[1]*x*y+2*q[2]*x*z+2*q[3]*x+q[4]*y*y+2*q[5]*y*z+2*q[6]*y+q[7]*z*z+2*q[8]*z+q[9];};
 const normal=(a,b,c)=>b.clone().sub(a).cross(c.clone().sub(a));
 const edgeFaces=(a,b)=>[...around[a]].filter(f=>around[b].has(f)),seamEdge=(a,b)=>{const f=edgeFaces(a,b);return f.length!==2||faces[f[0]][3]!==faces[f[1]][3];};
 const near=a=>{const out=new Set();for(const f of around[a])for(let k=0;k<3;k++)if(faces[f][k]!==a)out.add(faces[f][k]);return out;};
 const seams=a=>{let n=0;for(const b of near(a))if(seamEdge(a,b))n++;return n;};
 faces.forEach(f=>{const n=normal(pos[f[0]],pos[f[1]],pos[f[2]]),area=n.length()/2;if(area<1e-14)return;n.normalize();for(let k=0;k<3;k++)plane(Q[f[k]],n,-n.dot(pos[f[0]]),area);for(let k=0;k<3;k++){const a=f[k],b=f[(k+1)%3];if(!seamEdge(a,b))continue;const e=pos[b].clone().sub(pos[a]),w=e.lengthSq()*seam,m=e.cross(n).normalize(),d=-m.dot(pos[a]);plane(Q[a],m,d,w);plane(Q[b],m,d,w);}});
 const heap=[],up=i=>{while(i){const p=(i-1)>>1;if(heap[p].e<=heap[i].e)break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p;}},push=x=>{heap.push(x);up(heap.length-1);},pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1].e<heap[c].e)c++;if(heap[i].e<=heap[c].e)break;[heap[i],heap[c]]=[heap[c],heap[i]];i=c;}}return top;};
 const solve=(q,a,b)=>{const m=new T.Matrix3().set(q[0],q[1],q[2],q[1],q[4],q[5],q[2],q[5],q[7]),det=m.determinant(),mid=a.clone().add(b).multiplyScalar(.5),opts=[a.clone(),b.clone(),mid];if(Math.abs(det)>1e-16){const v=V(-q[3],-q[6],-q[8]).applyMatrix3(m.invert());if(Number.isFinite(v.x)&&v.distanceTo(mid)<a.distanceTo(b)*1.2)opts.push(v);}return opts;};
 function propose(a,b){const sa=seams(a),sb=seams(b),on=seamEdge(a,b);let opts;const q=Q[a].map((v,i)=>v+Q[b][i]);
  if(sa&&sb&&!on)return;if(sa>2&&sb>2)return;if(sa>2||sa&&!sb)opts=[pos[a].clone()];else if(sb>2||sb&&!sa)opts=[pos[b].clone()];else opts=solve(q,pos[a],pos[b]);
  let best=null,e=Infinity;for(const v of opts){const x=Math.max(0,error(q,v))+1e-9*pos[a].distanceToSquared(pos[b]);if(x<e){e=x;best=v;}}if(e>allowed*allowed*q[10])return;push({e,a,b,v:best,q,sa:stamp[a],sb:stamp[b]});}
 for(let a=0;a<pos.length;a++)for(const b of near(a))if(a<b)propose(a,b);
 let count=faces.length;
 while(count>target&&heap.length){const c=pop(),{a,b}=c;if(dead[a]||dead[b]||stamp[a]!==c.sa||stamp[b]!==c.sb)continue;
  const na=near(a),nb=near(b),shared=[...na].filter(x=>nb.has(x)),gone=edgeFaces(a,b);if(shared.length!==gone.length)continue;
  let bad=false;for(const [v,o]of [[a,b],[b,a]]){for(const f of around[v]){const t=faces[f];if(t.includes(o))continue;const from=t.slice(0,3).map(i=>pos[i]),to=t.slice(0,3).map(i=>i===v?c.v:pos[i]),before=normal(...from),after=normal(...to),shape=(n,q)=>n.length()/(Math.max(q[0].distanceToSquared(q[1]),q[1].distanceToSquared(q[2]),q[2].distanceToSquared(q[0]))||1),was=shape(before,from),is=shape(after,to);if(was<.02?is<was:before.dot(after)<.45*before.length()*after.length()||is<.08&&is<was){bad=true;break;}}if(bad)break;}if(bad)continue;
  for(const f of gone){alive[f]=false;count--;for(let k=0;k<3;k++)around[faces[f][k]].delete(f);}for(const f of around[b]){const t=faces[f];for(let k=0;k<3;k++)if(t[k]===b)t[k]=a;around[a].add(f);}
  dead[b]=1;pos[a].copy(c.v);Q[a]=c.q;stamp[a]++;const ring=near(a);for(const x of ring)stamp[x]++;const done=new Set();for(const x of [a,...ring])for(const y of near(x)){const key=x<y?x+':'+y:y+':'+x;if(!done.has(key)){done.add(key);propose(x,y);}}}
 return{pos,faces:faces.filter((f,i)=>alive[i]),field:mesh.field};
}

// ---- garments
const box=(points,r)=>{const b=new T.Box3().setFromPoints(points);b.min.subScalar(r);b.max.addScalar(r);return b;},[L,Rt]=sides,FOLD=.35,parts=[];
const cs=Math.sqrt(HEAD),rHip=.205,rWaist=.182,rChest=.166,flat=.84,hem=.115,rArm=[.070,.066,.064],rLeg=[.108,.083,.076],cuff=.091;
const pelvisF=egg(0,.655,0,rHip*.93,.135,rHip*.70),seat=sides.map(o=>egg(o.hip.x,o.hip.y-.05,-.040,.088,.088,.078));
const legs=sides.map(o=>{const sd=o.ankle.clone().sub(o.knee).normalize(),end=o.ankle.clone().addScaledVector(sd,.018);return{o,sd,end,u:limb(o.hip,o.knee,rLeg[0],rLeg[1]),f:limb(o.knee,end,rLeg[1],rLeg[2]),c:limb(o.knee.clone().lerp(end,.62),end,rLeg[2]*.95,cuff)};});
const legF=(a,p)=>{const u=a.u(p),tu=a.u.t,f=a.f(p),tf=a.f.t;let d=smin(smin(u,f,.04),a.c(p),.05);d+=FOLD*(.0085*ss(.17,.02,p.distanceTo(a.o.knee))*crease(p,(f<u?tf*shin:-(1-tu)*thigh)*58,a.o.s*2)+.012*ss(.58,.92,tf)*(f<=u?1:0)*crease(p,tf*20,a.o.s*4+1));return smax(d,p.clone().sub(a.end).dot(a.sd),.012);};
const hemY=hip.y-hem,low=V(0,hip.y-hem*.9,0),t0=limb(low,waist,rHip,rWaist,flat),t1=limb(waist,chest,rWaist,rChest,flat),t2=limb(chest,neck.clone().add(V(0,-.075,0)),rChest,rChest*.72,flat),yokeF=limb(L.shoulder,Rt.shoulder,.066,.066),trap=limb(neck.clone().add(V(0,-.03,0)),neck.clone().add(V(0,.02,0)),.078,.062);
const collar=limb(neck.clone().add(V(0,-.02,0)),neck.clone().add(V(0,.062,0)),.071*cs,.069*cs),hood=egg(0,neck.y-.018,neck.z-.088,.140,.0625,.070,-.35),dip=egg(0,neck.y+.030,neck.z-.075,.0875,.028,.030);
const arms=sides.map(o=>({o,u:limb(o.shoulder,o.elbow,rArm[0],rArm[1]),f:limb(o.elbow,o.wrist,rArm[1],rArm[2]*1.10)}));
const drape=p=>{let d=pelvisF(p);for(const s of seat)d=smin(d,s(p),.05);for(const a of legs){const u=a.u(p);d=smin(d,u+.16*ss(.20,.42,a.u.t),.05);}return d-.014;};
const torso=p=>{let d=smin(smin(smin(t0(p),drape(p),.05),t1(p),.09),t2(p),.09);d=smin(smin(d,yokeF(p),.085),trap(p),.07);const y=p.y-waist.y,x=p.x;d+=FOLD*.0085*crease(p,(y+Math.abs(x)*.55)*62,1)*ss(.14,.02,Math.abs(y+.01));return smax(d,hemY-p.y,.016);};
const sleeve=(a,p)=>{const u=a.u(p),tu=a.u.t,f=a.f(p),tf=a.f.t;let d=smin(u,f,.035);d+=FOLD*.0095*ss(.15,.02,p.distanceTo(a.o.elbow))*crease(p,(f<u?tf*fore:-(1-tu)*upper)*68,a.o.s*3);return smax(d,p.clone().sub(a.o.wrist).dot(a.o.fd),.010);};
const jacket=p=>{let d=torso(p);for(const a of arms)d=smin(d,sleeve(a,p),Math.max(1e-4,.085*ss(.27,.07,p.distanceTo(a.o.shoulder))));d=smin(d,collar(p),.022);return smin(d,smax(hood(p),-dip(p),.03),.022);};
const jacketPaint=(p,n)=>{
 if(n.y<-.80&&p.y<hemY+.012&&Math.abs(p.x)<.24)return R.dark;let arm=null,ad=.03;for(const a of arms){const e=Math.min(a.u(p),a.f(p));if(e<ad&&e<torso(p)-.004){ad=e;arm=a;}}
 if(arm){const u=arm.u(p),tu=arm.u.t,f=arm.f(p),tf=arm.f.t;return f<u&&tf>.88?R.trim:u<=f&&tu<.38?R.yoke:R.jacket;}
 if(collar(p)<.004&&p.y>neck.y+.012)return R.trim;if(Math.abs(p.x)<.011&&p.z>0)return R.trim;const y=p.y-chest.y;if(y>.034-.25*Math.max(0,Math.abs(p.x)-.04))return R.yoke;const w=p.y-hip.y;if(w<-hem+.026)return R.yoke;
 return p.z>0&&Math.abs(Math.abs(p.x)-.105-(w-.01)*.45)<.0085&&Math.abs(w-.01)<.050?R.yoke:R.jacket;};
// Far away only the big colour blocks matter.
const jacketFar=p=>{const y=p.y-chest.y;return p.y>neck.y+.02&&Math.abs(p.x)<.11?R.trim:y>.034-.25*Math.max(0,Math.min(.18,Math.abs(p.x))-.04)?R.yoke:R.jacket;};
const trousers=p=>{let d=pelvisF(p);for(const s of seat)d=smin(d,s(p),.05);d=smin(smin(legF(legs[0],p),legF(legs[1],p),Math.max(1e-4,.030*ss(.22,.06,p.distanceTo(hip)))),d,.07);return smax(d,p.y-hemY-.05,.02);};
const across=(p,k=.05)=>ss(-k,k,p.x);
// Weights: cloth over a joint shares it between the bones either side. The front hem lifts with the thighs.
function jacketBones(p,out){
 let arm=null,ad=1;for(const a of arms){const e=Math.min(a.u(p),a.f(p));if(e<ad){ad=e;arm=a;}}
 const s=arm.o.s>0?'R':'L',u=arm.u(p),tu=arm.u.t,f=arm.f(p),tf=arm.f.t,signed=(f<u?tf*fore:-(1-tu)*upper),bend=ss(-.055,.055,signed),onArm=ss(-.035,.045,(p.clone().sub(arm.o.shoulder).dot(arm.o.elbow.clone().sub(arm.o.shoulder).normalize())))*ss(.055,-.01,ad-.004)*ss(.115,.175,Math.abs(p.x));
 out['fore'+s]=onArm*bend;out['upper'+s]=onArm*(1-bend);const rest=1-onArm,up=ss(waist.y-.10,waist.y+.10,p.y),low=rest*(1-up),lift=.85*ss(hip.y+.03,hemY+.005,p.y)*ss(-.03,.10,p.z),r=across(p,.06);out.chest=rest*up;out.pelvis=low*(1-lift);out.thighR=low*lift*r;out.thighL=low*lift*(1-r);}
function trouserBones(p,out){const r=across(p,.022);for(const a of legs){const s=a.o.s>0?'R':'L',w=a.o.s>0?r:1-r,u=a.u(p),tu=a.u.t,f=a.f(p),tf=a.f.t,bend=ss(-.06,.06,f<u?tf*shin:-(1-tu)*thigh),top=ss(a.o.hip.y+.045,a.o.hip.y-.075,p.y);out['shin'+s]=w*top*bend;out['thigh'+s]=w*top*(1-bend);out.pelvis=(out.pelvis||0)+w*(1-top);}}
const recipe=(field,bounds,res,paint=()=>0,plain=paint,simple=field)=>({field,bounds,res,paint,plain,simple}),part=(name,shape,near,far,bones)=>parts.push({name,shape,near,far,bones});
const one=b=>(p,out)=>{out[b]=1;};
part('body',recipe(jacket,box([low,neck,V(0,1.2,0),L.wrist,Rt.wrist,L.elbow,Rt.elbow],.235),.0105,jacketPaint,jacketFar),1900,330,jacketBones);
part('body',recipe(trousers,box([hip,L.knee,Rt.knee,L.ankle,Rt.ankle],.21),.0105,()=>R.pants),820,170,trouserBones);
for(const a of legs){const o=a.o,k=1.22,x=o.ankle.x,s=o.s>0?'R':'L',at=(X,Y,Z)=>V(x+X*k,Y*k,Z*k),heel=limb(at(0,.062,-.075),at(0,.050,.105),.055*k,.047*k),toe=egg(x,.045*k,.125*k,.052*k,.042*k,.060*k),shaft=limb(at(0,.085,-.045),o.ankle.clone().addScaledVector(a.sd,-.045),.060*k,.058*k);
 part('body',recipe(p=>{let d=smax(smin(smin(heel(p),toe(p),.03),shaft(p),.045),-p.y,.008);return smin(d,Math.max(Math.abs(p.x-x)-.050*k,Math.abs(p.z-.015*k)-.155*k,Math.abs(p.y-.012)-.012),.012);},box([at(0,0,.19),at(0,0,-.14),o.ankle],.12*k),.0095,p=>{if(p.y<.026)return R.sole;if(Math.abs(p.y-.074-p.z*.30)<.0095&&p.z>-.01)return R.trim;return R.boot;},()=>R.boot),330,64,(p,out)=>{const w=.75*ss(.135,.185,p.y);out['shin'+s]=w;out['foot'+s]=1-w;});}
for(const o of sides){const r=.062,s=o.s>0?'R':'L',q=new T.Quaternion().setFromUnitVectors(o.fd,V(0,1,0)),inn=V(-o.s,0,0).addScaledVector(o.fd,o.s*o.fd.x).normalize(),e1=egg(0,0,0,r*.92,r*1.30,r*.80),palm=p=>e1(p.clone().sub(o.hand).applyQuaternion(q)),cc=o.hand.clone().addScaledVector(o.fd,r*.75).add(V(0,0,r*.30)),curl=egg(cc.x,cc.y,cc.z,r*.80,r*.62,r*.72),thumb=limb(o.hand.clone().addScaledVector(o.fd,-r*.5).addScaledVector(inn,r*.55),o.hand.clone().addScaledVector(o.fd,r*.65).addScaledVector(inn,r*.95).add(V(0,0,r*.45)),r*.34,r*.30),band=limb(o.wrist.clone().addScaledVector(o.fd,-.040),o.wrist.clone().addScaledVector(o.fd,.020),rArm[2]*.86,rArm[2]*.92);
 part('body',recipe(p=>smin(smin(smin(palm(p),curl(p),.02),thumb(p),.014),band(p),.018),box([o.hand,o.wrist],r*2.6),.0085,p=>band(p)<.003?R.cuff:R.glove,()=>R.glove),190,34,one('fore'+s));}
// ---- head: goggles carry the expression, there is no drawn mouth
const h=HEAD,hq=V(0,0,0),onHead=f=>p=>f(hq.set((p.x-head.x)/h,(p.y-head.y)/h,(p.z-head.z)/h))*h,rel=p=>V((p.x-head.x)/h,(p.y-head.y)/h,(p.z-head.z)/h);
const skull=egg(0,.012,-.004,.076,.100,.094),jaw=egg(0,-.045,.014,.066,.055,.068),cheeks=[-1,1].map(s=>egg(s*.034,-.030,.052,.030,.028,.030)),nose=limb(V(0,-.004,.088),V(0,-.022,.098),.009,.016),ears=[-1,1].map(s=>egg(s*.077,-.008,-.004,.012,.024,.017)),neckF=limb(neck.clone().add(V(0,-.02,0)),head.clone().add(V(0,-.055*h,0)),.052*cs,.052*cs);
const face=q=>{let d=smin(skull(q),jaw(q),.035);for(const c of cheeks)d=smin(d,c(q),.03);d=smin(d,nose(q),.014);for(const e of ears)d=smin(d,e(q),.01);return d;};
const hb=box([head,neck],.155*h),big=box([head,neck],.25*h),hres=.0105,wide=egg(0,.012,-.002,.092,.116,.110),visor=(off,hh,aa)=>q=>{const a=Math.atan2(q.x,q.z),d=.016*Math.exp(-((a/.20)**2))*(q.y<.012?1:0);return smax(smax(wide(q)-off,Math.abs(q.y-.016)-hh+d+.010*a*a,.010),(Math.abs(a)-aa)*.1,.010);};
const headBones=one('head');
part('body',recipe(p=>smax(smin(onHead(face)(p),neckF(p),.03),neck.y-.02-p.y,.01),hb,hres,()=>R.skin),420,70,(p,out)=>{const w=ss(neck.y+.02,neck.y+.12,p.y);out.head=w;out.chest=1-w;});
part('body',recipe(p=>Math.min(onHead(visor(.004,.040,1.12))(p),1),hb,.0095,()=>R.frame),240,44,headBones);
part('body',recipe(onHead(visor(.0085,.030,.98)),hb,.009,()=>R.lens),200,40,headBones);
const back=egg(0,-.022,-.034,.081,.070,.072);
part('hair',recipe(onHead(q=>smax(back(q),q.z-.012,.01)),hb,hres,()=>R.hair),130,28,headBones);
const tail=limb(V(0,-.030,-.095),V(.012,-.125,-.128),.024,.022),tip=limb(V(.012,-.125,-.128),V(.006,-.215,-.112),.022,.006);
part('tail',recipe(onHead(q=>smin(tail(q),tip(q),.02)),big,.009,()=>R.hair),130,28,headBones);
const shell=egg(0,.022,-.006,.101,.116,.124),brow=q=>mix(-.052,.052,ss(.005,.070,q.z)),vent=q=>[-1,0,1].reduce((d,s)=>Math.min(d,Math.max(Math.abs(q.x-s*.034)-.0075,Math.abs(q.z-.010)-.038,-q.y+.05)),1);
part('helmet',recipe(onHead(q=>smax(shell(q),brow(q)-q.y,.012)),hb,.0095,p=>{const q=rel(p);return q.y<brow(q)+.016?R.band:vent(q)<0?R.dark:R.hat;},p=>{const q=rel(p);return q.y<brow(q)+.018?R.band:R.hat;}),520,110,headBones);
const pads=[-1,1].map(s=>egg(s*.085,-.036,-.002,.018,.036,.031));
for(const pad of pads)part('helmet',recipe(onHead(pad),hb,hres,()=>R.dark),70,16,headBones);
const strap=egg(0,.022,-.006,.1035,.1185,.1265);
part('helmet',recipe(onHead(q=>smax(smax(strap(q),Math.abs(q.y-.016-.03*Math.max(0,-q.z))-.0125,.003),q.z-.035,.004)),hb,.0085,()=>R.dark),150,30,headBones);
const knit=egg(0,.030,-.006,.090,.118,.109),roll=egg(0,.018,-.006,.099,.124,.118),line=q=>.050+.10*q.z*(q.z>0?.35:.9);
part('beanie',recipe(onHead(q=>{const d=smax(knit(q),line(q)-q.y,.01),c=smax(roll(q),Math.abs(q.y-line(q))-.022,.012);return Math.min(d,c);}),big,hres,p=>{const q=rel(p);return Math.abs(q.y-line(q))<.0225&&roll(q)<.004?R.band:R.hat;}),380,84,headBones);
part('pom',recipe(onHead(q=>egg(0,.168,-.010,.036,.034,.036)(q)+.0035*Math.sin(q.x*170)*Math.sin(q.y*170)*Math.sin(q.z*170)),big,.0095,()=>R.band),150,24,headBones);
{const c=V(0,waist.y+.135,-.205),bag=p=>{const x=Math.abs(p.x)-.085,y=Math.abs(p.y-c.y)-.115+Math.abs(p.x)*.1,z=Math.abs(p.z-c.z)-.030;return Math.hypot(Math.max(x,0),Math.max(y,0),Math.max(z,0))+Math.min(0,Math.max(x,y,z))-.036;},strap=p=>{const X=Math.abs(p.x),y=p.y-waist.y,line=.098+1.1*Math.max(0,.15-y),d=Math.max(Math.abs(X-line)/(y<.15?1.45:1)-.018,.062-y);return smax(Math.max(d,-.17-p.z,p.y-neck.y-.03),Math.abs(torso(p))-.010,.006);};
 part('pack',recipe(p=>Math.min(bag(p),strap(p)),box([V(-.2,waist.y,-.28),V(.2,neck.y+.06,.2)],.05),.009,p=>bag(p)<.004&&p.y<c.y+.075?R.pack:R.dark,p=>p.y<c.y+.075?R.pack:R.dark,bag),620,110,one('chest'));}

// ---- write
const bones=['pelvis','chest','head','upperL','upperR','foreL','foreR','thighL','thighR','shinL','shinR','footL','footR'],pivots=[hip,waist,neck,L.shoulder,Rt.shoulder,L.elbow,Rt.elbow,L.hip,Rt.hip,L.knee,Rt.knee,L.ankle,Rt.ankle];
const lo=V(-.75,-.05,-.75),span=2;
function finish(p,level){
 const far=level==='far',a=p.shape,mesh=carve(far?a.simple:a.field,a.bounds,a.res*(far?1.7:1),far?a.plain:a.paint),m=reduce(mesh,p[level],far?1:2.5,far?.016:.0045),e=far?.014:.007,c={p:[],n:[],r:[],b:[],w:[],i:[]},seen=new Map(),shade=m.pos.map(()=>V(0,0,0));
 for(const f of m.faces){const [x,y,z]=f.map(i=>m.pos[i]),n=y.clone().sub(x).cross(z.clone().sub(x));for(let k=0;k<3;k++)shade[f[k]].add(n);}
 for(const f of m.faces)for(let k=0;k<3;k++){const key=f[k]+':'+f[3];if(!seen.has(key)){const v=m.pos[f[k]],n=slope(m.field,v,e),g=shade[f[k]].normalize();if(!(n.dot(g)>.55))n.copy(g);n.lerp(g,far?.5:.25).normalize();
  const w={};p.bones(v,w);let list=Object.entries(w).filter(x=>x[1]>.004).sort((a,b)=>b[1]-a[1]).slice(0,4);const sum=list.reduce((s,x)=>s+x[1],0);if(!list.length)throw Error('unweighted vertex in '+p.name);list=list.map(x=>[bones.indexOf(x[0]),Math.round(x[1]/sum*255)]);while(list.length<4)list.push([0,0]);list[0][1]+=255-list.reduce((s,x)=>s+x[1],0);
  for(const a of ['x','y','z']){const u=(v[a]*SIZE-lo[a])/span;if(u<0||u>1)throw Error('outside the packed range');c.p.push(Math.round(u*65535));c.n.push(Math.round(n[a]*127));}c.r.push(f[3]);for(const [b,q]of list){c.b.push(b);c.w.push(q);}seen.set(key,seen.size);}c.i.push(seen.get(key));}
 return{c,from:mesh.faces.length,to:m.faces.length};
}
const jobs=parts.flatMap((p,i)=>['near','far'].map(level=>[i,level]));
if(!isMainThread){parentPort.on('message',n=>{const [i,level]=jobs[n];parentPort.postMessage([n,finish(parts[i],level)]);});}
else{
 const results=[];let next=0,open=0;await new Promise((done,fail)=>{for(let w=0;w<Math.max(1,Math.min(5,os.cpus().length-1));w++){const worker=new Worker(new URL(import.meta.url));open++;const feed=()=>{if(next<jobs.length)worker.postMessage(next++);else{worker.terminate();if(!--open)done();}};worker.on('message',([n,r])=>{results[n]=r;feed();});worker.on('error',fail);feed();}});
 const chunks={},totals={near:0,far:0};
 jobs.forEach(([i,level],n)=>{const p=parts[i],r=results[n],to=((chunks[p.name]??={})[level]??={p:[],n:[],r:[],b:[],w:[],i:[]}),start=to.r.length;for(const k of ['p','n','r','b','w'])to[k].push(...r.c[k]);for(const v of r.c.i)to.i.push(v+start);totals[level]+=r.to;console.log(p.name.padEnd(7),level.padEnd(5),String(r.from).padStart(6),'->',r.to,'triangles,',r.c.r.length,'vertices');});
 write(chunks,totals);
}
function write(chunks,totals){
const b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'),pack={source:'Original sculpted guests, tools/build-guests.mjs',size:SIZE,low:lo.toArray(),span,regions:Object.keys(R),bones,pivots:pivots.map(v=>v.clone().multiplyScalar(SIZE).toArray().map(x=>+x.toFixed(4))),chunks:{}};
for(const [name,levels]of Object.entries(chunks)){pack.chunks[name]={};for(const [level,c]of Object.entries(levels))pack.chunks[name][level]={position:b64(new Uint16Array(c.p)),normal:b64(new Int8Array(c.n)),region:b64(new Uint8Array(c.r)),bone:b64(new Uint8Array(c.b)),weight:b64(new Uint8Array(c.w)),index:b64(new Uint16Array(c.i))};}
const file=path.join(root,'assets/generated/guest-pack.js');fs.writeFileSync(file,'// Sculpted guest body, headwear and backpack. Generated by tools/build-guests.mjs; do not edit.\nwindow.LIFT_GUEST_ASSETS='+JSON.stringify(pack)+';\n');
console.log(totals,(fs.statSync(file).size/1024).toFixed(0)+' KB');
}
