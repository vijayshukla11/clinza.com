/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AlertCircle, ArrowRight, Check, CheckCircle2, Clock, FileText, MapPin, Package, Printer, RefreshCw, Search, ShieldCheck, ShoppingBag, Truck, X } from "lucide-react";
import { Order } from "../types";
import { fetchOrderForTracking } from "../utils";
import { formatProductSize } from "../utils/variantUtils";

const money = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(amount);
const normalOrder = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
const normalPhone = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits.length === 10 ? digits : "";
};
const validContact = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) || (/^\+?[\d\s()-]+$/.test(value.trim()) && !!normalPhone(value));
const matchesOrder = (order: Order, id: string) =>
  !!normalOrder(id) && normalOrder(order.id) === normalOrder(id);
export const getStepIndex = (rawStatus?: string) => {
  const status = (rawStatus || "").trim().toLowerCase().replace(/[\s_-]+/g, " ");
  if (/cancel|return|refund|fail/.test(status)) return -1;
  if (status.includes("out for delivery")) return 4;
  if (status === "delivered") return 5;
  if (/ship|dispatch|in transit|transit/.test(status)) return 3;
  if (/process|pack|ready|fulfill/.test(status)) return 2;
  if (/confirm|verif|accept/.test(status)) return 1;
  if (/place|pend|creat|receiv/.test(status)) return 0;
  return -1;
};

const steps = [
  { title: "Order placed", detail: "Order received", icon: ShoppingBag },
  { title: "Confirmed", detail: "Order verified", icon: ShieldCheck },
  { title: "Packed", detail: "Prepared for dispatch", icon: Package },
  { title: "Shipped", detail: "Handed to courier", icon: Truck },
  { title: "Out for delivery", detail: "On the way", icon: MapPin },
  { title: "Delivered", detail: "Delivery complete", icon: CheckCircle2 }
];
const formatDate = (value?: string) => {
  if (!value || !Number.isFinite(Date.parse(value))) return "";
  return new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
};

