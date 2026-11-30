import React from 'react';
import { Minus, Plus, Search, Tag } from 'lucide-react';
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
  return (
    <div className="space-y-3">
      {/* Search Bar */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={menuSearch}
          onChange={(e) => setMenuSearch(e.target.value)}
          placeholder={
            lang === 'ur'
              ? 'بریانی، پنیر، کافی تلاش کریں...'
              : 'Search biryani, paneer, coffee...'
          }
          className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/25"
        />
      </div>

      {/* Step 1: Main Categories with Icons */}
      <div>
        <div className="text-[11px] font-semibold text-gray-500 mb-1.5">
          {bi(lang, 'Main Categories', 'مین کیٹیگریز')}
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {mainCategories.map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id;
            const urCat = URDU_CATEGORIES[cat.id] || cat.label;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setCategory(cat.id);
                  setSubCategory('All');
                }}
                className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#8B1E3F] text-white'
                    : 'bg-white text-gray-700 border border-gray-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ur'
                    ? urCat
                    : lang === 'en'
                    ? cat.label
                    : `${cat.label} (${urCat})`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Sub-Categories */}
      {subCategories.length > 1 && (
        <div>
          <div className="text-[11px] font-semibold text-gray-500 mb-1.5">
            {bi(lang, 'Sub-Categories', 'ذیلی کیٹیگریز')}
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {subCategories.map((sub) => {
              const urSub = URDU_SUBCATEGORIES[sub] || sub;
              return (
                <button
                  key={sub}
                  onClick={() => setSubCategory(sub)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    subCategory === sub
                      ? 'bg-gray-900 text-white'
                      : 'bg-white text-gray-600 border border-gray-200'
                  }`}
                >
                  {sub === 'All'
                    ? bi(lang, 'All Sub-Categories', 'تمام ذیلی اقسام')
                    : bi(lang, sub, urSub)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 3: Combo Deals Section */}
      {(category === 'Deals' || category === 'All') && filteredDeals.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-xs font-extrabold text-[#8B1E3F] inline-flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              <span>{bi(lang, 'Special Combo Deals', 'اسپیشل کومبو ڈیلز')}</span>
            </h3>
            <span className="text-[11px] font-mono text-gray-500">
              {filteredDeals.length}
            </span>
          </div>

          {filteredDeals.map((deal) => {
            const qtyInCart = getDealCartQty(deal.id);
            const saveAmt = Math.max(0, deal.originalPrice - deal.dealPrice);
            return (
              <div
                key={deal.id}
                className="bg-white border border-rose-200 rounded-2xl overflow-hidden shadow-xs"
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
                  <div className="absolute top-2.5 left-2.5 bg-[#8B1E3F] text-white text-[10px] font-bold px-2.5 py-1 rounded-md shadow-xs">
                    {deal.badge}
                  </div>
                  {saveAmt > 0 && (
                    <div className="absolute top-2.5 right-2.5 bg-emerald-600 text-white text-[10px] font-bold px-2 py-1 rounded-md shadow-xs">
                      {bi(lang, `Save ${currency}${saveAmt}`, `${currency}${saveAmt} بچت`)}
                    </div>
                  )}
                </div>

                <div className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-gray-900">
                        {lang === 'ur' && deal.urduTitle ? deal.urduTitle : deal.title}
                      </h4>
                      {lang === 'bilingual' && deal.urduTitle && (
                        <div className="text-xs font-bold text-[#8B1E3F]">
                          {deal.urduTitle}
                        </div>
                      )}
                      <p className="text-[11px] text-gray-600 mt-1">
                        {lang === 'ur' && deal.urduDescription
                          ? deal.urduDescription
                          : deal.description}
                      </p>
                      {lang === 'bilingual' && deal.urduDescription && (
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {deal.urduDescription}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-extrabold font-mono text-gray-900">
                        {currency}
                        {deal.dealPrice}
                      </span>
                      {deal.originalPrice > deal.dealPrice && (
                        <span className="block text-[10px] font-mono text-gray-400 line-through">
                          {currency}
                          {deal.originalPrice}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end pt-2 border-t border-gray-100">
                    {qtyInCart > 0 ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateCartQty(`deal-${deal.id}`, -1)}
                          className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-gray-700"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-mono font-bold w-4 text-center">
                          {qtyInCart}
                        </span>
                        <button
                          onClick={() => updateCartQty(`deal-${deal.id}`, 1)}
                          className="w-7 h-7 rounded-lg bg-[#8B1E3F] text-white flex items-center justify-center"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => addDealToCart(deal)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#8B1E3F] text-white text-xs font-bold hover:bg-[#731834] inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{bi(lang, 'Add Deal', 'ڈیل لیں')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Step 4: Dishes Grouped by Sub-Category with Photos */}
      {groupedBySubCategory.length === 0 &&
      !(category === 'Deals' && filteredDeals.length > 0) ? (
        <div className="bg-white border border-gray-200 rounded-xl p-6 text-center text-xs text-gray-500">
          {bi(lang, 'No dishes match your filter.', 'کوئی ڈش نہیں ملی۔')}
        </div>
      ) : (
        <div className="space-y-4">
          {groupedBySubCategory.map(([subName, items]) => {
            const urSub = URDU_SUBCATEGORIES[subName] || subName;
            return (
              <div key={subName} className="space-y-2.5">
                <div className="flex items-center justify-between px-0.5">
                  <h3 className="text-xs font-extrabold text-gray-800">
                    {bi(lang, subName, urSub)}
                  </h3>
                  <span className="text-[11px] font-mono text-gray-400">
                    {items.length}
                  </span>
                </div>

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
                      className={`bg-white border border-gray-200 rounded-2xl overflow-hidden ${
                        !dish.available ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="relative">
                        <DishPhoto dish={dish} className="w-full h-36" />
                        {dish.deal && (
                          <div className="absolute top-2.5 left-2.5 bg-[#8B1E3F] text-white text-[10px] font-bold px-2 py-1 rounded-md shadow-xs">
                            {dish.deal.label}
                          </div>
                        )}
                        {!dish.available && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <span className="bg-white text-gray-900 text-xs font-bold px-3 py-1 rounded-lg">
                              {bi(lang, 'Sold Out', 'ختم ہو چکی ہے')}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-gray-900">
                              {lang === 'ur' && urDish ? urDish.name : dish.name}
                            </h4>
                            {lang === 'bilingual' && urDish && (
                              <div className="text-xs font-bold text-[#8B1E3F] mt-0.5">
                                {urDish.name}
                              </div>
                            )}
                            <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-2">
                              {lang === 'ur' && urDish ? urDish.desc : dish.description}
                            </p>
                            {lang === 'bilingual' && urDish && (
                              <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-2">
                                {urDish.desc}
                              </p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-sm font-extrabold font-mono tabular-nums text-gray-900">
                              {currency}
                              {finalPrice}
                            </span>
                            {finalPrice !== price && (
                              <span className="block text-[10px] font-mono text-gray-400 line-through">
                                {currency}
                                {price}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500">
                          {dish.allergens.length > 0 && (
                            <span>{dish.allergens.join(', ')}</span>
                          )}
                          {dish.spiceLevel > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-medium">
                                {dish.spiceLevel === 1
                                  ? bi(lang, 'Mild', 'ہلکا مصالحہ')
                                  : dish.spiceLevel === 2
                                  ? bi(lang, 'Medium spice', 'درمیانہ مصالحہ')
                                  : bi(lang, 'Hot spice', 'تیز مصالحہ')}
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                          <div className="inline-flex bg-gray-100 p-0.5 rounded-lg">
                            {(['S', 'M', 'L'] as const).map((sz) => (
                              <button
                                key={sz}
                                onClick={() =>
                                  setSelectedSizes((prev) => ({
                                    ...prev,
                                    [dish.id]: sz,
                                  }))
                                }
                                className={`px-2.5 py-1 text-[11px] font-bold rounded-md ${
                                  size === sz
                                    ? 'bg-white text-gray-900 shadow-xs'
                                    : 'text-gray-500'
                                }`}
                              >
                                {sz}
                              </button>
                            ))}
                          </div>

                          {!dish.available ? (
                            <span className="text-xs font-semibold text-gray-400">
                              {bi(lang, 'Unavailable', 'دستیاب نہیں')}
                            </span>
                          ) : qtyInCart > 0 ? (
                            <div className="inline-flex items-center gap-2 bg-[#8B1E3F]/10 rounded-lg px-1.5 py-1">
                              <button
                                onClick={() => updateCartQty(`${dish.id}-${size}`, -1)}
                                className="w-7 h-7 rounded-md bg-white text-[#8B1E3F] flex items-center justify-center font-bold shadow-xs"
                                aria-label="Remove one"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-xs font-mono font-bold text-[#8B1E3F] w-4 text-center">
                                {qtyInCart}
                              </span>
                              <button
                                onClick={() => addToCart(dish)}
                                className="w-7 h-7 rounded-md bg-[#8B1E3F] text-white flex items-center justify-center font-bold"
                                aria-label="Add one more"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => addToCart(dish)}
                              className="min-h-[36px] px-4 py-1.5 rounded-lg bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-semibold"
                            >
                              {lang === 'ur'
                                ? '+ شامل کریں'
                                : lang === 'en'
                                ? '+ Add'
                                : '+ Add · شامل کریں'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
