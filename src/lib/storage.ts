
export interface Member {
  id: string;
  name: string;
  displayOrder: number;
}

export interface Transaction {
  id: string;
  memberId: string;
  productType: 'Milk' | 'Paneer' | 'Ghee' | 'Dahi';
  date: string; // YYYY-MM-DD
  quantityLiters?: number;
  quantityML?: number;
  rate: number;
  totalAmount: number;
}

const STORAGE_KEYS = {
  MEMBERS: 'milkmitra_members',
  TRANSACTIONS: 'milkmitra_transactions',
};

export const storage = {
  getMembers: (): Member[] => {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(STORAGE_KEYS.MEMBERS);
    return data ? JSON.parse(data) : [
      { id: '1', name: 'Member 1', displayOrder: 0 },
      { id: '2', name: 'Member 2', displayOrder: 1 },
    ];
  },

  saveMembers: (members: Member[]) => {
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members));
  },

  getTransactions: (): Transaction[] => {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    return data ? JSON.parse(data) : [];
  },

  saveTransactions: (transactions: Transaction[]) => {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  },

  upsertTransaction: (newTx: Transaction) => {
    const txs = storage.getTransactions();
    const index = txs.findIndex(t => t.memberId === newTx.memberId && t.date === newTx.date && t.productType === newTx.productType);
    if (index > -1) {
      txs[index] = newTx;
    } else {
      txs.push(newTx);
    }
    storage.saveTransactions(txs);
  }
};
