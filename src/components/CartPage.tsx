/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatProductSize } from "../utils/variantUtils";
import React, { useState, useEffect } from "react";
import { Trash2, ShoppingBag, ArrowRight, Tag, Percent, ArrowLeft, Gift, Sparkles, Check } from "lucide-react";
import { CartItem, Product } from "../types";
import { calculateCartTotals, getProducts, isComboProduct } from "../utils";
import FreeProductModal from "./FreeProductModal";

interface CartPageProps {
  cart: CartItem[];
  onUpdateQty: (index: number, quantity: number) => void;
  onRemoveItem: (index: number) => void;
  setRoute: (route: string) => void;
  onCheckout: (subtotal: number, discount: number, tax: number, total: number, appliedCoupon: string | null) => void;
  onAddFreeItem?: (product: Product, color: string, size: string) => void;
}

export default function CartPage({
  cart,
  onUpdateQty,
  onRemoveItem,
  setRoute,
  onCheckout,
  onAddFreeItem
}: CartPageProps) {
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState<{ status: "success" | "error"; text: string } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Math totals calculation
  const totals = calculateCartTotals(cart, appliedCoupon);
  const { comboPromo } = totals;
  const subtotal = totals.subtotal;
  const discountAmount = totals.discount;
  const discountPercent = totals.discountPercent;
  const standardGST = totals.tax;
  const shippingCharge = totals.shipping;
  const grandTotal = totals.total;

  const claimedFreeCount = cart.filter(i => i.isFreeItem).reduce((acc, i) => acc + i.quantity, 0);
  const needsFreeSelection = comboPromo.freeGiftMaxCount > 0 && claimedFreeCount < comboPromo.freeGiftMaxCount;

  // Auto-trigger modal when user newly becomes eligible for a free product
  useEffect(() => {
    if (needsFreeSelection) {
      const timer = setTimeout(() => setIsModalOpen(true), 300);
      return () => clearTimeout(timer);
    }
  }, [needsFreeSelection]);

  const handleApplyCoupon = () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) {
      setCouponMsg({ status: "error", text: "Please enter a valid coupon code." });
      return;
    }
    
    if (comboPromo.currentTier > 0) {
      setCouponMsg({
        status: "error",
        text: "CLINZA Tiered Combo Promotion is active! Tier rewards are automatically applied."
      });
      return;
    }

    if (code === "CLINZA10") {
      setAppliedCoupon("CLINZA10");
      setCouponMsg({ status: "success", text: "CLINZA10 applied successfully! Enjoy 10% off your wardrobe order." });
    } else if (code === "LUXURY20") {
      if (subtotal < 4000) {
        setCouponMsg({ status: "error", text: "Code LUXURY20 is applicable only on orders above ₹4,000." });
        return;
      }
      setAppliedCoupon("LUXURY20");
      setCouponMsg({ status: "success", text: "LUXURY20 applied! Premium 20% savings credited." });
    } else {
      setCouponMsg({ status: "error", text: "That coupon code was not found or is expired." });
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponMsg(null);
    setCouponCode("");
  };

  const handleProceedToCheckout = () => {
    onCheckout(subtotal, discountAmount, standardGST, grandTotal, appliedCoupon);
  };

  if (cart.length === 0) {
    return (
      <section id="empty-cart-view" className="w-full py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-zinc-50 min-h-[70vh] flex flex-col items-center justify-center overflow-x-hidden box-border">
        <div className="max-w-md w-full text-center p-6 sm:p-8 bg-white rounded-2xl border border-gray-150 shadow-sm flex flex-col items-center mx-auto min-w-0">
          <div className="h-14 w-14 rounded-full bg-orange-600/5 text-orange-600 flex items-center justify-center mb-6">
            <ShoppingBag className="h-6 w-6 stroke-[2]" />
          </div>
          <h3 className="text-lg font-sans font-black uppercase tracking-tight text-gray-900 mb-2">
            Your Shopping Bag is Completely Empty
          </h3>
          <p className="text-gray-500 text-xs sm:text-sm font-sans mb-8">
            Take a look around our premium shirts, unwashed selvedge raw denims, and handcrafted suede boots to build your look.
          </p>
          <button
            id="empty-cart-shop-btn"
            onClick={() => setRoute("collections/all")}
            className="w-full bg-gray-950 hover:bg-orange-600 text-white font-sans text-xs font-bold uppercase tracking-[0.2em] py-4 rounded-xl transition-all cursor-pointer shadow-sm"
          >
            Explore Wardrobe
          </button>
        </div>
      </section>
    );
  }

  return (
    <section id="clinza-cart-page" className="w-full py-12 sm:py-16 lg:py-24 px-4 sm:px-6 lg:px-8 bg-zinc-50 min-h-screen text-left overflow-x-hidden box-border">
      <div className="max-w-7xl mx-auto w-full min-w-0">
        <h1 className="text-2xl sm:text-3.5xl font-sans font-black tracking-tight text-gray-950 uppercase mb-8 break-words">
          Your Shopping Bag ({cart.length} {cart.length === 1 ? "item" : "items"})
        </h1>

        {/* PROMOTION NOTIFICATION / PROGRESS BANNER */}
        <div className="mb-8">
          {comboPromo.comboCount === 0 ? (
            <div className="bg-orange-50 border border-orange-200 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
                  <Gift className="h-5 w-5 animate-pulse" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-orange-600 font-mono">
                    CLINZA COMBO PROMOTION
                  </span>
                  <p className="text-xs sm:text-sm font-bold text-gray-950 mt-0.5">
                    {comboPromo.progressMessage}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 font-mono">
                    {comboPromo.tierBadge}
                  </span>
                  <p className="text-xs sm:text-sm font-bold text-gray-950 mt-0.5">
                    {comboPromo.progressMessage}
                  </p>
                </div>
              </div>

              {comboPromo.freeGiftMaxCount > 0 && (
                claimedFreeCount < comboPromo.freeGiftMaxCount ? (
                  <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-sans text-xs font-black uppercase tracking-wider px-5 py-2.5 rounded-xl transition-all cursor-pointer shadow-sm flex items-center gap-2 shrink-0"
                  >
                    <Gift className="h-4 w-4" /> {comboPromo.freeGiftType === "combo_set" ? "Choose FREE Combo Set" : "Choose FREE Shirt/Pant"}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-700 bg-emerald-100 px-3.5 py-1.5 rounded-xl uppercase font-mono">
                    <Check className="h-4 w-4 stroke-[3]" /> FREE Gift Selected
                  </span>
                )
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
          
          {/* LEFT: LIST OF CART ITEMS (8 Columns) */}
          <div className="lg:col-span-8 space-y-4 w-full min-w-0">
            {cart.map((item, idx) => (
              <div
                id={`cart-item-${idx}`}
                key={`${item.product.id}-${idx}`}
                className={`p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row gap-5 items-stretch relative shadow-xs w-full min-w-0 overflow-hidden ${
                  item.isFreeItem
                    ? "bg-emerald-50/40 border-2 border-emerald-300"
                    : "bg-white border border-gray-150"
                }`}
              >
                {/* Product Image */}
                <div className="relative shrink-0 self-center sm:self-auto">
                  <img
                    src={(Array.isArray(item.product?.images) && item.product.images[0]) || ""}
                    alt={item.product?.name || "Product"}
                    className="h-28 w-20 object-cover rounded-lg bg-gray-50 border border-gray-100"
                  />
                  {item.isFreeItem && (
                    <span className="absolute -top-2 -left-2 bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md shadow-xs font-mono">
                      FREE
                    </span>
                  )}
                </div>

                {/* Info and Actions */}
                <div className="flex-1 min-w-0 flex flex-col justify-between py-1 w-full">
                  <div>
                    <div className="flex justify-between items-start gap-4 mb-1">
                      <div>
                        <h3
                          id={`cart-item-name-${idx}`}
                          onClick={() => setRoute(`product/${item.product.slug}`)}
                          className="text-gray-950 hover:text-orange-600 text-xs sm:text-sm font-bold tracking-tight text-left cursor-pointer transition-colors leading-tight line-clamp-2"
                        >
                          {item.product.name}
                        </h3>
                        {item.isFreeItem && (
                          <span className="inline-block text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded uppercase tracking-wider font-mono mt-1">
                            {isComboProduct(item.product) ? "FREE COMBO SET" : "FREE SHIRT / PANT"}
                          </span>
                        )}
                      </div>
                      
                      {/* Price subtotal */}
                      <div className="text-right shrink-0">
                        {item.isFreeItem ? (
                          <div className="flex flex-col items-end">
                            <span className="text-xs line-through text-gray-400 font-serif">
                              ₹{item.product.originalPrice || 2499}
                            </span>
                            <span className="text-sm font-black text-emerald-600 font-serif uppercase">
                              FREE (₹0)
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm font-black text-gray-950 font-serif">
                            ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] sm:text-xs font-bold text-gray-550 mb-3 uppercase tracking-wider font-mono">
                      <span>Color: <strong className="text-gray-800">{item.selectedColor}</strong></span>
                      <span>Size: <strong className="text-gray-800">{formatProductSize(item.selectedSize)}</strong></span>
                      {!item.isFreeItem && (
                        <span>Unit Price: ₹{item.product.price.toLocaleString("en-IN")}</span>
                      )}
                    </div>
                  </div>

                  {/* Qty edit & deletion */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100 sm:border-0 sm:pt-0">
                    {item.isFreeItem ? (
                      <span className="text-[11px] font-bold text-emerald-700 font-mono uppercase bg-emerald-100/80 px-2.5 py-1 rounded-lg">
                        1 Free Unit
                      </span>
                    ) : (
                      <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-gray-50 h-9 w-24 shrink-0">
                        <button
                          id={`qty-dec-${idx}`}
                          onClick={() => onUpdateQty(idx, Math.max(1, item.quantity - 1))}
                          className="w-8 text-center text-sm font-black text-gray-650 hover:bg-gray-150 cursor-pointer focus:outline-none"
                        >
                          -
                        </button>
                        <span className="flex-1 text-center font-mono text-xs font-bold text-gray-900 leading-none">
                          {item.quantity}
                        </span>
                        <button
                          id={`qty-inc-${idx}`}
                          onClick={() => onUpdateQty(idx, item.quantity + 1)}
                          className="w-8 text-center text-xs font-black text-gray-650 hover:bg-gray-150 cursor-pointer focus:outline-none"
                        >
                          +
                        </button>
                      </div>
                    )}

                    <button
                      id={`cart-remove-${idx}`}
                      onClick={() => onRemoveItem(idx)}
                      className="text-red-500 hover:text-red-750 p-2 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider focus:outline-none cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-4 w-4" /> Remove
                    </button>
                  </div>
                </div>

              </div>
            ))}

            {/* CONTINUE GARDEMENT LINK */}
            <button
              id="cart-continue-shopping"
              onClick={() => setRoute("collections/all")}
              className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-zinc-500 hover:text-orange-600 font-mono transition-colors focus:outline-none cursor-pointer pt-3"
            >
              <ArrowLeft className="h-4.5 w-4.5" /> Continue Dressing
            </button>
          </div>

          {/* RIGHT: ORDER SUMMARY PANEL & COUPONS (4 Columns) */}
          <div className="lg:col-span-4 space-y-6 w-full min-w-0">
            
            {/* COUPON INPUT */}
            <div className="bg-white border border-gray-150 p-5 sm:p-6 rounded-2xl shadow-xs w-full min-w-0">
              <h3 className="text-xs font-extrabold tracking-widest text-gray-400 uppercase mb-4 flex items-center gap-1.5">
                <Tag className="h-4.5 w-4.5 text-orange-600" /> Apply Corporate Coupon
              </h3>
              
              {!appliedCoupon ? (
                <div className="flex gap-2 w-full">
                  <input
                    id="cart-coupon-input"
                    type="text"
                    placeholder="CLINZA10, LUXURY20"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="flex-1 min-w-0 border bg-gray-50 border-gray-250 py-2 px-3.5 rounded-lg text-xs font-semibold focus:outline-none focus:border-orange-500 uppercase text-gray-800 placeholder-gray-450"
                  />
                  <button
                    id="cart-coupon-apply"
                    onClick={handleApplyCoupon}
                    className="bg-gray-950 hover:bg-orange-600 text-white font-sans text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    Apply
                  </button>
                </div>
              ) : (
                <div className="bg-green-500/10 border border-green-500/20 p-2.5 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Percent className="h-4 w-4 text-green-600" />
                    <div>
                      <p className="text-xs font-black text-green-755 font-mono">{appliedCoupon} Active</p>
                      <p className="text-[10px] text-green-600 font-medium">Coupon applied successfully</p>
                    </div>
                  </div>
                  <button
                    id="cart-coupon-remove"
                    onClick={handleRemoveCoupon}
                    className="text-[10px] text-red-500 font-bold uppercase hover:underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {couponMsg && (
                <p className={`text-[11px] font-medium leading-normal mt-3 ${
                  couponMsg.status === "success" ? "text-green-600" : "text-red-500"
                }`}>
                  {couponMsg.text}
                </p>
              )}

              <div className="border-t border-gray-100 mt-4 pt-4 space-y-1.5">
                <p className="text-[11px] text-gray-450 uppercase font-black tracking-widest font-mono">Available Coupons:</p>
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] text-gray-700 font-medium font-sans">
                    • <strong>CLINZA10</strong>: 10% Off orders.
                  </span>
                  <span className="text-[11px] text-gray-700 font-medium font-sans">
                    • <strong>LUXURY20</strong>: 20% Off orders above ₹4,000.
                  </span>
                </div>
              </div>
            </div>

            {/* ORDER SUMMARY MATH */}
            <div className="bg-white border border-gray-150 p-5 sm:p-6 rounded-2xl shadow-xs w-full min-w-0">
              <h3 className="text-xs font-extrabold tracking-widest text-gray-400 uppercase mb-4 select-none">
                Order Summary
              </h3>

              {subtotal >= 3000 && comboPromo.currentTier === 0 && (
                <div className="bg-emerald-600/5 border border-emerald-600/10 p-3 rounded-xl text-left mb-4 select-none">
                  <p className="text-[11px] font-black text-emerald-700 uppercase font-mono">⚡ 20% Automatic Savings Applied</p>
                  <p className="text-[10px] text-gray-500 mt-0.5 font-sans">Congrats! Your subtotal is ₹3,000 or more, unlocking a premium 20% automatic discount on this order.</p>
                </div>
              )}

              <div className="space-y-3 pb-4 border-b border-gray-150 text-xs text-gray-650 font-sans font-medium">
                <div className="flex justify-between gap-2">
                  <span>Bag Subtotal</span>
                  <span>₹{subtotal.toLocaleString("en-IN")}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between gap-2 text-emerald-600 font-bold">
                    <span>Discount Savings ({discountPercent}%)</span>
                    <span>- ₹{discountAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span>Standard Integrated GST (0%)</span>
                  <span>₹0</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Delivery Shipping</span>
                  {comboPromo.freeShipping ? (
                    <span className="text-emerald-600 font-bold">
                      FREE <span className="text-[10px] text-gray-400 font-normal line-through ml-1 font-serif">₹120</span>
                    </span>
                  ) : (
                    <span>₹{shippingCharge.toLocaleString("en-IN")}</span>
                  )}
                </div>
                {comboPromo.freeCOD && (
                  <div className="flex justify-between gap-2 text-emerald-600 font-bold">
                    <span>Payment Method</span>
                    <span>FREE COD</span>
                  </div>
                )}
                {comboPromo.freeReturn && (
                  <div className="flex justify-between gap-2 text-emerald-600 font-bold">
                    <span>Return Policy</span>
                    <span>FREE RETURN</span>
                  </div>
                )}
              </div>

              {/* GRAND TOTAL */}
              <div className="flex justify-between items-baseline pt-4 pb-6 select-none">
                <span className="text-xs font-black uppercase tracking-wider text-gray-900">Grand Total</span>
                <span className="text-xl font-black text-gray-950 font-serif">
                  ₹{grandTotal.toLocaleString("en-IN")}
                </span>
              </div>

              {/* SUBMIT */}
              <button
                id="cart-proceed-checkout"
                onClick={handleProceedToCheckout}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-sans text-xs font-extrabold uppercase tracking-[0.25em] py-4 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-orange-550/20"
              >
                Checkout orders <ArrowRight className="h-4.5 w-4.5" />
              </button>

              <p className="text-[10px] text-gray-450 italic text-center block mt-3">
                Secure Cash On Delivery eligibility active. Standard terms apply.
              </p>
            </div>

          </div>

        </div>
      </div>

      {/* Free Product Modal */}
      <FreeProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSelectFreeProduct={(product, color, size) => {
          if (onAddFreeItem) {
            onAddFreeItem(product, color, size);
          }
        }}
        products={getProducts()}
        giftType={comboPromo.freeGiftType}
      />
    </section>
  );
}
