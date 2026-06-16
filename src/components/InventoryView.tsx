"use client"

import React, { useState, useEffect } from 'react';
import { ArrowLeft, Package, Save, TrendingUp, CheckCircle2, Droplet, Weight, Calendar as CalendarIcon, ChevronDown, Lock } from 'lucide-react';
import { storage, Inventory, ProductType } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { format, startOfDay, differenceInDays } from 'date-fns';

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
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const dateStr = format(selectedDate, 'yyyy-MM-dd');

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Editable window: Today and 3 days prior (Total 4 days)
  const isEditable = (date: Date) => {
    const diff = differenceInDays(startOfDay(new Date()), startOfDay(date));
    return diff >= 0 && diff <= 3;
  };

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
    if (!isEditable(selectedDate)) {
      toast({ variant: "destructive", title: "Locked", description: "Records older than 3 days are locked." });
      return;
    }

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
    if (!isEditable(selectedDate)) return;

    const cleanValue = value.replace(/[^0-9]/g, '');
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

  const editable = isEditable(selectedDate);

  return (
    <div className="flex flex-col min-h-screen bg-background pb-24">
      <div className="bg-primary text-white p-6 rounded-b-[2.5rem] shadow-xl sticky top-0 z-30 overflow-hidden">
        <div className="absolute top-0 right-0 opacity-10 -mr-8 -mt-8">
          <TrendingUp className="w-48 h-48 rotate-12" />
        </div>
        <div className="flex items-center space-x-4 mb-6 relative z-10">
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 h-10 w-10 rounded-full" onClick={onBack} type="button">
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <h2 className="text-2xl font-headline font-black">Stock Management</h2>
        </div>
        
        <div className="relative z-10">
          <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
            <PopoverTrigger asChild>
              <Button 
                variant="outline" 
                className="w-full h-16 bg-white/10 border-white/20 hover:bg-white/20 text-white rounded-3xl flex items-center justify-between px-6 transition-all"
                type="button"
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
                onSelect={(d) => {
                  if (d) {
                    setSelectedDate(d);
                    setIsCalendarOpen(false);
                  }
                }} 
                disabled={(date) => date > new Date()} 
                className="rounded-3xl"
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="px-4 py-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center justify-center">
          {!editable ? (
            <Badge variant="destructive" className="rounded-full px-6 py-2 shadow-sm border-none animate-pulse">
              <Lock className="w-4 h-4 mr-2" /> Records Locked (Older than 3 Days)
            </Badge>
          ) : (
            <Badge variant="outline" className="border-accent text-accent font-black rounded-full px-6 py-2 uppercase tracking-widest text-[10px]">
              <CheckCircle2 className="w-4 h-4 mr-2" /> Editable Window Open
            </Badge>
          )}
        </div>

        <section className="space-y-4 opacity-100 transition-opacity">
          {productMeta.map((p) => (
            <Card key={p.type} className={cn(
              "border-none shadow-sm rounded-3xl overflow-hidden transition-all",
              !editable ? "bg-muted/40 grayscale-[0.5]" : "bg-white group hover:shadow-md"
            )}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className={cn(
                      "p-4 rounded-2xl transition-transform",
                      editable ? "group-hover:rotate-12" : "",
                      p.bg, 
                      p.color
                    )}>
                      <p.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-headline font-black text-lg">{p.type} Initial Stock</h3>
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Limit: {MAX_MAIN_VALUE} {p.mainUnit}</p>
                    </div>
                  </div>
                  {!editable && <Lock className="w-5 h-5 text-muted-foreground/40" />}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary px-1">{p.mainUnit}</label>
                    <Input 
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      disabled={!editable}
                      value={granularInventory[p.type].main === 0 ? '' : granularInventory[p.type].main}
                      onChange={(e) => handleInputChange(p.type, 'main', e.target.value)}
                      className={cn(
                        "h-12 text-lg font-bold rounded-xl border-primary/10 bg-primary/5 focus:border-primary shadow-none",
                        !editable && "bg-transparent border-transparent text-muted-foreground"
                      )}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary px-1">{p.subUnit}</label>
                    <Input 
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      disabled={!editable}
                      value={granularInventory[p.type].sub === 0 ? '' : granularInventory[p.type].sub}
                      onChange={(e) => handleInputChange(p.type, 'sub', e.target.value)}
                      className={cn(
                        "h-12 text-lg font-bold rounded-xl border-primary/10 bg-primary/5 focus:border-primary shadow-none",
                        !editable && "bg-transparent border-transparent text-muted-foreground"
                      )}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        {editable ? (
          <>
            <div className="p-4 bg-primary/5 rounded-3xl border border-dashed border-primary/20">
              <p className="text-[10px] text-center font-black uppercase tracking-widest text-primary/60 leading-relaxed">
                Note: Stock for {format(selectedDate, 'dd MMM')} will be used to calculate leftover quantities for that specific day.
              </p>
            </div>

            <Button 
              className="w-full h-16 rounded-3xl bg-accent hover:bg-accent/90 text-white font-black text-xl shadow-xl shadow-accent/20 transition-all active:scale-95"
              onClick={handleSave}
              type="button"
            >
              <Save className="w-6 h-6 mr-3" /> Save {format(selectedDate, 'MMM dd')} Stock
            </Button>
          </>
        ) : (
          <div className="p-8 text-center bg-muted/20 rounded-[2.5rem] border border-dashed border-muted-foreground/20">
            <Lock className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-sm font-black text-muted-foreground uppercase tracking-widest">Historical Data Locked</p>
            <p className="text-[10px] text-muted-foreground/60 mt-1">You can view but not edit stock for dates older than 3 days.</p>
          </div>
        )}
      </div>
    </div>
  );
}
