// Sculpts whole garments as one skin around a posed skeleton, instead of assembling tubes.
window.Sculpt=T=>{
 const V=(x,y,z)=>new T.Vector3(x,y,z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
 const smin=(a,b,k)=>{if(k<=0)return Math.min(a,b);const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;},smax=(a,b,k)=>-smin(-a,-b,k);
 // Tapered limb, optionally flattened along a given direction.
 function limb(a,b,ra,rb,flat=1,dir=null){const ab=b.clone().sub(a),l2=ab.lengthSq(),f=dir?dir.clone().normalize():null;return(p)=>{const x=p.x-a.x,y=p.y-a.y,z=p.z-a.z,t=clamp((x*ab.x+y*ab.y+z*ab.z)/l2,0,1);let dx=x-ab.x*t,dy=y-ab.y*t,dz=z-ab.z*t;if(f){const s=dx*f.x+dy*f.y+dz*f.z,g=s/flat-s;dx+=f.x*g;dy+=f.y*g;dz+=f.z*g;}limb.t=t;return(Math.hypot(dx,dy,dz)-mix(ra,rb,t))*(f?Math.min(1,flat*1.15):1);};}
 // Ellipsoid in its own frame.
 function egg(c,rx,ry,rz,q=null){const inv=q?q.clone().invert():null,v=V(0,0,0);return p=>{v.set(p.x-c.x,p.y-c.y,p.z-c.z);if(inv)v.applyQuaternion(inv);const k=Math.hypot(v.x/rx,v.y/ry,v.z/rz),g=Math.hypot(v.x/rx/rx,v.y/ry/ry,v.z/rz/rz);return k<1e-6?-Math.min(rx,ry,rz):k*(k-1)/g;};}
 function noise(x,y,z){return Math.sin(x*1.7+Math.sin(y*2.3+z))*Math.sin(y*1.9+Math.sin(z*1.3+x*.7))*Math.sin(z*2.1+Math.sin(x*1.1));}
 // Surface nets with normals from the field itself, so the skin is smooth where cloth is smooth.
 function mesh(field,box,res,paint){
  const n=[0,1,2].map(i=>Math.ceil((box.max.getComponent(i)-box.min.getComponent(i))/res)+1),[nx,ny,nz]=n,g=new Float32Array(nx*ny*nz),p=V(0,0,0),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){p.set(box.min.x+i*res,box.min.y+j*res,box.min.z+k*res);g[id(i,j,k)]=field(p);}
  const cell=new Int32Array(nx*ny*nz).fill(-1),pos=[],E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const c=[];let m=0;for(let q=0;q<8;q++){c[q]=g[id(i+(q&1),j+((q>>1)&1),k+(q>>2))];if(c[q]<0)m|=1<<q;}if(m===0||m===255)continue;let x=0,y=0,z=0,s=0;for(const [a,b]of E){if((c[a]<0)===(c[b]<0))continue;const t=c[a]/(c[a]-c[b]);x+=mix(a&1,b&1,t);y+=mix((a>>1)&1,(b>>1)&1,t);z+=mix(a>>2,b>>2,t);s++;}cell[id(i,j,k)]=pos.length/3;pos.push(box.min.x+(i+x/s)*res,box.min.y+(j+y/s)*res,box.min.z+(k+z/s)*res);}
  const nor=[],e=res*.6;for(let i=0;i<pos.length;i+=3){const f=(dx,dy,dz)=>{p.set(pos[i]+dx,pos[i+1]+dy,pos[i+2]+dz);return field(p);};let d=f(0,0,0),x=f(e,0,0)-f(-e,0,0),y=f(0,e,0)-f(0,-e,0),z=f(0,0,e)-f(0,0,-e),l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;pos[i]-=x*clamp(d,-res,res)*.8;pos[i+1]-=y*clamp(d,-res,res)*.8;pos[i+2]-=z*clamp(d,-res,res)*.8;nor.push(x,y,z);}
  const P=[],N=[],C=[],col=new T.Color(),hue=v=>paint(p.set(v[0],v[1],v[2]),V(v[3],v[4],v[5])),half=(a,b)=>a.map((v,i)=>(v+b[i])/2),emit=(a,b,c,depth)=>{const m=a.map((v,i)=>(v+b[i]+c[i])/3),h=hue(m);if(depth>0&&(hue(a)!==h||hue(b)!==h||hue(c)!==h)){const ab=half(a,b),bc=half(b,c),ca=half(c,a);emit(a,ab,ca,depth-1);emit(ab,b,bc,depth-1);emit(ca,bc,c,depth-1);emit(ab,bc,ca,depth-1);return;}col.set(h);for(const v of [a,b,c]){P.push(v[0],v[1],v[2]);N.push(v[3],v[4],v[5]);C.push(col.r,col.g,col.b);}},quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;for(const t of flip?[[a,c,b],[a,d,c]]:[[a,b,c],[a,c,d]]){p.set(0,0,0);for(const v of t)p.add(V(pos[v*3],pos[v*3+1],pos[v*3+2]));emit(...t.map(v=>[pos[v*3],pos[v*3+1],pos[v*3+2],nor[v*3],nor[v*3+1],nor[v*3+2]]),3);}};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=g[id(i,j,k)]<0;
   if(a!==(g[id(i+1,j,k)]<0))quad(cell[id(i,j-1,k-1)],cell[id(i,j,k-1)],cell[id(i,j,k)],cell[id(i,j-1,k)],!a);
   if(a!==(g[id(i,j+1,k)]<0))quad(cell[id(i-1,j,k-1)],cell[id(i-1,j,k)],cell[id(i,j,k)],cell[id(i,j,k-1)],!a);
   if(a!==(g[id(i,j,k+1)]<0))quad(cell[id(i-1,j-1,k)],cell[id(i,j-1,k)],cell[id(i,j,k)],cell[id(i-1,j,k)],!a);}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('color',new T.Float32BufferAttribute(C,3));return G;
 }
 const around=(pts,r)=>{const b=new T.Box3().setFromPoints(pts);b.min.subScalar(r);b.max.addScalar(r);return b;};
 // Two bone reach. "hint" is the way the joint should point.
 function reach(a,b,l1,l2,hint){const d=b.clone().sub(a),L=Math.min(d.length(),(l1+l2)*.999);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x)),n=hint.clone().addScaledVector(d,-hint.dot(d)).normalize();return{mid:a.clone().addScaledVector(d,x).addScaledVector(n,h),end:a.clone().addScaledVector(d,L)};}
 return{V,clamp,mix,ss,smin,smax,limb,egg,noise,mesh,around,reach};
};
// Body proportions and three poses shared by every style.
window.Figure=(T,S,b,pose)=>{
 const {V,reach}=S,q=new T.Quaternion(),e=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),J={b,pose};
 const P={
  stand:{hip:[.018,-.012,0],pelvis:[0,.10,.05],chest:[.03,-.10,-.055],head:[.04,-.32,.03],feet:[[-.105,0,.03,-.20],[.125,0,-.035,.30]],hands:[[-.26,-.50,.09],[.30,-.150,.27]]},
  ski:{hip:[.10,-.215,-.10],pelvis:[.30,.10,-.10],chest:[.52,-.12,.13],head:[-.08,-.10,.10],feet:[[-.165,0,.02,0],[.125,0,-.03,0]],hands:[[-.37,-.27,.35],[.37,-.25,.33]],edge:-.42},
  walk:{hip:[0,-.030,.01],pelvis:[.05,.13,.03],chest:[.10,-.16,-.02],head:[.02,.20,0],feet:[[-.09,.0,.25,0],[.09,.065,-.29,0,.62]],hands:[[-.21,-.50,-.12],[.13,.035,.27]]}
 }[pose];J.P=P;
 J.hip=V(P.hip[0],b.hip+P.hip[1]*b.leg,P.hip[2]);J.qp=e(...P.pelvis);J.qc=e(...P.chest);J.qh=J.qc.clone().multiply(e(P.head[0]-P.chest[0],P.head[1],P.head[2]-P.chest[2]));
 J.waist=J.hip.clone().add(V(0,b.spine*.36,.0).applyQuaternion(J.qp));J.chest=J.waist.clone().add(V(0,b.spine*.36,.004).applyQuaternion(J.qc));J.neck=J.chest.clone().add(V(0,b.spine*.36,-.012).applyQuaternion(J.qc));J.head=J.neck.clone().add(V(0,b.neck,.018).applyQuaternion(J.qh));
 J.sides=[-1,1].map((s,i)=>{const o={s};const f=P.feet[i];o.qf=e(f[4]||0,f[3],0);o.foot=V(f[0]*b.stance,f[1],f[2]*b.leg);o.ankle=o.foot.clone().add(V(0,b.ankle,-.02).applyQuaternion(o.qf));o.hip=J.hip.clone().add(V(s*b.hipW,-.01,0).applyQuaternion(J.qp));
  const toes=V(0,0,1).applyQuaternion(o.qf);const leg=reach(o.hip,o.ankle,b.thigh,b.shin,toes.clone().add(V(s*.10,0,0)));o.knee=leg.mid;o.ankle=leg.end;o.toes=toes;
  o.shoulder=J.neck.clone().add(V(s*b.shoulderW,-b.drop,-.004).applyQuaternion(J.qc));const h=P.hands[i],hand=o.shoulder.clone().add(V((h[0]-s*.20)*b.arm+s*b.handOut,h[1]*b.arm,h[2]*b.arm).applyQuaternion(e(P.chest[0]*.4,P.chest[1],0)));const arm=reach(o.shoulder,hand,b.upper,b.fore,V(s*.55,-.35,-.75).applyQuaternion(J.qc));o.elbow=arm.mid;o.wrist=arm.end;o.fd=o.wrist.clone().sub(o.elbow).normalize();o.hand=o.wrist.clone().addScaledVector(o.fd,b.handR*1.05);return o;});
 return J;
};
