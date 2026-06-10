
import { Firestore, doc, setDoc, collection, addDoc, updateDoc, deleteDoc, getDoc, getDocs, query, orderBy, where, serverTimestamp } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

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

// Helper functions for cloud mutations with proper error handling
export const cloudStorage = {
  async addProfile(db: Firestore, userId: string, name: string) {
    const profilesRef = collection(db, 'users', userId, 'profiles');
    addDoc(profilesRef, { name, createdAt: serverTimestamp() })
      .catch(async (e) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: profilesRef.path,
          operation: 'create',
          requestResourceData: { name }
        }));
      });
  },

  async deleteProfile(db: Firestore, userId: string, profileId: string) {
    const docRef = doc(db, 'users', userId, 'profiles', profileId);
    deleteDoc(docRef).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete'
      }));
    });
  },

  async addMember(db: Firestore, userId: string, profileId: string, member: Omit<Member, 'id'>) {
    const ref = collection(db, 'users', userId, 'profiles', profileId, 'members');
    addDoc(ref, member).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: ref.path,
        operation: 'create',
        requestResourceData: member
      }));
    });
  },

  async updateMember(db: Firestore, userId: string, profileId: string, memberId: string, name: string) {
    const ref = doc(db, 'users', userId, 'profiles', profileId, 'members', memberId);
    updateDoc(ref, { name }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: ref.path,
        operation: 'update',
        requestResourceData: { name }
      }));
    });
  },

  async deleteMember(db: Firestore, userId: string, profileId: string, memberId: string) {
    const ref = doc(db, 'users', userId, 'profiles', profileId, 'members', memberId);
    deleteDoc(ref).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: ref.path,
        operation: 'delete'
      }));
    });
  },

  async upsertTransaction(db: Firestore, userId: string, profileId: string, tx: Transaction) {
    const ref = doc(db, 'users', userId, 'profiles', profileId, 'transactions', tx.id);
    setDoc(ref, tx, { merge: true }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: ref.path,
        operation: 'write',
        requestResourceData: tx
      }));
    });
  },

  async savePrices(db: Firestore, userId: string, profileId: string, prices: Prices) {
    const ref = doc(db, 'users', userId, 'profiles', profileId, 'config', 'prices');
    setDoc(ref, prices).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: ref.path,
        operation: 'write',
        requestResourceData: prices
      }));
    });
  }
};
