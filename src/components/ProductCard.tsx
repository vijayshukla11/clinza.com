/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Heart, Eye, ShoppingCart, MessageCircleCode, CheckCircle, Flame, Star, ShieldAlert, Zap, ShoppingBag } from "lucide-react";
import { Product } from "../types";

interface ProductCardProps {
  key?: string;
  product: Product;
  onProductClick: (product: Product) => void;
  onAddToWishlist: (product: Product) => void;
  onAddToCart: (product: Product, color: string, size: string, quantity?: number) => void;
  wishlistIds: string[];
  onOpenQuickView: (product: Product) => void;
  setRoute: (route: string) => void;
  idPrefix?: string;
}

import { comboSizeOptions, isDualSizeProduct } from "../utils/variantUtils";
export function outfitColors(product: Product) {
  const shirt = product.specifications?.find((spec) => /shirt.*colou?r/i.test(spec.label))?.value;
  const pant = product.specifications?.find((spec) => /(?:pant|trouser|jean).*colou?r/i.test(spec.label))?.value;
  const pair = product.colors?.[0]?.name?.split(/\s*(?:\/|\||\+|&)\s{0,}/).filter(Boolean);
  const name = product.name.replace(/^shirt\s*&\s*pant\s*combo\s*\d+\s*[-–:]\s{0,}/i, "");
  return {
    shirt: shirt || (pair?.length === 2 ? pair[0] : "") || "",
    pant: pant || (pair?.length === 2 ? pair[1] : "") || "",
    label: product.colors?.map((c) => c.name).join(", ") || name,
  };
}

