
"use client"

import React, { useState, useEffect } from 'react';
import { format, subDays, startOfMonth, endOfMonth, isWithinInterval, parseISO, startOfYear, differenceInDays } from 'date-fns';
import { FileText, Calendar, Filter, Share2, Sparkles, ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { storage, Member, Transaction, ProductType } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { memberAccountSummary } from '@/ai/flows/member-account-summary';
import { toast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';

interface StatementsViewProps {
  onBack?: () => void;
}

export function StatementsView({ onBack }: StatementsViewProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [aiSummaries, setAiSummaries] = useState<Record<string, string>>({});
  const [loadingAi, setLoadingAi] = useState<string | null>(null);
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  const [customRange, setCustomRange] = useState<{from: Date, to: Date}>({
    from: subDays(new Date(), 30),
    to: new Date()
  });

  useEffect(() => {
    setMembers(storage.getMembers());
    setTransactions(storage.getTransactions());
  }, []);

  const getAggregatedData = (start: Date, end: Date) => {
    return members.map(member => {
      const memberTxs = transactions.filter(t => 
        t.memberId === member.id && 
        isWithinInterval(parseISO(t.date), { start, end })
      );
      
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
    });
  };

  const weeklyData = getAggregatedData(subDays(new Date(), 7), new Date());
  const monthlyData = getAggregatedData(startOfMonth(new Date()), endOfMonth(new Date()));
  const customData = getAggregatedData(customRange.from, customRange.to);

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
    const data = {
      members: storage.getMembers(),
      transactions: storage.getTransactions()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MilkMitra_Export_${format(new Date(), 'yyyyMMdd')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Data Exported", description: "JSON file ready for backup or import." });
  };

  const renderTable = (data: any[], title: string) => (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <h3 className="font-headline font-bold text-primary">{title}</h3>
        <Button variant="outline" size="sm" className="h-8" onClick={handleExport}>
          <Share2 className="w-3 h-3 mr-2" /> Export
        </Button>
      </div>
      <div className="bg-white rounded-2xl shadow-sm border border-primary/5 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-primary/5">
              <TableHead className="font-bold">Member</TableHead>
              <TableHead className="font-bold text-right">Amount</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map(m => (
              <React.Fragment key={m.id}>
                <TableRow 
                  className="group cursor-pointer hover:bg-primary/5"
                  onClick={() => setExpandedMember(expandedMember === m.id ? null : m.id)}
                >
                  <TableCell className="font-medium py-4">
                    <div className="flex flex-col">
                      <span>{m.name}</span>
                      <span className="text-[10px] text-muted-foreground">{m.txCount} entries</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-bold text-accent">₹{m.totalAmount.toFixed(2)}</TableCell>
                  <TableCell>
                    {expandedMember === m.id ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </TableCell>
                </TableRow>
                {expandedMember === m.id && (
                  <TableRow>
                    <TableCell colSpan={3} className="bg-muted/30 p-4 animate-in slide-in-from-top-2">
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 gap-2">
                          {Object.entries(m.productSummary).map(([type, stats]: any) => (
                            <div key={type} className="flex justify-between items-center text-xs border-b border-white pb-1">
                              <span className="font-bold text-primary">{type}</span>
                              <span className="text-muted-foreground">{stats.qty.toFixed(2)} {type === 'Milk' ? 'L' : 'Kg'}</span>
                              <span className="font-bold text-accent">₹{stats.amount.toFixed(2)}</span>
                            </div>
                          ))}
                          <div className="flex justify-between items-center pt-2 font-bold text-sm">
                            <span>Grand Total</span>
                            <span className="text-primary">₹{m.totalAmount.toFixed(2)}</span>
                          </div>
                        </div>

                        {aiSummaries[m.id] ? (
                          <div className="text-xs bg-white p-3 rounded-lg border border-accent/20 flex items-start">
                            <Sparkles className="w-3 h-3 mr-2 text-accent shrink-0 mt-0.5" />
                            <span>{aiSummaries[m.id]}</span>
                          </div>
                        ) : (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-7 text-[10px] text-primary"
                            onClick={(e) => { e.stopPropagation(); generateAiSummary(m); }}
                            disabled={loadingAi === m.id}
                          >
                            <Sparkles className="w-3 h-3 mr-2" /> {loadingAi === m.id ? 'Analyzing...' : 'Analyze with AI'}
                          </Button>
                        )}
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
    <div className="px-4 py-6 pb-24">
      <div className="flex items-center space-x-2 mb-6">
        {onBack && (
          <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/5" onClick={onBack}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
        )}
        <h2 className="text-2xl font-headline font-bold text-foreground flex items-center">
          <FileText className="w-6 h-6 mr-3 text-primary" /> Reports
        </h2>
      </div>

      <Tabs defaultValue="weekly" className="w-full">
        <TabsList className="grid grid-cols-3 w-full mb-8 rounded-xl bg-primary/10">
          <TabsTrigger value="weekly" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white">Weekly</TabsTrigger>
          <TabsTrigger value="monthly" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white">Monthly</TabsTrigger>
          <TabsTrigger value="custom" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white">Custom</TabsTrigger>
        </TabsList>
        
        <TabsContent value="weekly" className="space-y-4">
          {renderTable(weeklyData, "Past 7 Days Report")}
        </TabsContent>
        
        <TabsContent value="monthly">
          {renderTable(monthlyData, "Current Month Summary")}
        </TabsContent>

        <TabsContent value="custom" className="space-y-6">
          <div className="flex flex-col space-y-4">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start text-left font-normal h-12">
                  <Calendar className="mr-2 h-4 w-4" />
                  {customRange.from ? (
                    customRange.to ? (
                      <>
                        {format(customRange.from, "LLL dd, y")} -{" "}
                        {format(customRange.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(customRange.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pick a date range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarPicker
                  initialFocus
                  mode="range"
                  defaultMonth={customRange.from}
                  selected={{ from: customRange.from, to: customRange.to }}
                  onSelect={(range: any) => {
                    if (range?.from && range?.to) {
                      const diff = differenceInDays(range.to, range.from);
                      if (diff > 365) {
                        toast({ variant: "destructive", title: "Range too long", description: "Max 1 year range allowed." });
                        return;
                      }
                      setCustomRange({ from: range.from, to: range.to });
                    } else if (range?.from) {
                      setCustomRange({ ...customRange, from: range.from });
                    }
                  }}
                  numberOfMonths={1}
                />
              </PopoverContent>
            </Popover>
          </div>
          {renderTable(customData, "Custom Range Report")}
        </TabsContent>
      </Tabs>
    </div>
  );
}
