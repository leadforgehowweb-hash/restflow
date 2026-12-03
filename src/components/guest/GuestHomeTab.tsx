import React from 'react';
import {
  ArrowRight,
  BellRing,
  Plus,
  Sparkles,
  Tag,
  UtensilsCrossed,
  Wifi,
} from 'lucide-react';
import {
  MenuCategory,
  MenuItem,
  PromoDeal,
  PublicRestaurantState,
  TableState,
} from '../../types/restaurant';
import {
  GuestLangMode,
  URDU_CATEGORIES,
  URDU_DISHES,
  bi,
  showUrduSub,
} from '../../utils/urduGuestCopy';
import { DishPhoto } from './DishPhoto';
import { GuestTab, MainCategoryDef } from './types';

interface GuestHomeTabProps {
  state: PublicRestaurantState;
  table: TableState;
  lang: GuestLangMode;
  currency: string;
  activeDeals: PromoDeal[];
  billSubtotal: number;
  mainCategories: MainCategoryDef[];
  selectMainCategory: (cat: 'All' | 'Deals' | MenuCategory) => void;
  setActiveTab: (tab: GuestTab) => void;
  setConnectPromptOpen: (open: boolean) => void;
  addDealToCart: (deal: PromoDeal) => void;
  addToCart: (item: MenuItem) => void;
}

