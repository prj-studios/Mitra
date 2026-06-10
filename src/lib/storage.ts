export interface Member {
  id: string;
  name: string;
  displayOrder: number;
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
  PROFILES: 'milkmitra_profiles',
  ACTIVE_PROFILE: 'milkmitra_active_profile',
  PRICES: 'milkmitra_prices'
};

export const storage = {
  // Profiles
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

  // Members
  getMembers: (profileId: string): Member[] => {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(`${STORAGE_KEYS.MEMBERS}_${profileId}`);
    return data ? JSON.parse(data) : [];
  },
  saveMembers: (profileId: string, members: Member[]) => {
    localStorage.setItem(`${STORAGE_KEYS.MEMBERS}_${profileId}`, JSON.stringify(members));
  },

  // Transactions
  getTransactions: (profileId: string): Transaction[] => {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(`${STORAGE_KEYS.TRANSACTIONS}_${profileId}`);
    return data ? JSON.parse(data) : [];
  },
  saveTransactions: (profileId: string, txs: Transaction[]) => {
    localStorage.setItem(`${STORAGE_KEYS.TRANSACTIONS}_${profileId}`, JSON.stringify(txs));
  },

  // Prices
  getPrices: (profileId: string): Prices => {
    if (typeof window === 'undefined') return { Milk: 60, Paneer: 400, Ghee: 600, Dahi: 80 };
    const data = localStorage.getItem(`${STORAGE_KEYS.PRICES}_${profileId}`);
    return data ? JSON.parse(data) : { Milk: 60, Paneer: 400, Ghee: 600, Dahi: 80 };
  },
  savePrices: (profileId: string, prices: Prices) => {
    localStorage.setItem(`${STORAGE_KEYS.PRICES}_${profileId}`, JSON.stringify(prices));
  }
};