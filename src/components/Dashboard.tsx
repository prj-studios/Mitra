"use client"

import React, { useEffect, useState, useMemo } from 'react';
import { Milk, Droplets, Package, ShoppingBasket, ArrowRight, UserCircle, Settings2, Download, TrendingUp, IndianRupee, Users, Wallet, FileText, LayoutGrid, Sparkles, BarChart3, Info, ChevronRight, ChevronLeft, Boxes, Upload, Calendar as CalendarIcon, ChevronDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { storage, Transaction, ProductType, Prices, Inventory } from '@/lib/storage';
import { format, subDays, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Bar, BarChart, XAxis, YAxis, ResponsiveContainer, CartesianGrid } from "recharts";
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { automatedStockSuggestion, type AutomatedStockSuggestionOutput } from '@/ai/flows/automated-stock-suggestion';

interface DashboardProps {
  onNavigate: (view: string, product?: ProductType) => void;
  activeProfileId: string;
}

export function Dashboard({ onNavigate, activeProfileId }: DashboardProps) {
  const [summaryDate, setSummaryDate] = useState<Date>(new Date());
  const [prices, setPrices] = useState<Prices>({ Milk: 60, Paneer: 400, Ghee: 600, Dahi: 80 });
  const [inventory, setInventory] = useState<Inventory>({ Milk: 0, Paneer: 0, Ghee: 0, Dahi: 0 });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [editPrices, setEditPrices] = useState<Prices>(prices);
  const [isMounted, setIsMounted] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<AutomatedStockSuggestionOutput | null>(null);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const dateStr = format(summaryDate, 'yyyy-MM-dd');

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (activeProfileId && isMounted && dateStr) {
      setPrices(storage.getPrices(activeProfileId));
      setTransactions(storage.getTransactions(activeProfileId));
      setInventory(storage.getInventory(activeProfileId, dateStr));
    }
  }, [activeProfileId, isMounted, dateStr]);

  useEffect(() => {
    setEditPrices(prices);
  }, [prices]);

  const { productTotals, grandTotal, allChartsData } = useMemo(() => {
    const newTotals: Record<ProductType, { qty: number; amount: number }> = {
      Milk: { qty: 0, amount: 0 },
      Paneer: { qty: 0, amount: 0 },
      Ghee: { qty: 0, amount: 0 },
      Dahi: { qty: 0, amount: 0 },
    };

    let totalAmount = 0;
    if (!dateStr) return { productTotals: newTotals, grandTotal: 0, allChartsData: {} as any };

    transactions
      .filter(t => t.date === dateStr && !t.isDuplicate)
      .forEach(t => {
        const type = t.productType as ProductType;
        if (newTotals[type]) {
          newTotals[type].qty += (t.quantityMain || 0) + (t.quantitySub || 0) / 1000;
          newTotals[type].amount += t.totalAmount;
          totalAmount += t.totalAmount;
        }
      });

    const products: ProductType[] = ['Milk', 'Paneer', 'Ghee', 'Dahi'];
    const allData: Record<string, { date: string, volume: number }[]> = {};

    products.forEach(p => {
      allData[p] = Array.from({ length: 7 }, (_, i) => {
        const d = subDays(new Date(), 6 - i);
        const dStr = format(d, 'yyyy-MM-dd');
        const dailyVolume = transactions
          .filter(t => t.date === dStr && t.productType === p && !t.isDuplicate)
          .reduce((sum, t) => sum + (t.quantityMain || 0) + (t.quantitySub || 0) / 1000, 0);
        
        return {
          date: format(d, 'EEE'),
          volume: dailyVolume
        };
      });
    });

    return { productTotals: newTotals, grandTotal: totalAmount, allChartsData: allData };
  }, [transactions, dateStr]);

  const handleAiPrediction = async () => {
    setIsAiLoading(true);
    try {
      const products: ProductType[] = ['Milk', 'Paneer', 'Ghee', 'Dahi'];
      const historicalConsumption = products.map(p => {
        const dailyVolumes = Array.from({ length: 7 }, (_, i) => {
          const dStr = format(subDays(new Date(), i + 1), 'yyyy-MM-dd');
          return transactions
            .filter(t => t.productType === p && t.date === dStr && !t.isDuplicate)
            .reduce((sum, t) => sum + (t.quantityMain || 0) + (t.quantitySub || 0) / 1000, 0);
        });
        return {
          productName: p,
          consumption: dailyVolumes,
          unit: p === 'Milk' ? 'Liters' : 'Kilograms'
        };
      });

      const result = await automatedStockSuggestion({ historicalConsumption });
      setAiSuggestion(result);
      toast({ title: "AI Analysis Complete", description: "Your weekly inventory plan is ready." });
    } catch (error) {
      toast({ variant: "destructive", title: "AI Error", description: "Could not generate suggestion." });
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSavePrices = (e: React.FormEvent) => {
    e.preventDefault();
    storage.savePrices(activeProfileId, editPrices);
    setPrices(editPrices);
    toast({ title: "Prices Updated", description: "Rates saved locally." });
  };

  const productMeta = [
    { name: 'Milk', type: 'Milk' as ProductType, icon: Milk, color: 'text-primary', chartColor: "hsl(var(--primary))", bg: 'bg-primary/10' },
    { name: 'Paneer', type: 'Paneer' as ProductType, icon: Package, color: 'text-orange-500', chartColor: "#f97316", bg: 'bg-orange-50' },
    { name: 'Ghee', type: 'Ghee' as ProductType, icon: Droplets, color: 'text-yellow-600', chartColor: "#ca8a04", bg: 'bg-yellow-50' },
    { name: 'Dahi', type: 'Dahi' as ProductType, icon: ShoppingBasket, color: 'text-blue-400', chartColor: "#60a5fa", bg: 'bg-blue-50' },
  ];

  const quickActions = [
    { label: 'Members', icon: Users, view: 'members', color: 'bg-blue-500' },
    { label: 'Reports', icon: FileText, view: 'statements', color: 'bg-indigo-500' },
    { label: 'Import', icon: Upload, view: 'import', color: 'bg-amber-500' },
    { label: 'Inventory', icon: Boxes, view: 'inventory', color: 'bg-emerald-500' },
  ];

  if (!isMounted) return null;

  return (
    <div className="px-4 py-8 space-y-8 animate-in fade-in duration-500">
      <section>
        <div className="flex items-center justify-between mb-6 px-1">
          <div>
            <h2 className="text-2xl font-headline font-black text-foreground tracking-tight">Management</h2>
            <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest mt-0.5">Quick Controls</p>
          </div>
          <div className="flex space-x-2">
             <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/5 rounded-full h-10 w-10" onClick={() => onNavigate('inventory')} type="button">
                <Boxes className="w-5 h-5" />
              </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/5 rounded-full h-10 w-10" type="button">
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
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          {productMeta.map((p) => (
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
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center space-x-2 mb-4 px-1">
          <Boxes className="w-5 h-5 text-accent" />
          <h3 className="font-headline font-black text-sm tracking-tight">
            {isSameDay(summaryDate, new Date()) ? "Today's" : format(summaryDate, 'dd MMM') + "'s"} Stock Status
          </h3>
        </div>
        <Card className="border-none shadow-sm rounded-[2rem] bg-white p-6 overflow-hidden">
          <div className="space-y-6">
            {productMeta.map((p) => {
              const currentStock = inventory[p.type] || 0;
              const soldInShift = productTotals[p.type].qty;
              const totalInitial = currentStock + soldInShift;
              const percentLeft = totalInitial > 0 ? (currentStock / totalInitial) * 100 : 0;
              
              return (
                <div key={p.type} className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest">
                    <span className={p.color}>{p.name}</span>
                    <span>{currentStock.toFixed(1)} / {totalInitial.toFixed(1)} <span className="text-[9px] text-muted-foreground">{p.type === 'Milk' ? 'L' : 'Kg'}</span></span>
                  </div>
                  <Progress value={percentLeft} className="h-2.5 rounded-full bg-muted shadow-inner" />
                </div>
              );
            })}
          </div>
        </Card>
      </section>

      <section className="relative group/charts">
        <div className="flex items-center justify-between mb-4 px-1">
          <div className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            <h3 className="font-headline font-black text-sm tracking-tight">Product Trends</h3>
          </div>
          <Badge variant="outline" className="rounded-full px-3 py-1 text-[10px] font-bold border-primary/10">Last 7 Days</Badge>
        </div>

        <Carousel className="w-full">
          <CarouselContent className="-ml-4">
            {productMeta.map((p) => (
              <CarouselItem key={p.type} className="pl-4 basis-full">
                <Card className="border-none shadow-sm rounded-[2rem] bg-white p-6 overflow-hidden">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      <p.icon className={cn("w-4 h-4", p.color)} />
                      <span className="text-xs font-black uppercase tracking-widest">{p.name} Volume</span>
                    </div>
                  </div>
                  <div className="h-[180px] w-full">
                    <ChartContainer config={{ volume: { label: p.type === 'Milk' ? 'Liters' : 'Kilograms', color: p.chartColor } }}>
                      <BarChart data={allChartsData[p.type]}>
                        <CartesianGrid vertical={false} strokeDasharray="3 3" strokeOpacity={0.1} />
                        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontBold: 700 }} dy={10} />
                        <YAxis hide />
                        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                        <Bar dataKey="volume" fill={`var(--color-volume)`} radius={[4, 4, 4, 4]} barSize={20} />
                      </BarChart>
                    </ChartContainer>
                  </div>
                </Card>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </section>

      <section className="relative">
        <div className="flex items-center space-x-2 mb-4 px-1">
          <LayoutGrid className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-headline font-black text-foreground">Console</h2>
        </div>
        
        <div className="grid grid-cols-1 gap-4">
          <Button 
            variant="default" 
            className="w-full h-20 rounded-[2rem] bg-accent hover:bg-accent/90 text-white shadow-xl shadow-accent/20 transition-all group" 
            onClick={() => onNavigate('payments')}
            type="button"
          >
            <div className="flex items-center justify-between w-full px-4">
              <div className="flex items-center">
                <div className="bg-white/20 p-3 rounded-2xl mr-4 group-hover:rotate-12 transition-transform">
                  <IndianRupee className="w-7 h-7" />
                </div>
                <div className="text-left">
                  <p className="font-black text-xl tracking-tight">Record Deposit</p>
                  <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest">Add to member wallet</p>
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
                className="flex flex-col items-center justify-center p-5 bg-white border border-primary/5 rounded-[2rem] shadow-sm hover:shadow-md transition-all group"
                type="button"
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
                <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" className="bg-primary/10 text-primary border-none font-black text-[10px] rounded-full px-3 py-1 uppercase tracking-widest h-auto">
                      {format(summaryDate, 'dd MMM')} <ChevronDown className="w-3 h-3 ml-1" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 rounded-3xl" align="end">
                    <CalendarPicker 
                      mode="single" 
                      selected={summaryDate} 
                      onSelect={(d) => {
                        if (d) {
                          setSummaryDate(d);
                          setIsCalendarOpen(false);
                        }
                      }} 
                      disabled={(d) => d > new Date()}
                    />
                  </PopoverContent>
                </Popover>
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
                  <span className="block text-[10px] font-black text-white/60 uppercase tracking-widest">Estimated</span>
                  <span className="text-xl font-black text-white tracking-tight uppercase">Earnings</span>
                </div>
              </div>
              
              <div className="text-right z-10">
                <div className="flex flex-col items-end">
                  <span className="text-[10px] font-black text-white/60 uppercase tracking-widest mb-1">Total Value</span>
                  <span className="text-4xl font-black text-white tracking-tighter filter drop-shadow-lg">
                    ₹{grandTotal.toFixed(0)}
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

function isSameDay(d1: Date, d2: Date) {
  return format(d1, 'yyyy-MM-dd') === format(d2, 'yyyy-MM-dd');
}
