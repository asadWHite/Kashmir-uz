const paths={
undo:'M9 5 3 11l6 6M3 11h12a6 6 0 0 1 6 6v2',download:'M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3',
house:'M3 10 12 3l9 7v9q0 2-2 2h-4v-8H9v8H5q-2 0-2-2Z',cube:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10',
sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',dawn:'M2 18h20M5 21h14M6 15a6 6 0 0 1 12 0M12 6V2M2 8l2 2m16 0 2-2M9 5l3-3 3 3',dusk:'M2 18h20M5 21h14M6 15a6 6 0 0 1 12 0M12 6V2M2 8l2 2m16 0 2-2M9 3l3 3 3-3',
expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',shrink:'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4',
split:'M9 4H5q-2 0-2 2v12q0 2 2 2h4M15 4h4q2 0 2 2v12q0 2-2 2h-4M12 2v20',
fit:'M7 5h10m2 2v10m-2 2H7M5 7v10M3 3h4v4H3ZM17 3h4v4h-4ZM17 17h4v4h-4ZM3 17h4v4H3Z',
camera:'M3 7h4l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
check:'m5 12 4 4 10-10',drag:'M8 8l-4 4 4 4m8 0 4-4-4-4',x:'M6 6l12 12M6 18 18 6',reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
curtain:'M2 4h20M4 4v16h5l-2-6q3-3 3-10M20 4v16h-5l2-6q-3-3-3-10M4 14h3m10 0h3',
heart:'M12 21C9 18 2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-7 10-10 13Z',
chat:'M21 11.5a9 9 0 0 1-9 9q-2 0-4-1L3 21l1.4-5A9 9 0 1 1 21 11.5ZM8 12h.2m3.7 0h.2m3.7 0h.2',
plus:'M6 12h12M12 6v12',more:'m9 6 6 6-6 6'
}
function icon(key){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)));
const press=(el,y)=>el.setAttribute('aria-pressed',String(!!y)),tabs=[...document.querySelectorAll('nav button')],opt=$('options'),sheet=$('sheet'),panel=$('content'),stack=[],key='kashmir-design-v1';
let tab=0,likes=[],prevPhoto,prevBox,oldFull,oldCompare,drag=null;
try{likes=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
if(!Array.isArray(likes)) likes=[];
likes=likes.filter(o=>o && Object.entries({model:12,color:7,fabric:4,sheer:4,rail:3,light:4,opening:101}).every(([k,n])=>Number.isInteger(o[k])&&o[k]>=0&&o[k]<n));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function say(txt){clearTimeout(timer);$('toast').textContent=txt;timer=setTimeout(()=>$('toast').textContent='',2000)}
function snapshot(){stack.push({...s});if(stack.length>60)stack.shift();$('undo').disabled=false}
$('undo').onclick=()=>{if(stack.length){s=stack.pop();$('undo').disabled=!stack.length;refresh()}}
const swatches=new Map();
function tile(i,type){
 const c=colors[s.color][1]||models[s.model][1];
 let args=type===0?[models[i][1],models[i][2]]:type===1?[colors[i][1]||models[s.model][1],null,0,1]:[c,null,i,2];
 const id=args.join('|');if(!swatches.has(id))swatches.set(id,swatch(...args));return swatches.get(id)
}
function options(){
 const k=['model','color','fabric'][tab];
 tabs.forEach((e,i)=>press(e,tab===i));
 opt.className=['','colors','fabric',''][tab];
 if(tab===3){
 opt.innerHTML='<div class="details"><button><small>Tyul</small>'+sheers[s.sheer]+icon('more')+'</button><button><small>Karniz</small>'+rails[s.rail]+icon('more')+'</button></div>';
 [...opt.querySelectorAll('button')].forEach((e,i)=>e.onclick=()=>pick(i?'Karniz':'Tyul',i?rails:sheers,i?'rail':'sheer'));return
 }
 const list=[models,colors,fabrics][tab];
 opt.replaceChildren();
 list.forEach((m,i)=>{
 const b=document.createElement('button');b.className='choice';press(b,i===s[k]);b.innerHTML='<span class="swatch">'+icon('check')+'</span><strong>'+(typeof m==='string'?m:m[0])+'</strong>';
 b.firstChild.style.backgroundImage=tile(i,tab);b.onclick=()=>{
 if(s[k]!==i){snapshot();s[k]=i;if(tab===0){s.color=0}refresh(false);[...opt.children].forEach((e,n)=>press(e,n===i))}
 b.scrollIntoView({behavior:'smooth',inline:'nearest',block:'nearest'})
 };opt.append(b)
 });opt.scrollLeft=Math.max(0,opt.children[s[k]].offsetLeft-opt.children[0].offsetLeft-6)
}
tabs.forEach((el,i)=>el.onclick=()=>{tab=i;opt.scrollLeft=0;options()});
function updateSlider(){$('opening').value=s.opening;$('percent').textContent=s.opening+'%';$('opening').style.setProperty('--p',s.opening+'%');$('fav').classList.toggle('selected',likes.some(d=>eq(s,d)));redraw()}
let startVal;
$('opening').oninput=e=>{if(startVal===undefined){startVal=s.opening;snapshot()}s.opening=Number(e.target.value);updateSlider()};
$('opening').onchange=()=>{startVal=undefined};
const lightIcons=['dawn','sun','dusk','moon'];
function refresh(rebuild=true){
 if(rebuild)options();updateSlider();
 $('sun').innerHTML=icon(lightIcons[s.light]);$('sun').setAttribute('aria-label','Yorug‘lik · '+lights[s.light]);
 $('lights').innerHTML=lights.map((l,i)=>'<button aria-pressed="'+(i===s.light)+'">'+icon(lightIcons[i])+l+'</button>').join('');
 [...$('lights').children].forEach((b,i)=>b.onclick=()=>{if(i!==s.light){snapshot();s.light=i;refresh(false)}hideLights()})
}
function hideLights(){$('lights').hidden=true;$('sun').setAttribute('aria-expanded','false')}
$('sun').onclick=()=>{if($('lights').hidden){$('lights').hidden=false;$('sun').setAttribute('aria-expanded','true')}else hideLights()}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#sun,#lights'))hideLights()});
function mode(is3d){
 spin=is3d;press($('room'),!spin);press($('cube'),spin);$('base').hidden=spin;$('orbit').hidden=!spin;$('view').classList.toggle('orbit',spin);
 can.setAttribute('aria-label',spin?'3D parda. Aylantirish uchun suring':'Xonada parda');can.tabIndex=spin?0:-1;angle=spin?.38:0;setCompare(false)
}
$('room').onclick=()=>mode(false);$('cube').onclick=()=>mode(true);$('reset').onclick=()=>{angle=0;redraw()};
function fullMode(val){full=val;$('app').classList.toggle('full',val);$('zoom').innerHTML=icon(val?'shrink':'expand');$('zoom').setAttribute('aria-label',val?'Kichraytirish':'Kattalashtirish')}
$('zoom').onclick=()=>fullMode(!full);
can.onpointerdown=e=>{if(spin){can.setPointerCapture(e.pointerId);drag={x:e.clientX,a:angle}}};
can.onpointermove=e=>{if(drag&&spin){angle=clamp(drag.a+(e.clientX-drag.x)*.009,-1.23,1.23);redraw()}};
can.onlostpointercapture=()=>drag=null;
can.onkeydown=e=>{if(spin&&['ArrowLeft','ArrowRight'].includes(e.key)){angle=clamp(angle+(e.key==='ArrowRight'?.13:-.13),-1.23,1.23);redraw()}};
function setCompare(val){compare=val;press($('compare'),val);$('split').hidden=!val;$('part').value=50;$('split').style.setProperty('--x','50%');redraw()}
$('compare').onclick=()=>setCompare(!compare);$('part').oninput=e=>{$('split').style.setProperty('--x',e.target.value+'%');redraw()};
function openSheet(title,body){
 sheet.querySelector('h2').textContent=title;panel.innerHTML=body;
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0
}
$('close').onclick=()=>sheet.close();
sheet.onclick=e=>{if(e.target===sheet){let b=sheet.getBoundingClientRect();if(e.clientY<b.top||e.clientY>b.bottom||e.clientX<b.left||e.clientX>b.right)sheet.close()}}
function pick(title,opts,k){
 openSheet(title,opts.map((v,i)=>'<button class="item" aria-pressed="'+(i===s[k])+'">'+v+(i===s[k]?icon('check'):'')+'</button>').join(''));
 [...panel.children].forEach((b,i)=>b.onclick=()=>{if(i!==s[k]){snapshot();s[k]=i;refresh()}sheet.close()})
}
function action(id,title,main=false){return '<button id="'+id+'" class="action '+(main?'primary':'')+'">'+title+'</button>'}
function rows(){
 return [['Model',models[s.model][0]],['Rang',colors[s.color][0]],['Mato',fabrics[s.fabric]],['Tyul',sheers[s.sheer]],['Karniz',rails[s.rail]],['Yorug‘lik',lights[s.light]],['Ochilish',s.opening+'%']]
}
function persist(){try{localStorage.setItem(key,JSON.stringify(likes))}catch{}updateSlider()}
$('fav').onclick=function favorites(){
 let saved=likes.findIndex(x=>eq(x,s));
 openSheet('Sevimlilar',action('like',saved<0?'Hozirgi tanlovni qo‘shish':'Tanlovni olib tashlash',true)+'<p>Faqat parda sozlamalari shu brauzerda saqlanadi.</p>'+likes.map((o,i)=>'<button class="item" data-id="'+i+'"><i></i><span>'+models[o.model][0]+' · '+(o.color?colors[o.color][0]:fabrics[o.fabric])+'</span><b>'+o.opening+'%</b>'+icon('more')+'</button>').join(''));
 $('like').onclick=()=>{if(saved<0)likes.unshift({...s});else likes.splice(saved,1);persist();sheet.close();say(saved<0?'Sevimlilarga qo‘shildi':'Tanlov olib tashlandi')};
 panel.querySelectorAll('[data-id]').forEach((b,i)=>{const o=likes[i];b.firstChild.style.backgroundImage=swatch(colors[o.color][1]||models[o.model][1],models[o.model][2]);b.onclick=()=>{snapshot();s={...o};refresh();sheet.close()}})
}
$('save').onclick=()=>{
 draw(true);const a=document.createElement('a');a.download='Kashmir-'+models[s.model][0]+'.png';a.href=can.toDataURL('image/png');a.click();redraw()
}
$('upload').onclick=()=>{
 openSheet('O‘z xonam','<p>Derazani ro‘paradan suratga oling yoki galereyadan tanlang. Surat faqat roziligingiz bilan salonga yuboriladi.</p>'+action('select',icon('camera')+'Surat tanlash',true)+(photo?action('original','Namuna xonaga qaytish'):''));
 $('select').onclick=()=>{sheet.close();$('file').click()};if(photo)$('original').onclick=()=>{photo=null;box=defaultBox.slice();$('fit').hidden=true;setCompare(false);sheet.close()}
}
function startEdit(next){
 prevPhoto=photo;prevBox=box.slice();oldFull=full;oldCompare=compare;
 if(next){photo=next;box=ownBox.slice()}
 editing=true;$('app').classList.add('editing');$('edit').hidden=false;fullMode(true);setCompare(false)
}
$('fit').onclick=()=>startEdit();
$('file').onchange=e=>{
 const f=e.target.files[0];if(!f)return;
 const im=new Image(),url=URL.createObjectURL(f);im.onload=()=>{URL.revokeObjectURL(url);startEdit(im)};im.onerror=()=>{URL.revokeObjectURL(url);say('Suratni ochib bo‘lmadi')};im.src=url;e.target.value=''
};
function finish(ok){
 if(!ok){box=prevBox;photo=prevPhoto}
 prevPhoto=null;editing=false;$('app').classList.remove('editing');$('edit').hidden=true;$('fit').hidden=!photo;fullMode(oldFull);setCompare(!ok&&oldCompare)
}
$('done').onclick=()=>finish(true);$('cancel').onclick=()=>finish(false);$('center').onclick=()=>{box=ownBox.slice();redraw()}
const bounds=$('bounds');let move;
bounds.onpointerdown=e=>{
 const r=bounds.getBoundingClientRect();move={x:e.clientX,y:e.clientY,w:r.width/(box[2]-box[0]),h:r.height/(box[3]-box[1]),idx:[...bounds.children].indexOf(e.target),b:box.slice()};bounds.setPointerCapture(e.pointerId)
}
bounds.onpointermove=e=>{
 if(!move)return;let {x,y,w,h,idx,b}=move,dx=(e.clientX-x)/w,dy=(e.clientY-y)/h;
 if(idx===-1)box=b.map((v,i)=>v+(i%2?clamp(dy,.02-b[1],.98-b[3]):clamp(dx,.02-b[0],.98-b[2])));
 else{let i=idx%2?2:0,j=idx>1?3:1;box[i]=clamp(b[i]+dx,i?b[0]+.18:.02,i?.98:b[2]-.18);box[j]=clamp(b[j]+dy,j===3?b[1]+.18:.02,j===3?.98:b[3]-.18)}
 redraw()
}
bounds.onlostpointercapture=()=>move=null;
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||sheet.open)return;if(editing)finish(false);else if(!$('lights').hidden)hideLights();else if(full)fullMode(false);else setCompare(false)});
refresh()
function fadeEnd(){opt.classList.toggle('atend',opt.scrollWidth-opt.clientWidth-opt.scrollLeft<3)}
opt.addEventListener('scroll',fadeEnd);
new ResizeObserver(fadeEnd).observe(opt);
new MutationObserver(fadeEnd).observe(opt,{childList:true});
opt.addEventListener('wheel',e=>{if(opt.scrollWidth>opt.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();opt.scrollLeft+=e.deltaY}},{passive:false});
