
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
  quantityMain: number; // Liters or KG
  quantitySub: number; // ML or Grams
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
  PROFILES: 'milkmitra_profiles',
  ACTIVE_PROFILE_ID: 'milkmitra_active_profile_id',
};

export const storage = {
  getProfiles: (): Profile[] => {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(STORAGE_KEYS.PROFILES);
    return data ? JSON.parse(data) : [{ id: 'default', name: 'Primary Account' }];
  },

  saveProfiles: (profiles: Profile[]) => {
    localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(profiles));
  },

  getActiveProfileId: (): string => {
    if (typeof window === 'undefined') return 'default';
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_PROFILE_ID) || 'default';
  },

  setActiveProfileId: (id: string) => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_PROFILE_ID, id);
  },

  getMembers: (): Member[] => {
    if (typeof window === 'undefined') return [];
    const profileId = storage.getActiveProfileId();
    const data = localStorage.getItem(`${profileId}_members`);
    return data ? JSON.parse(data) : [];
  },

  saveMembers: (members: Member[]) => {
    const profileId = storage.getActiveProfileId();
    localStorage.setItem(`${profileId}_members`, JSON.stringify(members));
  },

  getTransactions: (): Transaction[] => {
    if (typeof window === 'undefined') return [];
    const profileId = storage.getActiveProfileId();
    const data = localStorage.getItem(`${profileId}_transactions`);
    return data ? JSON.parse(data) : [];
  },

  saveTransactions: (transactions: Transaction[]) => {
    const profileId = storage.getActiveProfileId();
    localStorage.setItem(`${profileId}_transactions`, JSON.stringify(transactions));
  },

  upsertTransaction: (newTx: Transaction) => {
    const txs = storage.getTransactions();
    const index = txs.findIndex(t => 
      t.memberId === newTx.memberId && 
      t.date === newTx.date && 
      t.productType === newTx.productType
    );
    if (index > -1) {
      txs[index] = newTx;
    } else {
      txs.push(newTx);
    }
    storage.saveTransactions(txs);
  },

  getPrices: (): Prices => {
    if (typeof window === 'undefined') return { Milk: 60, Paneer: 400, Ghee: 600, Dahi: 80 };
    const profileId = storage.getActiveProfileId();
    const data = localStorage.getItem(`${profileId}_prices`);
    return data ? JSON.parse(data) : { Milk: 60, Paneer: 400, Ghee: 600, Dahi: 80 };
  },

  savePrices: (prices: Prices) => {
    const profileId = storage.getActiveProfileId();
    localStorage.setItem(`${profileId}_prices`, JSON.stringify(prices));
  }
};
