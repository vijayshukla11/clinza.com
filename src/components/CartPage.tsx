/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Gift, Minus, Plus, ShieldCheck, ShoppingBag, Tag, Trash2, Truck } from "lucide-react";
import { CartItem, Product } from "../types";
import { calculateCartTotals, getProducts, isComboProduct } from "../utils";
import { parseComboSize } from "../utils/variantUtils";
import FreeProductModal from "./FreeProductModal";

interface CartPageProps {
  cart: CartItem[];
  onUpdateQty: (index: number, quantity: number) => void;
  onRemoveItem: (index: number) => void;
  setRoute: (route: string) => void;
  onCheckout: (subtotal: number, discount: number, tax: number, total: number, appliedCoupon: string | null) => void;
  onAddFreeItem?: (product: Product, color: string, size: string) => void;
}

const money = (amount: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0
}).format(amount);

export default function CartPage({ cart, onUpdateQty, onRemoveItem, setRoute, onCheckout, onAddFreeItem }: CartPageProps) {
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState<{ status: "success" | "error"; text: string } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const totals = calculateCartTotals(cart, appliedCoupon);
  const { comboPromo, subtotal, discount, discountPercent, shipping, tax, total } = totals;
  const claimedFreeCount = cart.filter(i => i.isFreeItem).reduce((sum, i) => sum + i.quantity, 0);
  const count = cart.reduce((sum, i) => sum + i.quantity, 0);

  const applyCoupon = () => {
    const code = couponCode.trim().toUpperCase();
    if (comboPromo.currentTier > 0) {
      setCouponMsg({ status: "error", text: "Your combo offer is already applied. Coupons cannot be combined with this offer." });
      return;
    }
    if (code === "CLINZA10" || (code === "LUXURY20" && subtotal >= 4000)) {
      setAppliedCoupon(code);
      setCouponMsg({ status: "success", text: "Your discount has been applied." });
    } else {
      setCouponMsg({ status: "error", text: code === "LUXURY20" ? "LUXURY20 requires a minimum subtotal of ₹4,000." : "Please enter a valid coupon code." });
    }
  };

  const browse = () => setRoute("collections/shirt-pant-combos");
  const offerHeading = comboPromo.comboCount === 0
    ? "One combo. 10% off."
    : discount > 0
      ? `You're saving ${money(discount)} today.`
      : comboPromo.freeGiftMaxCount > 0 ? "Your combo reward is unlocked." : "Your combo offer is active.";
  const offerText = comboPromo.comboCount === 0
    ? "Shop the shirt & pant edit and get 10% off one combo automatically. Offers cannot be combined."
    : comboPromo.comboCount === 1
      ? "10% combo discount applied automatically. No code needed. Offers cannot be combined."
      : "Your current combo reward is reflected in your order summary. Offers cannot be combined.";

  return (
    <section id={cart.length ? "clinza-cart-page" : "empty-cart-view"} className="min-h-[70vh] bg-[#f7f4ef] px-4 py-7 sm:px-8 sm:py-11 lg:py-14 text-left text-[#292321]">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5 sm:mb-8">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#762b3c] mb-1.5">CLINZA / YOUR EDIT</p>
            <h1 className="font-serif text-3xl sm:text-5xl leading-tight">Your shopping bag<span className="text-xl sm:text-2xl text-stone-500 ml-2">({count})</span></h1>
          </div>
          <button type="button" id="cart-continue-shopping" onClick={browse} className="inline-flex items-center gap-2 text-xs font-semibold border-b border-[#762b3c] pb-1 text-[#762b3c] hover:text-stone-900">
            <ArrowLeft className="size-4" /> Explore more looks
          </button>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-[#542333] text-[#fffaf0] mb-6 sm:mb-8 p-5 sm:p-7 flex flex-wrap items-center justify-between gap-5">
          <div className="flex gap-4 items-center min-w-0 max-w-2xl">
            <div className="hidden sm:grid size-12 place-items-center rounded-full bg-white/10 shrink-0"><Gift className="size-6" /></div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#ead3c1] mb-1">THE COMBO EDIT / OFFER</p>
              <h2 className="font-serif text-2xl sm:text-3xl leading-tight">{offerHeading}</h2>
              <p className="text-xs sm:text-sm mt-2 text-[#f0dfd6] leading-relaxed">{offerText}</p>
            </div>
          </div>
          {comboPromo.freeGiftMaxCount > 0 && (claimedFreeCount < comboPromo.freeGiftMaxCount ? (
            <button type="button" onClick={() => setIsModalOpen(true)} className="rounded-full bg-[#f9e4cb] text-[#542333] px-5 py-3 text-xs font-bold flex items-center gap-2 hover:bg-white">
              <Gift className="size-4" /> Choose free gift
            </button>
          ) : <span className="inline-flex items-center gap-1.5 text-xs font-bold"><Check className="size-4" /> Gift selected</span>)}
          {comboPromo.comboCount === 0 && <button type="button" onClick={browse} className="rounded-full bg-[#f9e4cb] px-5 py-3 text-xs font-bold text-[#542333] hover:bg-white">Grab the offer <ArrowRight className="inline size-4 ml-1" /></button>}
        </div>

        {cart.length === 0 ? (
          <div className="mx-auto max-w-xl text-center bg-white rounded-2xl border border-stone-200 p-10 sm:p-14">
            <div className="mx-auto size-14 rounded-full grid place-items-center bg-[#f2e9e6] text-[#762b3c] mb-5"><ShoppingBag className="size-6" /></div>
            <h2 className="font-serif text-2xl">Your bag is waiting.</h2>
            <p className="mt-3 text-sm text-stone-600 leading-relaxed">Find your colour, choose your shirt and waist sizes, and build a look that feels like you.</p>
            <button id="empty-cart-shop-btn" type="button" onClick={browse} className="mt-6 rounded-full bg-[#542333] text-white px-7 py-3.5 text-sm font-semibold hover:bg-[#762b3c]">Shop shirt &amp; pant combos <ArrowRight className="inline size-4 ml-1"/></button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 sm:gap-7 items-start">
            <div className="min-w-0 space-y-3">
              {cart.map((item, idx) => {
                const pair = parseComboSize(item.selectedSize);
                return (
                  <article id={`cart-item-${idx}`} key={`${item.product.id}-${idx}`} className="min-w-0 flex gap-3.5 sm:gap-5 rounded-2xl border border-stone-200 bg-white p-3.5 sm:p-5">
                    <div className="relative shrink-0">
                      <button type="button" onClick={() => setRoute(`product/${item.product.slug || item.product.id}`)} aria-label={`View ${item.product.name}`} className="block">
                        <img src={item.product.images?.[0] || ""} alt={item.product.name} className="w-[80px] sm:w-28 aspect-[3/4] object-cover rounded-xl bg-stone-100" />
                      </button>
                      {item.isFreeItem && <span className="absolute top-2 left-1.5 bg-emerald-700 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">FREE</span>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-[#762b3c]">{isComboProduct(item.product) ? "Shirt + pant combo" : item.product.category}</p>
                      <div className="flex flex-wrap justify-between items-baseline gap-1.5 my-1">
                        <h3><button id={`cart-item-name-${idx}`} type="button" onClick={() => setRoute(`product/${item.product.slug || item.product.id}`)} className="text-sm sm:text-base font-semibold leading-tight text-left hover:text-[#762b3c] break-words">{item.product.name}</button></h3>
                        <span className="font-bold text-sm sm:text-base whitespace-nowrap">{item.isFreeItem ? "FREE" : money(item.product.price * item.quantity)}</span>
                      </div>
                      {item.selectedColor && <p className="text-xs text-stone-600 mb-2">Colour: <span className="font-semibold text-stone-800">{item.selectedColor}</span></p>}
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {pair ? <>
                          <span className="rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] text-stone-700">Shirt <strong>{pair.shirt}</strong></span>
                          <span className="rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] text-stone-700">Waist <strong>{pair.waist}″</strong></span>
                        </> : <span className="rounded-md bg-stone-100 px-2 py-1 text-[11px]">Size: <strong>{item.selectedSize || "Standard"}</strong></span>}
                      </div>
                      <div className="flex flex-wrap justify-between items-center gap-2">
                        {!item.isFreeItem ? <div className="inline-flex items-center rounded-full border border-stone-200 bg-stone-50">
                          <button id={`qty-dec-${idx}`} aria-label="Decrease quantity" type="button" disabled={item.quantity <= 1} onClick={() => onUpdateQty(idx, Math.max(1, item.quantity - 1))} className="grid size-8 place-items-center rounded-full hover:bg-stone-200 disabled:opacity-40"><Minus className="size-3.5" /></button>
                          <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                          <button id={`qty-inc-${idx}`} aria-label="Increase quantity" type="button" onClick={() => onUpdateQty(idx, item.quantity + 1)} className="grid size-8 place-items-center rounded-full hover:bg-stone-200"><Plus className="size-3.5" /></button>
                        </div> : <span className="text-xs font-semibold text-emerald-700">Free gift</span>}
                        <button id={`cart-remove-${idx}`} type="button" onClick={() => onRemoveItem(idx)} className="text-xs text-stone-600 hover:text-red-700 flex items-center gap-1.5 p-1"><Trash2 className="size-3.5" /> Remove</button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <aside className="min-w-0 lg:sticky lg:top-6 space-y-4">
              <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6">
                <h2 className="font-serif text-2xl">Order summary</h2>
                <div className="mt-5 space-y-3 text-sm text-stone-700">
                  <div className="flex justify-between gap-2"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                  {discount > 0 && <div className="flex justify-between gap-2 text-emerald-700 font-semibold"><span>Offer savings ({discountPercent}%)</span><span>−{money(discount)}</span></div>}
                  {tax > 0 && <div className="flex justify-between gap-2"><span>Tax</span><span>{money(tax)}</span></div>}
                  <div className="flex justify-between gap-2"><span>Delivery</span><span className={shipping === 0 ? "text-emerald-700 font-semibold" : ""}>{shipping === 0 ? "Free" : money(shipping)}</span></div>
                  {comboPromo.freeCOD && <div className="flex justify-between gap-2"><span>Cash on delivery fee</span><span className="text-emerald-700 font-semibold">Free</span></div>}
                </div>
                <div className="border-t border-stone-200 pt-4 mt-4 flex justify-between items-center gap-2">
                  <span className="font-semibold">Total</span><strong className="font-serif text-3xl">{money(total)}</strong>
                </div>
                <button type="button" id="cart-proceed-checkout" onClick={() => onCheckout(subtotal, discount, tax, total, totals.appliedCoupon)} className="mt-5 w-full flex justify-center items-center gap-2 text-white bg-[#542333] hover:bg-[#762b3c] rounded-full py-3.5 text-sm font-semibold">
                  Continue to checkout <ArrowRight className="size-4" />
                </button>
                <div className="flex items-center justify-center gap-2 text-[11px] text-stone-500 mt-3"><ShieldCheck className="size-4" /> Review delivery details at checkout</div>
                {discount > 0 && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"><Check className="inline size-3.5 mr-1"/> You've saved {money(discount)} on this bag.</p>}
              </div>
              <div className="bg-white border border-stone-200 rounded-2xl p-5">
                <h3 className="flex items-center gap-2 font-semibold text-sm mb-3"><Tag className="size-4 text-[#762b3c]" /> Promo code</h3>
                {comboPromo.currentTier > 0 ? (
                  <p className="text-xs text-stone-600 leading-relaxed">Your combo offer is already active. Codes cannot be stacked with combo rewards.</p>
                ) : totals.appliedCoupon ? (
                  <div className="flex items-center justify-between gap-2 text-xs rounded-lg bg-emerald-50 text-emerald-800 p-3">
                    <span>{totals.appliedCoupon} applied</span>
                    <button type="button" id="cart-coupon-remove" onClick={() => { setAppliedCoupon(null); setCouponCode(""); setCouponMsg(null); }} className="underline">Remove</button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input aria-label="Promo code" id="cart-coupon-input" type="text" value={couponCode} placeholder="Enter your code" onChange={e => setCouponCode(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-stone-200 px-3 py-2.5 text-sm uppercase" />
                    <button type="button" id="cart-coupon-apply" onClick={applyCoupon} className="rounded-lg bg-stone-900 text-white px-4 text-xs font-bold">Apply</button>
                  </div>
                )}
                {couponMsg && comboPromo.currentTier === 0 && <p role="status" className={`text-xs mt-2 ${couponMsg.status === "success" ? "text-emerald-700" : "text-red-700"}`}>{couponMsg.text}</p>}
              </div>
              {comboPromo.freeShipping && <div className="rounded-xl border border-[#e4d8ca] bg-[#f0e7da] p-3 flex items-center gap-3 text-xs text-[#5a4130]"><Truck className="size-5 shrink-0" /><span>Free delivery with your current combo offer.</span></div>}
            </aside>
          </div>
        )}
      </div>
      <FreeProductModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}
        onSelectFreeProduct={(product, color, size) => onAddFreeItem?.(product, color, size)}
        products={getProducts()} giftType={comboPromo.freeGiftType} />
    </section>
  );
}
