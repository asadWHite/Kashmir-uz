import { useEffect, useState, type CSSProperties } from "react";
import type { Lang } from "@/lib/concierge/copy";
import { orderCopy, type Order } from "@/lib/concierge/order-copy";
import { Icon } from "./Icon";
import { selectionFeedback } from "./Appearance";
export function Orders({lang,call,contact,showRequests,focusOrder}:{focusOrder:number;lang:Lang;call:(op:string)=>Promise<unknown>;contact:()=>void;showRequests:()=>void}) {
  const [orders,setOrders]=useState<Order[]>();
  const [error,setError]=useState(false);
  const t=orderCopy(lang);
  useEffect(()=>{
    let gone=false,loading=false;
    async function refresh(){
      if(gone||loading||document.visibilityState==="hidden") return;
      loading=true;
      try{ const data=await call("orders") as Order[]; if(!gone){setOrders(focusOrder ? [...data].sort((a,b)=>Number(b.request===focusOrder)-Number(a.request===focusOrder)) : data);setError(false);} }
      catch{if(!gone)setError(true);}
      finally{loading=false;}
    }
    void refresh();
    const timer=window.setInterval(refresh,30000);
    document.addEventListener("visibilitychange",refresh);
    return()=>{gone=true;window.clearInterval(timer);document.removeEventListener("visibilitychange",refresh);};
  },[call,lang,focusOrder]);
  return <section className="ko-orders" aria-label={t.title}>
    {error&&<p role="status">{t.stale}</p>}
    {!orders&&!error&&<div className="kc-skeleton" aria-busy="true" role="status" aria-label={t.loading}/>}
    {orders?.length===0&&!error&&<div className="ko-empty"><span className="ko-empty-icon"><Icon name="folds"/></span><small>KASHMIR / ORDER</small><h2>{t.emptyTitle}</h2><p>{t.emptyText}</p><button type="button" className="kc-action" onClick={showRequests}>{t.requestsTab}<Icon name="arrow"/></button></div>}
    {orders?.map(order=><OrderCard key={order.request} order={order} lang={lang} contact={contact}/>)}
  </section>;
}
function OrderCard({order,lang,contact}:{order:Order;lang:Lang;contact:()=>void}){
  const [detail,setDetail]=useState(false),t=orderCopy(lang);
  const locale=lang==="uz"?"uz-Latn-UZ":lang==="ru"?"ru-RU":"en-GB";
  const money=(n:string|number)=>Number(n).toLocaleString(locale)+" UZS";
  const date=(s:string)=>new Date(s).toLocaleString(locale,{timeZone:"Asia/Tashkent",dateStyle:"medium",timeStyle:"short"});
  const cancelled=order.stage===6;
  const changes=order.events.filter((e,i)=>i===0||e.paid!==order.events[i-1].paid).filter(e=>Number(e.paid)>0||e!==order.events[0]);
  return <article className="ko-card">
    <div className="ko-hero"><div className="ko-overline">KASHMIR / ORDER <Icon name="requests"/></div>
      <h3>KD-{String(order.request).padStart(5,"0")}</h3>
      <div className="ko-status"><div><small>{t.current}</small><strong>{t.stages[order.stage]}</strong></div>
        {!cancelled&&<span className="ko-ring" style={{"--ko-pct":((order.stage+1)/6*100)+"%"} as CSSProperties}><span>{order.stage+1}/6</span></span>}</div>
      {!cancelled&&<div className="ko-progress" aria-hidden>{t.stages.slice(0,6).map((_,i)=><span key={i} data-done={i<=order.stage}/>)}</div>}
      <small>{t.updated} · {date(order.updated)}</small>
    </div>
    <div className="kc-tabs ko-tabs"><button type="button" aria-pressed={!detail} onClick={()=>{setDetail(false);selectionFeedback();}}>{t.tracking}</button><button type="button" aria-pressed={detail} onClick={()=>{setDetail(true);selectionFeedback();}}>{t.details}</button></div>
    <div key={String(detail)} className="ko-body">
      {!detail?<ol className="ko-timeline">{t.stages.slice(0,cancelled?7:6).map((name,i)=>{
        const event=order.events.find(e=>e.stage===i);
        if(cancelled && !event && i!==6)return null;
        const state=i<order.stage?"done":i===order.stage?"active":"pending";
        return <li key={name} data-state={state}><span className="ko-dot"><Icon name={i===6?"close":state==="done"?"check":i===0?"requests":i===1?"window":i===2?"swatches":i===3?"folds":i===4?"home":"check"}/></span><div><strong>{name}</strong><small>{event?date(event.created):state==="pending"?t.waiting:state==="active"?t.current:t.done}</small></div></li>;
      })}</ol>:<div className="ko-details">
        {order.product?.name&&<h3>{[order.product.name,order.product.second?.name].filter(Boolean).join(" + ")}</h3>}
        <dl><div><dt>{t.total}</dt><dd>{order.total===null?t.unconfirmed:money(order.total)}</dd></div>
        <div><dt>{t.paid}</dt><dd>{money(order.paid)}</dd></div>
        <div><dt>{t.remaining}</dt><dd>{order.total===null?t.unconfirmed:money(Number(order.total)-Number(order.paid))}</dd></div>
        <div><dt>{t.installation}</dt><dd>{order.installation?date(order.installation+"+05:00"):t.unconfirmed}</dd></div></dl>
        {changes.map(e=><p className="ko-payment" key={e.id}>{date(e.created)} · {t.paid}: {money(e.paid)}</p>)}
      </div>}
      {order.public_note&&<p className="ko-note">{order.public_note}</p>}
      <button type="button" className="ko-contact" onClick={contact}><Icon name="chat"/><span>{order.specialist?order.specialist+" · "+t.manager:t.manager}</span><Icon name="next"/></button>
    </div>
  </article>;
}
