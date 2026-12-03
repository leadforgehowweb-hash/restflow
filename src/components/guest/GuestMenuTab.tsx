import React from 'react';
import { Minus, Plus, Search, Tag, X } from 'lucide-react';
import {
  MenuCategory,
  MenuItem,
  PortionSize,
  PromoDeal,
} from '../../types/restaurant';
import {
  GuestLangMode,
  URDU_CATEGORIES,
  URDU_DISHES,
  URDU_SUBCATEGORIES,
  bi,
  showUrduSub,
} from '../../utils/urduGuestCopy';
import { DishPhoto } from './DishPhoto';
import { MainCategoryDef } from './types';

interface GuestMenuTabProps {
  lang: GuestLangMode;
  currency: string;
  menuSearch: string;
  setMenuSearch: (q: string) => void;
  category: 'All' | 'Deals' | MenuCategory;
  setCategory: (cat: 'All' | 'Deals' | MenuCategory) => void;
  subCategory: string;
  setSubCategory: (sub: string) => void;
  mainCategories: MainCategoryDef[];
  subCategories: string[];
  filteredDeals: PromoDeal[];
  groupedBySubCategory: [string, MenuItem[]][];
  getDealCartQty: (dealId: string) => number;
  addDealToCart: (deal: PromoDeal) => void;
  getSize: (item: MenuItem) => PortionSize;
  setSelectedSizes: React.Dispatch<React.SetStateAction<Record<string, PortionSize>>>;
  getCartQty: (menuItemId: string, size: PortionSize) => number;
  addToCart: (item: MenuItem) => void;
  updateCartQty: (key: string, delta: number) => void;
}