export default function TrackOrderPage() {
  const location = useLocation();
  const [orderQuery, setOrderQuery] = useState("");
  const [contactQuery, setContactQuery] = useState("");
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const requestId = useRef(0);

  // Only prefill details from a deliberate order link. Never reveal cached orders by default.
  useEffect(() => {
    requestId.current += 1;
    const params = new URLSearchParams(location.search);
    const state = location.state as { orderId?: string; contact?: string; email?: string } | null;
    setOrderQuery(params.get("orderId") || state?.orderId || "");
    setContactQuery(params.get("contact") || params.get("email") || params.get("phone") || state?.contact || state?.email || "");
    setActiveOrder(null);
    setShowInvoiceModal(false);
    setErrorMsg(null);
    setLoading(false);
    return () => { requestId.current += 1; };
  }, [location.key, location.search, location.state]);

  const resetResult = () => {
    requestId.current += 1;
    setActiveOrder(null);
    setShowInvoiceModal(false);
    setLoading(false);
    setErrorMsg(null);
  };

  const handleTrackSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    resetResult();
    const id = orderQuery.trim(), contact = contactQuery.trim();
    if (!normalOrder(id) || !validContact(contact)) {
      setErrorMsg("Please enter your complete order number and the full email or 10-digit phone number used at checkout.");
      return;
    }
    const seq = ++requestId.current;
    setLoading(true);
    try {
      // The tracking RPC validates the full contact server-side and returns redacted customer fields.
      const order = await fetchOrderForTracking(id, contact);
      if (seq !== requestId.current) return;
      if (order && matchesOrder(order, id)) setActiveOrder(order);
      else setErrorMsg("No matching order found. Check your complete order number and contact details.");
    } catch {
      if (seq === requestId.current) setErrorMsg("We couldn't check the order right now. Please try again.");
    } finally {
      if (seq === requestId.current) setLoading(false);
    }
  };

  const statusIndex = getStepIndex(activeOrder?.status);
  const items = activeOrder?.items || [];
  const totalQuantity = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
  const subtotal = activeOrder?.subtotal ?? (items.length > 0 && items.every(item => typeof item.price === "number" && Number.isFinite(item.price)) ? items.reduce((sum, item) => sum + item.price * (item.quantity || 1), 0) : undefined);
  const shipping = activeOrder?.shippingFee ?? activeOrder?.shipping_fee;
  const discount = activeOrder?.discount;
  const total = activeOrder?.totalAmount;
  const hasTotal = typeof total === "number" && Number.isFinite(total);
  const history = [...(activeOrder?.trackingHistory || [])].sort((a,b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  return (
    <section id="clinza-track-order-page" className="min-h-screen bg-[#f7f4ef] text-[#292321] px-4 py-7 sm:px-8 sm:py-12 text-left">
      <div className="max-w-5xl mx-auto space-y-5 sm:space-y-7">
        <header className="overflow-hidden rounded-2xl bg-[#542333] text-[#fffaf0] p-6 sm:p-10 flex items-center justify-between gap-8">
          <div>
            <p className="text-[10px] font-semibold tracking-[.24em] uppercase text-[#ead3c1]">CLINZA / ORDER JOURNEY</p>
            <h1 className="font-serif text-3xl sm:text-5xl mt-2">Track your order.</h1>
            <p className="text-sm mt-3 max-w-lg leading-relaxed text-[#f0dfd6]">From the moment you place your order to delivery, check the latest recorded update here.</p>
          </div>
          <div className="hidden sm:grid shrink-0 size-24 place-items-center rounded-full border border-white/25 bg-white/5"><Truck className="size-11" strokeWidth={1.15} /></div>
        </header>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
          <h2 className="font-serif text-xl mb-4">Find your package</h2>
          <form onSubmit={handleTrackSubmit} className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-4 items-end">
            <div>
              <label htmlFor="track-order-input" className="block text-xs text-stone-700 font-semibold mb-2">Order number</label>
              <input id="track-order-input" type="text" placeholder="Your complete order number" value={orderQuery}
                onChange={e => { resetResult(); setOrderQuery(e.target.value); }} required autoComplete="off"
                className="w-full h-12 rounded-xl bg-stone-50 border border-stone-200 px-3.5 text-sm focus:border-[#762b3c] focus:outline-none" />
            </div>
            <div>
              <label htmlFor="track-contact-input" className="block text-xs text-stone-700 font-semibold mb-2">Email or phone number</label>
              <input id="track-contact-input" type="text" placeholder="Email or 10-digit phone" value={contactQuery}
                onChange={e => { resetResult(); setContactQuery(e.target.value); }} required autoComplete="off"
                className="w-full h-12 rounded-xl bg-stone-50 border border-stone-200 px-3.5 text-sm focus:border-[#762b3c] focus:outline-none" />
            </div>
            <button id="track-order-submit" type="submit" disabled={loading} className="flex justify-center items-center gap-2 rounded-full bg-[#542333] text-white px-7 h-12 text-sm font-bold hover:bg-[#762b3c] disabled:opacity-70">
              {loading ? <RefreshCw className="size-4 animate-spin" /> : <Search className="size-4" />}{loading ? "Checking…" : "Track order"}
            </button>
          </form>
          <p className="mt-4 text-xs text-stone-500 flex items-center gap-2"><ShieldCheck className="size-4 shrink-0" /> Use the exact contact details associated with your order.</p>
          {errorMsg && <div role="alert" className="mt-4 bg-red-50 border border-red-200 text-red-900 rounded-xl p-3 text-sm flex items-start gap-2"><AlertCircle className="size-4 mt-0.5 shrink-0" />{errorMsg}</div>}
        </div>

        {!activeOrder && <div className="rounded-2xl bg-[#eee6da] border border-[#e5d8c8] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] tracking-[.2em] font-semibold text-[#762b3c] uppercase">THE COMBO EDIT</p>
            <h2 className="text-xl font-serif mt-1">Shop your next look. Get 10% off one combo.</h2>
            <p className="text-xs mt-1.5 text-stone-600">Automatic single-combo discount. Offers cannot be combined.</p>
          </div>
          <Link to="/collections/shirt-pant-combos" className="rounded-full bg-white border border-stone-300 px-5 py-3 font-semibold text-xs text-[#542333] inline-flex items-center gap-2">Grab the offer <ArrowRight className="size-4"/></Link>
        </div>}

        {activeOrder && <>
          <article className="rounded-2xl bg-white border border-stone-200 p-5 sm:p-7">
            <div className="flex flex-wrap gap-3 items-start justify-between mb-6">
              <div>
                <p className="text-[10px] uppercase tracking-widest font-semibold text-[#762b3c]">Order {activeOrder.id}</p>
                <h2 className="font-serif text-2xl sm:text-3xl mt-1">{activeOrder.status || "Status not available"}</h2>
                {formatDate(activeOrder.createdAt) && <p className="mt-1 text-xs text-stone-500">Placed {formatDate(activeOrder.createdAt)}</p>}
              </div>
              {hasTotal && <button id="track-view-invoice-btn" type="button" onClick={() => setShowInvoiceModal(true)} className="flex items-center gap-2 border border-stone-200 rounded-full px-4 py-2.5 text-xs font-semibold hover:bg-stone-50"><FileText className="size-4" /> View invoice</button>}
            </div>
            {statusIndex >= 0 ? (
              <ol className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {steps.map((step, index) => {
                  const Icon = step.icon, done = index < statusIndex, current = index === statusIndex, reached = index <= statusIndex;
                  return (
                    <li key={step.title} aria-current={current ? "step" : undefined} className={`flex sm:flex-col sm:items-center sm:text-center items-center rounded-xl p-3 gap-3 border ${current ? "border-[#762b3c] bg-[#f6ecea]" : done ? "border-emerald-100 bg-emerald-50" : "border-stone-100 bg-stone-50"}`}>
                      <span className={`size-9 shrink-0 rounded-full grid place-items-center ${current ? "bg-[#542333] text-white" : done ? "bg-emerald-700 text-white" : "bg-stone-200 text-stone-500"}`}>{done ? <Check className="size-4" /> : <Icon className="size-4" />}</span>
                      <div><p className={`font-semibold text-xs ${reached ? "text-stone-900" : "text-stone-500"}`}>{step.title}</p>{reached && <p className="text-[10px] mt-1 text-stone-500">{current ? "Current status" : "Completed"}</p>}</div>
                    </li>
                  );
                })}
              </ol>
            ) : <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 flex gap-3 text-sm"><AlertCircle className="size-5 shrink-0" />No active delivery progress is shown for this order status.</div>}
            {(activeOrder.trackingNumber || activeOrder.courierPartner) && <div className="mt-5 rounded-xl bg-stone-50 p-4 grid sm:grid-cols-2 gap-3 text-sm">
              {activeOrder.courierPartner && <div><p className="text-xs text-stone-500">Courier</p><p className="font-semibold">{activeOrder.courierPartner}</p></div>}
              {activeOrder.trackingNumber && <div><p className="text-xs text-stone-500">Tracking number</p><p className="font-semibold break-all">{activeOrder.trackingNumber}</p></div>}
            </div>}
            {history.length > 0 && <div className="mt-6">
              <h3 className="text-sm font-semibold mb-3">Recorded updates</h3>
              <ol className="border-l border-stone-300 ml-2 space-y-3">
                {history.map((record,index) => <li key={`${record.timestamp}-${index}`} className="relative pl-5 text-xs text-stone-700"><span className="absolute left-[-5px] top-1 rounded-full size-2 bg-[#762b3c]" /><p className="font-semibold">{record.status}</p>{record.description && <p className="mt-0.5">{record.description}</p>}{formatDate(record.timestamp) && <p className="text-stone-500 mt-0.5">{formatDate(record.timestamp)}</p>}</li>)}
              </ol>
            </div>}
          </article>
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-5">
            <article className="rounded-2xl bg-white border border-stone-200 p-5 sm:p-6 min-w-0">
              <h2 className="font-serif text-2xl mb-4">Your items ({totalQuantity})</h2>
              <div className="divide-y divide-stone-200">
                {items.map((item,index) => <div key={index} className="flex items-center gap-3 py-3">
                  <div className="w-14 aspect-[3/4] shrink-0 grid place-items-center rounded-lg overflow-hidden bg-stone-100">{item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : <Package className="size-5 text-stone-400" />}</div>
                  <div className="flex-1 min-w-0"><p className="font-semibold text-sm break-words">{item.name}</p>{item.color && <p className="text-xs text-stone-600 mt-1">Colour: {item.color}</p>}<p className="text-xs text-stone-600">{formatProductSize(item.size || "Standard")} · Qty {item.quantity || 1}</p></div>
                  {typeof item.price === "number" && Number.isFinite(item.price) && <strong className="text-sm shrink-0">{money(item.price * (item.quantity || 1))}</strong>}
                </div>)}
              </div>
            </article>
            <article className="rounded-2xl bg-white border border-stone-200 p-5 sm:p-6">
              <h2 className="font-serif text-2xl mb-4">Order summary</h2>
              <div className="space-y-3 text-sm">
                {subtotal !== undefined && <p className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></p>}
                {shipping !== undefined && <p className="flex justify-between"><span>Delivery</span><span>{money(shipping)}</span></p>}
                {discount !== undefined && discount > 0 && <p className="flex justify-between text-emerald-700"><span>Discount</span><span>−{money(discount)}</span></p>}
                {hasTotal && <p className="flex justify-between border-t border-stone-200 pt-4 font-semibold"><span>Total</span><span>{money(total)}</span></p>}
                {!hasTotal && subtotal === undefined && <p className="text-xs text-stone-500">Financial details are not available for this order.</p>}
                {activeOrder.paymentMethod && <p className="text-xs text-stone-600">Payment: {activeOrder.paymentMethod === "COD" ? "Cash on delivery" : activeOrder.paymentMethod}</p>}
                {activeOrder.paymentStatus && <p className="text-xs text-stone-600">Payment status: {activeOrder.paymentStatus}</p>}
              </div>
            </article>
          </div>
        </>}
      </div>

      {showInvoiceModal && activeOrder && hasTotal && <div className="fixed inset-0 z-[100] bg-black/60 p-4 flex items-center justify-center" role="dialog" aria-modal="true" aria-label="Order invoice">
        <div id="clinza-order-invoice" className="w-full max-w-xl bg-white rounded-2xl p-6 sm:p-8 max-h-[90vh] overflow-auto">
          <div className="flex justify-between items-start mb-4"><div><p className="uppercase tracking-widest text-xs">CLINZA</p><h2 className="font-serif text-2xl">Order invoice</h2><p className="text-xs mt-1">{activeOrder.id}</p></div><button aria-label="Close invoice" type="button" onClick={() => setShowInvoiceModal(false)}><X className="size-5" /></button></div>
          <div className="text-xs text-stone-600 border-y py-3 border-stone-200">
            {activeOrder.customer?.name && <strong className="text-stone-900">Billed to: {activeOrder.customer.name}</strong>}
            <p>{[activeOrder.customer?.address, activeOrder.customer?.city, activeOrder.customer?.state, activeOrder.customer?.pincode].filter(Boolean).join(", ")}</p>
            <p>{formatDate(activeOrder.createdAt)}</p>
          </div>
          <div className="divide-y divide-stone-200">{items.map((item, index) => <div key={index} className="flex gap-3 justify-between py-3 text-sm"><div className="min-w-0"><p className="font-semibold break-words">{item.name}</p><p className="text-xs text-stone-600">{item.color} · {formatProductSize(item.size || "Standard")} · Qty {item.quantity || 1}</p></div>{typeof item.price === "number" && Number.isFinite(item.price) && <strong className="shrink-0">{money(item.price * (item.quantity || 1))}</strong>}</div>)}</div>
          <div className="border-t border-stone-200 space-y-2 pt-4 text-sm">{subtotal !== undefined && <p className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></p>}{shipping !== undefined && <p className="flex justify-between"><span>Shipping</span><span>{money(shipping)}</span></p>}{discount !== undefined && discount > 0 && <p className="flex justify-between"><span>Discount</span><span>−{money(discount)}</span></p>}{hasTotal && <p className="flex justify-between font-semibold"><span>Total</span><span>{money(total)}</span></p>}</div>
          <button type="button" onClick={() => window.print()} className="mt-5 print:hidden flex items-center gap-2 bg-[#542333] text-white rounded-full px-5 py-3 text-sm font-semibold"><Printer className="size-4" /> Print invoice</button>
        </div>
      </div>}
    </section>
  );
}
