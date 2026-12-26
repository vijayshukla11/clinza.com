import React, { useEffect, useRef, useState } from "react";
import { X, Gift, CheckCircle2, ArrowRight } from "lucide-react";
import { supabase } from "../supabase";
import { useLocation } from "react-router-dom";

export default function OfferSignup() {
  const { pathname } = useLocation();
  const eligible = pathname === "/collections/shirt-pant-combos" || pathname.startsWith("/product/shirt-pant-combo-");
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({name:"",email:"",phone:"",consent:false,marketing:false});
  const dialog = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement|null>(null);
  const close = () => {setOpen(false); sessionStorage.setItem("clinza_offer_dismissed","1"); trigger.current?.focus();};
  const show = () => {trigger.current=document.activeElement as HTMLElement; setOpen(true);};
  useEffect(() => {
    if(!eligible) {setOpen(false);return;}
    if(sessionStorage.getItem("clinza_offer_claimed")==="1") {setDone(true);return;}
    if(sessionStorage.getItem("clinza_offer_dismissed")==="1") return;
    const t=window.setTimeout(show,8000);
    return ()=>window.clearTimeout(t);
  },[eligible]);
  useEffect(()=>{
    if(!open)return;
    dialog.current?.querySelector<HTMLElement>("button")?.focus();
    const before=document.body.style.overflow;
    document.body.style.overflow="hidden";
    function onKey(e:KeyboardEvent) {
      if(e.key==="Escape"){e.preventDefault();close();}
      if(e.key==="Tab"){
        const elements=Array.from(dialog.current?.querySelectorAll("button:not([disabled]), input:not([disabled]), a[href]")||[]) as HTMLElement[];
        if(!elements.length)return;
        const first=elements[0],last=elements[elements.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
    }
    document.addEventListener("keydown",onKey);
    return()=>{document.body.style.overflow=before;document.removeEventListener("keydown",onKey);};
  },[open]);
  async function submit(e:React.FormEvent) {
    e.preventDefault(); if(saving)return;
    const name=form.name.trim(),email=form.email.trim().toLowerCase(),phone=form.phone.replace(/\D/g,"").replace(/^91(?=\d{10}$)/,"");
    if(name.length<2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (phone && !/^[6-9]\d{9}$/.test(phone)) || !form.consent){setError("Enter your name, valid email, optional Indian mobile number, and confirm consent.");return;}
    setSaving(true);setError("");
    try {
      const {error:dbError}=await supabase.from("offer_signups").insert({name,email,phone:phone||null,consent:true,marketing_consent:form.marketing,source:"shirt-pant-combos"});
      if(dbError)throw dbError;
      sessionStorage.setItem("clinza_offer_claimed","1");
      setDone(true);setForm({name:"",email:"",phone:"",consent:false,marketing:false});
    } catch {setError("We couldn't save your details. Please try again.");}
    finally{setSaving(false);}
  }
  if(!eligible)return null;
  return <>
    <button id="clinza-offer-launcher" type="button" onClick={show} className="fixed z-40 left-3 sm:left-5 bottom-5 rounded-full bg-[#6d2639] text-white shadow-xl px-4 py-3 flex gap-2 items-center text-xs font-bold"><Gift size={16}/>{done?"Your 10% offer":"Get 10% off"}</button>
    {open&&<div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4" onClick={e=>{if(e.target===e.currentTarget)close();}}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="offer-signup-title" className="relative max-w-md w-full overflow-y-auto max-h-[90dvh] rounded-3xl bg-[#fbf7ef] shadow-2xl">
        <button type="button" aria-label="Close offer" onClick={close} className="absolute right-4 top-4 rounded-full p-2 text-white bg-white/15 hover:bg-white/25"><X size={20}/></button>
        <div className="bg-[#492030] px-7 pb-6 pt-8 text-white">
          <p className="text-xs font-bold tracking-[.22em] uppercase text-amber-200">CLINZA • The outfit edit</p>
          <h2 id="offer-signup-title" className="mt-3 text-4xl font-serif">Your style. <br/><em>10% off.</em></h2>
          <p className="mt-3 text-sm text-rose-100">One complete outfit. ₹1,199 → ₹1,079 at checkout with the single-combo offer.</p>
        </div>
        {done?<div className="p-7 text-center space-y-4"><CheckCircle2 className="mx-auto text-emerald-700" size={42}/><h3 className="font-bold text-xl">You're all set!</h3><p className="text-sm text-stone-600">Your 10% single-combo saving is applied automatically at checkout. For eligible non-combo carts use code <strong>CLINZA10</strong>. Offers cannot be combined.</p><button type="button" onClick={close} className="w-full py-3 rounded-xl bg-[#492030] text-white font-bold">Continue shopping</button></div>:
        <form onSubmit={submit} className="p-6 sm:p-7 space-y-3">
          <label className="block text-sm font-medium">Name<input required maxLength={80} autoComplete="name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="mt-1 block w-full border border-stone-300 bg-white rounded-xl px-3 py-2.5 text-base" placeholder="Your name"/></label>
          <label className="block text-sm font-medium">Email<input required type="email" maxLength={254} autoComplete="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="mt-1 block w-full border border-stone-300 bg-white rounded-xl px-3 py-2.5 text-base" placeholder="you@example.com"/></label>
          <label className="block text-sm font-medium">Mobile <span className="text-stone-500">(optional)</span><input type="tel" maxLength={16} autoComplete="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} className="mt-1 block w-full border border-stone-300 bg-white rounded-xl px-3 py-2.5 text-base" placeholder="10-digit mobile"/></label>
          <label className="flex gap-2 items-start text-xs text-stone-700"><input required type="checkbox" checked={form.consent} onChange={e=>setForm({...form,consent:e.target.checked})} className="mt-0.5"/><span>I agree to CLINZA saving my details to manage this offer. <a className="underline" href="/privacy-policy" target="_blank" rel="noreferrer">Privacy policy</a></span></label>
          <label className="flex gap-2 items-start text-xs text-stone-600"><input type="checkbox" checked={form.marketing} onChange={e=>setForm({...form,marketing:e.target.checked})} className="mt-0.5"/>Send me future offers (optional).</label>
          {error&&<p role="alert" className="text-red-700 text-xs">{error}</p>}
          <button type="submit" disabled={saving} className="w-full rounded-xl bg-[#492030] hover:bg-[#6d2639] text-white font-bold py-3 flex justify-center items-center gap-2 disabled:opacity-50">{saving?"Saving…":"Get my 10% offer"}<ArrowRight size={16}/></button>
          <p className="text-[11px] text-center text-stone-500">Single-combo offer. Other cart promotions may apply; no stacking.</p>
        </form>}
      </div>
    </div>}
  </>;
}
