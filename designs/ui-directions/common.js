const I={
gondola:'<path d="M1 5.2 23 2.4v1.7L1 6.9z"/><path d="M11 4.6h2v4h-2z"/><path fill-rule="evenodd" d="M6.5 8.4h11c1.3 0 2 .7 2.2 2l.7 6.6c.2 2.6-1.2 4.2-3.8 4.2H7.400c-2.600 0-4-1.600-3.800-4.200l.7-6.600c.2-1.300.9-2 2.200-2zM6.600 10.400 6 15.400h5.200v-5zm6.200 0v5H18l-.6-5z"/>',
chair:'<path d="M1 4.400 23 1.600v1.700L1 6.100z"/><path d="M11.200 3.500h1.800v8h-1.800z"/><path d="M4 10.500h16v1.700H4z"/><path d="M4 10.500h1.700v8H4zm14.300 0H20v8h-1.700z"/><circle cx="9" cy="14.300" r="1.700"/><circle cx="15" cy="14.300" r="1.700"/><path d="M4 16.800h16v2.400H4z"/><path d="M7.600 19h2.200v3.400H7.600zm6.600 0h2.200v3.400h-2.200z"/>',
skier:'<circle cx="15.600" cy="4.300" r="2.200"/><path d="M13.800 7.200 7.600 9.600c-.8.300-1.100 1.200-.7 1.900l2.700 4.400-3.300 1.900 1 1.500 5-2.700c.7-.4.9-1.200.5-1.900l-1.900-3.200 2.700-1.100 2 2.300 3.800-.8-.4-1.700-2.700.5-1.700-3.100c-.2-.4-.6-.5-.8-.4z"/><path d="m2.200 17.500.6-1.500 18.900 6.300-.6 1.500z"/>',
chalet:'<path d="M12 2.500 1 11l1.200 1.600L4 11.300V21h6v-6h4v6h6v-9.700l1.800 1.300L23 11z"/>',
walker:'<circle cx="13" cy="3.600" r="2.100"/><path d="M11 6.700 7.200 9l-.9 4.300 1.700.4.700-3.300 1.500-.8-1.300 6L5.600 21l1.700 1.200 3.900-5.200.8-2.900 2.300 2.700 1 5.400 2-.4-1.100-6.100-2.600-3.300.8-3 1.200 1.800 3.400 1.300.6-1.600-2.700-1-2-3.200c-.8-1.200-2.500-1.100-3.900 0z"/>',
shovel:'<path d="m16.700 1.600 5.700 5.700-1.300 1.300-2-2-6.800 6.800 2.300 2.300-3 3c-2.300 2.300-5.500 3.200-8.700 3.200 0-3.200.9-6.400 3.200-8.700l3-3 2.100 2.100 6.800-6.800-2.600-2.600z"/>',
road:'<path fill-rule="evenodd" d="M7.300 3h9.400L22 21H2zM11.200 5v3h1.600V5zm-.2 5.300V14h2v-3.700zm-.2 6V21h2.400v-4.700z"/>',
lodge:'<path d="M3 21V8l9-5.500L21 8v13h-6v-4H9v4zM6.500 9.500v2.300h3V9.500zm8 0v2.300h3V9.500zm-4 0v2.300h3V9.500z" fill-rule="evenodd"/>',
sun:'<circle cx="12" cy="12" r="5"/><path d="M11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM3.500 4.900l1.400-1.400 2.800 2.800-1.400 1.400zm12.800 12.800 1.400-1.400 2.800 2.800-1.400 1.400zM3.500 19.100l2.800-2.800 1.400 1.400-2.800 2.800zM16.300 6.300l2.800-2.800 1.400 1.400-2.800 2.800z"/>',
gear:'<path fill-rule="evenodd" d="M10 1h4l.6 3 1.900.8L19 3l2.800 2.800-1.700 2.600.8 1.900 3 .6v4l-3 .6-.8 1.900 1.700 2.600L19 22.700 16.500 21l-1.900.8-.6 2.200h-4l-.6-2.200-1.900-.8L5 22.700 2.200 20l1.700-2.600-.8-1.900-3-.6v-4l3-.6.8-1.900L2.200 5.800 5 3l2.500 1.800L9.400 4zM12 8.500a3.700 3.700 0 1 0 0 7.500 3.700 3.700 0 0 0 0-7.500z"/>',
eye:'<path fill-rule="evenodd" d="M12 5c5 0 8.700 3.500 10.500 7-1.800 3.500-5.500 7-10.500 7S3.300 15.500 1.500 12C3.300 8.500 7 5 12 5zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>',
pen:'<path d="m3 21 1.200-5.300L15.700 4.200l4.100 4.100L8.300 19.800zM17 2.900l1.200-1.200c.6-.6 1.500-.6 2.100 0l2 2c.6.6.6 1.500 0 2.100L21.100 7z"/>',
bin:'<path d="M9 2h6l1 2h5v2H3V4h5zM5 8h14l-1 14H6z"/>',undo:'<path d="M9 3v5h5c4.500 0 7.500 2.800 7.500 6.700S18.500 21 14 21H7v-2.600h7c3 0 4.800-1.500 4.800-3.700S17 10.700 14 10.700H9v5L2 9.400z"/>',
play:'<path d="M6 3.500v17L20.500 12z"/>',pause:'<path d="M5.500 4h4.500v16H5.500zM14 4h4.500v16H14z"/>',fast:'<path d="M2 4.500v15L12 12zM12.500 4.500v15L22.500 12z"/>',tower:'<path d="M3 4h18v2.500H3zM10.500 6h3l1.800 16H8.700z"/><path d="M4 7.500h3V10H4zm13 0h3V10h-3z"/>',map:'<path d="m2 5 6-2.500 8 3L22 3v16l-6 2.500-8-3L2 21z"/>'};
const ic=(n,s=20,f='currentColor')=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${f}" aria-hidden="true">${I[n]}</svg>`;
document.body.innerHTML=document.body.innerHTML.replace(/\{(\w+)(?::(\d+))?\}/g,(m,n,s)=>I[n]?ic(n,s):m);
// line profile shared by the edit screens
const T=[.07,.25,.45,.65,.85,.93],G=t=>228+58*t+9*Math.sin(t*5.2)-6*Math.sin(t*11);
window.profile=(W,H,o)=>{const pad=o.pad??46,X=t=>pad+t*(W-pad*2),Y=h=>H-(o.b??26)-(h-222)*((H-(o.b??26)-14)/96);let g='',n=80;for(let i=0;i<=n;i++)g+=(i?'L':'M')+X(i/n).toFixed(1)+' '+Y(G(i/n)).toFixed(1);
 const pts=[[0,G(0)+6],...T.map(t=>[t,G(t)+19]),[1,G(1)+6]];let r='';pts.forEach(([t,h],i)=>{if(!i){r=`M${X(t)} ${Y(h)}`;return}const a=pts[i-1];r+=`Q${(X(a[0])+X(t))/2} ${(Y(a[1])+Y(h))/2+5} ${X(t)} ${Y(h)}`});
 let s=`<path d="${g}L${X(1)} ${H}L${X(0)} ${H}Z" fill="${o.ground}"/><path d="${g}" fill="none" stroke="${o.edge}" stroke-width="${o.ew??2}"/>`;
 for(const h of [240,260,280,300])s+=`<text x="${X(0)-10}" y="${Y(h)+4}" text-anchor="end" fill="${o.ink}" font-size="12">${h}</text><path d="M${X(0)} ${Y(h)}H${X(1)}" stroke="${o.ink}" stroke-opacity=".16"/>`;
 pts.slice(1,-1).forEach(([t,h],i)=>{s+=`<path d="M${X(t)} ${Y(G(t))}V${Y(h)}" stroke="${o.tower}" stroke-width="${o.tw??3}"/>`});
 s+=`<path d="${r}" fill="none" stroke="${o.rope}" stroke-width="${o.rw??2.5}"/>`;
 pts.forEach(([t,h],i)=>{const st=i==0||i==7,sel=i==o.sel;s+=st?`<rect x="${X(t)-9}" y="${Y(h)-7}" width="18" height="14" rx="3" fill="${o.station}"/>`:`<circle cx="${X(t)}" cy="${Y(h)}" r="${sel?10:7}" fill="${sel?o.hot:o.dot}" stroke="${o.dotline??'#fff'}" stroke-width="2.500"/>`+(sel?`<text x="${X(t)}" y="${Y(h)-17}" text-anchor="middle" font-size="15" font-weight="700" fill="${o.ink}">19 m</text>`:'');});
 return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block">${s}</svg>`};
for(const e of document.querySelectorAll('[data-profile]'))e.innerHTML=profile(+e.dataset.w,+e.dataset.h,JSON.parse(e.dataset.profile));