export const GuestHomeTab: React.FC<GuestHomeTabProps> = ({
  state,
  table,
  lang,
  currency,
  activeDeals,
  billSubtotal,
  mainCategories,
  selectMainCategory,
  setActiveTab,
  setConnectPromptOpen,
  addDealToCart,
  addToCart,
}) => {
  const isUr = lang === 'ur';
  const showUr = showUrduSub(lang);

  return (
    <div className="space-y-5 pb-2">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#8B1E3F] via-[#7A1836] to-[#510E22] text-white p-5 shadow-md">
        <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold">
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span className="font-mono">{table.rewards.points} pts</span>
            </span>
            {billSubtotal > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('pay')}
                className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-mono font-bold transition-colors"
              >
                {bi(lang, 'Bill:', 'بل:')} {currency}
                {billSubtotal}
              </button>
            )}
          </div>

          <div>
            <h2
              className={`text-lg font-extrabold tracking-tight ${
                isUr ? 'font-urdu text-xl leading-[1.9]' : 'leading-snug'
              }`}
            >
              {isUr
                ? 'اسپائس گارڈن میں خوش آمدید'
                : `Welcome to ${state.settings.restaurantName}`}
            </h2>
            {showUr && (
              <p className="font-urdu text-sm text-rose-100/95 mt-0.5">
                اسپائس گارڈن میں خوش آمدید
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => selectMainCategory('All')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#8B1E3F] text-xs font-extrabold shadow-sm active:scale-95 transition-transform"
          >
            <span>{bi(lang, 'Browse Menu', 'مینو دیکھیں')}</span>
            <ArrowRight className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {/* 4 Clean Quick Action Tiles */}
      <div className="grid grid-cols-4 gap-2.5">
        {[
          {
            en: 'Menu',
            ur: 'مینو',
            icon: UtensilsCrossed,
            tone: 'bg-rose-50 text-[#8B1E3F] border-rose-100',
            onClick: () => selectMainCategory('All'),
          },
          {
            en: 'Deals',
            ur: 'ڈیلز',
            icon: Tag,
            tone: 'bg-amber-50 text-amber-700 border-amber-100',
            onClick: () => selectMainCategory('Deals'),
          },
          {
            en: 'Waiter',
            ur: 'ویٹر',
            icon: BellRing,
            tone: 'bg-emerald-50 text-emerald-700 border-emerald-100',
            onClick: () => setActiveTab('waiter'),
          },
          {
            en: 'WiFi',
            ur: 'وائی فائی',
            icon: Wifi,
            tone: 'bg-sky-50 text-sky-700 border-sky-100',
            onClick: () => setConnectPromptOpen(true),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.en}
              type="button"
              onClick={item.onClick}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div
                className={`w-14 h-14 rounded-2xl border flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.03)] group-active:scale-95 transition-transform ${item.tone}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span
                className={`text-[11px] font-bold text-stone-800 ${
                  isUr ? 'font-urdu text-xs leading-[1.7]' : ''
                }`}
              >
                {isUr ? item.ur : item.en}
              </span>
            </button>
          );
        })}
      </div>

      {/* Special Combo Deals Carousel */}
      {activeDeals.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h3
              className={`text-sm font-extrabold text-stone-900 ${
                isUr ? 'font-urdu leading-[1.9]' : ''
              }`}
            >
              {bi(lang, 'Hot Combos', 'اسپیشل ڈیلز')}
            </h3>
            <button
              type="button"
              onClick={() => selectMainCategory('Deals')}
              className="text-xs font-bold text-[#8B1E3F]"
            >
              {bi(lang, 'See all', 'سب دیکھیں')}
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory no-scrollbar">
            {activeDeals.map((deal) => (
              <div
                key={deal.id}
                className="w-60 snap-start shrink-0 bg-white border border-stone-200/80 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between"
              >
                <div className="relative h-28 bg-stone-100">
                  {deal.imageUrl && (
                    <img
                      src={deal.imageUrl}
                      alt={deal.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className="absolute top-2.5 left-2.5 bg-[#8B1E3F] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                    {deal.badge}
                  </span>
                </div>
                <div className="p-3 space-y-2">
                  <div>
                    <div
                      className={`text-xs font-bold text-stone-900 truncate ${
                        isUr ? 'font-urdu text-sm leading-[1.9]' : ''
                      }`}
                    >
                      {isUr && deal.urduTitle ? deal.urduTitle : deal.title}
                    </div>
                    {showUr && deal.urduTitle && (
                      <div className="font-urdu text-xs text-[#8B1E3F] truncate leading-[1.8]">
                        {deal.urduTitle}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-0.5">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-sm font-mono font-extrabold text-stone-900 tabular-nums">
                        {currency}
                        {deal.dealPrice}
                      </span>
                      {deal.originalPrice > deal.dealPrice && (
                        <span className="text-[10px] font-mono text-stone-400 line-through tabular-nums">
                          {currency}
                          {deal.originalPrice}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => addDealToCart(deal)}
                      className="h-8 px-3 rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition-transform"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{bi(lang, 'Add', 'شامل')}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Category Pills */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3
            className={`text-sm font-extrabold text-stone-900 ${
              isUr ? 'font-urdu leading-[1.9]' : ''
            }`}
          >
            {bi(lang, 'Categories', 'کیٹیگریز')}
          </h3>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {mainCategories
            .filter((c) => c.id !== 'All')
            .map((cat) => {
              const Icon = cat.icon;
              const urCat = URDU_CATEGORIES[cat.id] || cat.label;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectMainCategory(cat.id)}
                  className="px-3.5 py-2.5 rounded-2xl bg-white border border-stone-200/80 hover:border-[#8B1E3F]/40 flex items-center gap-2 shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.03)] active:scale-95 transition-transform"
                >
                  <Icon className="w-4 h-4 text-[#8B1E3F]" />
                  <span
                    className={`text-xs font-bold text-stone-800 ${
                      isUr ? 'font-urdu text-sm leading-[1.7]' : ''
                    }`}
                  >
                    {isUr ? urCat : cat.label}
                  </span>
                </button>
              );
            })}
        </div>
      </section>

      {/* Popular Dishes Horizontal Strip */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3
            className={`text-sm font-extrabold text-stone-900 ${
              isUr ? 'font-urdu leading-[1.9]' : ''
            }`}
          >
            {bi(lang, 'Popular Now', 'مشہور ڈشز')}
          </h3>
          <button
            type="button"
            onClick={() => selectMainCategory('All')}
            className="text-xs font-bold text-[#8B1E3F]"
          >
            {bi(lang, 'Full Menu', 'مکمل مینو')}
          </button>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory no-scrollbar">
          {state.menu.slice(0, 6).map((dish) => {
            const urDish = URDU_DISHES[dish.id];
            return (
              <div
                key={dish.id}
                className="w-44 snap-start shrink-0 bg-white border border-stone-200/80 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between"
              >
                <DishPhoto dish={dish} className="w-full h-26" />
                <div className="p-3 space-y-2">
                  <div>
                    <div
                      className={`text-xs font-bold text-stone-900 truncate ${
                        isUr ? 'font-urdu text-sm leading-[1.9]' : ''
                      }`}
                    >
                      {isUr && urDish ? urDish.name : dish.name}
                    </div>
                    {showUr && urDish && (
                      <div className="font-urdu text-xs text-stone-500 truncate leading-[1.8]">
                        {urDish.name}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-extrabold text-stone-900 tabular-nums">
                      {currency}
                      {dish.price}
                    </span>
                    <button
                      type="button"
                      onClick={() => addToCart(dish)}
                      disabled={!dish.available}
                      className="w-8 h-8 rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
                      aria-label={`Add ${dish.name}`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
