"use client"

import React, { useState, useEffect } from 'react';
import { ArrowLeft, Package, Save, TrendingUp, CheckCircle2, Droplet, Weight, Calendar as CalendarIcon, ChevronDown } from 'lucide-react';
import { storage, Inventory, ProductType } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { format, startOfDay } from 'date-fns';

interface InventoryViewProps {
  onBack: () => void;
  activeProfileId: string;
}

interface GranularInventory {
  main: number;
  sub: number;
}

const MAX_MAIN_VALUE = 500;
const MAX_SUB_VALUE = 1000;

export function InventoryView({ onBack, activeProfileId }: InventoryViewProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [granularInventory, setGranularInventory] = useState<Record<ProductType, GranularInventory>>({
    Milk: { main: 0, sub: 0 },
    Paneer: { main: 0, sub: 0 },
    Ghee: { main: 0, sub: 0 },
    Dahi: { main: 0, sub: 0 },
  });
  const [isMounted, setIsMounted] = useState(false);

  const dateStr = format(selectedDate, 'yyyy-MM-dd');

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (activeProfileId && isMounted) {
      const inv = storage.getInventory(activeProfileId, dateStr);
      const newGranular: Record<ProductType, GranularInventory> = {
        Milk: { main: Math.floor(inv.Milk || 0), sub: Math.round(((inv.Milk || 0) % 1) * 1000) },
        Paneer: { main: Math.floor(inv.Paneer || 0), sub: Math.round(((inv.Paneer || 0) % 1) * 1000) },
        Ghee: { main: Math.floor(inv.Ghee || 0), sub: Math.round(((inv.Ghee || 0) % 1) * 1000) },
        Dahi: { main: Math.floor(inv.Dahi || 0), sub: Math.round(((inv.Dahi || 0) % 1) * 1000) },
      };
      setGranularInventory(newGranular);
    }
  }, [activeProfileId, dateStr, isMounted]);

  const handleSave = () => {
    const finalInventory: Inventory = {
      Milk: granularInventory.Milk.main + (granularInventory.Milk.sub / 1000),
      Paneer: granularInventory.Paneer.main + (granularInventory.Paneer.sub / 1000),
      Ghee: granularInventory.Ghee.main + (granularInventory.Ghee.sub / 1000),
      Dahi: granularInventory.Dahi.main + (granularInventory.Dahi.sub / 1000),
    };
    
    storage.saveInventory(activeProfileId, finalInventory, dateStr);
    toast({
      title: "Stock Initialized",
      description: `Storage for ${format(selectedDate, 'dd MMM')} has been set.`,
    });
    onBack();
  };

  const handleInputChange = (type: ProductType, field: 'main' | 'sub', value: string) => {
    // Only allow integers
    const cleanValue = value.replace(/[^0-9]/g, '');
    // Truncate to 3 digits as requested
    const truncatedValue = cleanValue.slice(0, 3);
    let num = parseInt(truncatedValue) || 0;
    
    const max = field === 'main' ? MAX_MAIN_VALUE : MAX_SUB_VALUE;
    
    if (num > max) {
      num = max;
      toast({ 
        variant: "destructive", 
        title: "Limit Reached", 
        description: `Value capped at ${max}.` 
      });
    }

    setGranularInventory(prev => ({
      ...prev,
      [type]: {
        ...prev[type],
        [field]: num
      }
    }));
  };

  const productMeta = [
    { type: 'Milk' as ProductType, mainUnit: 'Liters', subUnit: 'mL', icon: Droplet, color: 'text-primary', bg: 'bg-primary/5' },
    { type: 'Paneer' as ProductType, mainUnit: 'Kg', subUnit: 'g', icon: Package, color: 'text-orange-500', bg: 'bg-orange-50' },
    { type: 'Ghee' as ProductType, mainUnit: 'Kg', subUnit: 'g', icon: Package, color: 'text-yellow-600', bg: 'bg-yellow-50' },
    { type: 'Dahi' as ProductType, mainUnit: 'Kg', subUnit: 'g', icon: Package, color: 'text-blue-400', bg: 'bg-blue-50' },
  ];

  if (!isMounted) return null;

  return (
    <div className="flex flex-col min-h-screen bg-background pb-24">
      <div className="bg-primary text-white p-6 rounded-b-[2.5rem] shadow-xl sticky top-0 z-30 overflow-hidden">
        <div className="absolute top-0 right-0 opacity-10 -mr-8 -mt-8">
          <TrendingUp className="w-48 h-48 rotate-12" />
        </div>
        <div className="flex items-center space-x-4 mb-6 relative z-10">
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 h-10 w-10 rounded-full" onClick={onBack}>
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <h2 className="text-2xl font-headline font-black">Stock Management</h2>
        </div>
        
        <div className="relative z-10">
          <Popover>
            <PopoverTrigger asChild>
              <Button 
                variant="outline" 
                className="w-full h-16 bg-white/10 border-white/20 hover:bg-white/20 text-white rounded-3xl flex items-center justify-between px-6 transition-all"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-white/20 rounded-xl">
                    <CalendarIcon className="w-5 h-5 text-accent" />
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] uppercase font-black tracking-widest text-white/60">Configuring For</p>
                    <p className="font-bold text-lg">{format(selectedDate, 'EEEE, dd MMMM')}</p>
                  </div>
                </div>
                <ChevronDown className="w-5 h-5 text-white/40" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 rounded-3xl border-none shadow-2xl" align="center">
              <CalendarPicker 
                mode="single" 
                selected={selectedDate} 
                onSelect={(d) => d && setSelectedDate(d)} 
                disabled={(date) => date > startOfDay(new Date())}
                className="rounded-3xl"
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="px-4 py-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <section className="space-y-4">
          {productMeta.map((p) => (
            <Card key={p.type} className="border-none shadow-sm rounded-3xl overflow-hidden bg-white group hover:shadow-md transition-all">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4 mb-6">
                  <div className={cn("p-4 rounded-2xl group-hover:rotate-12 transition-transform", p.bg, p.color)}>
                    <p.icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-headline font-black text-lg">{p.type} Initial Stock</h3>
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Limit: {MAX_MAIN_VALUE} {p.mainUnit}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary px-1">{p.mainUnit}</label>
                    <Input 
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={granularInventory[p.type].main === 0 ? '' : granularInventory[p.type].main}
                      onChange={(e) => handleInputChange(p.type, 'main', e.target.value)}
                      className="h-12 text-lg font-bold rounded-xl border-primary/10 bg-primary/5 focus:border-primary shadow-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary px-1">{p.subUnit}</label>
                    <Input 
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={granularInventory[p.type].sub === 0 ? '' : granularInventory[p.type].sub}
                      onChange={(e) => handleInputChange(p.type, 'sub', e.target.value)}
                      className="h-12 text-lg font-bold rounded-xl border-primary/10 bg-primary/5 focus:border-primary shadow-none"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        <div className="p-4 bg-primary/5 rounded-3xl border border-dashed border-primary/20">
          <p className="text-[10px] text-center font-black uppercase tracking-widest text-primary/60 leading-relaxed">
            Note: Stock for {format(selectedDate, 'dd MMM')} will be used to calculate leftover quantities for that specific day.
          </p>
        </div>

        <Button 
          className="w-full h-16 rounded-3xl bg-accent hover:bg-accent/90 text-white font-black text-xl shadow-xl shadow-accent/20 transition-all active:scale-95"
          onClick={handleSave}
        >
          <Save className="w-6 h-6 mr-3" /> Save {format(selectedDate, 'MMM dd')} Stock
        </Button>
      </div>
    </div>
  );
}
