/* The lift operator's desk: arranges every control along the bottom of the
   screen and drives the lamps, the speed dial and the live line diagram.
   Existing control ids and their handlers stay with the modules that own them. */
window.LiftCoInterface=(()=>{
 'use strict';
 // While the desk is assembled, moved controls are briefly outside the page.
 const known=new Map(),$=id=>document.getElementById(id)||known.get(id)||null,icon=(name,size=18)=>window.LiftCoIcons.svg(name,size),SVG='http://www.w3.org/2000/svg';
 const make=(tag,className='',...children)=>{const node=document.createElement(tag);if(className)node.className=className;node.append(...children.filter(Boolean));return node;};
 const parse=markup=>{const t=document.createElement('template');t.innerHTML=markup.trim();return t.content.firstElementChild;};
 const setText=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
 const specOf=lift=>window.LiftCoLiftTypes.find(t=>t.id===(lift.def.type||'gondola'))||{};
 function kind(lift){const s=specOf(lift),n=s.capacity||lift.LIFT?.capacity||4;return s.isChair?n+'-seat chair':s.funitel?n+'-person funitel':s.group==='tramway'?n+'-person tramway':n+'-person gondola';}
 // Green: running. Yellow: running with boarding closed. Red: stopped.
 const states={g:'Running',y:'Boarding closed',r:'Stopped'};
 const stateOf=lift=>lift.operations?.running===false?'r':lift.operations?.open===false?'y':'g';
 function syncLiftButton(node,lift){
  if(!node)return;const state=stateOf(lift);setText(node.querySelector('b'),lift.def.name);
  if(node.dataset.state!==state){node.dataset.state=state;node.querySelector('.lamp').className='lamp '+state;node.title=states[state];setText(node.querySelector('.visually-hidden'),', '+states[state].toLowerCase());}
 }
 function liftButton(lift){const node=make('button','lift-key');node.type='button';node.innerHTML='<i class="lamp"></i><span class="key-face"><b></b><span class="visually-hidden"></span><small></small></span>';setText(node.querySelector('small'),kind(lift));syncLiftButton(node,lift);return node;}
 function routeButton(f,type){
  const node=make('button','route-key'),sign=['green','blue','red','black'].includes(f.sign)?f.sign:'blue',closed=f.open===false;node.type='button';
  node.innerHTML=(type==='piste'?'<i class="run-dot '+sign+'"></i>':'<i class="route-pic">'+icon(type==='road'?'road':'walker',18)+'</i>')+'<span class="key-face"><b></b><small></small></span>';
  setText(node.querySelector('b'),f.name);setText(node.querySelector('small'),closed?'Closed':type==='piste'?sign[0].toUpperCase()+sign.slice(1):'Open');node.classList.toggle('closed',closed);
  node.title='Edit '+f.name;return node;
 }
 // Buttons whose wording never changes get a picture beside it.
 function face(id,picture,label,...classes){const b=$(id);if(!b)return null;b.innerHTML=icon(picture)+'<span></span>';b.lastElementChild.textContent=label;b.classList.add(...classes);return b;}

 function create(ctx={}){
  for(const node of document.querySelectorAll('[id]'))known.set(node.id,node);
  const panel=$('resortPanel'),tools=panel.querySelector('.resort-tools'),desk=document.querySelector('#hud .desk-panel'),names=['lines','village','terrain','resort'];
  const pane=(name,...bays)=>{const node=make('div','workspace',...bays);node.id='workspace-'+name;node.hidden=name!=='lines';return node;};

  // ---------- tabs and the small keys beside them
  const nav=make('nav','workspace-tabs');nav.setAttribute('aria-label','Resort workspace');
  for(const [name,label,picture]of [['lines','Lifts','gondola'],['terrain','Pistes','skier'],['village','Village','chalet'],['resort','Resort','map']]){
   const b=make('button');b.type='button';b.dataset.view=name;b.innerHTML=icon(picture,24)+'<span>'+label+'</span>';b.classList.toggle('on',name==='lines');b.setAttribute('aria-pressed',String(name==='lines'));b.setAttribute('aria-controls','workspace-'+name);nav.append(b);
  }
  const top=document.querySelector('#hud .desk-top'),deskTools=top.querySelector('.desk-tools');top.prepend(nav);
  const history=$('sessionUndo').parentElement;history.className='history-actions';face('sessionUndo','undo','Undo');face('sessionRedo','redo','Redo');
  const helpButton=make('button');helpButton.id='controlsButton';helpButton.type='button';helpButton.setAttribute('aria-haspopup','dialog');helpButton.setAttribute('aria-controls','controlsDialog');
  $('btnHome').after(helpButton);deskTools.prepend(history);face('controlsButton','move','Controls');face('btnCam','camera','Free camera');face('btnHome','map','Overview');

  // ---------- lifts: selector, live line, controls
  const recovery=panel.querySelector('.draft-recovery'),draftImport=panel.querySelector('.draft-import');let drawer=null,draftKey=null;
  if(recovery&&draftImport){
   recovery.querySelector(':scope > p:not([id])')?.remove();
   drawer=make('div','desk-drawer',recovery,draftImport);drawer.id='draftDrawer';drawer.hidden=true;
   draftKey=make('button','draft-key');draftKey.type='button';draftKey.id='deskDrafts';draftKey.innerHTML='<i class="lamp"></i><span>Drafts</span>';draftKey.setAttribute('aria-controls','draftDrawer');draftKey.setAttribute('aria-expanded','false');
   const openDrawer=open=>{drawer.hidden=!open;draftKey.setAttribute('aria-expanded',String(open));};
   draftKey.onclick=()=>openDrawer(drawer.hidden);
   drawer.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();openDrawer(false);draftKey.focus();}});
   document.addEventListener('pointerdown',e=>{if(!drawer.hidden&&!drawer.contains(e.target)&&!draftKey.contains(e.target))openDrawer(false);},true);
   const sync=()=>{const waiting=!recovery.hidden;draftKey.querySelector('.lamp').className='lamp '+(waiting?'y':'');draftKey.title=waiting?'Unfinished lifts are waiting':'No unfinished lifts';if($('draftRecoveryNotice').textContent)openDrawer(true);};
   sync();new MutationObserver(sync).observe(recovery,{attributes:true,attributeFilter:['hidden'],childList:true,characterData:true,subtree:true});
  }
  $('btnBuild').textContent='Build a new lift';
  const selectBay=make('section','bay bay-select',$('liftStats'),$('undoDeleteLift'),$('liftRemovalMessage'),make('div','bay-foot',$('btnBuild'),draftKey));selectBay.setAttribute('aria-label','Lifts');

  const liftType=make('span','lift-type-name');liftType.id='deskLiftType';
  const glass=parse('<div class="glass" id="deskGlass"><svg id="deskLine" role="img" aria-label="Live diagram of the selected lift"></svg></div>');glass.append($('deleteLiftPanel'));
  const meterRow=parse('<dl class="meters"><div><dd id="deskWaiting">0</dd><dt>in the queue</dt></div><div><dd id="deskRiding">0</dd><dt>riding</dt></div><div><dd id="deskCapacity">0</dd><dt>people an hour</dt></div></dl>');
  const lineBay=make('section','bay bay-line',make('header','bay-head',$('viewTitle'),liftType,panel.querySelector('.camera-actions')),glass,meterRow,$('emptyResort'));lineBay.setAttribute('aria-label','Selected lift');
  face('btnRide','eye','Inspect');face('btnEdit','pen','Edit line');face('btnStation','station','Stations');face('btnDeleteLift','bin','Delete','danger');face('confirmDeleteLift','bin','Delete lift','danger');

  const operations=$('operations'),speed=$('opSpeed'),count=$('opCount').closest('label'),spacing=$('opSpacing').closest('label');
  const runKey=parse('<button type="button" class="push run" id="deskRun" aria-label="Run lift">'+icon('play',32)+'</button>'),stopKey=parse('<button type="button" class="push stop" id="deskStop" aria-label="Stop lift"></button>');
  const dial=parse('<div class="dial" id="deskDial"><svg viewBox="-56 -56 112 112" aria-hidden="true"><g class="ticks"></g><g class="needle"><rect x="-4" y="-46" width="8" height="34" rx="4"/></g></svg></div>');
  for(let i=0;i<=10;i++){const t=document.createElementNS(SVG,'path');t.setAttribute('d','M0 -52V-46');t.setAttribute('transform','rotate('+(-135+27*i)+')');dial.querySelector('.ticks').append(t);}
  speed.setAttribute('aria-label','Cable speed in metres per second');dial.append(speed);
  const plate=text=>make('span','plate',text),cell=(...n)=>make('div','push-cell',...n);
  const boarding=$('opOpen');boarding.classList.add('boarding-key');
  const stats=$('opStats');stats.className='visually-hidden';const hiddenRun=$('opRun');hiddenRun.hidden=true;
  count.firstChild.textContent='Cabins or chairs';spacing.firstChild.textContent='Spacing, m';
  operations.className='bay bay-controls';operations.setAttribute('aria-label','Lift controls');
  operations.replaceChildren(make('div','push-row',cell(runKey,plate('Run')),cell(stopKey,plate('Stop')),cell(dial,$('opSpeedValue'),plate('Speed'))),make('div','fleet-row',make('div','boarding',make('i','lamp'),boarding),count,spacing),hiddenRun,stats);
  const boardingLamp=operations.querySelector('.boarding .lamp');
  const selected=()=>ctx.lifts?.[ctx.selected?.()];
  // One recorded action switches the lift, so both buttons share it.
  runKey.onclick=()=>{if(selected()?.operations?.running===false)hiddenRun.click();};stopKey.onclick=()=>{if(selected()&&selected().operations?.running!==false)hiddenRun.click();};
  let turning=null;
  function turn(e){const r=dial.getBoundingClientRect(),angle=Math.atan2(e.clientX-r.left-r.width/2,r.top+r.height/2-e.clientY)*180/Math.PI,t=(Math.max(-135,Math.min(135,angle))+135)/270,min=+speed.min,max=+speed.max;speed.value=min+t*(max-min);speed.dispatchEvent(new Event('input',{bubbles:true}));syncDial();}
  dial.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();speed.focus({preventScroll:true});turning=e.pointerId;try{dial.setPointerCapture(e.pointerId);}catch{}turn(e);});
  dial.addEventListener('pointermove',e=>{if(turning===e.pointerId)turn(e);});
  const release=e=>{if(turning!==e.pointerId)return;turning=null;speed.dispatchEvent(new Event('change',{bubbles:true}));speed.blur();};
  dial.addEventListener('pointerup',release);dial.addEventListener('pointercancel',release);
  const needle=dial.querySelector('.needle');
  function syncDial(){const min=+speed.min,max=+speed.max,t=max>min?(+speed.value-min)/(max-min):0,rotation='rotate('+(-135+270*Math.max(0,Math.min(1,t))).toFixed(1)+')';if(needle.getAttribute('transform')!==rotation)needle.setAttribute('transform',rotation);}
  speed.addEventListener('input',syncDial);
  const lines=pane('lines',selectBay,lineBay,operations,drawer);

  // ---------- pistes, paths and snow
  const menu=tools.querySelector('.tool-menu');menu.className='tool-menu';
  menu.append($('newPiste'),$('newPath'),$('editTerrain'),$('newTransfer'));
  for(const [id,picture,label]of [['newPiste','skier','New piste'],['newPath','walker','New footpath'],['editTerrain','shovel','Sculpt snow'],['newTransfer','link','Connect lifts']]){const b=$(id);b.className='tool-key';b.innerHTML=icon(picture,34)+'<span>'+label+'</span>';}
  const routes=make('section','bay bay-routes',$('featureList'));routes.setAttribute('aria-label','Pistes, paths and roads');
  const work=make('div','bay-work',$('pisteWorkbench'),$('earthEditor'));
  arrangePiste();arrangeEarth();
  const terrain=pane('terrain',routes,make('section','bay bay-tools',menu,$('transferEditor')),work);

  function arrangePiste(){
   const root=$('pisteWorkbench'),q=s=>root.querySelector(s),difficulty=q('.piste-difficulties').closest('.piste-section');
   const name=make('div','inline-field',q('label[for=pisteName]'),$('pisteName')),actions=make('div','row',$('pisteRegenerate'),$('pisteOpen'),$('pisteDelete'));
   const ends=make('div','bay',$('pisteProposalPicker'),q('.piste-ends'),make('div','field',q('label[for=pisteEndpoint]'),make('div','row',$('pisteEndpoint'),$('pisteSwap'))));
   const nature=q('.piste-nature'),density=make('div','row',$('pisteNatureDensity'),$('pisteShuffleNature')),shuffleRow=nature.querySelector(':scope > .row');nature.querySelector('label').after(density);shuffleRow?.remove();
   const grade=make('div','bay',difficulty,q('.piste-preview'),name,actions),extras=make('div','bay',q('.piste-passages'),nature,q('.piste-test'));
   root.replaceChildren(ends,grade,extras);face('pisteDelete','bin','Delete piste','danger','icon-key').title='Delete piste';$('pisteSwap').textContent='Swap';$('pisteSwap').title='Swap departure and arrival';
  }
  function arrangeEarth(){
   const root=$('earthEditor'),select=$('earthTool'),label=root.querySelector('label[for=earthTool]'),after=(id,cls)=>{const n=$(id).nextElementSibling;return n?.classList.contains(cls)?n:null;};
   const modes=make('div','mode-keys');modes.setAttribute('role','group');modes.setAttribute('aria-label','Tool');
   for(const [value,text]of [['raise','Raise'],['lower','Lower'],['smooth','Smooth'],['flatten','Flatten'],['route','Route points'],['junction','Junction']]){const b=make('button');b.type='button';b.dataset.earthMode=value;b.textContent=text;modes.append(b);}
   modes.onclick=e=>{const b=e.target.closest('[data-earth-mode]');if(!b)return;select.value=b.dataset.earthMode;select.dispatchEvent(new Event('change',{bubbles:true}));syncModes();};
   label.className=select.className='visually-hidden';select.tabIndex=-1;label.setAttribute('aria-hidden','true');select.setAttribute('aria-hidden','true');
   const liftRow=after('pendingLift','row');
   const first=make('div','bay',modes,label,select),route=$('routeSettings'),pair=(id,node=$(id))=>make('div','field',route.querySelector('label[for='+id+']'),node);
   const basics=make('div','route-column',pair('featureName'),pair('featureWidth'),pair('featureSign'),$('featureSurface')),details=make('div','route-column',$('featureOpen').parentElement,$('featureReverse'),$('featureTestLabel'),$('featureReport'),$('routeHint'),$('pointSettings'));
   route.replaceChildren(basics,details);const middle=make('div','bay',$('brushSettings'),route);
   const last=make('div','bay',root.querySelector('label[for=pendingFeature]'),$('pendingFeature'),$('switchPendingFeature'),root.querySelector('label[for=pendingLift]'),$('pendingLift'),liftRow);
   // The construction bay repeats these: conflicts, undo, cancel and apply.
   const legacy=make('div','visually-hidden',$('earthHeading'),$('earthConflicts'),$('earthUndo').parentElement,$('earthCancel').parentElement);legacy.setAttribute('aria-hidden','true');legacy.inert=true;
   root.replaceChildren(first,middle,last,legacy);face('featureDelete','bin','Delete','danger');face('pointDelete','bin','Delete point','danger');
  }
  function syncModes(){const value=$('earthTool').value;for(const b of $('earthEditor').querySelectorAll('[data-earth-mode]')){const on=b.dataset.earthMode===value;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));}}

  // ---------- village
  const village=pane('village',$('villagePanel'));arrangeVillage();
  function arrangeVillage(){
   const catalog=$('villageCatalog'),connections=catalog.querySelector('.connection-tools'),inventory=catalog.querySelector('.village-inventory');connections.append($('newShuttle'));
   for(const [id,picture,label]of [['newRoad','road','Road'],['villagePath','walker','Walking path'],['newStop','stop','Bus stop'],['newShuttle','bus','Shuttle, 24 seats']]){const b=$(id);b.className='tool-key';b.innerHTML=icon(picture,30)+'<span>'+label+'</span>';}
   inventory.replaceWith(make('div','bay village-inventory',$('villageCount'),$('villageList'),$('shuttleStats')));
   catalog.querySelector('.village-catalog').classList.add('bay');connections.classList.add('bay');$('villageGuide').classList.add('bay');$('shuttlePicker').classList.add('bay');
   const editor=$('villageEditor');editor.replaceChildren(make('div','bay village-art',$('selectionArt'),$('villageBack')),make('div','bay',$('villageKind'),$('villageHeading'),$('villageDescription'),$('villageName').closest('label'),$('deleteVillage')),make('div','bay village-fields',$('buildingFields'),$('stopFields'),$('shuttleFields'),$('routeFields')));
  }

  // ---------- resort
  const entrance=$('entranceSelect'),original=make('button');original.type='button';original.id='originalResort';original.textContent='Original resort';original.onclick=()=>window.location.assign('./index.html');
  const resort=pane('resort',make('section','bay',tools.querySelector('label[for=entranceSelect]'),entrance,$('slotSection')),make('section','bay',$('lightSection')),make('section','bay save-keys',$('exportResort'),$('importResort'),$('resortBackupFile'),original));
  tools.remove();panel.replaceChildren(lines,terrain,village,resort);

  // ---------- line construction
  const inspectPanes={},paneKeys=make('div','pane-keys');paneKeys.setAttribute('role','group');paneKeys.setAttribute('aria-label','Line settings');
  arrangeBuild();
  function showPane(name){for(const [key,node]of Object.entries(inspectPanes)){node.hidden=key!==name;const b=paneKeys.querySelector('[data-pane="'+key+'"]');b.classList.toggle('on',key===name);b.setAttribute('aria-pressed',String(key===name));}}
  function arrangeBuild(){
   const root=$('buildPanel'),q=s=>root.querySelector(s),stations=$('stationStyle').closest('.panel-section'),group=$('towerGroupDistance').closest('.panel-section'),draftRow=q('.draft-actions'),conflicts=$('buildConflictList');
   root.querySelectorAll('p:not([id])').forEach(p=>p.remove());
   const setup=make('section','bay',q('.build-steps'),make('div','field',q('label[for=liftType]'),$('liftType'),$('typeHelp')),make('div','field',q('label[for=lineName]'),$('lineName')));
   const legend=$('profileLegend');const profileGlass=make('div','glass');profileGlass.append($('mountainProfile'));$('buildProfile').replaceChildren(profileGlass);
   const profile=make('section','bay bay-profile',make('header','bay-head',$('towerTitle'),$('buildLength'),legend),$('buildProfile'),$('builderSupports'));
   const none=make('p','small pane-empty','Select a tower on the profile or on the mountain.');
   inspectPanes.tower=make('div','pane',none,$('towerInspector'));inspectPanes.stations=make('div','pane',stations);inspectPanes.cable=make('div','pane',$('sagLabel'),$('ropeSag'),group);
   for(const [key,label]of [['tower','Tower'],['stations','Stations'],['cable','Cable']]){const b=make('button');b.type='button';b.dataset.pane=key;b.textContent=label;paneKeys.append(b);}
   paneKeys.onclick=e=>{const b=e.target.closest('[data-pane]');if(b)showPane(b.dataset.pane);};
   const inspect=make('section','bay bay-inspect',paneKeys,...Object.values(inspectPanes));
   const tower=$('towerInspector'),rows=[...tower.querySelectorAll(':scope > .row')],rowOf=id=>rows.find(r=>r.contains($(id)));
   tower.replaceChildren(make('div','tower-column',rowOf('towerHeight')||rowOf('towerHeightNumber'),$('towerHeight'),rowOf('towerDistance'),$('towerPosition'),$('towerType')),make('div','tower-column',$('towerLean'),rowOf('focusTower'),rowOf('copyTower')));
   $('copyTower').textContent='Copy';$('copyTower').title='Copy tower height and tilt';$('pasteTower').textContent='Paste';$('pasteTower').title='Paste tower height and tilt';$('focusTower').textContent='Focus';$('resetTowerLean').textContent='Upright';$('resetTowerLean').title='Reset the column upright';
   $('buildHistory').append($('buildReset'));face('buildUndo','undo','Undo');face('buildRedo','redo','Redo');face('removeTower','bin','Delete','danger');
   const report=make('div','build-report',$('buildHelp'),$('elevationGuide'),$('levelLift'),$('levelLiftStatus'),$('transferClearanceHelp'),$('buildClearance'),conflicts,$('buildMessage'));
   const finish=make('section','bay bay-build',report,$('buildHistory'),draftRow,make('div','finish-row',$('cancelBuild'),$('openLine')));
   root.replaceChildren(setup,profile,inspect,finish);showPane('tower');
   // Follow the selection: a newly picked tower or station brings up its settings.
   let lastTitle='',stationOpen=false;
   new MutationObserver(()=>{const title=$('towerInspector').hidden?'':$('towerTitle').textContent;none.hidden=!!title;if(title&&title!==lastTitle)showPane('tower');lastTitle=title;}).observe($('towerTitle'),{childList:true,characterData:true,subtree:true});
   new MutationObserver(()=>{const open=!$('stationControls').hidden;if(open&&!stationOpen)showPane('stations');stationOpen=open;}).observe($('stationControls'),{attributes:true,attributeFilter:['hidden']});
  }
  const buildHelp=$('buildHelp');
  function compactHelp(){const text=buildHelp.textContent;if(!text)return;const short=text.startsWith('Click the snow')?'Place station A.':text.startsWith('Click higher')||text.startsWith('Click a destination')?'Place station B.':text.startsWith('Place the arrival over')?'Place station B over a downhill cliff.':text.startsWith('Choose teal terrain')?'Place station B on teal terrain.':text.startsWith('Click along')?'Place towers along the line.':text.startsWith('Drag a station ring')?'Drag a station or tower.':text;if(text!==short){buildHelp.title=text;buildHelp.textContent=short;}}
  compactHelp();new MutationObserver(compactHelp).observe(buildHelp,{childList:true,characterData:true,subtree:true});
  const draftStatus=$('liftDraftStatus');if(draftStatus){const sync=()=>draftStatus.hidden=/^(An unfinished lift|Draft saved on this device)/.test(draftStatus.textContent);sync();new MutationObserver(sync).observe(draftStatus,{childList:true,characterData:true,subtree:true});}
  for(const id of ['stationStyleHelp','transferClearanceHelp'])if($(id))$(id).hidden=true;
  face('discardLiftDraft','bin','Delete','danger');

  // ---------- the construction bay shares the desk with whichever tab is open
  const dock=$('villageDock');dock.classList.add('bay');desk.append(dock);dock.prepend($('constructionTitle'));face('villageUndo','undo','Undo');face('villageRedo','redo','Redo');
  function view(name){if(!names.includes(name))return;desk.scrollTop=0;for(const key of names)$('workspace-'+key).hidden=key!==name;for(const b of nav.children){const on=b.dataset.view===name;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));}document.dispatchEvent(new CustomEvent('liftco-workspace-changed',{detail:name}));}
  document.addEventListener('liftco-workspace',e=>view(e.detail));nav.onclick=e=>{const b=e.target.closest('button[data-view]');if(b)view(b.dataset.view);};
  for(const id of ['editTerrain','newPiste','newPath','newTransfer'])$(id).addEventListener('click',()=>view('terrain'));for(const id of ['btnBuild','btnEdit'])$(id).addEventListener('click',()=>view('lines'));
  const building=()=>document.body.classList.contains('building'),syncTask=()=>{const on=building();nav.hidden=on;$('deskTask').hidden=!on;};
  syncTask();new MutationObserver(syncTask).observe(document.body,{attributes:true,attributeFilter:['class']});

  // ---------- controls help
  const help=make('dialog');help.id='controlsDialog';help.setAttribute('aria-labelledby','controlsTitle');
  const keys=[['Move','W A S D'],['Look','Right-drag, or Space and mouse'],['Orbit','Drag'],['Zoom','Scroll or pinch'],['Move faster','Shift'],['Place or select','Click the mountain'],['Rotate a building','Q or E'],['Build a village item or piste','Enter'],['Undo','Ctrl or Cmd + Z'],['Redo','Ctrl or Cmd + Shift + Z']];
  help.innerHTML='<header><h2 id="controlsTitle">Controls</h2><button id="controlsClose" type="button">Close</button></header><dl>'+keys.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl>';document.body.append(help);
  helpButton.onclick=()=>{ctx.stopFlight?.();if(!help.open)help.showModal();};$('controlsClose').onclick=()=>help.close();help.addEventListener('close',()=>helpButton.focus());help.addEventListener('keydown',e=>e.stopPropagation());

  // ---------- live line diagram
  const diagram={svg:$('deskLine'),lift:null,w:0,h:0,x:null,rope:null,path:null,group:null,marks:[]};let position=null,lastDraw=0;
  function layoutDiagram(lift){
   const svg=diagram.svg,W=Math.round(svg.clientWidth),H=Math.round(svg.clientHeight);if(W<160||H<50)return false;
   if(diagram.lift===lift&&diagram.w===W&&diagram.h===H)return true;
   const path=window.LiftCoNextAlignment.make(lift.def);if(!path||!(path.length>0))return false;
   const height=d=>{const p=path.at(d);return ctx.height(p.x,p.z);},ground=Array.from({length:61},(_,i)=>({d:path.length*i/60,y:height(path.length*i/60)}));
   const towers=(lift.def.towers||[]).map(t=>{const d=t.fraction*path.length,foot=height(d);return{d,foot,head:foot+(t.height||12)};}).sort((a,b)=>a.d-b.d);
   const nodes=[{d:0,head:ground[0].y+6},...towers,{d:path.length,head:ground.at(-1).y+6}],low=Math.min(...ground.map(p=>p.y)),high=Math.max(...nodes.map(n=>n.head),...ground.map(p=>p.y));
   const x=d=>44+d/path.length*(W-88),y=v=>H-12-(v-low)/(high-low||1)*(H-42),point=(d,v,o=0)=>x(d).toFixed(1)+' '+(y(v)+o).toFixed(1);
   const rope=d=>{let i=1;while(i<nodes.length-1&&nodes[i].d<d)i++;const a=nodes[i-1],b=nodes[i],t=Math.max(0,Math.min(1,(d-a.d)/(b.d-a.d||1)));return y(a.head+(b.head-a.head)*t);};
   const outline=ground.map((p,i)=>(i?'L':'M')+point(p.d,p.y)).join(''),strand=o=>nodes.map((n,i)=>(i?'L':'M')+point(n.d,n.head,o)).join('');
   const station=(d,letter)=>'<g transform="translate('+x(d).toFixed(1)+' '+rope(d).toFixed(1)+')"><rect x="-21" y="-16" width="42" height="32" rx="6" fill="#1b2420"/><text y="6" text-anchor="middle" font-size="17" font-weight="800" fill="#fff">'+letter+'</text></g>';
   const stations=[[0,'A'],...(path.midDistance!==null?[[path.midDistance,'M']]:[]),[path.length,'B']];
   svg.setAttribute('viewBox','0 0 '+W+' '+H);
   svg.innerHTML='<path d="'+outline+'L'+x(path.length)+' '+H+'L'+x(0)+' '+H+'Z" fill="#c9d3bf"/><path d="'+outline+'" fill="none" stroke="#6d7c66" stroke-width="1.5"/>'+towers.map(t=>'<path d="M'+point(t.d,t.foot)+'L'+point(t.d,t.head,-7)+'" stroke="#7c8a82" stroke-width="4"/><path d="M'+(x(t.d)-8).toFixed(1)+' '+(y(t.head)-5).toFixed(1)+'h16" stroke="#48534d" stroke-width="3"/>').join('')+'<path d="'+strand(-5)+'" fill="none" stroke="#1b2420" stroke-width="1.5"/><path d="'+strand(5)+'" fill="none" stroke="#1b2420" stroke-width="1.5"/><g class="carriers"></g>'+stations.map(s=>station(...s)).join('');
   Object.assign(diagram,{lift,w:W,h:H,x,rope,path,group:svg.querySelector('.carriers'),marks:[],stops:stations.map(s=>s[0])});
   setText(liftType,kind(lift)+', '+Math.round(path.length)+' m');return true;
  }
  function drawDiagram(lift){
   if(!layoutDiagram(lift))return;position??=new window.LiftCoThree.Vector3();const carriers=lift.cabins.filter(c=>!c.cameraOnly);
   while(diagram.marks.length<carriers.length){const r=document.createElementNS(SVG,'rect');for(const [k,v]of [['x',-6],['y',-6],['width',12],['height',12],['rx',3]])r.setAttribute(k,v);diagram.group.append(r);diagram.marks.push(r);}
   while(diagram.marks.length>carriers.length)diagram.marks.pop().remove();
   carriers.forEach((c,i)=>{c.g.getWorldPosition(position);const at=diagram.path.project(position.x,position.z),mark=diagram.marks[i];mark.setAttribute('transform','translate('+diagram.x(at.distance).toFixed(1)+' '+(diagram.rope(at.distance)+(at.lateral<0?-10:10)).toFixed(1)+')');mark.classList.toggle('full',!!c.riders?.some(Boolean));mark.style.visibility=diagram.stops.some(s=>Math.abs(diagram.x(s)-diagram.x(at.distance))<26)?'hidden':'';});
  }
  function update(now){
   if(now-lastDraw<90)return;lastDraw=now;const body=document.body.classList;if(body.contains('ui-hidden')||building())return;
   if(!$('workspace-terrain').hidden)syncModes();if(lines.hidden)return;const lift=selected();if(!lift)return;
   syncDial();const state=stateOf(lift),running=state!=='r';runKey.classList.toggle('lit',running);stopKey.classList.toggle('lit',!running);runKey.setAttribute('aria-pressed',String(running));stopKey.setAttribute('aria-pressed',String(!running));
   const lamp='lamp '+(lift.operations?.open===false?'r':'g');if(boardingLamp.className!==lamp)boardingLamp.className=lamp;
   if(glass.offsetParent!==null)drawDiagram(lift);
  }
  api.meters=({waiting,riding,capacity})=>{setText($('deskWaiting'),String(waiting));setText($('deskRiding'),String(riding));setText($('deskCapacity'),String(capacity));};
  known.clear();
  return{view,update,compactGraphics(){document.querySelectorAll('#graphicsDialog .gfx-body > p:not([id])').forEach(p=>p.remove());face('graphicsButton','gear','Settings');$('toggleInterface').innerHTML=icon('down',16)+'<span>Hide</span>';}};
 }
 const api=Object.assign(create,{liftButton,syncLiftButton,routeButton,meters:null});return api;
})();
