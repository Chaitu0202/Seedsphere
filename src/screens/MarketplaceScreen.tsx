import React, { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sprout,
  Star,
} from 'lucide-react';
import { MARKETPLACE_LISTINGS } from '../data/seedSphereData';
import { useAppState } from '../context/AppStateContext';
import { CropCategory } from '../types/seedsphere';

export const MarketplaceScreen: React.FC = () => {
  const { addToCart, setIsCartOpen, cartCount, openSeedProfile } = useAppState();
  const [selectedCategory, setSelectedCategory] = useState<'All' | CropCategory>('All');
  const [query, setQuery] = useState('');
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const categories: Array<'All' | CropCategory> = ['All', 'Rice', 'Millets', 'Pulses', 'Oilseeds'];

  const visibleListings = useMemo(() => {
    return MARKETPLACE_LISTINGS.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (query.trim()) {
        const hay = `${item.title} ${item.fpoSupplier} ${item.stateOrigin} ${item.certification}`.toLowerCase();
        if (!hay.includes(query.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [selectedCategory, query]);

  const handleAdd = (listing: (typeof MARKETPLACE_LISTINGS)[number]) => {
    addToCart(listing, 1);
    setRecentlyAddedId(listing.id);
    window.setTimeout(() => {
      setRecentlyAddedId((cur) => (cur === listing.id ? null : cur));
    }, 1500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
            SeedSphere FPO Seed Marketplace
          </h1>
          <p className="text-xs sm:text-sm text-[#66746B] mt-1 max-w-2xl">
            Verified Farmer Producer Organization (FPO) and community seed-bank traditional seed lots with germination testing and agro-climatic traceability.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] transition-colors cursor-pointer shrink-0"
        >
          <ShoppingBag className="w-4 h-4 text-[#A4E063]" />
          <span>View Seed Basket</span>
          <span className="px-2 py-0.5 rounded-full bg-[#76B943] text-[#152A21] font-mono-tabular">
            {cartCount} kg
          </span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white border border-[#DCE6D8] p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#173B2B] text-white'
                  : 'bg-[#F8FAF4] text-[#66746B] hover:text-[#152A21] hover:bg-[#EAF2E5]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#66746B] absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by crop, FPO, or state..."
            className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] text-xs text-[#152A21] focus:outline-none focus:border-[#173B2B]"
          />
        </div>
      </div>

      {/* Product Grid */}
      {visibleListings.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#DCE6D8] p-10 text-center space-y-2">
          <Sprout className="w-8 h-8 text-[#66746B] mx-auto" />
          <p className="text-sm font-semibold text-[#152A21]">No matching FPO seed lots found</p>
          <p className="text-xs text-[#66746B]">
            Reset category or search query to view all available traditional seed lots.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleListings.map((item) => {
            const added = recentlyAddedId === item.id;
            return (
              <article
                key={item.id}
                className="rounded-3xl bg-white border border-[#DCE6D8] overflow-hidden flex flex-col hover:border-[#76B943] transition-colors"
              >
                <div className="relative aspect-[4/3] bg-[#EAF2E5] overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#152A21]/80 backdrop-blur-xs text-white text-[11px] font-medium">
                    {item.stateOrigin} · {item.category}
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-display text-base font-semibold text-[#152A21]">
                        {item.title}
                      </h2>
                      <span className="font-mono-tabular text-sm font-bold text-[#173B2B] shrink-0">
                        {item.unitLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[#66746B]">{item.fpoSupplier}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#66746B] pt-1">
                      <span className="inline-flex items-center gap-1 text-[#152A21] font-medium">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-mono-tabular">{item.rating}</span>
                        <span>({(item.reviewCount / 1000).toFixed(1)}k)</span>
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-[#488D2B] font-medium">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {item.germinationPct}% Germination
                      </span>
                    </div>
                    <p className="text-[11px] text-[#66746B]">
                      {item.certification} · <span className="font-mono-tabular">{item.stockKg} kg</span> lot available
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#DCE6D8]/70">
                    <button
                      type="button"
                      onClick={() => openSeedProfile(item.seedId)}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] hover:bg-[#EAF2E5] text-xs font-medium text-[#152A21] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Seed Science</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdd(item)}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        added
                          ? 'bg-[#488D2B] text-white'
                          : 'bg-[#173B2B] hover:bg-[#1f4f3a] text-white'
                      }`}
                    >
                      {added ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
                      <span>{added ? 'Added to Basket' : 'Add to Basket'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
