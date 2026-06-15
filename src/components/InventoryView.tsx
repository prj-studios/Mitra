"use client"

import React, { useState, useEffect } from 'react';
import { ArrowLeft, Package, Save, RefreshCcw, TrendingUp, AlertTriangle, CheckCircle2, IndianRupee } from 'lucide-react';
import { storage, Inventory, ProductType } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface InventoryViewProps {
  onBack: () => void;
  activeProfileId: string;
}

export function InventoryView({ onBack, activeProfileId }: InventoryViewProps) {
  const [inventory, setInventory] = useState<Inventory>({ Milk: 0, Paneer: 0, Ghee: 0, Dahi: 0 });
  const [tempInventory, setTempInventory] = useState<Inventory>(inventory);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (activeProfileId) {
      const inv = storage.getInventory(activeProfileId);
      setInventory(inv);
      setTempInventory(inv);
    }
  }, [activeProfileId]);

  const handleSave = () => {
    storage.saveInventory(activeProfileId, tempInventory);
    setInventory(tempInventory);
    toast({
      title: "Inventory Updated",
      description: "Storage quantities have been refreshed successfully.",
    });
  };

  const handleSliderChange = (type: ProductType, val: number[]) => {
    setTempInventory(prev => ({ ...prev, [type]: val[0] }));
  };

  const productMeta = [
    { type: 'Milk' as ProductType, label: 'Liters', icon: Package, color: 'text-primary', bg: 'bg-primary/5', max: 500 },
    { type: 'Paneer' as ProductType, label: 'Kilograms', icon: Package, color: 'text-orange-500', bg: 'bg-orange-50', max: 100 },
    { type: 'Ghee' as ProductType, label: 'Kilograms', icon: Package, color: 'text-yellow-600', bg: 'bg-yellow-50', max: 50 },
    { type: 'Dahi' as ProductType, label: 'Kilograms', icon: Package, color: 'text-blue-400', bg: 'bg-blue-50', max: 200 },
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
          <h2 className="text-2xl font-headline font-black">Stock Center</h2>
        </div>
        <div className="bg-white/10 p-4 rounded-3xl border border-white/20 backdrop-blur-sm relative z-10">
          <p className="text-[10px] uppercase font-black tracking-widest text-white/60 mb-1">Status</p>
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 text-accent" />
            <span className="font-bold">Real-time inventory active</span>
          </div>
        </div>
      </div>

      <div className="px-4 py-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <section className="space-y-4">
          {productMeta.map((p) => (
            <Card key={p.type} className="border-none shadow-sm rounded-3xl overflow-hidden bg-white group hover:shadow-md transition-all">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className={cn("p-4 rounded-2xl group-hover:rotate-12 transition-transform", p.bg, p.color)}>
                      <p.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-headline font-black text-lg">{p.type} Storage</h3>
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Manage Capacity</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black text-primary">{tempInventory[p.type]}</span>
                    <span className="text-[10px] font-bold text-muted-foreground ml-1 uppercase">{p.label}</span>
                  </div>
                </div>

                <div className="space-y-6">
                  <Slider 
                    value={[tempInventory[p.type]]} 
                    max={p.max} 
                    step={1} 
                    onValueChange={(val) => handleSliderChange(p.type, val)}
                    className="cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-[10px] font-black text-muted-foreground/40 uppercase tracking-widest">
                    <span>Empty</span>
                    <span>Max ({p.max} {p.label})</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        <Card className="border-none shadow-xl rounded-[2.5rem] bg-gradient-to-br from-indigo-600 to-primary text-white overflow-hidden relative">
          <CardContent className="p-8">
            <div className="flex items-center space-x-3 mb-4">
              <AlertTriangle className="w-5 h-5 text-yellow-300" />
              <h3 className="font-headline font-black text-xl tracking-tight">System Info</h3>
            </div>
            <p className="text-white/70 text-xs font-medium leading-relaxed">
              When you record daily consumption, the quantities will be automatically deducted from these storage values. Keep your stock updated for accurate tracking.
            </p>
          </CardContent>
        </Card>

        <Button 
          className="w-full h-16 rounded-3xl bg-accent hover:bg-accent/90 text-white font-black text-xl shadow-xl shadow-accent/20 transition-all active:scale-95"
          onClick={handleSave}
        >
          <Save className="w-6 h-6 mr-3" /> Save Storage Quantities
        </Button>
      </div>
    </div>
  );
}