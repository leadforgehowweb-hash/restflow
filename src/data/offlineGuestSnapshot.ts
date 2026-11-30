import { DEFAULT_PAYROLL_RULES, PublicRestaurantState } from '../types/restaurant';

const CACHE_KEY = 'websoln_guest_offline_cache_v1';

export const DEFAULT_TABLE_ZONES: string[] = [
  'Main Hall',
  'Family Tables',
  'Just Gents Tables',
  'Just Ladies Tables',
  'Outdoor Tables',
  'Room Tables',
];

function defaultZoneForTableNum(num: number): string {
  if (num <= 35) return 'Main Hall';
  if (num <= 85) return 'Family Tables';
  if (num <= 125) return 'Just Gents Tables';
  if (num <= 160) return 'Just Ladies Tables';
  if (num <= 185) return 'Outdoor Tables';
  return 'Room Tables';
}

export const OFFLINE_FALLBACK_STATE: PublicRestaurantState = {
  settings: {
    brandName: 'Howweb Labs',
    restaurantName: 'Spice Garden',
    currency: 'Rs. ',
    wifiSsid: 'SPICE-GARDEN',
    wifiPassword: 'tasty@2026',
    requirePinForSwitch: false,
    kdsTargetMinutes: 15,
    payrollRules: DEFAULT_PAYROLL_RULES,
    gstPct: 5,
    serviceChargePct: 0,
    activeBranchId: 'br-main',
  },
  tableZones: DEFAULT_TABLE_ZONES,
  tables: Array.from({ length: 200 }, (_, idx) => {
    const num = idx + 1;
    return {
      id: `T${num}`,
      number: num,
      label: `Table ${String(num).padStart(2, '0')}`,
      seats: num % 5 === 0 ? 6 : num % 2 === 0 ? 4 : 2,
      zone: defaultZoneForTableNum(num),
      status: 'free',
      assignedWaiterId: 'st-waiter',
      guestCount: 2,
      guestGroupLabel: 'Table Guest',
      seatedAt: null,
      qrActive: true,
      currentSessionId: `offline-sess-t${num}`,
      waiterCall: {
        active: false,
        reason: '',
        requestedAt: null,
        arrived: false,
        arrivedAt: null,
      },
      rewards: {
        points: 180,
        nextRewardAt: 500,
        rewardName: 'Free Choco Lava Cake',
        redeemedCount: 0,
      },
    };
  }),
  menu: [
    {
      id: 'menu-paneer-tikka',
      name: 'Paneer Tikka',
      category: 'Starters',
      subCategory: 'Tandoor & Grill',
      imageUrl: '/src/assets/images/dish_paneer_tikka_1795245300265.jpg',
      price: 220,
      description: 'Char-grilled cottage cheese marinated in spiced yogurt & Kashmiri chili, served with mint chutney.',
      spiceLevel: 2,
      allergens: ['Contains dairy'],
      sizes: { S: 170, M: 220, L: 290 },
      deal: { label: 'Deal · 10%', discountPct: 10 },
      station: 'Grill',
      available: true,
      prepMinutes: 12,
      recipe: [],
    },
    {
      id: 'menu-chicken-seekh',
      name: 'Chicken Seekh Kebab',
      category: 'Starters',
      subCategory: 'Tandoor & Grill',
      imageUrl: '/src/assets/images/dish_chicken_seekh_1795245299900.jpg',
      price: 260,
      description: 'Hand-minced spiced chicken skewers roasted over live charcoal with pickled onions.',
      spiceLevel: 3,
      allergens: ['Gluten free'],
      sizes: { S: 200, M: 260, L: 340 },
      deal: null,
      station: 'Grill',
      available: true,
      prepMinutes: 14,
      recipe: [],
    },
    {
      id: 'menu-french-fries',
      name: 'French Fries',
      category: 'Starters',
      subCategory: 'Crispy Fries & Rolls',
      imageUrl: '/src/assets/images/dish_french_fries_1795245300763.jpg',
      price: 160,
      description: 'Double-fried crispy golden batons dusted with peri-peri sea salt.',
      spiceLevel: 1,
      allergens: ['Vegan'],
      sizes: { S: 120, M: 160, L: 210 },
      deal: null,
      station: 'Fry',
      available: true,
      prepMinutes: 8,
      recipe: [],
    },
    {
      id: 'menu-spring-roll',
      name: 'Spring Roll',
      category: 'Starters',
      subCategory: 'Crispy Fries & Rolls',
      imageUrl: '/src/assets/images/dish_spring_roll_1795245300825.jpg',
      price: 180,
      description: 'Crisp hand-rolled pastry stuffed with wok-tossed julienne vegetables and sweet chili dip.',
      spiceLevel: 1,
      allergens: ['Contains gluten'],
      sizes: { S: 140, M: 180, L: 240 },
      deal: null,
      station: 'Fry',
      available: true,
      prepMinutes: 9,
      recipe: [],
    },
    {
      id: 'menu-veg-pakora',
      name: 'Veg Pakora',
      category: 'Starters',
      subCategory: 'Crispy Fries & Rolls',
      imageUrl: '/src/assets/images/dish_veg_pakora_1795245300333.jpg',
      price: 140,
      description: 'Assorted crispy gram-flour fritters served with tamarind and coriander chutney.',
      spiceLevel: 2,
      allergens: ['Gluten free'],
      sizes: { S: 110, M: 140, L: 190 },
      deal: null,
      station: 'Fry',
      available: true,
      prepMinutes: 8,
      recipe: [],
    },
    {
      id: 'menu-veg-biryani',
      name: 'Veg Biryani',
      category: 'Mains',
      subCategory: 'Biryani & Rice',
      imageUrl: '/src/assets/images/dish_veg_biryani_1795245300737.jpg',
      price: 340,
      description: 'Slow-cooked saffron basmati rice layered with caramelized onions, seasonal veggies, and raita.',
      spiceLevel: 2,
      allergens: ['Contains dairy', 'Contains nuts'],
      sizes: { S: 260, M: 340, L: 440 },
      deal: { label: 'Combo · 15%', discountPct: 15 },
      station: 'Main',
      available: true,
      prepMinutes: 16,
      recipe: [],
    },
    {
      id: 'menu-dal-makhani',
      name: 'Dal Makhani',
      category: 'Mains',
      subCategory: 'Curries & Dal',
      imageUrl: '/src/assets/images/dish_dal_makhani_1795245303432.jpg',
      price: 290,
      description: '24-hour simmered black lentils finished with white butter, tomato puree, and fresh cream.',
      spiceLevel: 1,
      allergens: ['Contains dairy'],
      sizes: { S: 230, M: 290, L: 380 },
      deal: null,
      station: 'Main',
      available: true,
      prepMinutes: 10,
      recipe: [],
    },
    {
      id: 'menu-tandoori-roti',
      name: 'Tandoori Roti',
      category: 'Mains',
      subCategory: 'Tandoori Breads',
      imageUrl: '/src/assets/images/dish_tandoori_roti_1795245299901.jpg',
      price: 40,
      description: 'Crisp whole-wheat flatbread baked fresh in the clay tandoor.',
      spiceLevel: 0,
      allergens: ['Contains gluten'],
      sizes: { S: 35, M: 40, L: 55 },
      deal: null,
      station: 'Grill',
      available: true,
      prepMinutes: 5,
      recipe: [],
    },
    {
      id: 'menu-choco-lava',
      name: 'Choco Lava Cake',
      category: 'Desserts',
      subCategory: 'Warm Cakes',
      imageUrl: '/src/assets/images/dish_choco_lava_1795245301177.jpg',
      price: 150,
      description: 'Warm baked Belgian chocolate cake with a molten dark cocoa center and vanilla bean scoop.',
      spiceLevel: 0,
      allergens: ['Contains egg', 'Contains dairy'],
      sizes: { S: 120, M: 150, L: 210 },
      deal: { label: 'Free scoop', discountPct: 0 },
      station: 'Dessert',
      available: true,
      prepMinutes: 10,
      recipe: [],
    },
    {
      id: 'menu-fresh-lime',
      name: 'Fresh Lime Soda',
      category: 'Drinks',
      subCategory: 'Coolers & Sodas',
      imageUrl: '/src/assets/images/dish_fresh_lime_1795245300186.jpg',
      price: 90,
      description: 'Hand-pressed Pakistani green lime with chilled sparkling water, mint, and black salt.',
      spiceLevel: 0,
      allergens: ['Vegan'],
      sizes: { S: 70, M: 90, L: 120 },
      deal: null,
      station: 'Bar',
      available: true,
      prepMinutes: 3,
      recipe: [],
    },
    {
      id: 'menu-cold-coffee',
      name: 'Cold Coffee',
      category: 'Drinks',
      subCategory: 'Coffee & Lassi',
      imageUrl: '/src/assets/images/dish_cold_coffee_1795245300327.jpg',
      price: 150,
      description: 'Double-shot Arabica espresso blended with chilled milk, cocoa, and cream foam.',
      spiceLevel: 0,
      allergens: ['Contains dairy'],
      sizes: { S: 120, M: 150, L: 190 },
      deal: null,
      station: 'Bar',
      available: true,
      prepMinutes: 4,
      recipe: [],
    },
    {
      id: 'menu-mango-lassi',
      name: 'Chaunsa Mango Lassi',
      category: 'Drinks',
      subCategory: 'Coffee & Lassi',
      imageUrl: '/src/assets/images/dish_mango_lassi_1795245300171.jpg',
      price: 120,
      description: 'Thick churned yogurt smoothie blended with Multani Chaunsa mango and crushed pistachios.',
      spiceLevel: 0,
      allergens: ['Contains dairy', 'Contains nuts'],
      sizes: { S: 95, M: 120, L: 160 },
      deal: null,
      station: 'Bar',
      available: true,
      prepMinutes: 4,
      recipe: [],
    },
  ],
  deals: [
    {
      id: 'deal-family-feast',
      title: 'Family Biryani & Tandoor Feast',
      urduTitle: 'فیملی بریانی اور تندور ڈیل',
      description: '1x Paneer Tikka + 2x Veg Biryani + 4x Tandoori Roti + 2x Chaunsa Mango Lassi',
      urduDescription: '1 پنیر تکہ + 2 ویج بریانی + 4 تندوری روٹی + 2 مینگو لسی',
      badge: 'Save 23%',
      items: [
        { menuItemId: 'menu-paneer-tikka', qty: 1, size: 'M' },
        { menuItemId: 'menu-veg-biryani', qty: 2, size: 'M' },
        { menuItemId: 'menu-tandoori-roti', qty: 4, size: 'M' },
        { menuItemId: 'menu-mango-lassi', qty: 2, size: 'M' },
      ],
      originalPrice: 1300,
      dealPrice: 999,
      imageUrl: '/src/assets/images/dish_veg_biryani_1795245300737.jpg',
      active: true,
      featured: true,
    },
    {
      id: 'deal-couple-kebab',
      title: 'Couple Kebab & Dal Combo',
      urduTitle: 'کپل کباب اور دال کومبو',
      description: '1x Chicken Seekh Kebab + 1x Dal Makhani + 4x Tandoori Roti + 2x Fresh Lime Soda',
      urduDescription: '1 چکن سیخ کباب + 1 دال مکھنی + 4 تندوری روٹی + 2 فریش لائم سوڈا',
      badge: 'Couple Deal',
      items: [
        { menuItemId: 'menu-chicken-seekh', qty: 1, size: 'M' },
        { menuItemId: 'menu-dal-makhani', qty: 1, size: 'M' },
        { menuItemId: 'menu-tandoori-roti', qty: 4, size: 'M' },
        { menuItemId: 'menu-fresh-lime', qty: 2, size: 'M' },
      ],
      originalPrice: 890,
      dealPrice: 699,
      imageUrl: '/src/assets/images/dish_chicken_seekh_1795245299900.jpg',
      active: true,
      featured: true,
    },
    {
      id: 'deal-snack-box',
      title: 'Crispy Snack & Cold Coffee Box',
      urduTitle: 'کرسپی سنیکس اور کولڈ کافی باکس',
      description: '1x French Fries + 1x Spring Roll + 1x Veg Pakora + 2x Cold Coffee',
      urduDescription: '1 فرینچ فرائز + 1 اسپرنگ رول + 1 ویج پکوڑا + 2 کولڈ کافی',
      badge: 'Save 23%',
      items: [
        { menuItemId: 'menu-french-fries', qty: 1, size: 'M' },
        { menuItemId: 'menu-spring-roll', qty: 1, size: 'M' },
        { menuItemId: 'menu-veg-pakora', qty: 1, size: 'M' },
        { menuItemId: 'menu-cold-coffee', qty: 2, size: 'M' },
      ],
      originalPrice: 780,
      dealPrice: 599,
      imageUrl: '/src/assets/images/dish_french_fries_1795245300763.jpg',
      active: true,
      featured: false,
    },
    {
      id: 'deal-dessert-duo',
      title: 'Sweet Finale Dessert Deal',
      urduTitle: 'میٹھا اسپیشل ڈیل',
      description: '2x Choco Lava Cake + 2x Cold Coffee',
      urduDescription: '2 چوکو لاوا کیک + 2 کولڈ کافی',
      badge: '25% OFF',
      items: [
        { menuItemId: 'menu-choco-lava', qty: 2, size: 'M' },
        { menuItemId: 'menu-cold-coffee', qty: 2, size: 'M' },
      ],
      originalPrice: 600,
      dealPrice: 449,
      imageUrl: '/src/assets/images/dish_choco_lava_1795245301177.jpg',
      active: true,
      featured: false,
    },
  ],
  orders: [],
  payments: [],
  waiterServiceLogs: [],
  waiterReviews: [],
  inventory: [],
  inventoryLogs: [],
  reservations: [],
  staff: [],
  attendanceRecords: [],
  salaryTransactions: [],
  chefReviews: [],
  restaurantFeedbacks: [],
  rolePermissions: {
    owner: [],
    manager: [],
    waiter: [],
    chef: [],
    cashier: [],
  },
  games: {},
  historicalSales: [],
  riders: [],
  expenses: [],
  suppliers: [],
  supplierTransactions: [],
  shiftClosings: [],
  customers: [],
  branches: [
    {
      id: 'br-main',
      name: 'Gulberg Main Branch',
      city: 'Lahore',
      address: 'MM Alam Road, Gulberg III, Lahore',
      phone: '+92 42 35751122',
      active: true,
    },
  ],
  serverTime: Date.now(),
};

