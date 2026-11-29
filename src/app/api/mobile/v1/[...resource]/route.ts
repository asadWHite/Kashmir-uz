import { NextRequest, NextResponse } from "next/server";
import { isLocale } from "@/lib/content";
import { getActiveCurtains, getCurtainBySlug, getActiveInteriors, getInteriorBySlug, getActiveGallery, getSettings, getActiveStatistics, getActiveFaq } from "@/lib/data";
import { readBlinds } from "@/lib/blind-data";
import { mobileRead } from "@/lib/mobile-read";
import type { CurtainView, CurtainDetailView, InteriorView } from "@/lib/types";

export const dynamic = "force-dynamic";
const reply = (value: object, status = 200) => NextResponse.json(value, {status, headers: {"Cache-Control":"no-store"}});
const curtain = (c: CurtainView | CurtainDetailView) => ({
  kind:"curtain", id:c.id, slug:c.slug, title:c.name, description:c.description,
  category:c.category, material:c.material, color:c.color, image:c.imageUrl, featured:c.isFeatured, likes:c.likes
});
const interior = (i: InteriorView) => ({kind:"interior",id:i.id,slug:i.slug,title:i.title,description:i.description,image:i.imageUrl,location:i.location,width:i.imageWidth,height:i.imageHeight});

export async function GET(request: NextRequest, context:{params:Promise<{resource:string[]}>}) {
  const locales=request.nextUrl.searchParams.getAll("locale"), locale=locales[0];
  if(locales.length!==1 || !isLocale(locale)) return reply({error:"invalid_locale"},400);
  const parts=(await context.params).resource, [section,slug]=parts;
  const missing=()=>reply({error:"not_found"},404);
  const list=(items:unknown[])=>reply({version:1,locale,items});
  try {
    return await mobileRead(async()=>{
      if(parts.length===2){
        if(!slug || slug.length>220 || /[/\\?#]/u.test(slug)) return reply({error:"invalid_slug"},400);
        if(section==="curtains"){
          const c=await getCurtainBySlug(locale,slug);
          return c ? list([{...curtain(c),images:c.gallery??[],room:c.room,style:c.style}]) : missing();
        }
        if(section==="interiors"){
          const i=await getInteriorBySlug(locale,slug,true);
          return i ? list([{...interior(i),images:i.gallery??[]}]) : missing();
        }
      }
      if(parts.length!==1)return missing();
      switch(section){
        case "curtains": return list((await getActiveCurtains(locale)).map(curtain));
        case "interiors": return list((await getActiveInteriors(locale)).map(interior));
        case "blinds": return list((await readBlinds(locale)).map(b=>({kind:"blind",id:b.id,title:b.name,description:b.description,category:b.category,image:b.main.url,images:[b.main.url,...b.gallery.map(i=>i.url)]})));
        case "gallery": {
          const [g,i,c]=await Promise.all([getActiveGallery(locale),getActiveInteriors(locale),getActiveCurtains(locale)]);
          return list([...g.map(x=>({id:x.id,kind:"gallery",title:x.title,image:x.imageUrl,category:x.category})), ...i.map(x=>({...interior(x),category:"interior"})), ...c.map(x=>({...curtain(x),category:"curtain"}))]);
        }
        case "statistics": return list((await getActiveStatistics(locale)).map(s=>({title:s.label,value:s.value+(s.suffix??"")})));
        case "faq": return list((await getActiveFaq(locale)).map(q=>({title:q.question,description:q.answer})));
        case "settings": {
          const s=await getSettings(locale);
          return list([{address:s.address,hours:s.workingHours,phone:s.phone,telephone:s.phoneHref,instagram:s.instagramUrl,telegram:s.telegramUrl,map:s.mapsHref,about:s.aboutTitle,story:s.aboutText,hero:s.heroStatement,eyebrow:s.heroEyebrow}]);
        }
        default:return missing();
      }
    });
  }catch{return reply({error:"temporarily_unavailable"},503);}
}
