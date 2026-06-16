export interface Member {
  id: string;
  name: string;
  displayOrder: number;
  mobile?: string;
  address?: string;
  deletedAt?: number;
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
  deletedAt?: number;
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
  deletedAt?: number;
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

export interface Inventory {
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
  PRICES: 'milkmitra_prices',
  BIN: 'milkmitra_bin',
  INVENTORY: 'milkmitra_inventory'
};

export interface TrashItem {
  type: 'member' | 'transaction' | 'payment';
  data: any;
  deletedAt: number;
}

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
    const members = data ? JSON.parse(data) : [];
    return members.filter((m: Member) => !m.deletedAt);
  },
  saveMembers: (profileId: string, members: Member[]) => {
    if (!profileId) return;
    localStorage.setItem(`${STORAGE_KEYS.MEMBERS}_${profileId}`, JSON.stringify(members));
  },
  getTransactions: (profileId: string): Transaction[] => {
    if (typeof window === 'undefined' || !profileId) return [];
    const data = localStorage.getItem(`${STORAGE_KEYS.TRANSACTIONS}_${profileId}`);
    const txs = data ? JSON.parse(data) : [];
    return txs.filter((t: Transaction) => !t.deletedAt);
  },
  saveTransactions: (profileId: string, txs: Transaction[]) => {
    if (!profileId) return;
    localStorage.setItem(`${STORAGE_KEYS.TRANSACTIONS}_${profileId}`, JSON.stringify(txs));
  },
  getPayments: (profileId: string): Payment[] => {
    if (typeof window === 'undefined' || !profileId) return [];
    const data = localStorage.getItem(`${STORAGE_KEYS.PAYMENTS}_${profileId}`);
    const payments = data ? JSON.parse(data) : [];
    return payments.filter((p: Payment) => !p.deletedAt);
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
  },
  getInventory: (profileId: string, date?: string): Inventory => {
    const defaultInv = { Milk: 0, Paneer: 0, Ghee: 0, Dahi: 0 };
    if (typeof window === 'undefined' || !profileId) return defaultInv;
    const targetDate = date || new Date().toISOString().split('T')[0];
    const data = localStorage.getItem(`${STORAGE_KEYS.INVENTORY}_${profileId}_${targetDate}`);
    return data ? JSON.parse(data) : defaultInv;
  },
  saveInventory: (profileId: string, inventory: Inventory, date?: string) => {
    if (!profileId) return;
    const targetDate = date || new Date().toISOString().split('T')[0];
    localStorage.setItem(`${STORAGE_KEYS.INVENTORY}_${profileId}_${targetDate}`, JSON.stringify(inventory));
  },
  getBin: (profileId: string): TrashItem[] => {
    if (typeof window === 'undefined' || !profileId) return [];
    const data = localStorage.getItem(`${STORAGE_KEYS.BIN}_${profileId}`);
    return data ? JSON.parse(data) : [];
  },
  saveBin: (profileId: string, items: TrashItem[]) => {
    if (!profileId) return;
    localStorage.setItem(`${STORAGE_KEYS.BIN}_${profileId}`, JSON.stringify(items));
  },
  moveToBin: (profileId: string, type: TrashItem['type'], item: any) => {
    const bin = storage.getBin(profileId);
    const trashItem: TrashItem = {
      type,
      data: { ...item, deletedAt: Date.now() },
      deletedAt: Date.now()
    };
    storage.saveBin(profileId, [...bin, trashItem]);
  }
};