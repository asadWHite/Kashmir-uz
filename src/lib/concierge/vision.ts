import sharp from "sharp";

const catalog: Record<string, string> = {
  cappuccino: "Kapuchino", emerald: "Zumrad va terrakota", caramel: "Karamel",
  "mocha-clay": "Mokko va terrakota", "dark-mocha": "To‘q mokko", forest: "To‘q yashil baxmal",
  pearl: "Kulrang bej", dots: "Mayda nuqtali", biscuit: "Klassik bej", graphite: "Grafit va bej",
  royal: "Oltin hoshiyali mokko", bordeaux: "Bordo va sutrang",
};
const choices = {
  fabric: ["Asl", "Baxmal", "Satin", "Blackout"],
  color: ["Asl", "Sutrang", "Kapuchino", "Mokko", "Zumrad", "Grafit", "Bordo"],
  voile: ["Tyulsiz", "Oq", "Krem", "Shaffof"],
  rail: ["Asl", "Yashirin", "Bronza"],
  lighting: ["Kunduz", "Shom", "Tun", "Tong"],
};
export function visionDetails(data: FormData) {
  const field = (k: string) => {
    const val = data.get(k);
    return typeof val === "string" ? val.trim() : "";
  };
  const model = field("model");
  const name = field("name").replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g," ").trim();
  let phone = field("phone").replace(/[ ()-]/g,"");
  if (/^\d{9}$/.test(phone)) phone = "+998"+phone;
  if (/^998\d{9}$/.test(phone)) phone = "+"+phone;
  const token = field("nonce");
  const opening = field("opening");
  const width = field("width"), height = field("height");
  const room = field("room");
  if (!Object.hasOwn(catalog,model) || !name || name.length>80 ||
      !/^\+[1-9]\d{7,14}$/.test(phone) || !/^[a-f0-9-]{32,40}$/i.test(token) ||
      !/^(100|[1-9]?\d)$/.test(opening) || !["studio","demo","photo"].includes(room) ||
      ((width||height) && ![width,height].every(v=>/^[1-9]\d{0,3}$/.test(v))) ||
      !Object.keys(choices).every(k=>/^\d$/.test(field(k)) && +field(k)<choices[k as keyof typeof choices].length) ||
      field("consent")!=="yes") return null;
  const label = (key:keyof typeof choices) => choices[key][+field(key)];
  return {
    name, phone, token, model, room,
    interest: "3D · "+catalog[model],
    message: [
      "Mato: "+label("fabric"), "Rang: "+label("color"), label("voile")+(+field("voile")?" tyul":""),
      "Karniz: "+label("rail"), "Ochiqlik: "+opening+"%", label("lighting"),
      width ? width+" × "+height+" sm" : "O‘lchov kerak",
      room==="photo"?"Mijoz surati":room==="demo"?"Namuna xona":"3D model",
      "Mato va rang mavjudligini tasdiqlang",
    ].join(" · "),
  };
}

// Decode and re-encode so only bounded JPEG pixels, never EXIF or filenames, reach the salon.
export async function visionPhoto(file:FormDataEntryValue|null) {
  if (!file || typeof file==="string" || file.type!=="image/jpeg" || file.size>1450000) throw Error("Invalid image");
  const image=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:2500000,failOn:"error"});
  const meta=await image.metadata();
  if(meta.format!=="jpeg" || !meta.width || !meta.height || Math.max(meta.width/meta.height,meta.height/meta.width)>10)
    throw Error("Invalid image");
  const bytes=await image.rotate().resize({width:1440,height:1440,fit:"inside",withoutEnlargement:true}).jpeg({quality:90}).toBuffer();
  return new Blob([new Uint8Array(bytes)],{type:"image/jpeg"});
}

export async function sendVision(chat:string, id:number, model:string, preview:Blob, original:Blob|null) {
  const form=new FormData();
  form.set("chat_id",chat);
  form.set("protect_content","true");
  const title="Kashmir Studio · WEB #"+String(id).padStart(4,"0")+" · "+catalog[model];
  if(original) {
    form.set("media",JSON.stringify([
      {type:"photo",media:"attach://result",caption:title+" · 3D"},
      {type:"photo",media:"attach://room",caption:title+" · Asl surat"}
    ]));
    form.set("result",preview,"design.jpg");
    form.set("room",original,"room.jpg");
  } else {
    form.set("photo",preview,"design.jpg");
    form.set("caption",title+" · Namuna");
  }
  const method=original?"sendMediaGroup":"sendPhoto";
  const res=await fetch("https://api.telegram.org/bot"+process.env.TELEGRAM_BOT_TOKEN+"/"+method,{
    method:"POST",body:form,redirect:"error",signal:AbortSignal.timeout(10500),
  });
  if(!res.ok || !(await res.json()).ok) throw Error("Delivery failed");
}
