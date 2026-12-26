import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronRight, Heart, Maximize2, Minus, Plus, ShoppingBag, Truck, ShieldCheck, Shirt, Ruler, MessageCircle, X, Tag } from "lucide-react";
import { Product } from "../types";
import { comboSizeOptions, comboVariantStock } from "../utils/variantUtils";
import { updateProductSeoTags, resetSeoMetaTagsToDefault } from "../utils/seoUtils";
import ProductCard from "./ProductCard";

type Props = {
  key?: string;
  product: Product; products: Product[]; onAddToCart: (p:Product,c:string,s:string,q:number)=>void|boolean;
  onAddToWishlist:(p:Product)=>void; wishlistIds:string[]; setRoute:(route:string)=>void;
};
const money=(n:number)=>"₹"+n.toLocaleString("en-IN");
export default function ComboProductDetail({product,products,onAddToCart,onAddToWishlist,wishlistIds,setRoute}:Props){
  const [shirtSize,setShirt]=useState(""),[waist,setWaist]=useState(""),[quantity,setQuantity]=useState(1),[imageIndex,setImage]=useState(0),[zoom,setZoom]=useState(false),[notice,setNotice]=useState("");
  const sizeRef=useRef<HTMLDivElement>(null);
  const color=product.colors?.[0]?.name||"Default";
  const colorParts=color.split(/\s*\/\s*/); const shirtColor=colorParts[0]?.replace(/\s+shirt$/i,"")||color;
  const pantColor=(colorParts[1]||"See product photo").replace(/\s+(jeans|trousers|pants)$/i,"");
  const pantType=/trouser/i.test(product.name)?"Trousers":"Jeans";
  const images=useMemo(()=>Array.from(new Set((product.images||[]).filter(Boolean))),[product.images]);
  const options=comboSizeOptions(product), selected=shirtSize&&waist?shirtSize+" / "+waist:"";
  const stock=selected?comboVariantStock(product,color,selected):Number(product.stockQuantity)||0;
  const canBuy=Boolean(selected&&quantity>0&&stock>=quantity&&product.stockStatus!=="Out of Stock");
  const listPrice=Number(product.price),salePrice=listPrice-Math.round(listPrice*.1),save=listPrice-salePrice;
  const related=useMemo(()=>products.filter(p=>String(p.collection)==="shirt-pant-combos"&&p.id!==product.id&&p.images?.length).sort((a,b)=>Number(b.name.includes(pantType))-Number(a.name.includes(pantType))).slice(0,4),[products,product.id,pantType]);
  useEffect(()=>{setShirt("");setWaist("");setQuantity(1);setImage(0);setNotice("");setZoom(false);updateProductSeoTags(product);return()=>resetSeoMetaTagsToDefault();},[product.id]);
  useEffect(()=>{if(stock>0)setQuantity(q=>Math.max(1,Math.min(q,stock)))},[stock]);
  useEffect(()=>{if(!zoom)return;const listener=(e:KeyboardEvent)=>{if(e.key==="Escape")setZoom(false)};document.addEventListener("keydown",listener);return()=>document.removeEventListener("keydown",listener)},[zoom]);
  const go=(route:string)=>{setRoute(route);window.scrollTo({top:0,behavior:"auto"});};
  const choose=()=>sizeRef.current?.scrollIntoView({behavior:"smooth",block:"center"});
  function add(buy=false){if(!canBuy){choose();return;}if(onAddToCart(product,color,selected,quantity)===false)return;setNotice("Added to your bag");if(buy)go("cart");}
  const whatsapp="https://wa.me/917208572688?text="+encodeURIComponent("Hello CLINZA, I am interested in "+product.name+".\nColour: "+color+"\nShirt size: "+(shirtSize||"Not selected")+"\nPant waist: "+(waist?waist+" inches":"Not selected")+"\nQuantity: "+quantity+"\nPlease confirm availability.\n"+window.location.href);
  const sizeBtn=(active:boolean)=>"min-h-12 rounded-xl border text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#722c40] "+(active?"bg-[#582537] text-white border-[#582537] shadow-sm":"bg-white text-stone-800 border-stone-300 hover:border-[#722c40]");
  const schema={"@context":"https://schema.org","@type":"Product","name":product.name,"image":images,"description":product.shortDescription||product.description,"sku":product.sku,"brand":{"@type":"Brand","name":"CLINZA"},"offers":{"@type":"Offer","url":window.location.href,"priceCurrency":"INR","price":listPrice,"availability":product.stockQuantity>0?"https://schema.org/InStock":"https://schema.org/OutOfStock"}};
  return <article id="clinza-combo-product" className="bg-[#f7f3ed] min-h-screen text-[#30221f] pb-28 lg:pb-12">
    <style>{`@media(max-width:1023px){body:has(#clinza-combo-product) #clinza-offer-launcher,body:has(#clinza-combo-product) #clinza-floating-whatsapp{bottom:calc(88px + env(safe-area-inset-bottom,0px))!important}}`}</style>
    <script type="application/ld+json">{JSON.stringify(schema).replace(/</g,"\\u003c")}</script>
    <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 py-5 text-xs text-stone-600">
        <button onClick={()=>go("collections/shirt-pant-combos")} className="flex items-center gap-2 font-semibold hover:underline"><ArrowLeft size={15}/>All outfits</button><ChevronRight size={13}/><span className="font-medium text-stone-700">{product.name}</span>
      </nav>
      <div className="grid lg:grid-cols-[1.05fr_.95fr] gap-5 lg:gap-10 items-start">
        <section aria-label="Product images" className="lg:sticky lg:top-[96px]">
          <div className="relative rounded-2xl overflow-hidden bg-[#e8e0d7] border border-stone-200">
            <img src={images[imageIndex]||images[0]} alt={product.name} className="w-full h-auto max-h-[760px] object-contain block" loading="eager"/>
            <span className="absolute top-4 left-4 text-xs sm:text-sm font-bold tracking-wide text-[#5b2938] bg-[#fff9f0] rounded-full py-2 px-4 shadow-sm">THE OUTFIT EDIT</span>
            <button type="button" onClick={()=>onAddToWishlist(product)} aria-label={wishlistIds.includes(product.id)?"Remove from wishlist":"Add to wishlist"} className="absolute top-4 right-4 p-3 rounded-full bg-white shadow text-[#672739]"><Heart size={20} fill={wishlistIds.includes(product.id)?"currentColor":"none"}/></button>
            <button type="button" onClick={()=>setZoom(true)} aria-label="View larger product photo" className="absolute bottom-4 right-4 p-3 rounded-full bg-white shadow text-stone-800"><Maximize2 size={18}/></button>
          </div>
          {images.length>1&&<div className="flex gap-2 mt-3 overflow-x-auto">{images.map((url,i)=><button key={url} type="button" aria-label={"Product image "+(i+1)} aria-pressed={imageIndex===i} onClick={()=>setImage(i)} className={"w-20 h-24 rounded-lg overflow-hidden border-2 shrink-0 "+(imageIndex===i?"border-[#582537]":"border-transparent")}><img src={url} alt="" className="w-full h-full object-cover"/></button>)}</div>}
          <p className="mt-3 text-[11px] text-stone-500">Product reference photography. Colour may vary slightly by screen.</p>
        </section>
        <section className="rounded-2xl bg-white p-5 sm:p-8 border border-[#e7ded2] shadow-sm">
          <p className="font-semibold text-[11px] uppercase tracking-[.2em] text-[#843e4b]">CLINZA / SHIRT & PANT COMBO</p>
          <h1 className="mt-3 font-serif text-3xl sm:text-4xl lg:text-[2.8rem] leading-[1.12] tracking-tight">{product.name}</h1>
          <p className="text-sm mt-3 text-stone-600">One coordinated look. Choose your shirt size and {pantType.toLowerCase()} waist independently.</p>
          <div className="mt-6 rounded-2xl bg-[#502333] text-white p-5 sm:p-6">
            <div className="flex items-center gap-2 text-amber-100 text-xs uppercase tracking-wider font-bold"><Tag size={15}/> 10% off one combo</div>
            <div className="flex flex-wrap items-baseline gap-3 mt-2"><strong className="font-serif text-4xl">{money(salePrice)}</strong><span className="line-through text-rose-100/80 text-base">{money(listPrice)}</span><span className="rounded-full px-3 py-1 text-xs font-bold text-[#502333] bg-[#f5e5d6]">Save {money(save)}</span></div>
            <p className="text-xs text-rose-100 mt-2 leading-relaxed">Applied automatically at checkout for one combo. Other cart offers may apply; no stacking.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-6">
            <div className="rounded-xl bg-[#f9f6f1] border border-stone-200 p-3.5"><div className="flex items-center gap-2 text-xs uppercase font-semibold text-stone-500"><Shirt size={15}/>Shirt colour</div><p className="text-sm sm:text-base font-semibold mt-1 capitalize">{shirtColor}</p></div>
            <div className="rounded-xl bg-[#f9f6f1] border border-stone-200 p-3.5"><div className="flex items-center gap-2 text-xs uppercase font-semibold text-stone-500"><Ruler size={15}/>{pantType} colour</div><p className="text-sm sm:text-base font-semibold mt-1 capitalize">{pantColor}</p></div>
          </div>
          <div ref={sizeRef} id="pdp-combo-sizes" className="mt-6 space-y-5 scroll-mt-24">
            <div className="flex items-center justify-between gap-3"><h2 className="font-serif text-2xl">Choose your fit</h2><span className="text-xs rounded-full bg-[#f0e7dd] text-[#672739] px-3 py-1 font-bold">2 separate sizes</span></div>
            <div><div className="flex justify-between items-center mb-2"><label className="text-sm font-semibold">01 · Shirt size</label><span className="text-xs text-stone-500">{shirtSize||"Select one"}</span></div><div className="grid grid-cols-4 gap-2">{options.shirts.map(s=><button type="button" key={s} id={"pdp-shirt-size-"+s} aria-pressed={shirtSize===s} onClick={()=>{setShirt(s);setNotice("")}} className={sizeBtn(shirtSize===s)}>{s}</button>)}</div></div>
            <div><div className="flex justify-between items-center mb-2"><label className="text-sm font-semibold">02 · Pant waist (inches)</label><span className="text-xs text-stone-500">{waist?waist+'″':"Select one"}</span></div><div className="grid grid-cols-5 gap-2">{options.waists.map(w=><button type="button" key={w} id={"pdp-pant-size-"+w} aria-pressed={waist===w} onClick={()=>{setWaist(w);setNotice("")}} className={sizeBtn(waist===w)}>{w}</button>)}</div></div>
            <div aria-live="polite" className={"flex items-start gap-2 rounded-lg px-3 py-3 text-xs font-medium "+(canBuy?"bg-green-50 text-green-800":"bg-amber-50 text-amber-900")}><Check size={16} className="shrink-0"/>{selected?(stock>0?"Shirt "+shirtSize+" · Waist "+waist+'″ — '+stock+" sets available across sizes.":"This selection is not currently available."):"Please select both sizes to continue."}</div>
            <details className="text-xs text-stone-600"><summary className="font-semibold text-[#672739] cursor-pointer">Need help choosing your size?</summary><p className="mt-2">Choose your usual shirt size and your measured waist in inches. Ask us for exact garment measurements before ordering.</p></details>
          </div>
          <div className="mt-5 flex justify-between items-center"><span className="text-sm font-semibold">Quantity</span><div className="flex items-center gap-4 border border-stone-300 rounded-full bg-stone-50 p-1"><button aria-label="Decrease quantity" disabled={quantity<=1} onClick={()=>setQuantity(q=>Math.max(1,q-1))} className="p-2 rounded-full disabled:opacity-30"><Minus size={16}/></button><span className="min-w-4 text-center text-sm font-bold">{quantity}</span><button aria-label="Increase quantity" disabled={quantity>=stock||!selected} onClick={()=>setQuantity(q=>Math.min(stock,q+1))} className="p-2 rounded-full disabled:opacity-30"><Plus size={16}/></button></div></div>
          <div className="mt-5 grid grid-cols-2 gap-3"><button type="button" onClick={()=>add()} disabled={!canBuy} className="flex items-center justify-center gap-2 rounded-xl bg-[#582537] text-white font-bold py-4 text-sm hover:bg-[#752b43] disabled:opacity-45"><ShoppingBag size={18}/>Add to bag</button><button type="button" onClick={()=>add(true)} disabled={!canBuy} className="flex items-center justify-center gap-2 border-2 border-[#582537] text-[#582537] font-bold rounded-xl py-4 text-sm hover:bg-[#f6eee7] disabled:opacity-45">Grab it now <ArrowRight size={16}/></button></div>
          {notice&&<p role="status" className="text-green-700 mt-2 text-sm font-semibold">{notice}</p>}
          <a href={whatsapp} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 w-full rounded-xl border border-green-200 bg-green-50 text-green-800 py-3 text-sm font-semibold"><MessageCircle size={17}/>Ask on WhatsApp</a>
          <div className="grid grid-cols-2 gap-2 mt-5 border-t border-stone-200 pt-4 text-xs"><div className="flex gap-2 items-center"><Truck size={20} className="text-[#672739]"/><span><strong>Free delivery</strong><br/><span className="text-stone-500">With combo offer</span></span></div><div className="flex items-center gap-2"><ShieldCheck size={20} className="text-[#672739]"/><span><strong>COD available</strong><br/><span className="text-stone-500">Final total in bag</span></span></div></div>
        </section>
      </div>
      <section className="mt-8 lg:mt-12 grid md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8"><p className="text-xs tracking-[.2em] uppercase font-semibold text-[#843e4b]">What's included</p><h2 className="font-serif text-3xl mt-2">A complete outfit.</h2><div className="space-y-3 mt-5"><p className="flex gap-3 items-center"><span className="bg-[#f4ede3] rounded-full p-3 text-[#582537]"><Shirt size={22}/></span><span><strong>1 shirt</strong><br/><span className="text-stone-600 text-sm capitalize">{shirtColor} · M, L, XL, XXL</span></span></p><p className="flex gap-3 items-center"><span className="bg-[#f4ede3] rounded-full p-3 text-[#582537]"><Ruler size={22}/></span><span><strong>1 pair of {pantType.toLowerCase()}</strong><br/><span className="text-stone-600 text-sm capitalize">{pantColor} · 30–38 inches</span></span></p></div></div>
        <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8"><p className="text-xs tracking-[.2em] uppercase font-semibold text-[#843e4b]">Good to know</p><h2 className="font-serif text-3xl mt-2">The details.</h2><div className="divide-y divide-stone-200 mt-5 text-sm"><details open className="py-3"><summary className="font-bold cursor-pointer">Product details</summary><p className="mt-2 text-stone-600 leading-relaxed">A coordinated shirt and {pantType.toLowerCase()} set in the colours shown. Please contact CLINZA for confirmed fabric and garment measurements.</p></details><details className="py-3"><summary className="font-bold cursor-pointer">Delivery & returns</summary><p className="mt-2 text-stone-600">Check the <a href="/shipping-policy" className="underline">shipping policy</a> and <a href="/refund-policy" className="underline">return policy</a> before ordering.</p></details><details className="py-3"><summary className="font-bold cursor-pointer">How to get the offer</summary><p className="mt-2 text-stone-600">Add a single combo to your bag and the 10% savings will apply automatically. Multiple-combo offers are calculated in the bag.</p></details></div></div>
      </section>
      {related.length>0&&<section className="mt-12"><div className="flex justify-between items-end mb-5"><div><p className="text-xs tracking-[.2em] uppercase text-[#843e4b] font-bold">More ways to wear it</p><h2 className="font-serif text-3xl sm:text-4xl mt-2">Find another look.</h2></div><button onClick={()=>go("collections/shirt-pant-combos")} className="text-sm font-bold flex items-center gap-2 text-[#582537]">View all <ArrowRight size={16}/></button></div><div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">{related.map(p=><ProductCard key={p.id} product={p} onProductClick={q=>go("product/"+(q.slug||q.id))} onAddToCart={onAddToCart} onAddToWishlist={onAddToWishlist} wishlistIds={wishlistIds} onOpenQuickView={q=>go("product/"+(q.slug||q.id))} setRoute={setRoute} idPrefix="combo-related"/>)}</div></section>}
    </div>
    <div className="fixed bottom-0 inset-x-0 z-30 border-t border-stone-200 bg-white p-3 pb-[calc(.75rem+env(safe-area-inset-bottom,0px))] shadow-xl lg:hidden"><div className="flex items-center gap-3"><div className="min-w-24"><p className="text-xl font-bold">{money(quantity===1?salePrice:listPrice*quantity)}</p><p className="text-[10px] text-stone-500">{quantity===1?"One-combo offer":"Cart offers apply"}</p></div><button type="button" onClick={()=>canBuy?add():choose()} className="flex-1 bg-[#582537] rounded-xl font-semibold text-white px-3 py-3.5">{canBuy?"Add to bag":"Choose both sizes"}</button></div></div>
    {zoom&&<div role="dialog" aria-modal="true" aria-label="Product image" className="fixed z-[110] inset-0 bg-black/85 flex items-center justify-center p-5" onClick={()=>setZoom(false)}><button aria-label="Close photo" className="absolute top-4 right-4 rounded-full p-3 bg-white" onClick={()=>setZoom(false)}><X size={22}/></button><img src={images[imageIndex]} alt={product.name} className="max-w-full max-h-[90vh] object-contain rounded-lg" onClick={e=>e.stopPropagation()}/></div>}
  </article>;
}