const lang = new URLSearchParams(location.search).get('lang');
const language = ['uz','ru','en'].includes(lang) ? lang : 'uz';
const tr = (uz,ru,en) => language==='ru'?ru:language==='en'?en:uz;
const slugs=['shsvsh','bzv','karamel-rangli-halqali-parda','jesbsj','hvbbcg','sdf','kulrang-bej-halqali-parda','mayda-nuqtali-kulrang-parda','bej-rangli-klassik-parda','grafit-bej-klassik-parda','oltin-hoshiyali-mokko-parda','bordo-va-sutrang-asimmetrik-parda'];
const modelIds=['cappuccino','emerald','caramel','mocha-clay','dark-mocha','forest','pearl','dots','biscuit','graphite','royal','bordeaux'];
s.model=Math.max(0,slugs.indexOf(location.hash.replace(/^#try\//,'')));
document.documentElement.lang=language;
document.querySelector('.logo').href=(language==='ru'?'':'/'+language)+'/collections';
const strings = new Map();
for(const line of `Model|Модель|Model
Rang|Цвет|Colour
Mato|Ткань|Fabric
Detallar|Детали|Details
Karniz|Карниз|Rail
Tyul|Тюль|Sheer
Ochilish|Открытие|Opening
Yorug‘lik|Освещение|Light
Xona|Комната|Room
Saqlash|Сохранить|Save
Maslahat olish|Оставить заявку|Request advice
Solishtirish|Сравнить|Compare
O‘z xonam|Моя комната|My room
Aylantirish uchun suring|Проведите для поворота|Swipe to rotate
Ramkani derazaga moslang. O‘rtasidan ushlab suring.|Совместите рамку с окном. Тяните за центр для перемещения.|Fit the frame to your window. Drag the centre to move it.
Bekor qilish|Отмена|Cancel
Tayyor|Готово|Done
Sevimlilar|Избранное|Favourites
Hozirgi tanlovni qo‘shish|Добавить в избранное|Add to favourites
Tanlovni olib tashlash|Удалить из избранного|Remove from favourites
Faqat parda sozlamalari shu brauzerda saqlanadi.|В браузере сохраняются только настройки штор.|Only curtain settings are saved in this browser.
Sevimlilarga qo‘shildi|Добавлено|Added
Tanlov olib tashlandi|Удалено|Removed
Derazani ro‘paradan suratga oling yoki galereyadan tanlang. Surat faqat roziligingiz bilan salonga yuboriladi.|Снимите окно прямо или выберите фото. Отправим его в салон только с вашего согласия.|Take a straight-on photo or select one. Photos go to the salon only with your consent.
Surat tanlash|Выбрать фото|Choose photo
Namuna xonaga qaytish|Вернуть образец|Use sample room
Suratni ochib bo‘lmadi|Не удалось открыть фото|Unable to open photo
Ortga qaytarish|Отменить|Undo
Yopish|Закрыть|Close
Kattalashtirish|Развернуть|Expand
Kichraytirish|Свернуть|Collapse
Pardani moslash|Подогнать|Fit curtains
Old ko‘rinish|Вид спереди|Front view
Qayta moslash|Сбросить|Reset
Sozlamalar|Настройки|Settings
Oldin va keyin|До и после|Before and after
Parda ko‘rinishi|Примерка штор|Curtain preview
Xonada parda|Шторы в комнате|Curtains in room
3D parda. Aylantirish uchun suring|Шторы в 3D. Смахните для поворота|3D curtains. Swipe to rotate`.split('\n')){
 const parts=line.split('|');strings.set(parts[0],tr(...parts));
}
const local = value=>strings.get(value)||value;
function translateUI(root){
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walk.nextNode()){
 const n=walk.currentNode;
 if(strings.has(n.data)&&local(n.data)!==n.data)n.data=local(n.data);
 }
 for(const el of root.querySelectorAll('[aria-label]')){
 const label=el.getAttribute('aria-label');
 const value=label.split(' · ').map(local).join(' · ');
 if(value!==label)el.setAttribute('aria-label',value);
 }
}
if(language!=='uz'){
 const names=tr('', 'Капучино|Изумруд|Карамель|Мокко|Тёмный|Бархат|Серый|Горошек|Бежевый|Графит|Золото|Бордо','Cappuccino|Emerald|Caramel|Mocha|Dark mocha|Velvet|Pearl|Dots|Beige|Graphite|Gold|Bordeaux').split('|');
 models.forEach((m,i)=>m[0]=names[i]);
 const tones=tr('','Исходный|Молоко|Кофе|Мокко|Изумруд|Графит|Бордо','Original|Milk|Coffee|Mocha|Emerald|Graphite|Burgundy').split('|');
 colors.forEach((c,i)=>c[0]=tones[i]);
 for (const [list,ru,en] of [[lights,'Утро|День|Закат|Ночь','Morning|Day|Sunset|Night'],[rails,'Обычный|Скрытый|Бронза','Standard|Hidden|Bronze'],[sheers,'Белый|Крем|Лёгкий|Без тюля','White|Cream|Light|None'],[fabrics,'Исходная|Бархат|Сатин|Блэкаут','Original|Velvet|Satin|Blackout']])list.splice(0,list.length,...tr('',ru,en).split('|'));
 translateUI($('app'));
 new MutationObserver(()=>translateUI($('app'))).observe($('app'),{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label']});
}
