import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  ExternalLink,
  Loader2,
  Maximize2,
  Play,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface ProductFinderToolProps {
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
}

interface ShoppingOffer {
  store: string;
  price: string;
  currency: string;
  condition: string;
  shipping: string;
  url: string;
}

interface ShoppingVideo {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  watchUrl: string;
  embedUrl: string;
}

interface ShoppingResult {
  query: string;
  correctedQuery?: string;
  title: string;
  brand: string;
  category: string;
  priceRange: string;
  currency: string;
  summary: string;
  specs: string[];
  images: string[];
  video?: ShoppingVideo | null;
  offers: ShoppingOffer[];
}

type CurrencyCode = 'USD' | 'UZS' | 'EUR' | 'RUB' | 'KZT';

const QUICK_PRODUCTS = [
  'PlayStation 5',
  'Сборка ПК RTX 4060',
  'Nintendo Switch 2',
  'Nike Air Force 1',
  'MacBook Air M3',
  'iPhone 16 Pro',
];

const ProductFallbackShowcase: React.FC<{ title: string; brand: string; category: string }> = ({
  title,
  brand,
  category,
}) => (
  <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-[radial-gradient(circle_at_50%_40%,rgba(249,115,22,0.18),#060609_78%)] text-center">
    <svg viewBox="0 0 180 110" className="w-40 h-24 mb-2" aria-hidden="true">
      <rect x="28" y="18" width="124" height="72" rx="10" fill="#121218" stroke="#f97316" strokeWidth="2" />
      <rect x="38" y="28" width="66" height="52" rx="5" fill="#1c1c26" stroke="#fb923c" strokeWidth="1" opacity="0.8" />
      <circle cx="128" cy="48" r="14" fill="none" stroke="#f97316" strokeWidth="2.5" />
      <circle cx="128" cy="48" r="5" fill="#fbbf24" />
      <rect x="115" y="70" width="26" height="6" rx="3" fill="#f97316" opacity="0.7" />
    </svg>
    <div className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-orange-400">
      <Cpu className="w-3 h-3" />
      {brand} · {category}
    </div>
    <div className="text-xs font-semibold text-neutral-200 line-clamp-1 mt-0.5">{title}</div>
  </div>
);

export const ProductFinderTool: React.FC<ProductFinderToolProps> = ({ variant, onSaveCreation }) => {
  const isDark = variant === 'midnight';
  const [query, setQuery] = useState('Nike Air Force 1');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ShoppingResult | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const [playReviewInline, setPlayReviewInline] = useState(false);

  const uniqueImages = useMemo(() => {
    if (!data?.images) return [];
    const seen = new Set<string>();
    return data.images.filter((url) => {
      if (!url || failedImages[url]) return false;
      const key = url.toLowerCase().split('/').pop()?.replace(/^\d+px-/, '').split('?')[0] || url;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [data?.images, failedImages]);

  useEffect(() => {
    if (selectedPhoto >= uniqueImages.length && uniqueImages.length > 0) {
      setSelectedPhoto(0);
    }
  }, [uniqueImages.length, selectedPhoto]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setLightboxZoomed(false);
      } else if (e.key === 'ArrowRight' && uniqueImages.length > 1) {
        setSelectedPhoto((i) => (i + 1) % uniqueImages.length);
      } else if (e.key === 'ArrowLeft' && uniqueImages.length > 1) {
        setSelectedPhoto((i) => (i - 1 + uniqueImages.length) % uniqueImages.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, uniqueImages.length]);

  const runSearch = async (targetQuery: string, targetCur: CurrencyCode = currency) => {
    const q = targetQuery.trim();
    if (!q || loading) return;
    setLoading(true);
    setError(null);
    setFailedImages({});
    setPlayReviewInline(false);
    try {
      const res = await fetch('/api/shopping/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, currency: targetCur }),
      });
      const json = (await res.json()) as ShoppingResult & { error?: string };
      if (!res.ok || !json.offers) throw new Error(json.error || 'Could not load product comparison.');
      setData(json);
      setSelectedPhoto(0);
      onSaveCreation?.(`Price Search: ${json.title}`, `${json.priceRange} across ${json.offers.length} stores`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runSearch('Nike Air Force 1', 'USD');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cardBg = isDark ? 'bg-[#09090D] border-neutral-800 text-neutral-100' : 'bg-white border-stone-200 text-stone-900';
  const inputBg = isDark ? 'bg-[#050507] border-neutral-800 text-white focus:border-orange-500' : 'bg-white border-stone-300 text-stone-900';

  const activePhotoUrl = uniqueImages[selectedPhoto] || uniqueImages[0] || '';

  return (
    <div className="space-y-5">
      {/* Search & Currency Bar */}
      <div className={`rounded-xl border p-4 space-y-3 ${cardBg}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(query, currency);
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 opacity-50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any product (e.g. PS5, сборка ПК, nintedo swich, macbok)..."
              className={`w-full pl-9 pr-3 py-2 text-sm rounded-lg border outline-none ${inputBg}`}
            />
          </div>
          <select
            aria-label="Currency selector"
            value={currency}
            onChange={(e) => {
              const next = e.target.value as CurrencyCode;
              setCurrency(next);
              void runSearch(query, next);
            }}
            className={`px-3 py-2 text-sm rounded-lg border font-semibold ${inputBg}`}
          >
            <option value="USD">USD ($)</option>
            <option value="UZS">UZS (so‘m)</option>
            <option value="RUB">RUB (₽)</option>
            <option value="KZT">KZT (₸)</option>
            <option value="EUR">EUR (€)</option>
          </select>
          <button
            type="submit"
            disabled={loading}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
              isDark ? 'bg-orange-500 text-neutral-950 hover:bg-orange-400' : 'bg-orange-600 text-white hover:bg-orange-700'
            }`}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingBag className="w-4 h-4" />}
            Compare Prices
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="opacity-65 font-medium">Try:</span>
          {QUICK_PRODUCTS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setQuery(item);
                void runSearch(item, currency);
              }}
              className={`px-2.5 py-1 rounded-md border cursor-pointer ${
                isDark ? 'bg-[#0D0D12] border-neutral-800 hover:border-orange-400' : 'bg-stone-50 border-stone-200 hover:border-orange-400'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* AI Typo Auto-Correction Banner */}
      {data?.correctedQuery && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs flex flex-wrap items-center gap-2 ${
            isDark ? 'bg-orange-500/10 border-orange-500/35 text-orange-200' : 'bg-amber-50 border-amber-300 text-amber-900'
          }`}
        >
          <Sparkles className="w-4 h-4 text-orange-400 shrink-0" />
          <span>
            AI Smart Match matched <strong>“{data.query}”</strong> →{' '}
            <strong className="underline">{data.correctedQuery}</strong> across OLX, Uzum, Avito, Kaspi &amp; global stores.
          </span>
        </div>
      )}

      {error && <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-xs text-red-400">{error}</div>}

      {data && (
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          {/* Product Gallery & Specs */}
          <div className={`rounded-xl border p-4 space-y-3 ${cardBg}`}>
            <div className="relative group aspect-[4/3] rounded-lg overflow-hidden bg-[#050507] border border-neutral-800/60 flex items-center justify-center">
              {activePhotoUrl ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setLightboxZoomed(false);
                      setLightboxOpen(true);
                    }}
                    aria-label="Open full-screen photo zoom"
                    className="w-full h-full block cursor-zoom-in"
                  >
                    <img
                      src={activePhotoUrl}
                      alt={data.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={() => setFailedImages((prev) => ({ ...prev, [activePhotoUrl]: true }))}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLightboxZoomed(false);
                      setLightboxOpen(true);
                    }}
                    className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-black/80 text-white text-[11px] font-semibold border border-white/20 hover:bg-black cursor-pointer"
                  >
                    <Maximize2 className="w-3 h-3" />
                    Full View
                  </button>
                </>
              ) : (
                <ProductFallbackShowcase title={data.title} brand={data.brand} category={data.category} />
              )}
            </div>

            {uniqueImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {uniqueImages.map((imgUrl, idx) => (
                  <button
                    key={imgUrl + idx}
                    type="button"
                    onClick={() => setSelectedPhoto(idx)}
                    onDoubleClick={() => {
                      setSelectedPhoto(idx);
                      setLightboxZoomed(false);
                      setLightboxOpen(true);
                    }}
                    className={`w-16 h-12 rounded-md overflow-hidden border-2 shrink-0 cursor-pointer transition ${
                      selectedPhoto === idx ? 'border-orange-400 scale-[1.03]' : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt=""
                      className="w-full h-full object-cover"
                      onError={() => setFailedImages((prev) => ({ ...prev, [imgUrl]: true }))}
                    />
                  </button>
                ))}
              </div>
            )}

            <div>
              <div className="text-xs uppercase tracking-wider font-semibold opacity-60">
                {data.brand} · {data.category}
              </div>
              <h3 className="text-base font-bold mt-0.5">{data.title}</h3>
              <div
                className={`mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold ${
                  isDark ? 'bg-orange-500/20 text-orange-300' : 'bg-orange-50 text-orange-700'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                Typical Range: {data.priceRange}
              </div>
              <p className="text-xs opacity-80 leading-relaxed mt-2">{data.summary}</p>
            </div>

            {data.specs.length > 0 && (
              <div className="pt-2 border-t border-neutral-800/40 space-y-1">
                <div className="text-[11px] font-bold uppercase opacity-60">Key Specs &amp; Buyer Notes</div>
                <ul className="space-y-1 text-xs opacity-85 list-disc pl-4">
                  {data.specs.map((sp, i) => (
                    <li key={i}>{sp}</li>
                  ))}
                </ul>
              </div>
            )}

            {data.video && (
              <div className="pt-3 border-t border-neutral-800/40 space-y-2">
                <div className="text-[11px] font-bold uppercase opacity-65">Hands-On Review &amp; Unboxing</div>
                {playReviewInline ? (
                  <div className="aspect-video rounded-lg overflow-hidden bg-black border border-neutral-700">
                    <iframe
                      title={data.video.title}
                      src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(data.video.videoId)}?autoplay=1`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPlayReviewInline(true)}
                    className="relative w-full aspect-video rounded-lg overflow-hidden group border border-neutral-700 cursor-pointer block"
                  >
                    <img src={data.video.thumbnailUrl} alt={data.video.title} className="w-full h-full object-cover" />
                    <span className="absolute inset-0 bg-black/35 group-hover:bg-black/20 flex items-center justify-center transition">
                      <span className="w-11 h-11 rounded-full bg-orange-500 text-neutral-950 flex items-center justify-center shadow-lg">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </span>
                    </span>
                  </button>
                )}
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate font-semibold">{data.video.title}</span>
                  <a
                    href={data.video.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-orange-400 hover:underline shrink-0 inline-flex items-center gap-1"
                  >
                    YouTube <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Multi-Store Offer Comparison */}
          <div className={`rounded-xl border p-4 space-y-3 ${cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold">Local Classifieds &amp; Global Store Comparison</h4>
              <span className="text-xs opacity-65">{data.offers.length} marketplaces</span>
            </div>

            <div className="space-y-2.5">
              {data.offers.map((offer, idx) => (
                <div
                  key={offer.store + idx}
                  className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                    isDark ? 'bg-[#0D0D12] border-neutral-800' : 'bg-stone-50 border-stone-200'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold">{offer.store}</div>
                    <div className="text-[11px] opacity-70">
                      {offer.condition} · {offer.shipping}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-mono font-bold ${isDark ? 'text-orange-300' : 'text-orange-700'}`}>
                      {offer.price}
                    </span>
                    <a
                      href={offer.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        isDark ? 'bg-orange-500 text-neutral-950 hover:bg-orange-400' : 'bg-stone-900 text-white hover:bg-stone-800'
                      }`}
                    >
                      Visit Store
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && activePhotoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product Photo Lightbox"
          onClick={() => {
            setLightboxOpen(false);
            setLightboxZoomed(false);
          }}
          className="fixed inset-0 z-50 bg-black/92 flex flex-col items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl flex items-center justify-between text-white text-xs mb-3"
          >
            <span className="font-semibold truncate">
              {data?.title} — Photo {selectedPhoto + 1} of {uniqueImages.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLightboxZoomed((z) => !z)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                {lightboxZoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                {lightboxZoomed ? 'Fit View' : '1.75x Zoom'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setLightboxZoomed(false);
                }}
                aria-label="Close lightbox"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full max-h-[80vh] overflow-auto flex items-center justify-center rounded-xl bg-black/40 border border-white/15 p-2"
          >
            {uniqueImages.length > 1 && (
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() => setSelectedPhoto((i) => (i - 1 + uniqueImages.length) % uniqueImages.length)}
                className="fixed left-4 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-black/80 text-white border border-white/25 hover:bg-orange-500 hover:text-neutral-950 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <img
              src={activePhotoUrl}
              alt={data?.title || 'Product'}
              onClick={() => setLightboxZoomed((z) => !z)}
              className={`rounded-lg object-contain transition-transform duration-300 cursor-zoom-in ${
                lightboxZoomed ? 'scale-150 sm:scale-175 cursor-zoom-out' : 'max-h-[75vh] w-auto'
              }`}
            />

            {uniqueImages.length > 1 && (
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => setSelectedPhoto((i) => (i + 1) % uniqueImages.length)}
                className="fixed right-4 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-black/80 text-white border border-white/25 hover:bg-orange-500 hover:text-neutral-950 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