export default function ProductCard({
  product,
  onProductClick,
  onAddToWishlist,
  onAddToCart,
  wishlistIds,
  onOpenQuickView,
  setRoute,
  idPrefix
}: ProductCardProps) {
  const [hovered, setHovered] = useState(false);
  const isInWishlist = wishlistIds.includes(product.id);
  const prefix = idPrefix ? `${idPrefix}-` : "";
  const dualSize = isDualSizeProduct(product);
  
  const discountPercent = Math.round(
    ((product.originalPrice - product.price) / product.originalPrice) * 100
  );

  // Generate customized WhatsApp concierge order link
  const buildWhatsAppLink = () => {
    const itemColor = (Array.isArray(product.colors) && product.colors[0]?.name) || "Default";
    const itemSize = (Array.isArray(product.sizes) && product.sizes[0]) || "M";
    const itemUrl = `${window.location.origin}/product/${product.slug || product.id}`;
    const mainImg = (Array.isArray(product.images) && product.images[0]) || "";

    const text = `Hello Clinza Team,

I would like to place an order.

Product: ${product.name}
Color: ${itemColor}
Size: ${itemSize}
Quantity: 1
Price: ₹${product.price.toLocaleString("en-IN")}
Product Image: ${mainImg}

Please confirm availability. Link: ${itemUrl}`;

    return `https://wa.me/917208572688?text=${encodeURIComponent(text)}`;
  };

  const handleBuyNow = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (dualSize) { onProductClick(product); return; }
    const itemColor = (Array.isArray(product.colors) && product.colors[0]?.name) || "Default";
    const itemSize = (Array.isArray(product.sizes) && product.sizes[0]) || "M";
    onAddToCart(product, itemColor, itemSize);
    setRoute("checkout");
  };

  const displayImage = (hovered 
    ? (product.hoverImage || (Array.isArray(product.images) && product.images[1]) || (Array.isArray(product.images) && product.images[0]) || "") 
    : ((Array.isArray(product.images) && product.images[0]) || "")
  );

  const mainImageAlt = (Array.isArray(product.images) && product.images[0] && product.imageAltTexts?.[product.images[0]]) || product.name || "Product";

  if (dualSize) {
    const pair = outfitColors(product);
    const sizeOptions = comboSizeOptions(product);
    const hasStock = product.stockStatus !== "Out of Stock" && (product.stockQuantity ?? 0) > 0;
    const offerPrice = product.price - Math.round(product.price * 0.1);
    const goToProduct = () => {
      onProductClick(product);
      window.scrollTo({ top: 0 });
    };
    const lookNumber = product.sku?.match(/(?:OUT-)(\d+)/i)?.[1];

    return (
      <article id={`${prefix}prod-card-${product.id}`} className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#e5e0d7] bg-white text-left shadow-sm transition-shadow hover:shadow-lg">
        <div className="relative aspect-[3/4] overflow-hidden bg-[#eee8de]">
          <button type="button" onClick={goToProduct} aria-label={`View ${product.name}`} className="absolute inset-0 h-full w-full cursor-pointer">
            <img src={product.images?.[0] || ""} alt={mainImageAlt} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035]" />
          </button>
          <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-[#772c32] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white sm:left-3 sm:top-3 sm:text-xs">10% OFF*</span>
          <button type="button" aria-label={isInWishlist ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={isInWishlist} onClick={() => onAddToWishlist(product)}
            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm transition hover:bg-[#f3e7e4] sm:right-3 sm:top-3 sm:h-10 sm:w-10">
            <Heart className={`h-4 w-4 ${isInWishlist ? "fill-[#772c32] text-[#772c32]" : "text-[#332522]"}`} />
          </button>
          {!hasStock && <span className="pointer-events-none absolute bottom-2 left-2 right-2 rounded-md bg-white/95 px-2 py-1.5 text-center text-[10px] font-semibold leading-tight text-[#772c32] sm:text-xs">Availability on request</span>}
        </div>
        <div className="flex flex-1 flex-col gap-3 p-3 sm:p-4">
          <div>
            <p className="mb-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#907765] sm:text-[10px]">{lookNumber ? `LOOK ${lookNumber}` : "THE OUTFIT EDIT"} · Shirt + pant</p>
            <button id={`${prefix}card-name-btn-${product.id}`} type="button" onClick={goToProduct} className="block min-h-[2.6em] text-left font-serif text-[15px] font-semibold leading-snug text-[#2d1c18] hover:text-[#772c32] sm:text-lg">
              {pair.shirt && pair.pant ? `${pair.shirt} & ${pair.pant}` : pair.label}
            </button>
          </div>
          <div className="space-y-1 rounded-md bg-[#f8f5ef] px-2.5 py-2 text-[11px] leading-snug text-[#473933] sm:text-xs">
            {pair.shirt && pair.pant ? <>
              <div><span className="font-semibold text-stone-600">Shirt:</span> {pair.shirt}</div>
              <div><span className="font-semibold text-stone-600">Pant:</span> {pair.pant}</div>
            </> : <div><span className="font-semibold text-stone-600">Colour:</span> {pair.label}</div>}
            {sizeOptions.shirts.length > 0 && <div><span className="font-semibold text-stone-600">Shirt size:</span> {sizeOptions.shirts.join(", ")}</div>}
            {sizeOptions.waists.length > 0 && <div><span className="font-semibold text-stone-600">Waist:</span> {sizeOptions.waists.join(", ")} in</div>}
          </div>
          <div className="mt-auto">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-base font-bold text-[#30221e] sm:text-xl">₹{offerPrice.toLocaleString("en-IN")}</span>
              <span className="text-[11px] text-stone-500 line-through sm:text-sm">₹{product.price.toLocaleString("en-IN")}</span>
            </div>
            <p className="mb-2.5 text-[10px] leading-tight text-[#772c32] sm:text-xs">*Single-combo offer at checkout</p>
            <button id={`${prefix}card-choose-combo-${product.id}`} type="button" onClick={goToProduct}
              className="flex min-h-11 w-full cursor-pointer items-center justify-center rounded-md bg-[#772c32] px-2 py-2.5 text-center text-[11px] font-semibold leading-tight text-white transition-colors hover:bg-[#4f2023] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#772c32] sm:text-sm">{hasStock ? "Grab it · Choose sizes" : "Choose sizes · Check stock"}</button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div
      id={`${prefix}prod-card-${product.id}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group bg-white rounded-none overflow-hidden transition-all duration-300 border border-gray-200 hover:border-black flex flex-col justify-between text-left"
    >
      {/* UPPER IMAGE SECTION */}
      <div
        onClick={(e) => {
          e.stopPropagation();
          console.log(`[CLICK]\nid: ${product.id}\nslug: ${product.slug}\nname: ${product.name}`);
          onProductClick(product);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        className="cursor-pointer relative aspect-[3/4] overflow-hidden bg-gray-50 flex items-center justify-center"
      >
        <img
          src={displayImage}
          alt={mainImageAlt}
          className="h-full w-full object-cover object-center transition-all duration-700 ease-out"
          loading="lazy"
        />

        {/* ACCENT LABELS ROW */}
        <div className="absolute top-3 left-3 flex flex-col gap-1 z-10 pointer-events-none">
          {product.trendingRank !== undefined && product.trendingRank !== null && product.trendingRank <= 20 && (
            <div className={`font-mono text-[9px] font-black tracking-wider px-2.5 py-1.2 rounded-md flex items-center gap-1 shadow-md text-white ${
              product.trendingRank === 1 
                ? "bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-600 border border-amber-300 animate-pulse" 
                : product.trendingRank === 2
                ? "bg-gradient-to-r from-zinc-700 via-zinc-600 to-zinc-800 border border-zinc-400"
                : product.trendingRank === 3
                ? "bg-gradient-to-r from-amber-800 via-amber-700 to-amber-900 border border-amber-600"
                : "bg-black/90 backdrop-blur-md border border-white/20"
            }`}>
              <Flame className="h-3 w-3 text-amber-300" />
              <span>#{product.trendingRank} {product.demandBadge || (product.trendingRank === 1 ? "NO.1 HIGH DEMAND" : "TOP DEMAND")}</span>
            </div>
          )}
          {product.isTrending && (!product.trendingRank || product.trendingRank > 20) && (
            <div className="bg-red-650 text-white font-mono text-[8px] font-black tracking-widest px-2.5 py-1.2 rounded-none flex items-center gap-1 shadow-xs">
              <Flame className="h-3 w-3" /> TRENDING
            </div>
          )}
          {product.isNewArrival && (
            <div className="bg-[#F27D26] text-black font-mono text-[8px] font-black tracking-widest px-2.5 py-1.2 rounded-none shadow-xs">
              NEW ARRIVAL
            </div>
          )}
          {discountPercent > 0 && (
            <div className="bg-gray-950 text-white font-mono text-[8px] font-black tracking-widest px-2.5 py-1.2 rounded-none shadow-xs">
              {discountPercent}% OFF
            </div>
          )}
        </div>

        {/* RE-ALIGNMENT ACTIONS DRAWER */}
        <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity z-10 flex items-center justify-center gap-1.5">
          {/* QUICK VIEW */}
          <button
            id={`${prefix}card-quickview-${product.id}`}
            onClick={(e) => {
              e.stopPropagation();
              if (dualSize) { onProductClick(product); return; }
              onOpenQuickView(product);
            }}
            className="p-3 bg-white text-gray-950 hover:bg-[#F27D26] hover:text-black rounded-none transition-all duration-300 shadow-sm focus:outline-none cursor-pointer"
            title="Quick View"
          >
            <Eye className="h-4 w-4" />
          </button>
          
          {/* DIRECT ADD CART */}
          {product.stockStatus !== "Out of Stock" && (
            <button
              id={`${prefix}card-addcart-${product.id}`}
              onClick={(e) => {
                e.stopPropagation();
                const itemColor = (Array.isArray(product.colors) && product.colors[0]?.name) || "Default";
                const itemSize = (Array.isArray(product.sizes) && product.sizes[0]) || "M";
                if (dualSize) { onProductClick(product); return; }
                onAddToCart(product, itemColor, itemSize);
              }}
              className="p-3 bg-white text-gray-950 hover:bg-black hover:text-white rounded-none transition-all duration-300 shadow-sm focus:outline-none cursor-pointer"
              title="Add to Cart"
            >
              <ShoppingCart className="h-4 w-4" />
            </button>
          )}

          {/* WISHLIST HEART */}
          <button
            id={`${prefix}card-wishlist-${product.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onAddToWishlist(product);
            }}
            className="p-3 bg-white text-gray-950 hover:bg-red-500 hover:text-white rounded-none transition-all duration-300 shadow-sm focus:outline-none cursor-pointer"
            title="Add to Wishlist"
          >
            <Heart className={`h-4 w-4 ${isInWishlist ? "fill-red-600 stroke-red-600 text-white" : ""}`} />
          </button>
        </div>

        {/* STOCK STATE RIBBON */}
        {product.stockStatus === "Out of Stock" ? (
          <div className="absolute bottom-0 left-0 w-full bg-red-600 text-white text-[9px] font-bold text-center py-1.5 uppercase text-nowrap select-none tracking-widest">
            {dualSize ? "Availability on request" : "Out of Stock"}
          </div>
        ) : product.stockStatus === "Low Stock" ? (
          <div className="absolute bottom-0 left-0 w-full bg-orange-600 text-white text-[9px] font-bold text-center py-1.2 uppercase text-nowrap select-none flex items-center justify-center gap-1 tracking-widest border-t border-orange-550">
            <ShieldAlert className="h-3 w-3" /> Low Stock
          </div>
        ) : null}
      </div>

      {/* LOWER DATA PANEL */}
      <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between text-left">
        <div>
          {/* CATEGORY & STAR RATINGS */}
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[9px] sm:text-[10px] font-black font-mono tracking-widest text-[#F27D26] uppercase truncate max-w-[60%]">
              {product.category}
            </span>
            {(!dualSize || (product.reviewsCount ?? product.reviews?.length ?? 0) > 0) && <div className="flex items-center gap-1 bg-yellow-500/5 px-1.5 py-0.5 border border-yellow-500/10 rounded-xs">
              <Star className="h-3 w-3 fill-yellow-500 text-yellow-500 shrink-0" />
              <span className="text-[9px] font-bold text-yellow-750 font-mono leading-none">{product.rating}</span>
              <span className="text-[8px] text-gray-400 font-mono">({product.reviewsCount ?? product.reviews?.length ?? 0})</span>
            </div>}
          </div>

          {/* PRODUCT NAME HEADLINE */}
          <button
            id={`${prefix}card-name-btn-${product.id}`}
            onClick={(e) => {
              e.stopPropagation();
              console.log(`[CLICK]\nid: ${product.id}\nslug: ${product.slug}\nname: ${product.name}`);
              onProductClick(product);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="text-gray-950 hover:text-[#F27D26] text-xs sm:text-sm tracking-tight leading-snug line-clamp-1 block font-serif font-bold transition-colors focus:outline-none cursor-pointer text-left"
          >
            {product.name}
          </button>

          {/* SHORT DESCRIPTION */}
          {(product.shortDescription || product.description) && (
            <p className="text-[10px] sm:text-xs text-gray-500 line-clamp-1 mt-0.5 font-sans">
              {product.shortDescription || product.description}
            </p>
          )}

          {/* PRICING DETAIL */}
          <div className="flex items-baseline gap-1.5 sm:gap-2.5 mt-2">
            <span className="text-xs sm:text-sm font-bold text-gray-950">
              ₹{product.price.toLocaleString("en-IN")}
            </span>
            {product.originalPrice > product.price && (
              <>
                <span className="text-[10px] sm:text-xs text-gray-400 line-through font-normal">
                  ₹{product.originalPrice.toLocaleString("en-IN")}
                </span>
                <span className="text-[8px] sm:text-[10px] font-bold text-green-600 font-mono">
                  ({discountPercent}% OFF)
                </span>
              </>
            )}
          </div>
        </div>

        {/* BOTTOM ORDER WORKFLOW GATES */}
        <div className="mt-2 pt-2 border-t border-gray-100 flex flex-col gap-1.5">
          {dualSize ? (
            <button type="button" id={`${prefix}card-choose-combo-${product.id}`} onClick={(e) => { e.stopPropagation(); onProductClick(product); window.scrollTo({top: 0}); }}
              className="w-full bg-black text-white rounded-lg h-9 text-xs font-bold uppercase tracking-wider hover:bg-zinc-800">Choose shirt &amp; pant sizes</button>
          ) : product.stockStatus !== "Out of Stock" ? (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  id={`${prefix}card-buy-now-${product.id}`}
                  onClick={(e) => handleBuyNow(e)}
                  className="bg-gradient-to-r from-[#5B1824] via-[#43101A] to-zinc-900 hover:from-black hover:to-black text-white font-sans text-[10px] sm:text-[11px] font-bold uppercase tracking-tight h-8 sm:h-8.5 px-1 sm:px-2 rounded-lg transition-all duration-200 cursor-pointer flex items-center justify-center gap-1 text-center shadow-2xs hover:shadow-sm active:scale-95 whitespace-nowrap overflow-hidden"
                >
                  <Zap className="h-3 w-3 text-amber-300 shrink-0" />
                  <span className="whitespace-nowrap">Buy Now</span>
                </button>
                <button
                  id={`${prefix}card-add-to-cart-${product.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    const itemColor = (Array.isArray(product.colors) && product.colors[0]?.name) || "Default";
                    const itemSize = (Array.isArray(product.sizes) && product.sizes[0]) || "M";
                    if (dualSize) { onProductClick(product); return; }
                    onAddToCart(product, itemColor, itemSize);
                  }}
                  className="bg-white hover:bg-zinc-900 border border-zinc-300 hover:border-zinc-900 text-zinc-900 hover:text-white font-sans text-[10px] sm:text-[11px] font-bold uppercase tracking-tight h-8 sm:h-8.5 px-1 sm:px-2 rounded-lg transition-all duration-200 cursor-pointer flex items-center justify-center gap-1 text-center shadow-2xs active:scale-95 group/btn whitespace-nowrap overflow-hidden"
                >
                  <ShoppingBag className="h-3 w-3 text-zinc-600 group-hover/btn:text-white transition-colors shrink-0" />
                  <span className="whitespace-nowrap">Add to Bag</span>
                </button>
              </div>
              <a
                id={`${prefix}card-wa-order-${product.id}`}
                onClick={(e) => e.stopPropagation()}
                href={buildWhatsAppLink()}
                target="_blank"
                rel="noreferrer"
                className="w-full bg-emerald-50 hover:bg-[#126b2b] border border-emerald-200 hover:border-[#126b2b] text-[#126b2b] hover:text-white font-sans text-[10px] sm:text-[11px] font-bold uppercase tracking-normal h-7.5 sm:h-8 rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5 active:scale-95 shadow-2xs whitespace-nowrap"
              >
                <img 
                  src="https://i.postimg.cc/fVFPc5Mf/image.png" 
                  onError={(e) => { e.currentTarget.src = "https://i.postimg.cc/Vr6DJmCQ/image.png"; }}
                  alt="WhatsApp" 
                  className="h-3.5 w-3.5 object-contain rounded-full shrink-0"
                /> 
                <span className="whitespace-nowrap">WhatsApp Order</span>
              </a>
            </>
          ) : (
            <button
              id={`${prefix}card-outstock-btn-${product.id}`}
              disabled
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-stone-100 border border-stone-200 text-stone-400 font-sans text-[10px] font-bold uppercase tracking-wider h-8 rounded-lg cursor-not-allowed select-none flex items-center justify-center text-center whitespace-nowrap"
            >
              Sold Out
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