export function saveGuestOfflineCache(state: PublicRestaurantState): void {
  try {
    // Store only public guest-safe fields (never staff/audit/internal logs)
    const guestSafe: PublicRestaurantState = {
      ...OFFLINE_FALLBACK_STATE,
      settings: state.settings,
      tables: state.tables,
      tableZones: state.tableZones || DEFAULT_TABLE_ZONES,
      menu: state.menu,
      deals: state.deals || OFFLINE_FALLBACK_STATE.deals,
      orders: state.orders,
      chefReviews: state.chefReviews || [],
      restaurantFeedbacks: state.restaurantFeedbacks || [],
      games: state.games,
    };
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(guestSafe));
  } catch {
    // ignore storage quota errors
  }
}

export function loadGuestOfflineCache(): PublicRestaurantState | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PublicRestaurantState;
    if (!parsed || !Array.isArray(parsed.menu) || !Array.isArray(parsed.tables)) {
      return null;
    }
    if (!Array.isArray(parsed.deals)) {
      parsed.deals = OFFLINE_FALLBACK_STATE.deals;
    }
    if (!Array.isArray(parsed.tableZones) || parsed.tableZones.length === 0) {
      parsed.tableZones = DEFAULT_TABLE_ZONES;
    }
    if (!Array.isArray(parsed.chefReviews)) {
      parsed.chefReviews = [];
    }
    if (!Array.isArray(parsed.restaurantFeedbacks)) {
      parsed.restaurantFeedbacks = [];
    }
    if (parsed.settings && parsed.settings.currency === '₹') {
      parsed.settings.currency = 'Rs. ';
    }
    return parsed;
  } catch {
    return null;
  }
}
