// Keep the wire format in sync with src/lib/concierge/vision.ts.
function designFields(state,room) {
 return {model:modelIds[state.model],lang:language,room,fabric:state.fabric,color:state.color,
   voile:[1,2,3,0][state.sheer],rail:state.rail,lighting:[3,0,1,2][state.light],opening:state.opening};
}
async function jpeg(source) {
 const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height;
 if (!w || !h || Math.max(w/h,h/w)>10) throw Error('image');
 const scale=Math.min(1,1440/Math.max(w,h));
 const out=canvas(Math.round(w*scale),Math.round(h*scale));
 out.getContext('2d').drawImage(source,0,0,out.width,out.height);
 for(const q of [.88,.70,.5]){
  const blob=await new Promise(resolve=>out.toBlob(resolve,'image/jpeg',q));
  if(blob && blob.size<1450000)return blob;
 }
 throw Error('image');
}
let retryKey='',nonce='';
$('review').onclick=()=>{
 const roomType=spin?'studio':photo?'photo':'demo';
 const consent=roomType==='photo'
 ?tr('Ismim, telefonim, tanlovim, asl xona surati va natijani salonga yuborishga roziman.','Согласен на отправку в салон имени, телефона, настроек, исходного фото комнаты и результата.','I agree to send my name, phone, settings, original room photo and preview to the salon.')
 :tr('Ismim, telefonim, tanlovim va natija rasmini salonga yuborishga roziman.','Согласен на отправку в салон имени, телефона, настроек и изображения результата.','I agree to send my name, phone, settings and preview to the salon.');
 openSheet(tr('Ariza','Заявка','Request'),
 '<details><summary>'+models[s.model][0]+' · '+lights[s.light]+' · '+s.opening+'%</summary>'+
 rows().map(([k,v])=>'<div class="item"><span>'+local(k)+'</span><b>'+v+'</b></div>').join('')+'</details>'+
 '<form id="lead"><label>'+tr('Ism','Имя','Name')+'<input name="name" required autocomplete="name" maxlength="80"></label>'+
 '<label>'+tr('Telefon','Телефон','Phone')+'<input name="phone" type="tel" required maxlength="24" autocomplete="tel" placeholder="+998 90 123 45 67"></label>'+
 '<div class="measures">'+['width','height'].map((key,i)=>'<label>'+[tr('Eni, sm','Ширина, см','Width, cm'),tr('Bo‘yi, sm','Высота, см','Height, cm')][i]+'<input name="'+key+'" type="number" inputmode="numeric" min="1" max="9999" placeholder="'+tr('Ixtiyoriy','Необязательно','Optional')+'"></label>').join('')+'</div>'+
 '<label class="agree"><input required type="checkbox" name="consent" value="yes">'+consent+'</label><div id="error" role="alert"></div>'+
 action('send',tr('Yuborish','Отправить','Send request'),true)+'</form>');
 const form=$('lead'),send=$('send'),err=$('error');
 form.onsubmit=async e=>{
  e.preventDefault();if(send.disabled)return;
  const data=new FormData(form);
  if(!data.get('name').trim()||!/^(?:\+[1-9]\d{7,14}|(?:998)?\d{9})$/.test(data.get('phone').replace(/[ ()-]/g,''))){
   err.textContent=tr('Ism va telefonni tekshiring.','Проверьте имя и телефон.','Check your name and phone.');return;
  }
  if(Boolean(data.get('width'))!==Boolean(data.get('height'))){
   err.textContent=tr('Ikkala o‘lchamni ham kiriting yoki bo‘sh qoldiring.','Укажите оба размера или оставьте оба поля пустыми.','Enter both dimensions or leave both blank.');return;
  }
  const submitLabel=send.textContent;
  send.disabled=true;send.textContent='…';err.textContent='';
  sheet.oncancel=ev=>ev.preventDefault();$('close').disabled=true;const outside=sheet.onclick;sheet.onclick=null;
  try{
   for(const [k,v] of Object.entries(designFields(s,roomType)))data.set(k,String(v));
   const id=JSON.stringify([...data]);
   if(id!==retryKey){nonce=crypto.randomUUID();retryKey=id}
   data.set('nonce',nonce);
   draw(true);const preview=jpeg(can);redraw();
   data.set('preview',await preview,'preview.jpg');
   if(roomType==='photo')data.set('original',await jpeg(photo),'room.jpg');
   const res=await fetch('/api/vision',{method:'POST',body:data,redirect:'error',signal:AbortSignal.timeout(45000)});
   if(!res.ok)throw Error(String(res.status));
   const result=await res.json();
   if(!result.ok)throw Error('request');
   retryKey='';
   openSheet(tr('Ariza qabul qilindi','Заявка принята','Request received'),'<p>'+ (result.photos?
    tr('Tanlovingiz salonga yuborildi.','Ваш выбор отправлен в салон.','Your design was sent to the salon.'):
    tr('Ariza saqlandi. Rasmlar yetkazilgani hali tasdiqlanmadi.','Заявка сохранена. Доставка фото пока не подтверждена.','Request saved. Photo delivery is still unconfirmed.'))+'</p>');
  }catch(ex){
   err.textContent=ex.message==='429'?tr('Biroz kutib qayta urining.','Повторите чуть позже.','Try again later.'):tr('Yuborish tasdiqlanmadi. Ma’lumotlarni tekshirib, qayta urining.','Отправка не подтверждена. Проверьте данные и повторите.','Delivery unconfirmed. Check your details and try again.');
  }finally{
   send.disabled=false;send.textContent=submitLabel;sheet.oncancel=null;$('close').disabled=false;sheet.onclick=outside;
  }
 };
};
