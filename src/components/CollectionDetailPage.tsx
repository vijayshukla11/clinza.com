/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, ArrowLeft, Filter, SlidersHorizontal, Package, RefreshCw } from "lucide-react";
import { CollectionsService, CollectionItem, ProductsService, CategoriesService } from "../services/supabaseService";
import { Product } from "../types";
import { isProductInCollection, COLLECTION_ALIASES } from "../utils/productMatcher";
import { updateCollectionSeoTags, resetSeoMetaTagsToDefault } from "../utils/seoUtils";
import ProductCard, { outfitColors } from "./ProductCard";
import NotFoundPage from "./NotFoundPage";

interface CollectionDetailPageProps {
  slug: string;
  setRoute: (route: string) => void;
  onAddToCart?: (product: Product, color: string, size: string, quantity?: number) => void;
  onAddToWishlist?: (product: Product) => void;
  wishlistIds?: string[];
  onOpenQuickView?: (product: Product) => void;
}

export default function CollectionDetailPage({
  slug,
  setRoute,
  onAddToCart,
  onAddToWishlist,
  wishlistIds = [],
  onOpenQuickView
}: CollectionDetailPageProps) {
  const [collection, setCollection] = useState<CollectionItem | null>(null);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Sorting and filtering state
  const [sortBy, setSortBy] = useState<string>("featured");
  const [maxPrice, setMaxPrice] = useState<number>(4999);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [colorQuery, setColorQuery] = useState("");
  const [pantStyle, setPantStyle] = useState("all");

  useEffect(() => {
    let isMounted = true;

    async function loadCollectionData() {
      setLoading(true);
      try {
        const [cols, cats, prods] = await Promise.all([
          CollectionsService.getAll(),
          CategoriesService.getAll(),
          ProductsService.getAll()
        ]);

        if (isMounted) {
          const normSlug = (slug || "").toLowerCase().trim();
          setAllProducts(prods || []);

          // Find standard collection or category by slug or id
          const matched = (cols || []).find(
            (c) =>
              (c.slug && c.slug.toLowerCase() === normSlug) ||
              (c.id && c.id.toLowerCase() === normSlug) ||
              (c.name && c.name.toLowerCase().replace(/\s+/g, "-") === normSlug)
          ) || (cats || []).find(
            (c) =>
              (c.slug && c.slug.toLowerCase() === normSlug) ||
              (c.id && c.id.toLowerCase() === normSlug) ||
              (c.name && c.name.toLowerCase().replace(/\s+/g, "-") === normSlug)
          );

          if (matched) {
            setCollection(matched as any);
            updateCollectionSeoTags(matched as any);
          } else {
            // Fallback object for unmapped/dynamic category slugs like "all", "shirts", "jeans"
            const fallbackName =
              normSlug === "all"
                ? "All Wardrobe Products"
                : normSlug
                    .split("-")
                    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                    .join(" ");

            const fallbackDesc = `Explore our complete range of ${fallbackName.toLowerCase()} crafted with premium fabrics and sartorial precision.`;

            const fallbackObj = {
              id: normSlug,
              name: fallbackName,
              slug: normSlug,
              description: fallbackDesc,
              banner: "https://vdtbquxxpikniarmjpai.supabase.co/storage/v1/object/public/products/slider/combo%20collection%20linen%20set.png",
              thumbnail: "https://vdtbquxxpikniarmjpai.supabase.co/storage/v1/object/public/products/slider/combo%20collection%20linen%20set.png",
              isActive: true,
              displayOrder: 99
            };

            setCollection(fallbackObj);
            updateCollectionSeoTags(fallbackObj);
          }
        }
      } catch (e) {
        console.error("Error loading collection detail page:", e);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadCollectionData();

    // Listen to real-time CMS updates
    const handleUpdate = () => {
      loadCollectionData();
    };
    window.addEventListener("clinza_collections_updated", handleUpdate);
    window.addEventListener("clinza_categories_updated", handleUpdate);

    return () => {
      isMounted = false;
      window.removeEventListener("clinza_collections_updated", handleUpdate);
      window.removeEventListener("clinza_categories_updated", handleUpdate);
    };
  }, [slug]);

  // Dynamically update OpenGraph and Twitter SEO meta tags on collection load and clean up on unmount
  useEffect(() => {
    if (collection) {
      updateCollectionSeoTags(collection);
    }
    return () => {
      resetSeoMetaTagsToDefault();
    };
  }, [collection]);

  // Filter products matching collection slug
  let filteredProducts = allProducts.filter((p) => {
    if (inStockOnly && p.stockQuantity === 0) return false;
    if (p.price > maxPrice) return false;

    return isProductInCollection(p, slug, collection);
  });

  // Sort products
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === "rank") {
      const rankA = a.trendingRank !== undefined && a.trendingRank !== null ? a.trendingRank : 999;
      const rankB = b.trendingRank !== undefined && b.trendingRank !== null ? b.trendingRank : 999;
      return rankA - rankB;
    }
    if (sortBy === "price-low") return a.price - b.price;
    if (sortBy === "price-high") return b.price - a.price;
    if (sortBy === "rating") return b.rating - a.rating;
    if (sortBy === "newest") return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
    return 0; // featured
  });

  const bannerImg =
    collection?.banner ||
    collection?.thumbnail ||
    collection?.image ||
    "https://vdtbquxxpikniarmjpai.supabase.co/storage/v1/object/public/products/slider/combo%20collection%20linen%20set.png";

  if (slug === "shirt-pant-combos") {
    const outfits = allProducts.filter((p) => isProductInCollection(p, slug, collection));
    const photos = outfits.filter((p) => p.images?.[0]);
    const featurePhotos = [photos[6] || photos[0], photos[19] || photos[1], photos[31] || photos[2]].filter(Boolean);
    const isDenim = (p: Product) => /\b(?:jeans|denim)\b/i.test(p.name + " " + outfitColors(p).pant + " " + (p.shortDescription || ""));
    const results = sortedProducts.filter((p) => {
      const colors = outfitColors(p);
      const term = colorQuery.trim().toLowerCase();
      return (!term || [colors.shirt, colors.pant, colors.label, p.name, p.sku].join(" ").toLowerCase().includes(term))
        && (pantStyle === "all" || (pantStyle === "denim" ? isDenim(p) : !isDenim(p)));
    });
    const price = outfits.length ? Math.min(...outfits.map((p) => p.price)) : 1199;
    const offerPrice = price - Math.round(price * 0.1);
    const uniformPrice = outfits.every((p) => p.price === price);
    const scrollToProducts = () => document.getElementById("collection-products-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
    const resetFilters = () => { setColorQuery(""); setPantStyle("all"); setInStockOnly(false); setSortBy("featured"); setMaxPrice(4999); };

    return (
      <main id="collection-detail-page" className="min-h-screen bg-[#f9f7f3] pb-16 text-[#30221e]">
        <nav aria-label="Breadcrumb" className="mx-auto flex max-w-[1440px] items-center gap-2 px-4 py-3 text-xs text-stone-600 sm:px-8 lg:px-12">
          <button type="button" onClick={() => setRoute("home")} className="hover:underline">Home</button>
          <ChevronRight className="h-3 w-3" />
          <button type="button" onClick={() => setRoute("collections")} className="hover:underline">Collections</button>
          <ChevronRight className="h-3 w-3" />
          <span className="font-medium text-[#772c32]">Shirt &amp; pant combos</span>
        </nav>
        <section id="collection-banner-header" className="mx-auto max-w-[1440px] px-3 sm:px-8 lg:px-12">
          <div className="relative grid overflow-hidden rounded-2xl bg-[#32231e] text-white md:grid-cols-[0.95fr_1.05fr]">
            <div className="relative flex flex-col items-start justify-center px-5 py-7 sm:px-9 sm:py-10 lg:px-12 lg:py-14">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#d8b59a]">CLINZA / The outfit edit</p>
              <div className="mb-3 inline-flex items-center rounded-full border border-[#a86a62] bg-[#772c32] px-3 py-1 text-xs font-semibold tracking-wide">10% OFF ONE COMBO</div>
              <h1 className="font-serif text-[clamp(2.2rem,5.2vw,4.4rem)] leading-[1.02] tracking-tight">Two pieces.<br /><span className="italic text-[#e5c9b4]">One perfect look.</span></h1>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#e6d7cc] sm:text-base">Discover shirt &amp; pant combinations in colours you love. Pick your shirt size and waist independently.</p>
              <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-3xl font-semibold tracking-tight text-white">{uniformPrice ? "" : "From "}₹{offerPrice.toLocaleString("en-IN")}</span>
                <span className="text-base text-[#c9b7ab] line-through">₹{price.toLocaleString("en-IN")}</span>
                <span className="rounded-full bg-[#f7e9da] px-2.5 py-1 text-xs font-semibold text-[#69252b]">Save ₹{(price - offerPrice).toLocaleString("en-IN")}</span>
              </div>
              <button type="button" onClick={scrollToProducts} className="mt-5 cursor-pointer rounded-md bg-[#f3e5d4] px-5 py-3 font-semibold text-[#3c2520] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Explore the combos <span aria-hidden="true">↓</span></button>
              <p className="mt-3 text-[11px] leading-relaxed text-[#d7c7b9]">Single-combo offer applied at checkout. Subject to size availability; cannot be combined with other offers.</p>
            </div>
            {featurePhotos.length > 0 && <div className="grid min-h-[180px] grid-cols-3 gap-1.5 px-3 pb-3 sm:px-4 sm:pb-4 md:min-h-full md:items-stretch md:p-3">
              {featurePhotos.map((p, i) => (
                <button key={`${p.id}-${i}`} type="button" aria-label={`View ${p.name}`} onClick={() => { setRoute(`product/${p.slug || p.id}`); window.scrollTo({ top: 0 }); }} className="group relative h-44 overflow-hidden rounded-lg bg-[#7d665a] sm:h-64 md:h-full">
                  <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]" loading={i === 0 ? "eager" : "lazy"} />
                </button>
              ))}
            </div>}
          </div>
          <div className="mt-3 grid grid-cols-2 overflow-hidden rounded-xl border border-[#e5e0d7] bg-white text-center md:grid-cols-4">
            {[["Shirt size", "M · L · XL · XXL"], ["Pant waist", "30 · 32 · 34 · 36 · 38"], ["Complete outfit", "1 shirt + 1 pant"], ["Easy sizing", "Choose each separately"]].map(([title, detail]) => (
              <div key={title} className="border-b border-r border-[#e5e0d7] px-3 py-3.5 last:border-r-0 md:border-b-0 sm:py-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#907765]">{title}</p><p className="mt-1 text-xs font-semibold text-[#30221e] sm:text-sm">{detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="collection-products-grid" className="mx-auto max-w-[1440px] scroll-mt-[120px] px-3 pt-7 sm:px-8 sm:pt-10 lg:px-12">
          <header className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#907765]">Find your favourite pairing</p>
              <h2 className="mt-1 font-serif text-3xl leading-tight text-[#30221e] sm:text-4xl">Shop all outfits</h2>
            </div>
            <p aria-live="polite" className="text-sm font-semibold text-[#772c32]">{loading ? "Loading outfits…" : `${results.length} ${results.length === 1 ? "look" : "looks"}`}</p>
          </header>
          <div className="mb-5 flex flex-col gap-3 rounded-xl border border-[#e5e0d7] bg-white p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-2">
              {[["all", "All outfits"], ["denim", "Shirt + jeans"], ["trouser", "Shirt + trousers"]].map(([value, label]) => (
                <button type="button" key={value} onClick={() => setPantStyle(value)} aria-pressed={pantStyle === value} className={`rounded-full border px-3 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${pantStyle === value ? "border-[#772c32] bg-[#772c32] text-white" : "border-[#e5e0d7] bg-white text-stone-600 hover:border-[#772c32]"}`}>{label}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
              <label className="col-span-2 min-w-0 sm:col-span-1">
                <span className="sr-only">Search shirt or pant colour</span>
                <input value={colorQuery} onChange={(e) => setColorQuery(e.target.value)} placeholder="Search colour or look number" className="w-full rounded-lg border border-[#e5e0d7] px-3 py-2.5 text-sm outline-none placeholder:text-stone-400 focus:border-[#772c32]" />
              </label>
              <label className="flex items-center gap-2 text-xs text-stone-700 sm:text-sm">
                <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="h-4 w-4 accent-[#772c32]" />
                In stock only
              </label>
              <label className="min-w-0">
                <span className="sr-only">Sort looks</span>
                <select aria-label="Sort looks" value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="w-full rounded-lg border border-[#e5e0d7] bg-white px-2 py-2.5 text-xs text-[#30221e] sm:text-sm">
                  <option value="featured">Catalogue order</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
              </label>
            </div>
            {(colorQuery || pantStyle !== "all" || inStockOnly || sortBy !== "featured") && <button type="button" onClick={resetFilters} className="self-start text-xs font-semibold text-[#772c32] underline underline-offset-4">Clear filters</button>}
          </div>

          {loading ? <div className="py-16 text-center"><RefreshCw className="mx-auto mb-3 h-7 w-7 animate-spin text-[#772c32]" /> Loading collection…</div>
          : results.length === 0 ? <div className="rounded-xl border border-[#e5e0d7] bg-white py-12 text-center"><Package className="mx-auto mb-3 h-8 w-8 text-stone-400" /><h3 className="font-semibold">No matching outfits</h3><button type="button" onClick={resetFilters} className="mt-4 rounded-md bg-[#772c32] px-4 py-2 text-sm font-semibold text-white">Reset filters</button></div>
          : <div className="grid grid-cols-2 gap-2.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {results.map((prod) => <ProductCard key={prod.id} product={prod} onProductClick={(p) => setRoute(`product/${p.slug || p.id}`)} onAddToWishlist={onAddToWishlist || (() => {})} onAddToCart={onAddToCart || (() => {})} wishlistIds={wishlistIds} onOpenQuickView={onOpenQuickView || (() => {})} setRoute={setRoute} idPrefix="collection-detail" />)}
          </div>}
          <p className="mt-6 text-center text-xs leading-relaxed text-stone-500">Offer shown for one combo. Choose both sizes on the product page to confirm stock and order.</p>
        </section>
      </main>
    );
  }

  return (
    <div id="collection-detail-page" className="bg-[#FAFAF8] min-h-screen text-left font-sans text-[#111111] animate-fade-in pb-16">
      
      {/* TOP NAVIGATION & BREADCRUMB */}
      <div className="bg-white border-b border-[#ECECEC] py-3.5 px-4 sm:px-8 lg:px-12">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-zinc-400">
            <button
              onClick={() => setRoute("home")}
              className="hover:text-black transition-colors cursor-pointer"
            >
              Home
            </button>
            <ChevronRight className="h-3 w-3" />
            <button
              onClick={() => setRoute("collections")}
              className="hover:text-black transition-colors cursor-pointer"
            >
              Collections
            </button>
            <ChevronRight className="h-3 w-3" />
            <span className="text-black font-bold truncate max-w-[200px]">
              {collection?.name || slug}
            </span>
          </nav>

          <button
            onClick={() => setRoute("collections")}
            className="text-xs font-bold font-mono uppercase tracking-wider text-zinc-600 hover:text-black flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Collections</span>
          </button>
        </div>
      </div>

      {/* LARGE EDITORIAL BANNER - CLEAN POSTER IMAGE WITH ACCESSIBLE SEO TEXT */}
      {slug === "shirt-pant-combos" ? (
        <section id="collection-banner-header" className="bg-[#F4F1EB] border-b border-stone-200 px-5 sm:px-10 py-9 sm:py-14">
          <div className="max-w-[1440px] mx-auto">
            <p className="text-[10px] tracking-[0.2em] uppercase font-semibold text-zinc-500">CLINZA / outfit collection</p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-zinc-900 mt-2">Shirt &amp; Pant Combos</h1>
            <p className="text-sm sm:text-base text-zinc-600 mt-3 max-w-xl">Browse the complete colour catalogue. Pick your shirt size and pant waist separately. Confirm availability before ordering.</p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
              <span className="px-3 py-2 rounded-full bg-white border border-stone-200">Shirt: M to XXL</span>
              <span className="px-3 py-2 rounded-full bg-white border border-stone-200">Pant: 30 to 38 inches</span>
            </div>
          </div>
        </section>
      ) : <section id="collection-banner-header" className="relative w-full overflow-hidden bg-stone-100 border-b border-stone-200">
        <img
          src={bannerImg}
          alt={collection?.name || slug}
          onError={(e) => {
            (e.target as HTMLImageElement).src = "https://vdtbquxxpikniarmjpai.supabase.co/storage/v1/object/public/products/slider/combo%20collection%20linen%20set.png";
          }}
          className="w-full h-auto max-h-[480px] object-cover object-center block"
          loading="eager"
        />

        {/* Visually hidden text for SEO crawlers & Screen Readers */}
        <div className="sr-only">
          <h1>{collection?.name || slug.replace("-", " ")}</h1>
          <p>
            {collection?.description ||
              `Explore our curated selection of ${collection?.name || slug} coordinates, crafted for physical longevity and effortless stance.`}
          </p>
        </div>
      </section>}

      {/* CONTROLS BAR: FILTER & SORT */}
      <section id="collection-controls-bar" className="bg-white border-b border-[#ECECEC] sticky top-[70px] lg:top-[76px] z-30 shadow-2xs">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-4 flex flex-wrap items-center justify-between gap-4">
          
          {/* Left: Product count */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-950">
              {sortedProducts.length} {sortedProducts.length === 1 ? "Product" : "Products"} Found
            </span>
          </div>

          {/* Right: Filters & Sort */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            
            {/* Price slider */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400">
                Max ₹{maxPrice}
              </span>
              <input
                type="range"
                min="999"
                max="4999"
                step="100"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="accent-[#F27D26] h-1.5 w-24 sm:w-32 bg-zinc-200 cursor-pointer"
              />
            </div>

            {/* In stock checkbox */}
            <label className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-zinc-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#F27D26] h-3.5 w-3.5 cursor-pointer border-zinc-300"
              />
              In Stock
            </label>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-zinc-50 border border-zinc-200 text-xs font-bold uppercase tracking-wider text-zinc-900 py-1.5 px-3 focus:outline-none focus:border-black cursor-pointer"
              >
                <option value="featured">Featured Order</option>
                <option value="rank">By Rank Sequence (#1 Top Demand)</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Top Rated</option>
                <option value="newest">Newest Arrivals</option>
              </select>
            </div>

          </div>

        </div>
      </section>

      {/* PRODUCT GRID SECTION */}
      <section id="collection-products-grid" className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-8 sm:pt-10">
        
        {loading ? (
          <div className="py-24 text-center space-y-4">
            <div className="h-8 w-8 border-2 border-[#F27D26] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs uppercase font-mono tracking-widest text-zinc-500 font-bold animate-pulse">
              Fetching Collection Garments...
            </p>
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="py-20 text-center bg-white border border-zinc-200 p-8 max-w-lg mx-auto space-y-4">
            <Package className="h-10 w-10 text-zinc-300 mx-auto" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-950">
              No Products Match Your Filters
            </h3>
            <p className="text-xs text-zinc-500 font-light leading-relaxed">
              Try adjusting your price range filter or browse all active items in our catalog.
            </p>
            <button
              onClick={() => {
                setMaxPrice(4999);
                setInStockOnly(false);
                setSortBy("featured");
              }}
              className="bg-black text-white text-xs font-bold uppercase tracking-widest px-6 py-3 hover:bg-[#F27D26] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            {sortedProducts.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onProductClick={(p) => setRoute(`product/${p.slug || p.id}`)}
                onAddToWishlist={onAddToWishlist}
                onAddToCart={onAddToCart}
                wishlistIds={wishlistIds}
                onOpenQuickView={onOpenQuickView}
                setRoute={setRoute}
                idPrefix="collection-detail"
              />
            ))}
          </div>
        )}

      </section>

    </div>
  );
}
