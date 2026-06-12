
"use client"

import React, { useEffect, useState, useMemo } from 'react';
import { Milk, Droplets, Package, ShoppingBasket, ArrowRight, UserPlus, UserCircle, Settings2, Download, TrendingUp, IndianRupee, MapPin } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { storage, Transaction, ProductType, Prices } from '@/lib/storage';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';

interface DashboardProps {
  onNavigate: (view: string, product?: ProductType) => void;
  activeProfileId: string;
}

export function Dashboard({ onNavigate, activeProfileId }: DashboardProps) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [prices, setPrices] = useState<Prices>({ Milk: 60, Paneer: 400, Ghee: 600, Dahi: 80 });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [editPrices, setEditPrices] = useState<Prices>(prices);

  useEffect(() => {
    if (activeProfileId) {
      setPrices(storage.getPrices(activeProfileId));
      setTransactions(storage.getTransactions(activeProfileId));
    }
  }, [activeProfileId]);

  useEffect(() => {
    setEditPrices(prices);
  }, [prices]);

  const { productTotals, grandTotal } = useMemo(() => {
    const newTotals: Record<ProductType, { qty: number; amount: number }> = {
      Milk: { qty: 0, amount: 0 },
      Paneer: { qty: 0, amount: 0 },
      Ghee: { qty: 0, amount: 0 },
      Dahi: { qty: 0, amount: 0 },
    };

    let totalAmount = 0;

    transactions
      .filter(t => t.date === today)
      .forEach(t => {
        const type = t.productType as ProductType;
        if (newTotals[type]) {
          newTotals[type].qty += (t.quantityMain || 0) + (t.quantitySub || 0) / 1000;
          newTotals[type].amount += t.totalAmount;
          totalAmount += t.totalAmount;
        }
      });

    return { productTotals: newTotals, grandTotal: totalAmount };
  }, [transactions, today]);

  const handleSavePrices = (e: React.FormEvent) => {
    e.preventDefault();
    storage.savePrices(activeProfileId, editPrices);
    setPrices(editPrices);
    toast({ title: "Prices Updated", description: "Rates saved locally." });
  };

  const products = [
    { name: 'Dudh (Milk)', type: 'Milk' as ProductType, icon: Milk, color: 'text-primary', bg: 'bg-primary/10' },
    { name: 'Paneer', type: 'Paneer' as ProductType, icon: Package, color: 'text-orange-500', bg: 'bg-orange-50' },
    { name: 'Ghee', type: 'Ghee' as ProductType, icon: Droplets, color: 'text-yellow-600', bg: 'bg-yellow-50' },
    { name: 'Dahi', type: 'Dahi' as ProductType, icon: ShoppingBasket, color: 'text-blue-400', bg: 'bg-blue-50' },
  ];

  return (
    <div className="px-4 py-6 space-y-8">
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-headline font-bold text-foreground">Our Products</h2>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-primary font-bold">
                <Settings2 className="w-4 h-4 mr-2" /> Manage Prices
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Set Local Prices</DialogTitle></DialogHeader>
              <form onSubmit={handleSavePrices} className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  {(Object.keys(editPrices) as ProductType[]).map((type) => (
                    <div key={type} className="space-y-2">
                      <label className="text-xs font-bold uppercase text-muted-foreground">{type} (₹)</label>
                      <Input 
                        type="number" 
                        value={editPrices[type]} 
                        onChange={e => setEditPrices({...editPrices, [type]: parseFloat(e.target.value) || 0})} 
                      />
                    </div>
                  ))}
                </div>
                <Button type="submit" className="w-full">Save Prices</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {products.map((p) => (
            <Card key={p.name} className="border-none shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => onNavigate('consumption', p.type)}>
              <CardContent className="p-6 flex flex-col items-center text-center">
                <div className={`${p.bg} p-4 rounded-2xl mb-4`}><p.icon className={`w-8 h-8 ${p.color}`} /></div>
                <h3 className="font-headline font-semibold text-sm">{p.name}</h3>
                <p className="text-[10px] text-muted-foreground mt-1">₹{prices[p.type]}/{p.type === 'Milk' ? 'L' : 'Kg'}</p>
                <ArrowRight className="w-4 h-4 mt-2 text-muted-foreground opacity-50" />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-primary/5 p-6 rounded-3xl border border-primary/10 shadow-inner">
        <h2 className="text-lg font-headline font-black text-primary mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 gap-3">
          <Button 
            variant="default" 
            className="justify-start h-16 rounded-2xl bg-accent hover:bg-accent/90 text-white shadow-lg shadow-accent/20" 
            onClick={() => onNavigate('payments')}
          >
            <IndianRupee className="w-6 h-6 mr-3" /> 
            <span className="font-bold text-lg">Record Payment</span>
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="justify-start h-12 rounded-xl border-primary/20 bg-white" onClick={() => onNavigate('members')}>
              <MapPin className="w-4 h-4 mr-2 text-primary" /> <span className="text-xs font-bold">Member Route</span>
            </Button>
            <Button variant="outline" className="justify-start h-12 rounded-xl border-primary/20 bg-white" onClick={() => onNavigate('statements')}>
              <TrendingUp className="w-4 h-4 mr-2 text-primary" /> <span className="text-xs font-bold">Reports</span>
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="justify-start h-12 rounded-xl border-primary/20 bg-white" onClick={() => onNavigate('accounts')}>
              <UserCircle className="w-4 h-4 mr-2 text-primary" /> <span className="text-xs font-bold">Accounts</span>
            </Button>
            <Button variant="outline" className="justify-start h-12 rounded-xl border-primary/20 bg-white" onClick={() => onNavigate('import')}>
              <Download className="w-4 h-4 mr-2 text-primary" /> <span className="text-xs font-bold">Import Data</span>
            </Button>
          </div>
        </div>
      </section>

      <section>
        <Card className="border-none shadow-xl rounded-3xl overflow-hidden">
          <CardContent className="p-0">
            <div className="p-6 bg-white">
              <h3 className="text-primary font-headline font-bold text-lg mb-4">Today's Summary</h3>
              
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(productTotals).map(([type, data]) => (
                  <div key={type} className="bg-muted/30 px-4 py-3 rounded-xl border border-primary/5">
                    <p className="text-[10px] uppercase font-bold text-muted-foreground">{type}</p>
                    <p className="text-base font-bold text-foreground">{data.qty.toFixed(1)} {type === 'Milk' ? 'L' : 'Kg'}</p>
                    <p className="text-[10px] font-bold text-primary">₹{data.amount.toFixed(0)}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative p-6 bg-gradient-to-r from-primary via-blue-500 to-white flex justify-between items-center overflow-hidden">
              <div className="absolute inset-0 pointer-events-none opacity-20">
                <Droplets className="absolute top-2 left-10 w-4 h-4 text-white animate-bounce" style={{ animationDuration: '3s' }} />
                <Droplets className="absolute top-8 left-24 w-6 h-6 text-white animate-bounce" style={{ animationDuration: '4s' }} />
                <Droplets className="absolute top-4 right-12 w-5 h-5 text-white animate-bounce" style={{ animationDuration: '3.5s' }} />
                <Droplets className="absolute bottom-2 left-1/2 w-4 h-4 text-white animate-bounce" style={{ animationDuration: '4.5s' }} />
              </div>

              <div className="flex items-center z-10">
                <div className="p-2 rounded-lg bg-white/20 mr-3">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
                <div>
                  <span className="block text-[10px] font-black text-white/80 uppercase tracking-widest">Grand Total</span>
                  <span className="text-sm font-bold text-white uppercase tracking-tighter">Earnings</span>
                </div>
              </div>
              
              <div className="text-right z-10">
                <span className="text-3xl font-black text-primary tracking-tighter filter drop-shadow-sm">
                  ₹{grandTotal.toFixed(2)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
