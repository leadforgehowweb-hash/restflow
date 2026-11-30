import React, { useMemo, useState } from 'react';
import { Bike, Minus, Plus, ShoppingBag, Trash2, Utensils } from 'lucide-react';
import {
  CustomerProfile,
  DeliveryRider,
  MenuItem,
  Order,
  Permission,
  PortionSize,
  PromoDeal,
} from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import { CartLine } from './types';

interface DirectOrderPosTabProps {
  currency: string;
  menu: MenuItem[];
  deals: PromoDeal[];
  customers: CustomerProfile[];
  riders: DeliveryRider[];
  gstPct: number;
  serviceChargePct: number;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  onOrderPlaced: (order: Order, settleNow: boolean) => void;
}

export const DirectOrderPosTab: React.FC<DirectOrderPosTabProps> = ({
  currency,
  menu,
  deals,
  customers,
  riders,
  gstPct,
  serviceChargePct,
  hasPermission,
  apiCall,
  onOrderPlaced,
}) => {
  const [orderType, setOrderType] = useState<'takeaway' | 'delivery'>('takeaway');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryFee, setDeliveryFee] = useState(120);
  const [selectedRiderId, setSelectedRiderId] = useState('');
  const [menuFilter, setMenuFilter] = useState<'All' | 'Starters' | 'Mains' | 'Desserts' | 'Drinks' | 'Deals'>('All');
  const [searchDish, setSearchDish] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [selectedSize, setSelectedSize] = useState<PortionSize>('M');

  const matchedCustomer = useMemo(() => {
    const clean = customerPhone.replace(/[^0-9]/g, '');
    if (clean.length < 5) return undefined;
    return customers.find((c) => c.phone.replace(/[^0-9]/g, '').includes(clean));
  }, [customerPhone, customers]);

  const filteredMenu = useMemo(() => {
    const q = searchDish.trim().toLowerCase();
    return menu.filter((m) => {
      if (menuFilter !== 'All' && menuFilter !== 'Deals' && m.category !== menuFilter) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menu, menuFilter, searchDish]);

  const addDishToCart = (dishId: string) => {
    const dish = menu.find((m) => m.id === dishId);
    if (!dish || !dish.available) return;
    const rawPrice = dish.sizes[selectedSize] ?? dish.price;
    const disc = dish.deal?.discountPct ?? 0;
    const unitPrice = Math.round(rawPrice * (1 - disc / 100));
    const key = `dish-${dish.id}-${selectedSize}`;
    setCart((prev) => {
      const ex = prev.find((c) => c.key === key);
      if (ex) return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      return [...prev, { key, menuItemId: dish.id, name: dish.name, size: selectedSize, unitPrice, qty: 1 }];
    });
  };

  const addDealToCart = (dealId: string) => {
    const deal = deals.find((d) => d.id === dealId);
    if (!deal || !deal.active) return;
    const key = `deal-${deal.id}`;
    setCart((prev) => {
      const ex = prev.find((c) => c.key === key);
      if (ex) return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      return [...prev, { key, dealId: deal.id, name: deal.title, size: 'M', unitPrice: deal.dealPrice, qty: 1 }];
    });
  };

  const cartSubtotal = cart.reduce((s, c) => s + c.unitPrice * c.qty, 0);
  const cartGst = Math.round((cartSubtotal * gstPct) / 100);
  const cartSc = Math.round((cartSubtotal * serviceChargePct) / 100);
  const cartTotal = cartSubtotal + cartGst + cartSc + (orderType === 'delivery' ? deliveryFee : 0);

  const handlePlaceDirectOrder = async (settleNow: boolean) => {
    if (cart.length === 0) return;
    const res = await apiCall<{ order: Order }>(
      '/api/orders/direct',
      'POST',
      {
        orderType,
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          dealId: c.dealId,
          size: c.size,
          qty: c.qty,
        })),
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        deliveryAddress: orderType === 'delivery' ? deliveryAddress.trim() : undefined,
        deliveryFee: orderType === 'delivery' ? deliveryFee : 0,
        riderId: orderType === 'delivery' && selectedRiderId ? selectedRiderId : null,
      },
      `${orderType === 'delivery' ? 'Delivery' : 'Takeaway'} order sent to Kitchen!`
    );
    if (res.ok && res.data?.order) {
      setCart([]);
      setCustomerPhone('');
      setCustomerName('');
      setDeliveryAddress('');
      onOrderPlaced(res.data.order, settleNow);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-7 min-w-0 bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Starters', 'Mains', 'Desserts', 'Drinks', 'Deals'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setMenuFilter(cat)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                  menuFilter === cat
                    ? 'bg-[#8B1E3F] text-white border-[#8B1E3F]'
                    : 'bg-gray-50 text-gray-700 border-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-gray-100 p-0.5 rounded-lg">
              {(['S', 'M', 'L'] as PortionSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`px-2 py-1 rounded text-[11px] font-bold ${
                    selectedSize === sz ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
            <input
              value={searchDish}
              onChange={(e) => setSearchDish(e.target.value)}
              placeholder="Search dish..."
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 w-36"
            />
          </div>
        </div>

        {menuFilter === 'Deals' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {deals
              .filter((d) => d.active)
              .map((deal) => (
                <button
                  key={deal.id}
                  type="button"
                  onClick={() => addDealToCart(deal.id)}
                  className="text-left border border-gray-200 rounded-xl p-3.5 hover:border-[#8B1E3F] hover:bg-rose-50/30 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-gray-900">{deal.title}</span>
                    <span className="text-xs font-mono font-extrabold text-[#8B1E3F]">
                      {currency}
                      {deal.dealPrice}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 line-clamp-2">{deal.description}</p>
                </button>
              ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-1">
            {filteredMenu.map((dish) => {
              const rawPrice = dish.sizes[selectedSize] ?? dish.price;
              const finalPrice = dish.deal?.discountPct
                ? Math.round(rawPrice * (1 - dish.deal.discountPct / 100))
                : rawPrice;
              return (
                <button
                  key={dish.id}
                  type="button"
                  disabled={!dish.available}
                  onClick={() => addDishToCart(dish.id)}
                  className="text-left border border-gray-200 rounded-xl p-3 hover:border-[#8B1E3F] hover:bg-rose-50/20 disabled:opacity-45 flex items-center gap-3 transition-colors"
                >
                  <div className="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
                    {dish.imageUrl ? (
                      <img
                        src={dish.imageUrl}
                        alt={dish.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Utensils className="w-4 h-4 text-gray-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-gray-900 truncate">{dish.name}</div>
                    <div className="text-[11px] text-gray-500">
                      {dish.station} · {dish.prepMode === 'pre_made' ? 'Ready' : 'Cook'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-extrabold text-[#8B1E3F]">
                      {currency}
                      {finalPrice}
                    </div>
                    <div className="text-[10px] text-gray-400">Size {selectedSize}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="xl:col-span-5 min-w-0 bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setOrderType('takeaway')}
            className={`py-2.5 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 ${
              orderType === 'takeaway'
                ? 'bg-[#8B1E3F] text-white border-[#8B1E3F]'
                : 'bg-gray-50 text-gray-700 border-gray-200'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Takeaway (Parcel)</span>
          </button>
          <button
            type="button"
            onClick={() => setOrderType('delivery')}
            className={`py-2.5 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 ${
              orderType === 'delivery'
                ? 'bg-gray-900 text-white border-gray-900'
                : 'bg-gray-50 text-gray-700 border-gray-200'
            }`}
          >
            <Bike className="w-3.5 h-3.5" />
            <span>Home Delivery</span>
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-gray-500 block mb-1">
                Customer Phone (CRM Lookup)
              </label>
              <input
                value={customerPhone}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomerPhone(val);
                  const clean = val.replace(/[^0-9]/g, '');
                  if (clean.length >= 6) {
                    const found = customers.find((c) => c.phone.replace(/[^0-9]/g, '') === clean);
                    if (found) {
                      setCustomerName(found.name);
                      if (found.address) setDeliveryAddress(found.address);
                    }
                  }
                }}
                placeholder="0300-1234567"
                className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
              />
            </div>
            <div>
              <label className="text-[11px] text-gray-500 block mb-1">Customer Name</label>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ahmed / Walk-in"
                className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
              />
            </div>
          </div>

          {matchedCustomer && (
            <div className="flex items-center justify-between text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-3 py-1.5">
              <span>
                CRM Match: <strong>{matchedCustomer.name}</strong> · {matchedCustomer.visitCount} visits
              </span>
              <button
                type="button"
                onClick={() => {
                  setCustomerName(matchedCustomer.name);
                  setCustomerPhone(matchedCustomer.phone);
                  if (matchedCustomer.address) setDeliveryAddress(matchedCustomer.address);
                }}
                className="font-bold underline"
              >
                {matchedCustomer.loyaltyPoints} pts · Fill
              </button>
            </div>
          )}

          {orderType === 'delivery' && (
            <div className="space-y-2">
              <div>
                <label className="text-[11px] text-gray-500 block mb-1">
                  Delivery Address *
                </label>
                <input
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House, Street, Block, Sector..."
                  className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-gray-500 block mb-1">
                    Delivery Charges ({currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={deliveryFee}
                    onChange={(e) => setDeliveryFee(Math.max(0, Number(e.target.value)))}
                    className="w-full text-xs font-mono border border-gray-200 rounded-lg px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-gray-500 block mb-1">Assign Rider</label>
                  <select
                    value={selectedRiderId}
                    onChange={(e) => setSelectedRiderId(e.target.value)}
                    className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white"
                  >
                    <option value="">Assign Later</option>
                    {riders.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.status === 'available' ? 'Free' : 'Busy'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-gray-200 pt-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-gray-900">
            <span>Order Cart ({cart.reduce((s, c) => s + c.qty, 0)} items)</span>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-[11px] font-semibold text-rose-600 hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="py-6 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl">
              Left side se dishes ya deals par click kar ke add karein.
            </div>
          ) : (
            <div className="max-h-52 overflow-y-auto divide-y divide-gray-100 border border-gray-200 rounded-xl px-3">
              {cart.map((item) => (
                <div key={item.key} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-gray-900 truncate">
                      {item.name} ({item.size})
                    </div>
                    <div className="text-[11px] font-mono text-gray-500">
                      {currency}
                      {item.unitPrice} each
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCart((prev) =>
                          prev
                            .map((c) => (c.key === item.key ? { ...c, qty: c.qty - 1 } : c))
                            .filter((c) => c.qty > 0)
                        )
                      }
                      className="p-1 rounded border border-gray-200 hover:bg-gray-100"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center font-mono font-bold">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setCart((prev) =>
                          prev.map((c) => (c.key === item.key ? { ...c, qty: c.qty + 1 } : c))
                        )
                      }
                      className="p-1 rounded border border-gray-200 hover:bg-gray-100"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCart((prev) => prev.filter((c) => c.key !== item.key))}
                      className="p-1 text-gray-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="bg-gray-50 rounded-xl p-3 space-y-1 text-xs">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">
                {currency}
                {cartSubtotal}
              </span>
            </div>
            {cartGst > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>GST ({gstPct}%)</span>
                <span className="font-mono tabular-nums">
                  {currency}
                  {cartGst}
                </span>
              </div>
            )}
            {cartSc > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>Service Charge ({serviceChargePct}%)</span>
                <span className="font-mono tabular-nums">
                  {currency}
                  {cartSc}
                </span>
              </div>
            )}
            {orderType === 'delivery' && (
              <div className="flex justify-between text-gray-600">
                <span>Delivery Fee</span>
                <span className="font-mono tabular-nums">
                  {currency}
                  {deliveryFee}
                </span>
              </div>
            )}
            <div className="flex justify-between font-extrabold text-sm text-gray-900 pt-1 border-t border-gray-200">
              <span>Estimated Total</span>
              <span className="font-mono tabular-nums text-[#8B1E3F]">
                {currency}
                {cartTotal}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => handlePlaceDirectOrder(false)}
              className="py-2.5 rounded-xl border border-gray-900 text-gray-900 text-xs font-bold hover:bg-gray-50 disabled:opacity-40"
            >
              Send to Kitchen + KOT
            </button>
            <button
              type="button"
              disabled={cart.length === 0 || !hasPermission('billing:pay')}
              onClick={() => handlePlaceDirectOrder(true)}
              className="py-2.5 rounded-xl bg-[#8B1E3F] text-white text-xs font-bold hover:bg-[#731834] disabled:opacity-40"
            >
              Send &amp; Settle Bill
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
