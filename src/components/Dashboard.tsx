"use client"

import React, { useEffect, useState, useMemo } from 'react';
import { Milk, Droplets, Package, ShoppingBasket, ArrowRight, UserCircle, Settings2, Download, TrendingUp, IndianRupee, Users, Wallet, FileText, LayoutGrid } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import { cn } from '@/lib/utils';

interface DashboardProps {
  onNavigate: (view: string, product?: ProductType) => void;
  activeProfileId: string;
}

export function Dashboard({ onNavigate, activeProfileId }: DashboardProps) {
  const [today, setToday] = useState<string | null>(null);
  const [prices, setPrices] = useState<Prices>({ Milk: 60, Paneer: 400, Ghee: 600, Dahi: 80 });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [editPrices, setEditPrices] = useState<Prices>(prices);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    setToday(format(new Date(), 'yyyy-MM-dd'));
  }, []);

  useEffect(() => {
    if (activeProfileId && isMounted) {
      setPrices(storage.getPrices(activeProfileId));
      setTransactions(storage.getTransactions(activeProfileId));
    }
  }, [activeProfileId, isMounted]);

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

    if (!today) return { productTotals: newTotals, grandTotal: 0 };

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

  const quickActions = [
    { label: 'Member List', icon: Users, view: 'members', color: 'bg-blue-500' },
    { label: 'Statements', icon: FileText, view: 'statements', color: 'bg-indigo-500' },
    { label: 'Accounts', icon: UserCircle, view: 'accounts', color: 'bg-purple-500' },
    { label: 'Import', icon: Download, view: 'import', color: 'bg-slate-500' },
  ];

  if (!isMounted) return null;

  return (
    <div className="px-4 py-8 space-y-8 animate-in fade-in duration-500">
      <section>
        <div className="flex items-center justify-between mb-6 px-1">
          <div>
            <h2 className="text-2xl font-headline font-black text-foreground tracking-tight">Daily Ledger</h2>
            <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest mt-0.5">Quick Product Selection</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/5 rounded-full h-10 w-10">
                <Settings2 className="w-5 h-5" />
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-3xl max-w-[90vw] sm:max-w-md">
              <DialogHeader><DialogTitle className="font-headline font-black">Adjust Product Rates</DialogTitle></DialogHeader>
              <form onSubmit={handleSavePrices} className="space-y-6 py-4">
                <div className="grid grid-cols-2 gap-4">
                  {(Object.keys(editPrices) as ProductType[]).map((type) => (
                    <div key={type} className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-muted-foreground ml-1 tracking-widest">{type} (₹)</label>
                      <Input 
                        type="number" 
                        value={editPrices[type]} 
                        onChange={e => setEditPrices({...editPrices, [type]: parseFloat(e.target.value) || 0})} 
                        className="rounded-xl h-12 font-bold border-primary/10"
                      />
                    </div>
                  ))}
                </div>
                <Button type="submit" className="w-full h-14 rounded-2xl font-black text-lg shadow-lg shadow-primary/20">Update Rates</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          {products.map((p) => (
            <Card 
              key={p.name} 
              className="border-none shadow-sm hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 cursor-pointer overflow-hidden group" 
              onClick={() => onNavigate('consumption', p.type)}
            >
              <CardContent className="p-6 flex flex-col items-center text-center relative">
                <div className={cn("absolute top-0 right-0 p-1 opacity-0 group-hover:opacity-10 transition-opacity", p.color)}>
                  <p.icon className="w-16 h-16 -mr-4 -mt-4 rotate-12" />
                </div>
                <div className={`${p.bg} p-5 rounded-[2rem] mb-4 transition-transform group-hover:rotate-6`}>
                  <p.icon className={`w-8 h-8 ${p.color}`} />
                </div>
                <h3 className="font-headline font-black text-sm tracking-tight">{p.name}</h3>
                <p className="text-[10px] font-black text-muted-foreground/60 mt-1 uppercase tracking-widest">₹{prices[p.type]}/{p.type === 'Milk' ? 'L' : 'Kg'}</p>
                <div className="mt-4 p-2 bg-muted/30 rounded-full group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="relative">
        <div className="flex items-center space-x-2 mb-4 px-1">
          <LayoutGrid className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-headline font-black text-foreground">Management Console</h2>
        </div>
        
        <div className="grid grid-cols-1 gap-4">
          <Button 
            variant="default" 
            className="w-full h-20 rounded-[2rem] bg-accent hover:bg-accent/90 text-white shadow-xl shadow-accent/20 transition-all hover:scale-[1.01] active:scale-[0.97] group" 
            onClick={() => onNavigate('payments')}
          >
            <div className="flex items-center justify-between w-full px-4">
              <div className="flex items-center">
                <div className="bg-white/20 p-3 rounded-2xl mr-4 group-hover:rotate-12 transition-transform">
                  <IndianRupee className="w-7 h-7" />
                </div>
                <div className="text-left">
                  <p className="font-black text-xl tracking-tight">Record Payment</p>
                  <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest">Deposit to member wallet</p>
                </div>
              </div>
              <ArrowRight className="w-6 h-6 opacity-40 group-hover:translate-x-1 transition-transform" />
            </div>
          </Button>

          <div className="grid grid-cols-2 gap-4">
            {quickActions.map((action) => (
              <button
                key={action.label}
                onClick={() => onNavigate(action.view)}
                className="flex flex-col items-center justify-center p-5 bg-white border border-primary/5 rounded-[2rem] shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all group"
              >
                <div className={cn("p-4 rounded-2xl mb-3 text-white transition-transform group-hover:scale-110", action.color)}>
                  <action.icon className="w-6 h-6" />
                </div>
                <span className="font-black text-xs tracking-tight text-foreground/80">{action.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section>
        <Card className="border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-white/50 backdrop-blur-sm border border-white/20">
          <CardContent className="p-0">
            <div className="p-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-primary font-headline font-black text-xl tracking-tight">Shift Summary</h3>
                <Badge className="bg-primary/10 text-primary hover:bg-primary/10 border-none font-black text-[10px] rounded-full px-3 py-1 uppercase tracking-widest">
                  {today ? format(new Date(), 'dd MMM') : '...'}
                </Badge>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(productTotals).map(([type, data]) => (
                  <div key={type} className="bg-white p-4 rounded-3xl border border-primary/5 shadow-sm group hover:border-primary/20 transition-colors">
                    <p className="text-[10px] uppercase font-black text-muted-foreground/50 tracking-widest mb-2">{type}</p>
                    <div className="flex items-baseline space-x-1">
                      <p className="text-xl font-black text-foreground tracking-tight">{data.qty.toFixed(1)}</p>
                      <span className="text-[10px] font-bold text-muted-foreground">{type === 'Milk' ? 'L' : 'Kg'}</span>
                    </div>
                    <div className="mt-2 pt-2 border-t border-dashed border-primary/5">
                      <p className="text-xs font-black text-primary">₹{data.amount.toFixed(0)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative p-8 bg-gradient-to-br from-primary via-primary to-blue-600 flex justify-between items-center overflow-hidden">
              <div className="absolute inset-0 pointer-events-none opacity-20">
                <Droplets className="absolute top-4 left-10 w-4 h-4 text-white animate-bounce" style={{ animationDuration: '3s' }} />
                <Droplets className="absolute top-12 left-24 w-6 h-6 text-white animate-bounce" style={{ animationDuration: '4s' }} />
                <Droplets className="absolute top-6 right-12 w-5 h-5 text-white animate-bounce" style={{ animationDuration: '3.5s' }} />
                <Droplets className="absolute bottom-4 left-1/3 w-3 h-3 text-white animate-bounce" style={{ animationDuration: '4.5s' }} />
              </div>

              <div className="flex items-center z-10">
                <div className="p-3 rounded-2xl bg-white/20 mr-4 backdrop-blur-md">
                  <TrendingUp className="w-7 h-7 text-white" />
                </div>
                <div>
                  <span className="block text-[10px] font-black text-white/60 uppercase tracking-widest">Consolidated</span>
                  <span className="text-xl font-black text-white tracking-tight uppercase">Shift Value</span>
                </div>
              </div>
              
              <div className="text-right z-10">
                <div className="flex flex-col items-end">
                  <span className="text-[10px] font-black text-white/60 uppercase tracking-widest mb-1">Grand Total</span>
                  <span className="text-4xl font-black text-white tracking-tighter filter drop-shadow-lg">
                    ₹{grandTotal.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}