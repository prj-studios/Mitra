"use client"

import React, { useState, useEffect } from 'react';
import { ArrowLeft, Trash2, RotateCcw, Ghost, User, Receipt, IndianRupee, AlertCircle } from 'lucide-react';
import { storage, TrashItem } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface BinViewProps {
  onBack: () => void;
  activeProfileId: string;
}

export function BinView({ onBack, activeProfileId }: BinViewProps) {
  const [items, setItems] = useState<TrashItem[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (activeProfileId) {
      setItems(storage.getBin(activeProfileId).sort((a, b) => b.deletedAt - a.deletedAt));
    }
  }, [activeProfileId]);

  const handleRestore = (item: TrashItem) => {
    if (!activeProfileId) return;

    // Restore to appropriate collection
    if (item.type === 'member') {
      const current = storage.getMembers(activeProfileId);
      const restored = { ...item.data };
      delete restored.deletedAt;
      storage.saveMembers(activeProfileId, [...current, restored]);
    } else if (item.type === 'transaction') {
      const current = storage.getTransactions(activeProfileId);
      const restored = { ...item.data };
      delete restored.deletedAt;
      storage.saveTransactions(activeProfileId, [...current, restored]);
    } else if (item.type === 'payment') {
      const current = storage.getPayments(activeProfileId);
      const restored = { ...item.data };
      delete restored.deletedAt;
      storage.savePayments(activeProfileId, [...current, restored]);
    }

    // Remove from bin
    const newBin = items.filter(i => i.deletedAt !== item.deletedAt);
    storage.saveBin(activeProfileId, newBin);
    setItems(newBin);
    
    toast({ title: "Item Restored", description: `Successfully restored ${item.type}.` });
  };

  const handlePermanentDelete = (deletedAt: number) => {
    if (!activeProfileId) return;
    const newBin = items.filter(i => i.deletedAt !== deletedAt);
    storage.saveBin(activeProfileId, newBin);
    setItems(newBin);
    toast({ variant: "destructive", title: "Deleted Permanently", description: "Record removed from history." });
  };

  const clearBin = () => {
    if (!activeProfileId || items.length === 0) return;
    if (confirm("Permanently delete ALL items in bin? This cannot be undone.")) {
      storage.saveBin(activeProfileId, []);
      setItems([]);
      toast({ variant: "destructive", title: "Bin Cleared" });
    }
  };

  if (!isMounted) return null;

  return (
    <div className="flex flex-col min-h-screen bg-background pb-24">
      <div className="bg-destructive/90 text-white p-6 rounded-b-[2.5rem] shadow-xl sticky top-0 z-30">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 h-10 w-10 rounded-full" onClick={onBack}>
              <ArrowLeft className="w-6 h-6" />
            </Button>
            <h2 className="text-2xl font-headline font-black">Recycle Bin</h2>
          </div>
          <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 font-bold" onClick={clearBin}>
            Clear All
          </Button>
        </div>
        <div className="bg-white/10 p-4 rounded-3xl border border-white/20 backdrop-blur-sm">
          <p className="text-[10px] uppercase font-black tracking-widest text-white/60 mb-1">Temporary Storage</p>
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-white" />
            <span className="font-bold">Items here can be restored or wiped</span>
          </div>
        </div>
      </div>

      <div className="px-4 py-8 space-y-4">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground opacity-30">
            <Ghost className="w-20 h-20 mb-4" />
            <p className="font-black text-xl">Bin is Empty</p>
          </div>
        ) : (
          items.map((item) => (
            <Card key={item.deletedAt} className="border-none shadow-sm overflow-hidden bg-white">
              <CardContent className="p-5 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className={`p-3 rounded-2xl ${
                    item.type === 'member' ? 'bg-blue-50 text-blue-600' :
                    item.type === 'transaction' ? 'bg-indigo-50 text-indigo-600' :
                    'bg-emerald-50 text-emerald-600'
                  }`}>
                    {item.type === 'member' ? <User className="w-5 h-5" /> :
                     item.type === 'transaction' ? <Receipt className="w-5 h-5" /> :
                     <IndianRupee className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="font-black text-foreground">
                        {item.type === 'member' ? item.data.name : 
                         item.type === 'transaction' ? `${item.data.productType} Record` :
                         `Payment (₹${item.data.amount})`}
                      </h4>
                      <Badge variant="outline" className="text-[9px] uppercase font-black px-1.5 h-4 border-muted-foreground/20">
                        {item.type}
                      </Badge>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-medium mt-0.5">
                      Deleted {format(item.deletedAt, 'dd MMM, hh:mm a')}
                    </p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/5 h-10 w-10 rounded-xl" onClick={() => handleRestore(item)}>
                    <RotateCcw className="w-5 h-5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/5 h-10 w-10 rounded-xl" onClick={() => handlePermanentDelete(item.deletedAt)}>
                    <Trash2 className="w-5 h-5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}