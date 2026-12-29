import { BakeryEntry, EntryFormPayload } from '../types';
import { getDaysAgoISO } from '../utils/formatters';

export const DEFAULT_BAKERY_NAME = 'Maida & Mint';
export const DEFAULT_INCOME_TARGET = 180000;
export const DEFAULT_EXPENSE_BUDGET = 95000;

export function buildSampleEntries(ownerId = 'preview'): BakeryEntry[] {
  const rows: Array<EntryFormPayload & { id: string }> = [
    {
      id: 'sample-1',
      type: 'income',
      category: 'cakes',
      title: 'Raspberry Velvet Celebration Cakes (4)',
      amount: 14800,
      paymentMethod: 'upi',
      date: getDaysAgoISO(0),
      note: 'Two 1.5 kg weekend orders + walk-in counter cakes',
    },
    {
      id: 'sample-2',
      type: 'expense',
      category: 'ingredients',
      title: 'Cultured Butter, Belgian Cocoa & Maida',
      amount: 9650,
      paymentMethod: 'bank_transfer',
      date: getDaysAgoISO(0),
      note: 'Weekly restock from Anand Dairy & grain mill',
    },
    {
      id: 'sample-3',
      type: 'income',
      category: 'breads',
      title: 'Morning Sourdough & Butter Croissant Batch',
      amount: 11250,
      paymentMethod: 'cash',
      date: getDaysAgoISO(1),
      note: 'Sold out by 11:30 AM including 12 café pre-orders',
    },
    {
      id: 'sample-4',
      type: 'income',
      category: 'cookies_cafe',
      title: 'Pistachio Macaron Boxes & Iced Lattes',
      amount: 8900,
      paymentMethod: 'card',
      date: getDaysAgoISO(2),
      note: '18 gift boxes of 6 macarons + beverage counter',
    },
    {
      id: 'sample-5',
      type: 'expense',
      category: 'packaging',
      title: 'Pastel Mint & Blush Cake Boxes (250 pcs)',
      amount: 5400,
      paymentMethod: 'upi',
      date: getDaysAgoISO(2),
      note: '8-inch window boxes, cotton twine & kraft bags',
    },
    {
      id: 'sample-6',
      type: 'income',
      category: 'catering',
      title: 'Engagement High-Tea Dessert Table',
      amount: 32500,
      paymentMethod: 'bank_transfer',
      date: getDaysAgoISO(3),
      note: 'Mini tarts, lemon madeleines & rosewater cupcakes',
    },
    {
      id: 'sample-7',
      type: 'expense',
      category: 'utilities',
      title: 'Commercial LPG Cylinders & Deck Oven Power',
      amount: 8200,
      paymentMethod: 'upi',
      date: getDaysAgoISO(4),
      note: '2 commercial refills plus mid-month meter bill',
    },
    {
      id: 'sample-8',
      type: 'income',
      category: 'cakes',
      title: 'Daily Pastry Counter & Tres Leches Tubs',
      amount: 13400,
      paymentMethod: 'upi',
      date: getDaysAgoISO(4),
      note: 'Strong evening rush — 28 tubs sold',
    },
    {
      id: 'sample-9',
      type: 'expense',
      category: 'staff',
      title: 'Assistant Baker & Runner Weekly Payout',
      amount: 14500,
      paymentMethod: 'bank_transfer',
      date: getDaysAgoISO(5),
      note: 'Includes Saturday overtime for catering prep',
    },
    {
      id: 'sample-10',
      type: 'income',
      category: 'breads',
      title: 'Weekend Brioche, Focaccia & Baguette Sales',
      amount: 16200,
      paymentMethod: 'card',
      date: getDaysAgoISO(6),
      note: 'Rosemary sea-salt focaccia topped sales',
    },
  ];

  return rows.map((row) => ({ ...row, ownerId }));
}
