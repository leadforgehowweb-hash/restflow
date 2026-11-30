import React from 'react';
import {
  BellRing,
  CreditCard,
  Gift,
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
  return (
    <div className="space-y-4">
      {/* Welcome Card */}
      <div className="rounded-2xl bg-[#8B1E3F] text-white p-4 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-white/80">
          <span>{bi(lang, table.label, `ٹیبل ${table.number}`)}</span>
          <span className="font-mono">{table.rewards.points} pts</span>
        </div>
        <h3 className="text-sm font-extrabold leading-snug">
          {lang === 'ur'
            ? 'اسپائس گارڈن میں خوش آمدید'
            : lang === 'en'
            ? `Welcome to ${state.settings.restaurantName}`
            : `Welcome to ${state.settings.restaurantName} · خوش آمدید`}
        </h3>
        <p className="text-[11px] text-white/85 leading-relaxed">
          {lang === 'ur'
            ? 'کھانے کی تصاویر دیکھنے، آرڈر دینے، ویٹر بلانے یا وائی فائی کا پاسورڈ لینے کے لیے نیچے آئیکن دبائیں۔'
            : lang === 'en'
            ? 'Tap an icon below to browse food photos, call your waiter, get WiFi password, or split the bill.'
            : 'Tap an icon below · آرڈر، ویٹر، وائی فائی پاسورڈ یا بل کے لیے آئیکن دبائیں'}
        </p>
      </div>

      {/* Smartphone App Icons Grid */}
      <div>
        <div className="text-xs font-bold text-gray-700 mb-2.5 px-0.5">
          {bi(lang, 'Table Services', 'ٹیبل سروسز')}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[
            {
              en: 'QR Menu',
              ur: 'مینو',
              sub: `${state.menu.length} dishes`,
              icon: UtensilsCrossed,
              bg: 'bg-[#8B1E3F] text-white',
              onClick: () => selectMainCategory('All'),
            },
            {
              en: 'Combo Deals',
              ur: 'اسپیشل ڈیلز',
              sub: `${activeDeals.length} offers`,
              icon: Tag,
              bg: 'bg-rose-600 text-white',
              onClick: () => selectMainCategory('Deals'),
            },
            {
              en: 'Call Waiter',
              ur: 'ویٹر بلائیں',
              sub: table.waiterCall.active ? 'Pinged' : '1-tap',
              icon: BellRing,
              bg: 'bg-amber-500 text-white',
              onClick: () => setActiveTab('waiter'),
            },
            {
              en: 'WiFi Password Lain',
              ur: 'وائی فائی کا پاسورڈ لیں',
              sub: state.settings.wifiPassword,
              icon: Wifi,
              bg: 'bg-sky-600 text-white',
              onClick: () => setConnectPromptOpen(true),
            },
            {
              en: 'Rewards',
              ur: 'انعامات',
              sub: `${table.rewards.points} pts`,
              icon: Gift,
              bg: 'bg-emerald-600 text-white',
              onClick: () => setActiveTab('zone'),
            },
            {
              en: 'Split & Pay',
              ur: 'بل ادا کریں',
              sub: billSubtotal > 0 ? `${currency}${billSubtotal}` : 'Bill',
              icon: CreditCard,
              bg: 'bg-gray-900 text-white',
              onClick: () => setActiveTab('pay'),
            },
          ].map((app) => {
            const Icon = app.icon;
            return (
              <button
                key={app.en}
                onClick={app.onClick}
                className="flex flex-col items-center text-center group"
              >
                <div
                  className={`w-14 h-14 rounded-2xl ${app.bg} flex items-center justify-center shadow-sm group-active:scale-95 transition-transform`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-[11px] font-bold text-gray-900 mt-1.5 leading-tight">
                  {lang === 'ur' ? app.ur : app.en}
                </span>
                {lang === 'bilingual' && (
                  <span className="text-[10px] font-semibold text-[#8B1E3F] leading-tight">
                    {app.ur}
                  </span>
                )}
                {lang !== 'bilingual' && (
                  <span className="text-[10px] text-gray-500 truncate max-w-full">
                    {app.sub}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Hot Combo Deals Strip on Home */}
      {activeDeals.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2 px-0.5">
            <span className="text-xs font-bold text-[#8B1E3F] inline-flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" />
              <span>{bi(lang, 'Hot Deals & Combos', 'اسپیشل ڈیلز اور آفرز')}</span>
            </span>
            <button
              onClick={() => selectMainCategory('Deals')}
              className="text-[11px] font-semibold text-[#8B1E3F]"
            >
              {bi(lang, `All (${activeDeals.length})`, 'سب ڈیلز')}
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {activeDeals.map((deal) => (
              <div
                key={deal.id}
                className="w-52 shrink-0 bg-white border border-rose-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div className="relative h-24 bg-rose-50">
                  {deal.imageUrl && (
                    <img
                      src={deal.imageUrl}
                      alt={deal.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className="absolute top-2 left-2 bg-[#8B1E3F] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                    {deal.badge}
                  </span>
                </div>
                <div className="p-2.5 space-y-1.5">
                  <div className="text-xs font-bold text-gray-900 truncate">
                    {lang === 'ur' && deal.urduTitle ? deal.urduTitle : deal.title}
                  </div>
                  {lang === 'bilingual' && deal.urduTitle && (
                    <div className="text-[10px] font-semibold text-[#8B1E3F] truncate">
                      {deal.urduTitle}
                    </div>
                  )}
                  <div className="text-[10px] text-gray-500 line-clamp-1">
                    {lang === 'ur' && deal.urduDescription
                      ? deal.urduDescription
                      : deal.description}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xs font-mono font-extrabold text-gray-900">
                        {currency}
                        {deal.dealPrice}
                      </span>
                      <span className="text-[10px] font-mono text-gray-400 line-through">
                        {currency}
                        {deal.originalPrice}
                      </span>
                    </div>
                    <button
                      onClick={() => addDealToCart(deal)}
                      className="px-2.5 py-1 rounded-md bg-[#8B1E3F] text-white text-[10px] font-bold"
                    >
                      {lang === 'ur' ? '+ ڈیل لیں' : '+ Add Deal'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Main Category Shortcuts */}
      <div>
        <div className="flex items-center justify-between mb-2 px-0.5">
          <span className="text-xs font-bold text-gray-700">
            {bi(lang, 'Menu Categories', 'مینو کیٹیگریز')}
          </span>
          <button
            onClick={() => selectMainCategory('All')}
            className="text-[11px] font-semibold text-[#8B1E3F]"
          >
            {bi(lang, 'See all', 'سب دیکھیں')}
          </button>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {mainCategories
            .filter((c) => c.id !== 'All')
            .map((cat) => {
              const Icon = cat.icon;
              const urCat = URDU_CATEGORIES[cat.id] || cat.label;
              return (
                <button
                  key={cat.id}
                  onClick={() => selectMainCategory(cat.id)}
                  className={`bg-white border rounded-xl py-2 px-1 flex flex-col items-center gap-1 hover:border-[#8B1E3F]/50 ${
                    cat.id === 'Deals'
                      ? 'border-rose-300 bg-rose-50/40'
                      : 'border-gray-200'
                  }`}
                >
                  <Icon className="w-4 h-4 text-[#8B1E3F]" />
                  <span className="text-[10px] font-bold text-gray-800 leading-tight text-center">
                    {lang === 'ur' ? urCat : cat.label}
                  </span>
                  {lang === 'bilingual' && (
                    <span className="text-[9px] text-gray-500 leading-tight text-center">
                      {urCat}
                    </span>
                  )}
                </button>
              );
            })}
        </div>
      </div>

      {/* Popular Dishes Photo Strip */}
      <div>
        <div className="text-xs font-bold text-gray-700 mb-2 px-0.5">
          {bi(lang, 'Popular Dishes', 'مشہور ڈشز')}
        </div>
        <div className="flex gap-3 overflow-x-auto pb-1">
          {state.menu.slice(0, 5).map((dish) => {
            const urDish = URDU_DISHES[dish.id];
            return (
              <div
                key={dish.id}
                className="w-40 shrink-0 bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <DishPhoto dish={dish} className="w-full h-24" />
                <div className="p-2.5 space-y-1.5">
                  <div className="text-xs font-bold text-gray-900 truncate">
                    {lang === 'ur' && urDish ? urDish.name : dish.name}
                  </div>
                  {lang === 'bilingual' && urDish && (
                    <div className="text-[11px] font-semibold text-gray-500 truncate">
                      {urDish.name}
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-xs font-mono font-bold text-gray-900">
                      {currency}
                      {dish.price}
                    </span>
                    <button
                      onClick={() => addToCart(dish)}
                      className="px-2.5 py-1 rounded-md bg-[#8B1E3F] text-white text-[11px] font-bold"
                    >
                      {lang === 'ur' ? '+ شامل' : '+ Add'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
