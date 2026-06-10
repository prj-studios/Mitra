
"use client"

import React, { useEffect, useState } from 'react';
import { Milk, Droplets, Package, ShoppingBasket, ArrowRight, UserPlus, Database, UserCircle, Settings2 } from 'lucide-react';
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
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const [totals, setTotals] = useState<Record<ProductType, { qty: number; amount: number }>>({
    Milk: { qty: 0, amount: 0 },
    Paneer: { qty: 0, amount: 0 },
    Ghee: { qty: 0, amount: 0 },
    Dahi: { qty: 0, amount: 0 },
  });

  const [prices, setPrices] = useState<Prices>(storage.getPrices());

  const products = [
    { name: 'Dudh (Milk)', type: 'Milk' as ProductType, icon: Milk, color: 'text-primary', bg: 'bg-primary/10' },
    { name: 'Paneer', type: 'Paneer' as ProductType, icon: Package, color: 'text-orange-500', bg: 'bg-orange-50' },
    { name: 'Ghee', type: 'Ghee' as ProductType, icon: Droplets, color: 'text-yellow-600', bg: 'bg-yellow-50' },
    { name: 'Dahi', type: 'Dahi' as ProductType, icon: ShoppingBasket, color: 'text-blue-400', bg: 'bg-blue-50' },
  ];

  useEffect(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const txs = storage.getTransactions().filter(t => t.date === today);
    
    const newTotals: any = {
      Milk: { qty: 0, amount: 0 },
      Paneer: { qty: 0, amount: 0 },
      Ghee: { qty: 0, amount: 0 },
      Dahi: { qty: 0, amount: 0 },
    };

    txs.forEach(t => {
      newTotals[t.productType].qty += (t.quantityMain || 0) + (t.quantitySub || 0) / 1000;
      newTotals[t.productType].amount += t.totalAmount;
    });

    setTotals(newTotals);
  }, []);

  const handleSavePrices = (e: React.FormEvent) => {
    e.preventDefault();
    storage.savePrices(prices);
    toast({ title: "Prices Updated", description: "Rates have been saved for the current account." });
  };

  return (
    <div className="px-4 py-6 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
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
              <DialogHeader>
                <DialogTitle>Set Product Prices</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSavePrices} className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase text-muted-foreground">Milk (₹/L)</label>
                    <Input type="number" value={prices.Milk} onChange={e => setPrices({...prices, Milk: parseFloat(e.target.value)})} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase text-muted-foreground">Paneer (₹/Kg)</label>
                    <Input type="number" value={prices.Paneer} onChange={e => setPrices({...prices, Paneer: parseFloat(e.target.value)})} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase text-muted-foreground">Ghee (₹/Kg)</label>
                    <Input type="number" value={prices.Ghee} onChange={e => setPrices({...prices, Ghee: parseFloat(e.target.value)})} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase text-muted-foreground">Dahi (₹/Kg)</label>
                    <Input type="number" value={prices.Dahi} onChange={e => setPrices({...prices, Dahi: parseFloat(e.target.value)})} />
                  </div>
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
                <div className={`${p.bg} p-4 rounded-2xl mb-4`}>
                  <p.icon className={`w-8 h-8 ${p.color}`} />
                </div>
                <h3 className="font-headline font-semibold text-sm">{p.name}</h3>
                <p className="text-[10px] text-muted-foreground mt-1">₹{prices[p.type]}/{p.type === 'Milk' ? 'L' : 'Kg'}</p>
                <ArrowRight className="w-4 h-4 mt-2 text-muted-foreground opacity-50" />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-primary/5 p-6 rounded-3xl border border-primary/10">
        <h2 className="text-lg font-headline font-bold text-primary mb-2">Quick Actions</h2>
        <div className="grid grid-cols-1 gap-3">
          <Button variant="outline" className="justify-start h-12 border-primary/20 text-foreground" onClick={() => onNavigate('members')}>
            <UserPlus className="w-5 h-5 mr-3 text-primary" /> Add New Member
          </Button>
          <Button variant="outline" className="justify-start h-12 border-primary/20 text-foreground" onClick={() => onNavigate('statements')}>
            <Package className="w-5 h-5 mr-3 text-primary" /> Last 7 Days Report
          </Button>
          <Button variant="outline" className="justify-start h-12 border-primary/20 text-foreground" onClick={() => onNavigate('import')}>
            <Database className="w-5 h-5 mr-3 text-primary" /> Import Legacy Data
          </Button>
          <Button variant="outline" className="justify-start h-12 border-primary/20 text-foreground" onClick={() => onNavigate('accounts')}>
            <UserCircle className="w-5 h-5 mr-3 text-primary" /> Switch Account (Multi-User)
          </Button>
        </div>
      </section>

      <section>
        <Card className="border-none bg-accent/10 shadow-none">
          <CardContent className="p-6">
            <h3 className="text-accent font-headline font-bold text-lg mb-4">Today's Summary</h3>
            <div className="grid grid-cols-2 gap-4">
              {Object.entries(totals).map(([type, data]) => (
                <div key={type} className="bg-white px-4 py-3 rounded-xl shadow-sm border border-accent/5">
                  <p className="text-[10px] uppercase font-bold text-muted-foreground">{type}</p>
                  <p className="text-base font-bold text-foreground">{data.qty.toFixed(1)} {type === 'Milk' ? 'L' : 'Kg'}</p>
                  <p className="text-[10px] font-bold text-accent">₹{data.amount.toFixed(0)}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-4 border-t border-accent/20 flex justify-between items-center">
              <span className="text-sm font-bold text-muted-foreground">Total Collection</span>
              <span className="text-lg font-bold text-primary">₹{Object.values(totals).reduce((sum, d) => sum + d.amount, 0).toFixed(2)}</span>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
