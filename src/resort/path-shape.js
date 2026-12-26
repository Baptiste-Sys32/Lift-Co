/* Natural walking lines. Turns the few points a player clicks into one flowing curve:
   it leaves doors and stations straight on, sweeps through every clicked point and
   leans towards the easier side of a slope. Deterministic, so a reload keeps the line. */
window.LiftCoPathShape=(()=>{
 'use strict';
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const unit=v=>{const n=Math.hypot(v.x,v.z)||1;return{x:v.x/n,z:v.z/n};};
 function hash(text){let n=2166136261;for(const c of String(text))n=Math.imul(n^c.charCodeAt(0),16777619);n^=n>>>15;return((Math.imul(n,0x2c1b3c6d)^(n>>>12))>>>0)/4294967296;}
 function clean(points){return points.filter((p,i)=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&(!i||distance(p,points[i-1])>.05)).map(p=>({x:p.x,z:p.z}));}
 // Tangent at each control point. A nearby neighbour counts for more than a distant one,
 // except in a hairpin, where both sides share the turn evenly.
 function tangents(points,startDir,endDir){
  const last=points.length-1,chord=i=>unit({x:points[i+1].x-points[i].x,z:points[i+1].z-points[i].z}),out=[];
  for(let i=1;i<last;i++){const a=chord(i-1),b=chord(i),even=clamp(.6-(a.x*b.x+a.z*b.z),0,1),da=distance(points[i-1],points[i]),db=distance(points[i],points[i+1]),mean=(da+db)/2,la=da+(mean-da)*even,lb=db+(mean-db)*even,x=a.x*lb+b.x*la,z=a.z*lb+b.z*la;out[i]=Math.hypot(x,z)<.02*(la+lb)?{x:-b.z,z:b.x}:unit({x,z});}
  // A free end mirrors its neighbour's tangent, which makes the leg a circular arc.
  const mirror=(c,t)=>{const k=2*(c.x*t.x+c.z*t.z),v={x:k*c.x-t.x,z:k*c.z-t.z};return c.x*v.x+c.z*v.z<.25?c:unit(v);};
  out[0]=startDir?unit(startDir):last>1?mirror(chord(0),out[1]):chord(0);
  out[last]=endDir?unit(endDir):last>1?mirror(chord(last-1),out[last-1]):chord(last-1);
  return out;
 }
 function leg(a,b,ta,tb,{tension,bow,phase,wander},step){
  const length=distance(a,b),handle=length*tension,n=Math.max(4,Math.ceil(length*1.1/step)),nx=(b.z-a.z)/length,nz=-(b.x-a.x)/length,waves=Math.max(1,Math.round(length/36)),out=[];
  for(let i=0;i<=n;i++){
   const t=i/n,u=1-t,b0=u*u*u,b1=3*u*u*t,b2=3*u*t*t,b3=t*t*t,ease=Math.sin(Math.PI*t)**2,side=ease*(bow+wander*Math.sin(Math.PI*2*waves*t+phase));
   out.push({x:b0*a.x+b1*(a.x+ta.x*handle)+b2*(b.x-tb.x*handle)+b3*b.x+nx*side,z:b0*a.z+b1*(a.z+ta.z*handle)+b2*(b.z-tb.z*handle)+b3*b.z+nz*side});
  }
  return out;
 }
 // Prefer gentle grades, then short lines. Height is optional for pure plan previews.
 function cost(points,height){
  let total=0;const stride=Math.max(1,Math.floor(points.length/28));
  for(let i=stride;i<points.length;i+=stride){const a=points[i-stride],b=points[i],d=distance(a,b);total+=d;if(height&&d>.01){const grade=Math.abs(height(b.x,b.z)-height(a.x,a.z))/d;total+=d*7*grade*grade;}}
  return total;
 }
 function curve(input,{startDir=null,endDir=null,height=null,valid=()=>true,seed='',step=.65}={}){
  const points=clean(input);if(points.length<2)return null;
  // A door facing away from the destination needs room to walk round, not a hairpin.
  function swing(at,toward,dir,side){const d=dir&&unit(dir),length=distance(at,toward);if(!d||length<14)return null;const c=unit({x:toward.x-at.x,z:toward.z-at.z});if(c.x*d.x+c.z*d.z>.1)return null;const cross=d.x*c.z-d.z*c.x,s=Math.abs(cross)<.05?side:Math.sign(cross),reach=Math.min(6,length*.2);return{x:at.x+d.x*reach-d.z*s*reach*.8,z:at.z+d.z*reach+d.x*s*reach*.8};}
  const flip=hash(seed)<.5?-1:1,first=swing(points[0],points[1],startDir,flip),final=swing(points.at(-1),points.at(-2),endDir&&{x:-endDir.x,z:-endDir.z},flip);
  if(first)points.splice(1,0,first);if(final)points.splice(points.length-1,0,final);
  const t=tangents(points,startDir,endDir),out=[points[0]],clear=line=>line.every((p,i)=>!i||valid(line[i-1],p));
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],length=distance(a,b),r=hash(seed+':'+i),sign=r<.5?-1:1,phase=r*Math.PI*2;
   const wander=length<16?0:Math.min(1.5,length*.022),natural=length<9?0:Math.min(5,length*.05),limit=Math.min(16,length*.17);
   const shapes=[...new Set([sign*natural,-sign*natural,...(height&&length>=24?[-limit,-limit*.55,limit*.55,limit]:[])])].map(bow=>{
    const line=leg(a,b,t[i-1],t[i],{tension:.36,bow,phase,wander},step);
    return{line,cost:cost(line,height)*(1+(bow*sign<0?.004:0))};
   }).sort((a,b)=>a.cost-b.cost).map(s=>s.line);
   // Tight spots progressively give up the sweep before giving up the connection.
   for(const [tension,scale]of [[.36,0],[.24,0],[.12,0]])shapes.push(leg(a,b,t[i-1],t[i],{tension,bow:0,phase,wander:wander*scale},step));
   const chosen=shapes.find(clear);if(!chosen)return null;
   out.push(...chosen.slice(1));
  }
  return clean(out);
 }
 return{curve,hash,clamp};
})();
