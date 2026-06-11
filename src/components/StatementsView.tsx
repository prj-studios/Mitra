"use client"

import React, { useState, useMemo, useEffect } from 'react';
import { format, subDays, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay, startOfWeek, endOfWeek, subWeeks, subMonths, isSameDay, isSameMonth } from 'date-fns';
import { Calendar, Share2, Sparkles, ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { storage, Member, Transaction } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { memberAccountSummary } from '@/ai/flows/member-account-summary';
import { toast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';

interface StatementsViewProps {
  onBack?: () => void;
  activeProfileId: string;
}

export function StatementsView({ onBack, activeProfileId }: StatementsViewProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [aiSummaries, setAiSummaries] = useState<Record<string, string>>({});
  const [loadingAi, setLoadingAi] = useState<string | null>(null);
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  
  // Scroller States
  const [selectedWeekStart, setSelectedWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [selectedMonthStart, setSelectedMonthStart] = useState(() => startOfMonth(new Date()));
  
  const [customRange, setCustomRange] = useState<{from: Date, to: Date}>({
    from: subDays(new Date(), 7),
    to: new Date()
  });

  useEffect(() => {
    setMembers(storage.getMembers(activeProfileId));
    setTransactions(storage.getTransactions(activeProfileId));
  }, [activeProfileId]);

  const getAggregatedData = (start: Date, end: Date) => {
    if (!members.length || !transactions.length) return [];
    
    return members.map(member => {
      const memberTxs = transactions.filter(t => {
        const txDate = new Date(t.date);
        return t.memberId === member.id && isWithinInterval(txDate, { 
          start: startOfDay(start), 
          end: endOfDay(end) 
        });
      });
      
      const productSummary = memberTxs.reduce((acc, t) => {
        if (!acc[t.productType]) acc[t.productType] = { qty: 0, amount: 0 };
        acc[t.productType].qty += (t.quantityMain || 0) + (t.quantitySub || 0) / 1000;
        acc[t.productType].amount += t.totalAmount;
        return acc;
      }, {} as Record<string, {qty: number, amount: number}>);

      const totalAmount = memberTxs.reduce((sum, t) => sum + t.totalAmount, 0);

      return {
        ...member,
        productSummary,
        totalAmount,
        txCount: memberTxs.length,
        transactions: memberTxs
      };
    }).filter(m => m.txCount > 0).sort((a, b) => b.totalAmount - a.totalAmount);
  };

  const weeklyData = useMemo(() => {
    const start = selectedWeekStart;
    const end = endOfWeek(selectedWeekStart, { weekStartsOn: 1 });
    return getAggregatedData(start, end);
  }, [members, transactions, selectedWeekStart]);

  const monthlyData = useMemo(() => {
    const start = selectedMonthStart;
    const end = endOfMonth(selectedMonthStart);
    return getAggregatedData(start, end);
  }, [members, transactions, selectedMonthStart]);

  const customData = useMemo(() => getAggregatedData(customRange.from, customRange.to), [members, transactions, customRange]);

  // Generate ranges for scrollers
  const weekRanges = useMemo(() => {
    return Array.from({ length: 8 }, (_, i) => {
      const start = startOfWeek(subWeeks(new Date(), i), { weekStartsOn: 1 });
      const end = endOfWeek(start, { weekStartsOn: 1 });
      return { start, end };
    });
  }, []);

  const monthRanges = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      return startOfMonth(subMonths(new Date(), i));
    });
  }, []);

  const generateAiSummary = async (memberData: any) => {
    setLoadingAi(memberData.id);
    try {
      const result = await memberAccountSummary({
        memberId: memberData.name,
        transactions: memberData.transactions.map((t: any) => ({
          type: 'consumption',
          date: t.date,
          amount: t.totalAmount,
          milkQuantityLiters: (t.quantityMain || 0) + (t.quantitySub || 0) / 1000,
          ratePerLiter: t.rate
        }))
      });
      setAiSummaries(prev => ({ ...prev, [memberData.id]: result.summaryText }));
    } catch (e) {
      toast({ variant: "destructive", title: "AI Error", description: "AI processing failed." });
    } finally {
      setLoadingAi(null);
    }
  };

  const handleExport = () => {
    const data = { members, transactions };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MilkMitra_Export_${format(new Date(), 'yyyyMMdd')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Data Exported", description: "JSON file ready for backup." });
  };

  const renderTable = (data: any[], title: string) => (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <h3 className="font-headline font-bold text-primary">{title}</h3>
        <Button variant="outline" size="sm" className="h-8 rounded-full border-primary/20 text-primary hover:bg-primary/5" onClick={handleExport}>
          <Share2 className="w-3 h-3 mr-2" /> Export
        </Button>
      </div>
      <div className="bg-white rounded-3xl shadow-sm border border-primary/5 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-primary/5 border-none">
              <TableHead className="font-bold py-4">Member</TableHead>
              <TableHead className="font-bold text-right py-4">Amount</TableHead>
              <TableHead className="w-10 py-4"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-12 text-muted-foreground">
                  No records found for this range.
                </TableCell>
              </TableRow>
            ) : data.map(m => (
              <React.Fragment key={m.id}>
                <TableRow 
                  className="group cursor-pointer hover:bg-primary/5 border-b border-primary/5"
                  onClick={() => setExpandedMember(expandedMember === m.id ? null : m.id)}
                >
                  <TableCell className="font-medium py-5">
                    <div className="flex flex-col">
                      <span className="font-bold">{m.name}</span>
                      <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-tighter">{m.txCount} entries</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-black text-accent text-base">₹{m.totalAmount.toFixed(2)}</TableCell>
                  <TableCell>
                    {expandedMember === m.id ? <ChevronUp className="w-5 h-5 text-primary" /> : <ChevronDown className="w-5 h-5 text-muted-foreground/50" />}
                  </TableCell>
                </TableRow>
                {expandedMember === m.id && (
                  <TableRow className="bg-primary/[0.02]">
                    <TableCell colSpan={3} className="p-0">
                      <div className="p-6 space-y-4">
                        <div className="space-y-2">
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/70 mb-3">Product Breakdown</h4>
                          {Object.entries(m.productSummary).map(([type, stats]: any) => (
                            <div key={type} className="flex justify-between items-center py-2 border-b border-primary/5 last:border-none">
                              <div className="flex items-center space-x-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                                <span className="font-bold text-sm">{type}</span>
                              </div>
                              <div className="text-right">
                                <span className="text-xs font-medium text-muted-foreground mr-3">{stats.qty.toFixed(2)} {type === 'Milk' ? 'L' : 'Kg'}</span>
                                <span className="font-black text-sm text-accent">₹{stats.amount.toFixed(2)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="pt-2">
                          {aiSummaries[m.id] ? (
                            <div className="text-xs bg-accent/5 p-4 rounded-2xl border border-accent/10 flex items-start leading-relaxed shadow-sm">
                              <Sparkles className="w-4 h-4 mr-3 text-accent shrink-0 mt-0.5" />
                              <span className="text-foreground font-medium">{aiSummaries[m.id]}</span>
                            </div>
                          ) : (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-10 w-full rounded-xl text-primary font-bold hover:bg-primary/10 border border-primary/10"
                              onClick={(e) => { e.stopPropagation(); generateAiSummary(m); }}
                              disabled={loadingAi === m.id}
                            >
                              <Sparkles className="w-4 h-4 mr-2" /> {loadingAi === m.id ? 'Analyzing...' : 'Generate AI Insights'}
                            </Button>
                          )}
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );

  return (
    <div className="px-4 py-6 pb-24 space-y-6">
      <div className="flex items-center space-x-2">
        {onBack && (
          <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/5 h-10 w-10 rounded-full" onClick={onBack}>
            <ArrowLeft className="w-6 h-6" />
          </Button>
        )}
        <h2 className="text-2xl font-headline font-bold text-primary">
          Reports
        </h2>
      </div>

      <Tabs defaultValue="weekly" className="w-full">
        <TabsList className="grid grid-cols-3 w-full p-1.5 rounded-2xl bg-primary/5 h-14">
          <TabsTrigger value="weekly" className="rounded-xl font-bold transition-all data-[state=active]:bg-white data-[state=active]:text-primary">Weekly</TabsTrigger>
          <TabsTrigger value="monthly" className="rounded-xl font-bold transition-all data-[state=active]:bg-white data-[state=active]:text-primary">Monthly</TabsTrigger>
          <TabsTrigger value="custom" className="rounded-xl font-bold transition-all data-[state=active]:bg-white data-[state=active]:text-primary">Custom</TabsTrigger>
        </TabsList>
        
        <TabsContent value="weekly" className="mt-8 space-y-6">
          <div className="bg-primary/5 p-3 rounded-[2rem] overflow-hidden">
            <div className="flex space-x-2 overflow-x-auto pb-1 px-1 no-scrollbar scroll-smooth">
              {weekRanges.map((range) => {
                const isSelected = isSameDay(range.start, selectedWeekStart);
                return (
                  <button
                    key={range.start.toISOString()}
                    onClick={() => setSelectedWeekStart(range.start)}
                    className={`flex flex-col items-center justify-center min-w-[140px] py-4 px-3 rounded-2xl transition-all duration-300 ${
                      isSelected ? 'bg-white text-primary shadow-lg scale-105' : 'text-primary/60 hover:bg-white/50'
                    }`}
                  >
                    <span className="text-[10px] font-black uppercase tracking-widest mb-1">{format(range.start, 'MMM')}</span>
                    <span className="text-xs font-bold whitespace-nowrap">
                      {format(range.start, 'd')} - {format(range.end, 'd')}
                    </span>
                    <span className="text-[10px] opacity-60 mt-1 font-medium">{format(range.start, 'yyyy')}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {renderTable(weeklyData, `${format(selectedWeekStart, 'd')} - ${format(endOfWeek(selectedWeekStart, { weekStartsOn: 1 }), 'd MMMM')}`)}
        </TabsContent>

        <TabsContent value="monthly" className="mt-8 space-y-6">
          <div className="bg-primary/5 p-3 rounded-[2rem] overflow-hidden">
            <div className="flex space-x-2 overflow-x-auto pb-1 px-1 no-scrollbar scroll-smooth">
              {monthRanges.map((monthStart) => {
                const isSelected = isSameMonth(monthStart, selectedMonthStart);
                return (
                  <button
                    key={monthStart.toISOString()}
                    onClick={() => setSelectedMonthStart(monthStart)}
                    className={`flex flex-col items-center justify-center min-w-[140px] py-4 px-3 rounded-2xl transition-all duration-300 ${
                      isSelected ? 'bg-white text-primary shadow-lg scale-105' : 'text-primary/60 hover:bg-white/50'
                    }`}
                  >
                    <span className="text-[10px] font-black uppercase tracking-widest mb-1">{format(monthStart, 'yyyy')}</span>
                    <span className="text-sm font-bold whitespace-nowrap">
                      {format(monthStart, 'MMMM')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {renderTable(monthlyData, format(selectedMonthStart, 'MMMM yyyy'))}
        </TabsContent>
        
        <TabsContent value="custom" className="mt-8 space-y-6">
          <div className="bg-primary/5 p-4 rounded-3xl border border-primary/10">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-primary mb-3 px-2">Select Date Range</h4>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start text-left font-bold h-14 rounded-2xl border-primary/20 bg-white">
                  <Calendar className="mr-3 h-5 w-5 text-primary" />
                  {format(customRange.from, "MMM dd, yyyy")} — {format(customRange.to, "MMM dd, yyyy")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 rounded-3xl shadow-2xl border-none" align="center">
                <CalendarPicker
                  mode="range"
                  selected={{ from: customRange.from, to: customRange.to }}
                  onSelect={(range: any) => {
                    if (range?.from) setCustomRange({ from: range.from, to: range.to || range.from });
                  }}
                  disabled={{ before: subDays(new Date(), 365), after: new Date() }}
                />
              </PopoverContent>
            </Popover>
          </div>
          {renderTable(customData, "Custom Analysis")}
        </TabsContent>
      </Tabs>
    </div>
  );
}
