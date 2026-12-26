/* Protects a resort save. Nothing here deletes or rewrites a save the game cannot read. */
window.LiftCoSaveGuard=(()=>{
 'use strict';
 const versions=[1,2,3],lists=['lifts','pistes','paths','junctions','terrainLayers','buildings','roads','stops','shuttles'],object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
 function inspect(raw){
  if(raw===null||raw===undefined)return{status:'empty',save:null};
  let save;try{save=JSON.parse(raw);}catch{return{status:'damaged',save:null};}
  if(object(save)&&Number.isFinite(save.version)&&save.version>Math.max(...versions))return{status:'newer',save:null};
  if(!object(save)||!versions.includes(save.version)||lists.some(k=>save[k]!==undefined&&save[k]!==null&&(!Array.isArray(save[k])||save[k].some(v=>!object(v)))))return{status:'damaged',save:null};
  // A bad viewpoint is not worth losing a resort over.
  const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);if(save.camera&&!(point(save.camera.position)&&point(save.camera.target)))delete save.camera;
  return{status:'ok',save};
 }
 const built=save=>!!save&&lists.some(k=>save[k]?.length);
 // Saves written by V4 or later already passed every earlier migration.
 function predatesV4(raw){try{return !(JSON.parse(raw)?.releaseVersion>=4);}catch{return false;}}
 function create({storage,saveKey}){
  const latest='lift-co-last-good:'+saveKey,previous='lift-co-previous-good:'+saveKey,prefix='lift-co-set-aside:'+saveKey+':',older=['lift-co-pre-v4-20261021:','lift-co-before-village-workbench-20261021:','lift-co-before-village-20261020:'].map(p=>p+saveKey);
  // Two rolling copies, refreshed once per session from a save that loaded properly.
  function keepGood(raw,save){
   try{const old=storage.getItem(latest);if(old===raw||!built(save))return true;if(old!==null)storage.setItem(previous,old);storage.setItem(latest,raw);return true;}
   catch{try{storage.removeItem(previous);storage.setItem(latest,raw);return true;}catch{return false;}}
  }
  function setAside(raw){
   for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key?.startsWith(prefix)&&storage.getItem(key)===raw)return key;}
   const key=prefix+new Date().toISOString();try{storage.setItem(key,raw);return key;}catch{return null;}
  }
  function lastGood(){for(const key of [latest,previous,...older]){let raw=null;try{raw=storage.getItem(key);}catch{}const r=inspect(raw);if(r.status==='ok'&&built(r.save))return{raw,save:r.save,older:older.includes(key)};}return null;}
  return{keepGood,setAside,lastGood};
 }
 // Accepts the game's own download, or a bare save.
 function readBackup(text){
  let value;try{value=JSON.parse(text);}catch{throw Error('This file is not a Lift Co. backup.');}
  const raw=JSON.stringify(object(value)&&value.format==='lift-co-backup'?value.current:value),r=inspect(raw);
  if(r.status==='newer')throw Error('This backup was made by a newer version of the game.');
  if(r.status!=='ok'||!Array.isArray(r.save.lifts))throw Error('This file is not a Lift Co. resort backup.');
  return{raw,save:r.save};
 }
 const count=(n,one,many=one+'s')=>n+' '+(n===1?one:many);
 const summary=save=>[count(save.lifts?.length||0,'lift'),count(save.pistes?.length||0,'piste'),count(save.buildings?.length||0,'building')].join(', ');
 function download(raw,name){const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 // A choice the player has to make, because every option decides what happens to their resort.
 function ask({title,text,actions}){
  const dialog=document.createElement('dialog');dialog.id='saveDialog';dialog.setAttribute('aria-labelledby','saveDialogTitle');const h=document.createElement('h2'),p=document.createElement('p'),status=document.createElement('p'),row=document.createElement('div');
  h.id='saveDialogTitle';h.textContent=title;p.textContent=text;status.className='save-dialog-status';status.setAttribute('role','status');row.className='save-dialog-actions';
  for(const {label,run,primary}of actions){const b=document.createElement('button');b.type='button';b.textContent=label;if(primary)b.className='primary';b.onclick=()=>{const message=run(()=>{dialog.close();dialog.remove();});if(message)status.textContent=message;};row.append(b);}
  dialog.append(h,p,status,row);dialog.addEventListener('cancel',e=>e.preventDefault());dialog.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')e.preventDefault();});document.body.append(dialog);dialog.showModal();return dialog;
 }
 return{inspect,built,predatesV4,create,readBackup,summary,download,ask};
})();