export const GuestMenuTab: React.FC<GuestMenuTabProps> = ({
  lang,
  currency,
  menuSearch,
  setMenuSearch,
  category,
  setCategory,
  subCategory,
  setSubCategory,
  mainCategories,
  subCategories,
  filteredDeals,
  groupedBySubCategory,
  getDealCartQty,
  addDealToCart,
  getSize,
  setSelectedSizes,
  getCartQty,
  addToCart,
  updateCartQty,
}) => {
  const isUr = lang === 'ur';
  const showUr = showUrduSub(lang);

  return (
    <div className="space-y-4 pb-2">
      {/* Clean Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          value={menuSearch}
          onChange={(e) => setMenuSearch(e.target.value)}
          placeholder={isUr ? 'ڈش تلاش کریں...' : 'Search dishes or drinks...'}
          className={`w-full h-11 pl-10 pr-9 text-xs bg-white border border-stone-200/80 rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 ${
            isUr ? 'font-urdu text-sm pr-10 pl-9' : ''
          }`}
        />
        {menuSearch && (
          <button
            type="button"
            onClick={() => setMenuSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
        {mainCategories.map((cat) => {
          const Icon = cat.icon;
          const active = category === cat.id;
          const urCat = URDU_CATEGORIES[cat.id] || cat.label;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id);
                setSubCategory('All');
              }}
              className={`h-9 px-3.5 rounded-full text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'bg-[#8B1E3F] text-white shadow-xs'
                  : 'bg-white text-stone-700 border border-stone-200/80 hover:border-stone-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className={isUr ? 'font-urdu text-xs leading-[1.6]' : ''}>
                {isUr ? urCat : cat.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sub-Categories */}
      {subCategories.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {subCategories.map((sub) => {
            const urSub = URDU_SUBCATEGORIES[sub] || sub;
            const active = subCategory === sub;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => setSubCategory(sub)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-200/60 text-stone-600 hover:bg-stone-200'
                } ${isUr ? 'font-urdu leading-[1.7]' : ''}`}
              >
                {sub === 'All'
                  ? bi(lang, 'All', 'تمام')
                  : isUr
                  ? urSub
                  : sub}
              </button>
            );
          })}
        </div>
      )}

      {/* Special Combo Deals */}
      {(category === 'Deals' || category === 'All') && filteredDeals.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h3
              className={`text-sm font-extrabold text-[#8B1E3F] inline-flex items-center gap-1.5 ${
                isUr ? 'font-urdu leading-[1.9]' : ''
              }`}
            >
              <Tag className="w-4 h-4" />
              <span>{bi(lang, 'Combo Deals', 'اسپیشل ڈیلز')}</span>
            </h3>
          </div>

          <div className="space-y-3">
            {filteredDeals.map((deal) => {
              const qtyInCart = getDealCartQty(deal.id);
              const saveAmt = Math.max(0, deal.originalPrice - deal.dealPrice);
              return (
                <div
                  key={deal.id}
                  className="bg-white border border-rose-200/80 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
                >
                  <div className="relative h-32 bg-rose-50">
                    {deal.imageUrl && (
                      <img
                        src={deal.imageUrl}
                        alt={deal.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute top-2.5 left-2.5 bg-[#8B1E3F] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                      {deal.badge}
                    </div>
                    {saveAmt > 0 && (
                      <div className="absolute top-2.5 right-2.5 bg-emerald-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                        {bi(lang, `Save ${currency}${saveAmt}`, `${currency}${saveAmt} بچت`)}
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 flex items-end justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <h4
                        className={`text-sm font-bold text-stone-900 ${
                          isUr ? 'font-urdu text-base leading-[1.9]' : ''
                        }`}
                      >
                        {isUr && deal.urduTitle ? deal.urduTitle : deal.title}
                      </h4>
                      {showUr && deal.urduTitle && (
                        <div className="font-urdu text-xs text-[#8B1E3F] leading-[1.8]">
                          {deal.urduTitle}
                        </div>
                      )}
                      <p
                        className={`text-[11px] text-stone-500 line-clamp-1 ${
                          isUr ? 'font-urdu text-xs leading-[1.8]' : ''
                        }`}
                      >
                        {isUr && deal.urduDescription ? deal.urduDescription : deal.description}
                      </p>
                      <div className="flex items-baseline gap-2 pt-0.5">
                        <span className="text-sm font-extrabold font-mono text-stone-900 tabular-nums">
                          {currency}
                          {deal.dealPrice}
                        </span>
                        {deal.originalPrice > deal.dealPrice && (
                          <span className="text-[11px] font-mono text-stone-400 line-through tabular-nums">
                            {currency}
                            {deal.originalPrice}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {qtyInCart > 0 ? (
                        <div className="inline-flex items-center gap-2 bg-[#8B1E3F]/10 rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => updateCartQty(`deal-${deal.id}`, -1)}
                            className="w-8 h-8 rounded-lg bg-white text-[#8B1E3F] flex items-center justify-center shadow-2xs"
                            aria-label="Remove one deal"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-mono font-extrabold text-[#8B1E3F] w-4 text-center">
                            {qtyInCart}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(`deal-${deal.id}`, 1)}
                            className="w-8 h-8 rounded-xl bg-[#8B1E3F] text-white flex items-center justify-center"
                            aria-label="Add one more deal"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addDealToCart(deal)}
                          className="h-9 px-4 rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition-transform"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{bi(lang, 'Add', 'شامل')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modern Horizontal Food App Cards */}
      {groupedBySubCategory.length === 0 &&
      !(category === 'Deals' && filteredDeals.length > 0) ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-xs text-stone-400">
          {bi(lang, 'No dishes found.', 'کوئی ڈش نہیں ملی۔')}
        </div>
      ) : (
        <div className="space-y-5">
          {groupedBySubCategory.map(([subName, items]) => {
            const urSub = URDU_SUBCATEGORIES[subName] || subName;
            return (
              <div key={subName} className="space-y-2.5">
                <div className="flex items-center justify-between px-0.5">
                  <div className="flex items-baseline gap-2">
                    <h3
                      className={`text-sm font-extrabold text-stone-900 ${
                        isUr ? 'font-urdu leading-[1.9]' : ''
                      }`}
                    >
                      {isUr ? urSub : subName}
                    </h3>
                    {showUr && urSub !== subName && (
                      <span className="font-urdu text-xs text-stone-400 leading-[1.7]">
                        {urSub}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-mono text-stone-400">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {items.map((dish) => {
                    const size = getSize(dish);
                    const price = dish.sizes[size] ?? dish.price;
                    const finalPrice = dish.deal?.discountPct
                      ? Math.round(price * (1 - dish.deal.discountPct / 100))
                      : price;
                    const qtyInCart = getCartQty(dish.id, size);
                    const urDish = URDU_DISHES[dish.id];

                    return (
                      <div
                        key={dish.id}
                        className={`bg-white border border-stone-200/80 rounded-2xl p-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex gap-3 items-stretch ${
                          !dish.available ? 'opacity-60' : ''
                        }`}
                      >
                        {/* Left Details */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                          <div>
                            <div className="flex items-start justify-between gap-1.5">
                              <h4
                                className={`text-sm font-bold text-stone-900 leading-snug ${
                                  isUr ? 'font-urdu text-[15px] leading-[1.9]' : ''
                                }`}
                              >
                                {isUr && urDish ? urDish.name : dish.name}
                              </h4>
                            </div>

                            {showUr && urDish && (
                              <div className="font-urdu text-xs text-[#8B1E3F] leading-[1.8] truncate">
                                {urDish.name}
                              </div>
                            )}

                            <p
                              className={`text-[11px] text-stone-500 mt-0.5 line-clamp-1 ${
                                isUr ? 'font-urdu text-xs leading-[1.8]' : ''
                              }`}
                            >
                              {isUr && urDish ? urDish.desc : dish.description}
                            </p>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <div className="inline-flex bg-stone-100 p-0.5 rounded-lg">
                                {(['S', 'M', 'L'] as const).map((sz) => (
                                  <button
                                    key={sz}
                                    type="button"
                                    onClick={() =>
                                      setSelectedSizes((prev) => ({
                                        ...prev,
                                        [dish.id]: sz,
                                      }))
                                    }
                                    className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-colors ${
                                      size === sz
                                        ? 'bg-white text-stone-900 shadow-2xs'
                                        : 'text-stone-500'
                                    }`}
                                  >
                                    {sz}
                                  </button>
                                ))}
                              </div>

                              {dish.spiceLevel > 0 && (
                                <span className="text-[10px] font-medium text-amber-700">
                                  {dish.spiceLevel === 1
                                    ? bi(lang, 'Mild', 'ہلکا')
                                    : dish.spiceLevel === 2
                                    ? bi(lang, 'Medium', 'درمیانہ')
                                    : bi(lang, 'Spicy', 'تیز')}
                                </span>
                              )}
                            </div>

                            <div className="flex items-baseline gap-1.5">
                              <span className="text-sm font-extrabold font-mono tabular-nums text-stone-900">
                                {currency}
                                {finalPrice}
                              </span>
                              {finalPrice !== price && (
                                <span className="text-[10px] font-mono text-stone-400 line-through tabular-nums">
                                  {currency}
                                  {price}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right Photo + Stepper */}
                        <div className="w-24 shrink-0 flex flex-col justify-between gap-2">
                          <div className="relative rounded-xl overflow-hidden">
                            <DishPhoto dish={dish} className="w-24 h-24 rounded-xl" />
                            {dish.deal && (
                              <span className="absolute top-1.5 left-1.5 bg-[#8B1E3F] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">
                                {dish.deal.label}
                              </span>
                            )}
                            {!dish.available && (
                              <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                                <span className="bg-white text-stone-900 text-[10px] font-bold px-2 py-0.5 rounded-md">
                                  {bi(lang, 'Sold Out', 'ختم')}
                                </span>
                              </div>
                            )}
                          </div>

                          {!dish.available ? (
                            <div className="h-8 flex items-center justify-center text-[10px] font-semibold text-stone-400">
                              {bi(lang, 'Unavailable', 'دستیاب نہیں')}
                            </div>
                          ) : qtyInCart > 0 ? (
                            <div className="h-8 flex items-center justify-between bg-[#8B1E3F]/10 rounded-xl px-1">
                              <button
                                type="button"
                                onClick={() => updateCartQty(`${dish.id}-${size}`, -1)}
                                className="w-6 h-6 rounded-lg bg-white text-[#8B1E3F] flex items-center justify-center shadow-2xs"
                                aria-label="Remove one"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-mono font-extrabold text-[#8B1E3F]">
                                {qtyInCart}
                              </span>
                              <button
                                type="button"
                                onClick={() => addToCart(dish)}
                                className="w-6 h-6 rounded-lg bg-[#8B1E3F] text-white flex items-center justify-center"
                                aria-label="Add one more"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addToCart(dish)}
                              className="h-8 w-full rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-bold inline-flex items-center justify-center gap-1 active:scale-95 transition-transform"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>{bi(lang, 'Add', 'شامل')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
