import { CategoryKey, EntryType } from '../types';

export interface CategoryMeta {
  key: CategoryKey;
  label: string;
  shortLabel: string;
  defaultType: EntryType;
  image?: string;
  fallbackKind: 'cake' | 'bread' | 'cookie' | 'catering' | 'ingredients' | 'packaging' | 'utilities' | 'staff';
  description: string;
  bgClass: string;
  borderClass: string;
  inkClass: string;
  chartColor: string;
}

export const HERO_BAKERY_IMAGE = '/src/assets/images/hero_bakery_counter_1798526143356.jpg';

export const CATEGORIES: CategoryMeta[] = [
  {
    key: 'cakes',
    label: 'Cakes & Pastries',
    shortLabel: 'Cakes',
    defaultType: 'income',
    image: '/src/assets/images/cat_cakes_pastries_1798526143937.jpg',
    fallbackKind: 'cake',
    description: 'Celebration cakes, slice counters, tarts & mousses',
    bgClass: 'bg-[#FDF0F3]',
    borderClass: 'border-[#F3CDD6]',
    inkClass: 'text-[#9B3150]',
    chartColor: '#E999AD',
  },
  {
    key: 'breads',
    label: 'Breads & Sourdough',
    shortLabel: 'Breads',
    defaultType: 'income',
    image: '/src/assets/images/cat_breads_sourdough_1798526143592.jpg',
    fallbackKind: 'bread',
    description: 'Artisan loaves, croissants, pavs & puff bakes',
    bgClass: 'bg-[#FEF8EB]',
    borderClass: 'border-[#F2E1B8]',
    inkClass: 'text-[#875813]',
    chartColor: '#E8C675',
  },
  {
    key: 'cookies_cafe',
    label: 'Cookies & Café',
    shortLabel: 'Café',
    defaultType: 'income',
    image: '/src/assets/images/cat_beverages_cookies_1798526143572.jpg',
    fallbackKind: 'cookie',
    description: 'Macarons, tea cakes, biscuits & iced brews',
    bgClass: 'bg-[#F3EFFA]',
    borderClass: 'border-[#DDD3F0]',
    inkClass: 'text-[#524380]',
    chartColor: '#B4A3DC',
  },
  {
    key: 'catering',
    label: 'Custom & Bulk Orders',
    shortLabel: 'Bulk Orders',
    defaultType: 'income',
    fallbackKind: 'catering',
    description: 'Wedding dessert tables, hampers & café wholesale',
    bgClass: 'bg-[#EDF7F2]',
    borderClass: 'border-[#CDE8D9]',
    inkClass: 'text-[#1B6B4C]',
    chartColor: '#7CC9A6',
  },
  {
    key: 'ingredients',
    label: 'Ingredients & Dairy',
    shortLabel: 'Ingredients',
    defaultType: 'expense',
    image: '/src/assets/images/cat_ingredients_supply_1798526144228.jpg',
    fallbackKind: 'ingredients',
    description: 'Maida, butter, couverture chocolate, cream & eggs',
    bgClass: 'bg-[#EDF7F2]',
    borderClass: 'border-[#CDE8D9]',
    inkClass: 'text-[#1B6B4C]',
    chartColor: '#88C9AF',
  },
  {
    key: 'packaging',
    label: 'Boxes & Packaging',
    shortLabel: 'Packaging',
    defaultType: 'expense',
    image: '/src/assets/images/cat_packaging_boxes_1798526145739.jpg',
    fallbackKind: 'packaging',
    description: 'Cake boxes, ribbons, cake boards & kraft bags',
    bgClass: 'bg-[#FDF0F3]',
    borderClass: 'border-[#F3CDD6]',
    inkClass: 'text-[#9B3150]',
    chartColor: '#E8A5B8',
  },
  {
    key: 'utilities',
    label: 'Oven, Gas & Rent',
    shortLabel: 'Utilities',
    defaultType: 'expense',
    fallbackKind: 'utilities',
    description: 'Commercial LPG, electricity, water & shop rent',
    bgClass: 'bg-[#EEF5FC]',
    borderClass: 'border-[#CBE0F4]',
    inkClass: 'text-[#2C5985]',
    chartColor: '#95BFE6',
  },
  {
    key: 'staff',
    label: 'Staff & Delivery',
    shortLabel: 'Staff',
    defaultType: 'expense',
    fallbackKind: 'staff',
    description: 'Baker wages, helper stipends & local delivery',
    bgClass: 'bg-[#FEF8EB]',
    borderClass: 'border-[#F2E1B8]',
    inkClass: 'text-[#875813]',
    chartColor: '#E6C282',
  },
];

export const CATEGORY_MAP: Record<CategoryKey, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<CategoryKey, CategoryMeta>,
);

export function getCategoryMeta(key: CategoryKey): CategoryMeta {
  return CATEGORY_MAP[key] ?? CATEGORIES[0];
}

export function getCategoriesForType(type: EntryType): CategoryMeta[] {
  return CATEGORIES.filter((cat) => cat.defaultType === type);
}
