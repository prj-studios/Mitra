export interface Member {
  id: string;
  name: string;
  displayOrder: number;
  mobile?: string;
  address?: string;
}

export type ProductType = 'Milk' | 'Paneer' | 'Ghee' | 'Dahi';

export interface Transaction {
  id: string;
  memberId: string;
  productType: ProductType;
  date: string; // YYYY-MM-DD
  quantityMain: number;
  quantitySub: number;
  rate: number;
  totalAmount: number;
  isHoliday?: boolean;
  holidayReason?: string;
  isDuplicate?: boolean;
  originalId?: string;
}

export type PaymentMode = 'Cash' | 'Online';

export interface Payment {
  id: string;
  memberId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  mode: PaymentMode;
  note?: string;
  isDuplicate?: boolean;
  originalId?: string;
}

export interface Profile {
  id: string;
  name: string;
}

export interface Prices {
  Milk: number;
  Paneer: number;
  Ghee: number;
  Dahi: number;
}

const STORAGE_KEYS = {
  MEMBERS: 'milkmitra_members',
  TRANSACTIONS: 'milkmitra_transactions',
  PAYMENTS: 'milkmitra_payments',
  PROFILES: 'milkmitra_profiles',
  ACTIVE_PROFILE: 'milkmitra_active_profile',
  PRICES: 'milkmitra_prices'
};

export const storage = {
  getProfiles: (): Profile[] => {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(STORAGE_KEYS.PROFILES);
    return data ? JSON.parse(data) : [];
  },
  saveProfiles: (profiles: Profile[]) => {
    localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(profiles));
  },
  getActiveProfileId: (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_PROFILE);
  },
  setActiveProfileId: (id: string | null) => {
    if (id) localStorage.setItem(STORAGE_KEYS.ACTIVE_PROFILE, id);
    else localStorage.removeItem(STORAGE_KEYS.ACTIVE_PROFILE);
  },
  getMembers: (profileId: string): Member[] => {
    if (typeof window === 'undefined' || !profileId) return [];
    const data = localStorage.getItem(`${STORAGE_KEYS.MEMBERS}_${profileId}`);
    return data ? JSON.parse(data) : [];
  },
  saveMembers: (profileId: string, members: Member[]) => {
    if (!profileId) return;
    localStorage.setItem(`${STORAGE_KEYS.MEMBERS}_${profileId}`, JSON.stringify(members));
  },
  getTransactions: (profileId: string): Transaction[] => {
    if (typeof window === 'undefined' || !profileId) return [];
    const data = localStorage.getItem(`${STORAGE_KEYS.TRANSACTIONS}_${profileId}`);
    return data ? JSON.parse(data) : [];
  },
  saveTransactions: (profileId: string, txs: Transaction[]) => {
    if (!profileId) return;
    localStorage.setItem(`${STORAGE_KEYS.TRANSACTIONS}_${profileId}`, JSON.stringify(txs));
  },
  getPayments: (profileId: string): Payment[] => {
    if (typeof window === 'undefined' || !profileId) return [];
    const data = localStorage.getItem(`${STORAGE_KEYS.PAYMENTS}_${profileId}`);
    return data ? JSON.parse(data) : [];
  },
  savePayments: (profileId: string, payments: Payment[]) => {
    if (!profileId) return;
    localStorage.setItem(`${STORAGE_KEYS.PAYMENTS}_${profileId}`, JSON.stringify(payments));
  },
  getPrices: (profileId: string): Prices => {
    const defaultPrices = { Milk: 60, Paneer: 400, Ghee: 600, Dahi: 80 };
    if (typeof window === 'undefined' || !profileId) return defaultPrices;
    const data = localStorage.getItem(`${STORAGE_KEYS.PRICES}_${profileId}`);
    return data ? JSON.parse(data) : defaultPrices;
  },
  savePrices: (profileId: string, prices: Prices) => {
    if (!profileId) return;
    localStorage.setItem(`${STORAGE_KEYS.PRICES}_${profileId}`, JSON.stringify(prices));
  }
};