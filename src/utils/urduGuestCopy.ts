export type GuestLangMode = 'bilingual' | 'en' | 'ur';

export const URDU_CATEGORIES: Record<string, string> = {
  All: 'سب',
  Deals: 'ڈیلز',
  Starters: 'اسٹارٹرز',
  Mains: 'مین ڈشز',
  Desserts: 'میٹھا',
  Drinks: 'مشروبات',
};

export const URDU_SUBCATEGORIES: Record<string, string> = {
  All: 'تمام اقسام',
  'Tandoor & Grill': 'تندور اور گرل',
  'Crispy Fries & Rolls': 'کرسپی فرائز اور رولز',
  'Biryani & Rice': 'بریانی اور چاول',
  'Curries & Dal': 'سالن اور دال',
  'Tandoori Breads': 'تندوری روٹیاں',
  'Warm Cakes': 'گرم کیک',
  'Coolers & Sodas': 'کولڈ ڈرنکس و سوڈا',
  'Coffee & Lassi': 'کافی اور لسی',
};

export const URDU_DISHES: Record<string, { name: string; desc: string }> = {
  'menu-paneer-tikka': {
    name: 'پنیر تکہ',
    desc: 'دہی اور تندوری مصالحوں میں میرینیٹ شدہ گرلڈ پنیر، پودینے کی چٹنی کے ساتھ۔',
  },
  'menu-chicken-seekh': {
    name: 'چکن سیخ کباب',
    desc: 'کوئلوں پر سِکے مصالحہ دار چکن سیخ کباب، پیاز اور لیموں کے ساتھ۔',
  },
  'menu-veg-biryani': {
    name: 'ویج بریانی',
    desc: 'زعفرانی باسمتی چاول اور سبزیوں کی دم بریانی، رائتہ کے ساتھ۔',
  },
  'menu-dal-makhani': {
    name: 'دال مکھنی',
    desc: 'دھیمی آنچ پر پکی کالی دال، مکھن اور تازہ کریم کے تڑکے کے ساتھ۔',
  },
  'menu-tandoori-roti': {
    name: 'تندوری روٹی',
    desc: 'تندور میں تازہ پکی کرسپی گندم کی روٹی۔',
  },
  'menu-french-fries': {
    name: 'فرینچ فرائز',
    desc: 'پیری پیری مصالحے والے کرسپی سنہری فرینچ فرائز۔',
  },
  'menu-spring-roll': {
    name: 'اسپرنگ رول',
    desc: 'سبزیوں سے بھرے کرسپی رولز، سویٹ چلی ساس کے ساتھ۔',
  },
  'menu-veg-pakora': {
    name: 'ویج پکوڑا',
    desc: 'تازہ تلے کرسپی مکس پکوڑے، املی اور ہری چٹنی کے ساتھ۔',
  },
  'menu-choco-lava': {
    name: 'چوکو لاوا کیک',
    desc: 'گرم چاکلیٹ کیک پگھلی ہوئی چاکلیٹ اور ونیلا آئس کریم کے ساتھ۔',
  },
  'menu-fresh-lime': {
    name: 'فریش لائم سوڈا',
    desc: 'تازہ لیموں، پودینہ اور ٹھنڈا سوڈا کالے نمک کے ساتھ۔',
  },
  'menu-cold-coffee': {
    name: 'کولڈ کافی',
    desc: 'ایسپریسو کافی، ٹھنڈے دودھ اور کوکو فوم کے ساتھ۔',
  },
  'menu-mango-lassi': {
    name: 'مینگو لسی',
    desc: 'ملتانی چونسہ آم اور پستے کے ساتھ گاڑھی میٹھی لسی۔',
  },
};

export const URDU_WAITER_REASONS: Record<string, string> = {
  'Need water / cutlery': 'پانی یا برتن چاہیے',
  'Menu question': 'مینو کے بارے میں سوال',
  'Extra napkins': 'اضافی نیپکنز چاہیے',
  'Bill assistance': 'بل میں مدد چاہیے',
};

export const URDU_PAY_METHODS: Record<string, string> = {
  JazzCash: 'جاز کیش',
  Card: 'کارڈ',
  'Bank Transfer': 'بینک ٹرانسفر',
  Cash: 'کیش (نقد)',
};

export const URDU_STATIONS: Record<string, string> = {
  All: 'تمام اسٹیشن',
  Grill: 'گرل / تندور',
  Fry: 'فرائز اسٹیشن',
  Bar: 'ڈرنکس بار',
  Main: 'مین کچن',
  Dessert: 'میٹھا اسٹیشن',
};

export const URDU_ZONES: Record<string, string> = {
  'Main Hall': 'مین ہال',
  'Family Tables': 'فیملی ٹیبلز',
  'Just Gents Tables': 'صرف مردوں کی ٹیبلز',
  'Just Ladies Tables': 'صرف خواتین کی ٹیبلز',
  'Outdoor Tables': 'آؤٹ ڈور ٹیبلز',
  'Room Tables': 'روم ٹیبلز',
};

export const DISH_IMAGE_FALLBACKS: Record<string, string> = {
  'menu-paneer-tikka': '/src/assets/images/dish_paneer_tikka_1795245300265.jpg',
  'menu-chicken-seekh': '/src/assets/images/dish_chicken_seekh_1795245299900.jpg',
  'menu-veg-biryani': '/src/assets/images/dish_veg_biryani_1795245300737.jpg',
  'menu-dal-makhani': '/src/assets/images/dish_dal_makhani_1795245303432.jpg',
  'menu-tandoori-roti': '/src/assets/images/dish_tandoori_roti_1795245299901.jpg',
  'menu-french-fries': '/src/assets/images/dish_french_fries_1795245300763.jpg',
  'menu-spring-roll': '/src/assets/images/dish_spring_roll_1795245300825.jpg',
  'menu-veg-pakora': '/src/assets/images/dish_veg_pakora_1795245300333.jpg',
  'menu-choco-lava': '/src/assets/images/dish_choco_lava_1795245301177.jpg',
  'menu-fresh-lime': '/src/assets/images/dish_fresh_lime_1795245300186.jpg',
  'menu-cold-coffee': '/src/assets/images/dish_cold_coffee_1795245300327.jpg',
  'menu-mango-lassi': '/src/assets/images/dish_mango_lassi_1795245300171.jpg',
};

export function bi(mode: GuestLangMode, en: string, ur: string): string {
  if (mode === 'ur') return ur;
  return en;
}

export function showUrduSub(mode: GuestLangMode): boolean {
  return mode === 'bilingual';
}

