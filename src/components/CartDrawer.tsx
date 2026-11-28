import React, { useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';

export const CartDrawer: React.FC = () => {
  const {
    isCartOpen,
    setIsCartOpen,
    cartItems,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartSubtotal,
    selectedRegion,
    navigate,
  } = useAppState();

  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);

  if (!isCartOpen) return null;

  const handleRequestLot = () => {
    setSubmittedOrderId(`SS-${Math.floor(100000 + Math.random() * 900000)}`);
    clearCart();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#152A21]/40 backdrop-blur-xs"
        onClick={() => {
          setSubmittedOrderId(null);
          setIsCartOpen(false);
        }}
        aria-hidden="true"
      />
      <aside
        aria-label="SeedSphere FPO Seed Cart"
        className="relative z-10 w-96 max-w-[92vw] h-full bg-[#F8FAF4] border-l border-[#DCE6D8] shadow-2xl flex flex-col"
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-[#DCE6D8] bg-white">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#488D2B]" />
            <h2 className="font-display text-base font-semibold text-[#152A21]">
              FPO Seed Lot Basket
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmittedOrderId(null);
              setIsCartOpen(false);
            }}
            aria-label="Close seed basket"
            className="w-9 h-9 rounded-xl hover:bg-[#EAF2E5] flex items-center justify-center text-[#152A21] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {submittedOrderId ? (
            <div className="rounded-2xl bg-white border border-[#DCE6D8] p-5 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#488D2B] mx-auto" />
              <h3 className="font-display text-base font-semibold text-[#152A21]">
                Seed Lot Request Logged
              </h3>
              <p className="text-xs text-[#66746B] leading-relaxed">
                Reference <span className="font-mono-tabular font-semibold text-[#152A21]">{submittedOrderId}</span>{' '}
                has been prepared for dispatch coordination in {selectedRegion.name}. No online payment was charged.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedOrderId(null);
                  setIsCartOpen(false);
                  navigate('marketplace');
                }}
                className="w-full py-2.5 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] cursor-pointer"
              >
                Continue Exploring Marketplace
              </button>
            </div>
          ) : cartItems.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#DCE6D8] p-6 text-center space-y-3">
              <ShoppingBag className="w-8 h-8 text-[#66746B] mx-auto" />
              <p className="text-sm font-medium text-[#152A21]">Your seed basket is empty</p>
              <p className="text-xs text-[#66746B]">
                Add traditional FPO-certified seed lots from the SeedSphere Marketplace to reserve quantities.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('marketplace');
                }}
                className="px-4 py-2 rounded-xl bg-[#173B2B] text-white text-xs font-semibold cursor-pointer"
              >
                Browse Marketplace
              </button>
            </div>
          ) : (
            cartItems.map(({ listing, quantityKg }) => (
              <div
                key={listing.id}
                className="rounded-2xl bg-white border border-[#DCE6D8] p-3 flex items-center gap-3"
              >
                <img
                  src={listing.imageUrl}
                  alt={listing.title}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#DCE6D8]"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#152A21] truncate">{listing.title}</p>
                  <p className="text-[11px] text-[#66746B] truncate">{listing.fpoSupplier}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="font-mono-tabular text-xs font-bold text-[#173B2B]">
                      ₹{(listing.pricePerKg * quantityKg).toLocaleString('en-IN')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateCartQty(listing.id, quantityKg - 1)}
                        aria-label={`Decrease ${listing.title} quantity`}
                        className="w-6 h-6 rounded-lg bg-[#EAF2E5] flex items-center justify-center text-[#152A21] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono-tabular text-xs font-semibold w-8 text-center">
                        {quantityKg}kg
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(listing.id, quantityKg + 1)}
                        aria-label={`Increase ${listing.title} quantity`}
                        className="w-6 h-6 rounded-lg bg-[#EAF2E5] flex items-center justify-center text-[#152A21] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(listing.id)}
                        aria-label={`Remove ${listing.title}`}
                        className="w-6 h-6 rounded-lg hover:bg-red-50 flex items-center justify-center text-[#66746B] hover:text-red-600 cursor-pointer ml-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cartItems.length > 0 && !submittedOrderId && (
          <div className="p-4 border-t border-[#DCE6D8] bg-white space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#66746B]">Destination State</span>
              <span className="font-medium text-[#152A21]">{selectedRegion.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#152A21]">Estimated FPO Total</span>
              <span className="font-mono-tabular text-lg font-bold text-[#173B2B]">
                ₹{cartSubtotal.toLocaleString('en-IN')}
              </span>
            </div>
            <button
              type="button"
              onClick={handleRequestLot}
              className="w-full py-3 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] transition-colors cursor-pointer"
            >
              Submit FPO Seed Reservation Request
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
