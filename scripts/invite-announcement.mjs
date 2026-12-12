import pg from 'pg';
const db=new pg.Client({connectionString:process.env.DATABASE_URL});
const api=async(method,body)=>await (await fetch("https://api.telegram.org/bot"+process.env.TELEGRAM_BOT_TOKEN+"/"+method,{method:"POST",redirect:"error",headers:{"content-type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(9000)})).json();
try {
await db.connect();
const me=await api("getMe",{});
if(me.result?.username?.toLowerCase()!=="kashmirdecor_bot"||process.env.VERCEL_ENV!=="production")throw Error();
const copy={
uz:["Kashmir Invite · Shaxsiy poster","Endi ismingiz yozilgan posterni yaratib, uni shaxsiy havolangiz bilan hikoyangizga joylashingiz mumkin. Sizning tavsiyangiz orqali kelgan mijozning har bir xarididan salon to‘lovni tasdiqlagach 3% mukofot olasiz.","Shaxsiy poster yaratish"],
ru:["Kashmir Invite · Личный постер","Создайте постер со своим именем и добавьте в историю вместе с личной ссылкой. За каждую покупку приглашённого вами клиента вы получаете 3% после подтверждения оплаты салоном.","Создать постер"],
en:["Kashmir Invite · Personal poster","Create a poster with your name and add it to your story with your personal link. Earn 3% on every purchase made by a customer you refer once the showroom confirms payment.","Create my poster"]};
const jobs=await db.query("select c.uid,c.lang,l.bucket from kc_customers c join kc_limits l on l.bucket='invite_news_0012:'||c.uid where l.hits=0");
for(const j of jobs.rows){
const [title,body,label]=copy[j.lang];
if(!(await db.query("update kc_limits set hits=1 where bucket=$1 and hits=0",[j.bucket])).rowCount)continue;
try{
const r=await api("sendMessage",{chat_id:j.uid,disable_notification:true,text:title+"\n\n"+body,reply_markup:{inline_keyboard:[[{text:label,web_app:{url:"https://kashmirdecor.uz/concierge?poster=1&lang="+j.lang}}]]}});
await db.query("update kc_limits set hits=$2 where bucket=$1",[j.bucket,r.ok?2:r.error_code||1]);
}catch{console.log("Receipt uncertain");}
await new Promise(resolve=>setTimeout(resolve,180));
}
console.log("Invite announcement complete");
}catch{console.log("Invite announcement interrupted");process.exitCode=1}finally{await db.end()}
