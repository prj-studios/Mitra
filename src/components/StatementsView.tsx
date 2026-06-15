"use client"

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { format, subDays, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay, startOfWeek, endOfWeek, subWeeks, subMonths, isSameDay, isSameMonth } from 'date-fns';
import { Calendar, Sparkles, ArrowLeft, ChevronDown, ChevronUp, FileDown, Download, UserPlus, FileSpreadsheet, Image as ImageIcon, FileJson, TrendingUp, Users, Palmtree, IndianRupee, Wallet, Landmark, CreditCard, Banknote, ShoppingBag, Copy, AlertCircle, MessageSquare, Search, X, Droplet, Weight } from 'lucide-react';
import { storage, Member, Transaction, ProductType, Payment } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import jspdf from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { cn } from '@/lib/utils';
import { memberAccountSummary, type MemberAccountSummaryOutput } from '@/ai/flows/member-account-summary';

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    className={className} 
    fill="currentColor" 
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.411 0 .01 5.403.007 12.04c0 2.12.552 4.189 1.597 6.011L0 24l6.117-1.604a11.811 11.811 0 005.925 1.585h.005c6.637 0 12.038-5.403 12.041-12.04a11.808 11.808 0 00-3.53-8.512z"/>
  </svg>
);

interface StatementsViewProps {
  onBack?: () => void;
  onNavigate?: (view: string, product?: ProductType, memberId?: string) => void;
  activeProfileId: string;
}

export function StatementsView({ onBack, onNavigate, activeProfileId }: StatementsViewProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState<string | null>(null);
  const [aiSummaries, setAiSummaries] = useState<Record<string, MemberAccountSummaryOutput>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const reportRef = useRef<HTMLDivElement>(null);
  
  const [selectedWeekStart, setSelectedWeekStart] = useState<Date | null>(null);
  const [selectedMonthStart, setSelectedMonthStart] = useState<Date | null>(null);
  const [customRange, setCustomRange] = useState<{from: Date, to: Date} | null>(null);

  useEffect(() => {
    setIsMounted(true);
    setSelectedWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));
    setSelectedMonthStart(startOfMonth(new Date()));
    setCustomRange({ from: subDays(new Date(), 7), to: new Date() });
  }, []);

  useEffect(() => {
    if (activeProfileId && isMounted) {
      setMembers(storage.getMembers(activeProfileId));
      setTransactions(storage.getTransactions(activeProfileId));
      setPayments(storage.getPayments(activeProfileId));
    }
  }, [activeProfileId, isMounted]);

  const handleAiReview = async (memberData: any) => {
    setIsAiLoading(memberData.id);
    try {
      const input = {
        memberId: memberData.name,
        transactions: [
          ...memberData.transactions.map((t: Transaction) => ({
            type: 'consumption' as const,
            date: t.date,
            description: t.productType,
            amount: t.totalAmount,
            milkQuantityLiters: t.productType === 'Milk' ? (t.quantityMain + (t.quantitySub || 0) / 1000) : undefined
          })),
          ...memberData.memberPayments.map((p: Payment) => ({
            type: 'payment' as const,
            date: p.date,
            description: p.note || 'Payment',
            amount: p.amount
          }))
        ]
      };
      const result = await memberAccountSummary(input);
      setAiSummaries(prev => ({ ...prev, [memberData.id]: result }));
    } catch (error) {
      toast({ variant: "destructive", title: "AI Assistant Error", description: "Could not generate summary." });
    } finally {
      setIsAiLoading(null);
    }
  };

  const getAggregatedData = (start: Date, end: Date) => {
    if (!members.length) return [];
    
    const filteredMembersList = searchQuery.trim() === '' 
      ? members 
      : members.filter(m => 
          m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
          m.mobile?.includes(searchQuery) ||
          m.address?.toLowerCase().includes(searchQuery.toLowerCase())
        );

    return filteredMembersList.map(member => {
      const memberTxs = transactions.filter(t => {
        const txDate = new Date(t.date);
        return t.memberId === member.id && isWithinInterval(txDate, { 
          start: startOfDay(start), 
          end: endOfDay(end) 
        });
      }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      const memberPayments = payments.filter(p => {
        const pDate = new Date(p.date);
        return p.memberId === member.id && isWithinInterval(pDate, {
          start: startOfDay(start),
          end: endOfDay(end)
        });
      });
      
      const productSummary = memberTxs.reduce((acc, t) => {
        if (!acc[t.productType]) acc[t.productType] = { qty: 0, amount: 0, holidays: 0 };
        if (!t.isDuplicate) {
          acc[t.productType].qty += (t.quantityMain || 0) + (t.quantitySub || 0) / 1000;
          acc[t.productType].amount += t.totalAmount;
          if (t.isHoliday) acc[t.productType].holidays++;
        }
        return acc;
      }, {} as Record<string, {qty: number, amount: number, holidays: number}>);

      const totalConsumption = memberTxs.filter(t => !t.isDuplicate).reduce((sum, t) => sum + t.totalAmount, 0);
      const totalDeposited = memberPayments.filter(p => !p.isDuplicate).reduce((sum, p) => sum + p.amount, 0);
      const pendingBalance = totalConsumption - totalDeposited;

      return {
        ...member,
        productSummary,
        totalConsumption,
        totalDeposited,
        pendingBalance,
        txCount: memberTxs.filter(t => !t.isDuplicate).length,
        transactions: memberTxs,
        memberPayments
      };
    }).filter(m => m.txCount > 0 || m.totalDeposited > 0).sort((a, b) => b.totalConsumption - a.totalConsumption);
  };

  const currentData = useMemo(() => {
    if (!isMounted || !selectedWeekStart || !selectedMonthStart || !customRange) {
      return { weekly: [], monthly: [], custom: [] };
    }
    return {
      weekly: getAggregatedData(selectedWeekStart, endOfWeek(selectedWeekStart, { weekStartsOn: 1 })),
      monthly: getAggregatedData(selectedMonthStart, endOfMonth(selectedMonthStart)),
      custom: getAggregatedData(customRange.from, customRange.to)
    };
  }, [members, transactions, payments, selectedWeekStart, selectedMonthStart, customRange, isMounted, searchQuery]);

  const weekRanges = useMemo(() => {
    if (!isMounted) return [];
    return Array.from({ length: 12 }, (_, i) => {
      const start = startOfWeek(subWeeks(new Date(), i), { weekStartsOn: 1 });
      const end = endOfWeek(start, { weekStartsOn: 1 });
      return { start, end };
    });
  }, [isMounted]);

  const monthRanges = useMemo(() => {
    if (!isMounted) return [];
    return Array.from({ length: 12 }, (_, i) => startOfMonth(subMonths(new Date(), i)));
  }, [isMounted]);

  const handleDownloadPdf = (memberData: any, periodLabel: string) => {
    const doc = new jspdf();
    const pageWidth = doc.internal.pageSize.getWidth();
    doc.setFontSize(22);
    doc.setTextColor(23, 109, 186);
    doc.text('Milk Mitra Statement', pageWidth / 2, 20, { align: 'center' });
    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(`Period: ${periodLabel}`, pageWidth / 2, 28, { align: 'center' });
    doc.setDrawColor(23, 109, 186);
    doc.line(20, 32, pageWidth - 20, 32);
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.text('Member:', 20, 42);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`${memberData.name}`, 45, 42);
    if (memberData.mobile) doc.text(`Contact: ${memberData.mobile}`, 20, 48);
    let currentY = 60;
    if (memberData.transactions.length > 0) {
      const tableData = memberData.transactions.filter((t: any) => !t.isDuplicate).map((t: Transaction) => [
        format(new Date(t.date), 'dd MMM'),
        t.productType,
        t.isHoliday ? 'Holiday' : `${t.quantityMain}.${t.quantitySub}`,
        `Rs. ${t.rate}`,
        `Rs. ${t.totalAmount.toFixed(0)}`
      ]);
      autoTable(doc, {
        startY: currentY,
        head: [['Date', 'Product', 'Qty', 'Rate', 'Amt']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [23, 109, 186] },
      });
      currentY = (doc as any).lastAutoTable.finalY + 15;
    }
    doc.setFont('helvetica', 'bold');
    doc.text(`Total Bill: Rs. ${memberData.totalConsumption.toFixed(0)}`, pageWidth - 20, currentY, { align: 'right' });
    doc.text(`Paid: Rs. ${memberData.totalDeposited.toFixed(0)}`, pageWidth - 20, currentY + 7, { align: 'right' });
    doc.text(`Balance: Rs. ${memberData.pendingBalance.toFixed(0)}`, pageWidth - 20, currentY + 14, { align: 'right' });
    doc.save(`${memberData.name}_Statement.pdf`);
    toast({ title: "PDF Ready" });
  };

  const handleWhatsAppShare = (memberData: any, periodLabel: string) => {
    if (!memberData.mobile) {
      toast({ variant: "destructive", title: "Missing Mobile" });
      return;
    }
    const msg = encodeURIComponent(`*Milk Mitra Statement*\n\nMember: ${memberData.name}\nPeriod: ${periodLabel}\n\nConsumption: ₹${memberData.totalConsumption}\nPaid: ₹${memberData.totalDeposited}\n*Balance: ₹${memberData.pendingBalance}*`);
    window.open(`https://wa.me/91${memberData.mobile}?text=${msg}`, '_blank');
  };

  const renderContent = (data: any[], title: string, periodLabel: string) => (
    <div className="space-y-6" ref={reportRef}>
      <div className="flex items-center justify-between px-1">
        <div>
          <h3 className="text-xl font-headline font-black text-primary">{title}</h3>
          <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">{data.length} Members</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="rounded-xl border-primary/20 text-primary h-10 px-4">
              <Download className="w-4 h-4 mr-2" /> Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-2xl">
            <DropdownMenuItem className="py-3 px-4 cursor-pointer" onClick={() => {
              const worksheet = XLSX.utils.json_to_sheet(data.map(m => ({ Name: m.name, Consumption: m.totalConsumption, Paid: m.totalDeposited, Balance: m.pendingBalance })));
              const workbook = XLSX.utils.book_new();
              XLSX.utils.book_append_sheet(workbook, worksheet, "Financials");
              XLSX.writeFile(workbook, `MilkMitra_Report.xlsx`);
            }}>
              <FileSpreadsheet className="w-4 h-4 mr-3 text-emerald-600" /> Excel (.xlsx)
            </DropdownMenuItem>
            <DropdownMenuItem className="py-3 px-4 cursor-pointer" onClick={() => {
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url; a.download = 'MilkMitra_Data.json'; a.click();
            }}>
              <FileJson className="w-4 h-4 mr-3 text-amber-600" /> JSON (.json)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="space-y-4">
        {data.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-primary/10">
            <Users className="w-10 h-10 text-muted-foreground/20 mx-auto mb-3" />
            <p className="text-muted-foreground text-xs font-bold">No data matches your criteria.</p>
          </div>
        ) : (
          data.map(m => (
            <Card key={m.id} className={cn("border-none shadow-sm rounded-3xl overflow-hidden transition-all duration-300", expandedMember === m.id ? 'ring-2 ring-primary ring-offset-2' : '')}>
              <CardContent className="p-0">
                <div className="p-6 cursor-pointer flex items-center justify-between" onClick={() => setExpandedMember(expandedMember === m.id ? null : m.id)}>
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary font-black text-xl">{m.name.charAt(0)}</div>
                    <div>
                      <h4 className="font-headline font-black text-lg">{m.name}</h4>
                      <p className={`text-[10px] font-black uppercase tracking-widest ${m.pendingBalance > 0 ? 'text-destructive' : 'text-accent'}`}>
                        {m.pendingBalance > 0 ? 'Due' : 'Advance'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-xl font-black ${m.pendingBalance > 0 ? 'text-destructive' : 'text-accent'}`}>₹{Math.abs(m.pendingBalance).toFixed(0)}</p>
                    <ChevronDown className={cn("w-5 h-5 ml-auto mt-1 transition-transform", expandedMember === m.id && "rotate-180")} />
                  </div>
                </div>

                {expandedMember === m.id && (
                  <div className="px-6 pb-6 animate-in slide-in-from-top-4">
                    <div className="h-px bg-primary/5 w-full mb-6" />
                    
                    <div className="mb-6 p-5 bg-gradient-to-br from-primary/5 to-indigo-50 rounded-3xl border border-primary/10">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <Sparkles className="w-4 h-4 text-primary" />
                          <h5 className="text-xs font-black uppercase tracking-widest text-primary">Mitra AI Review</h5>
                        </div>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => handleAiReview(m)} 
                          disabled={!!isAiLoading}
                          className="h-8 rounded-full text-xs font-bold text-primary hover:bg-primary/10"
                        >
                          {isAiLoading === m.id ? "Analyzing..." : aiSummaries[m.id] ? "Refresh" : "Ask AI Review"}
                        </Button>
                      </div>
                      {aiSummaries[m.id] ? (
                        <p className="text-xs font-medium text-foreground/80 italic leading-relaxed">"{aiSummaries[m.id].summaryText}"</p>
                      ) : (
                        <p className="text-[10px] text-muted-foreground font-medium">Click above for a personalized AI summary of this member's standing.</p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-6">
                      <Button className="bg-primary text-white rounded-2xl h-12 font-black shadow-lg" onClick={() => handleDownloadPdf(m, periodLabel)}>
                        <FileDown className="w-4 h-4 mr-2" /> PDF
                      </Button>
                      <Button variant="outline" className="border-emerald-200 text-emerald-700 rounded-2xl h-12 font-black" onClick={() => handleWhatsAppShare(m, periodLabel)}>
                        <WhatsAppIcon className="w-4 h-4 mr-2" /> WhatsApp
                      </Button>
                    </div>

                    <div className="space-y-6">
                      <div className="space-y-2">
                        <h5 className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center">
                          <ShoppingBag className="w-3 h-3 mr-2" /> Product Summary
                        </h5>
                        <div className="grid grid-cols-1 gap-2">
                          {Object.entries(m.productSummary).map(([type, s]: [string, any]) => (
                            <div key={type} className="flex justify-between items-center p-3 bg-primary/5 rounded-2xl border border-primary/5">
                              <div>
                                <p className="text-[10px] font-black">{type}</p>
                                <p className="text-[9px] text-muted-foreground font-bold flex items-center">
                                  {type === 'Milk' ? <Droplet className="w-3 h-3 mr-1" /> : <Weight className="w-3 h-3 mr-1" />}
                                  {s.qty.toFixed(3)} {type === 'Milk' ? 'L' : 'Kg'}
                                </p>
                              </div>
                              <p className="font-black text-primary text-xs">₹{s.amount.toFixed(0)}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h5 className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center">
                          <FileText className="w-3 h-3 mr-2" /> Detailed Activity
                        </h5>
                        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 no-scrollbar">
                          {m.transactions.map((t: Transaction) => (
                            <div key={t.id} className={cn(
                              "flex justify-between items-center p-3 rounded-xl border transition-all",
                              t.isDuplicate ? "bg-amber-50/50 border-amber-100" : "bg-white border-primary/5"
                            )}>
                              <div className="flex items-center space-x-3">
                                {t.isDuplicate ? (
                                  <div className="p-2 rounded-lg bg-amber-100 text-amber-600">
                                    <Copy className="w-3 h-3" />
                                  </div>
                                ) : (
                                  <div className="text-[10px] font-black text-primary/40 bg-primary/5 w-8 h-8 rounded-lg flex items-center justify-center">
                                    {format(new Date(t.date), 'dd')}
                                  </div>
                                )}
                                <div>
                                  <div className="flex items-center space-x-2">
                                    <p className="text-xs font-black">{t.productType}</p>
                                    {t.isDuplicate && (
                                      <Badge variant="outline" className="text-[8px] h-3.5 px-1 border-amber-200 text-amber-600 uppercase font-black">Duplicate Entry</Badge>
                                    )}
                                  </div>
                                  <p className="text-[9px] text-muted-foreground font-bold">
                                    {format(new Date(t.date), 'dd MMM yyyy')}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-xs font-black">₹{t.totalAmount.toFixed(0)}</p>
                                <p className="text-[9px] text-muted-foreground font-bold">
                                  {t.quantityMain}.{t.quantitySub} {t.productType === 'Milk' ? 'L' : 'Kg'}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );

  if (!isMounted) return null;

  return (
    <div className="flex flex-col min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-primary/5 px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            {onBack && <Button variant="ghost" size="icon" className="text-primary h-10 w-10 rounded-full" onClick={onBack}><ArrowLeft className="w-6 h-6" /></Button>}
            <h2 className="text-2xl font-headline font-black text-primary">Route Analysis</h2>
          </div>
        </div>

        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input 
            placeholder="Smart Search member in reports..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-12 h-14 rounded-2xl border-primary/10 bg-white focus:border-primary shadow-sm"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <div className="px-4 pt-6">
        <Tabs defaultValue="weekly" className="w-full">
          <TabsList className="grid grid-cols-3 w-full h-14 p-1.5 bg-primary/5 rounded-2xl mb-8">
            <TabsTrigger value="weekly" className="rounded-xl font-black">Weekly</TabsTrigger>
            <TabsTrigger value="monthly" className="rounded-xl font-black">Monthly</TabsTrigger>
            <TabsTrigger value="custom" className="rounded-xl font-black">Custom</TabsTrigger>
          </TabsList>
          
          <TabsContent value="weekly" className="space-y-8 animate-in fade-in">
            <div className="flex space-x-3 overflow-x-auto pb-4 no-scrollbar">
              {weekRanges.map((r) => {
                const isSelected = selectedWeekStart && isSameDay(r.start, selectedWeekStart);
                return (
                  <button key={r.start.toISOString()} onClick={() => setSelectedWeekStart(r.start)} className={cn("flex flex-col items-center justify-center min-w-[120px] p-4 rounded-3xl transition-all border-2", isSelected ? 'bg-primary border-primary text-white shadow-xl' : 'bg-white border-primary/5 text-muted-foreground')}>
                    <span className="text-[9px] uppercase font-black mb-1">{format(r.start, 'MMM')}</span>
                    <span className="text-xs font-black">{format(r.start, 'd')}-{format(r.end, 'd')}</span>
                  </button>
                );
              })}
            </div>
            {selectedWeekStart && renderContent(currentData.weekly, `Weekly Report`, `${format(selectedWeekStart, 'dd MMM')} - ${format(endOfWeek(selectedWeekStart, { weekStartsOn: 1 }), 'dd MMM')}`)}
          </TabsContent>

          <TabsContent value="monthly" className="space-y-8 animate-in fade-in">
            <div className="flex space-x-3 overflow-x-auto pb-4 no-scrollbar">
              {monthRanges.map((m) => {
                const isSelected = selectedMonthStart && isSameMonth(m, selectedMonthStart);
                return (
                  <button key={m.toISOString()} onClick={() => setSelectedMonthStart(m)} className={cn("flex flex-col items-center justify-center min-w-[110px] p-4 rounded-3xl transition-all border-2", isSelected ? 'bg-primary border-primary text-white shadow-xl' : 'bg-white border-primary/5 text-muted-foreground')}>
                    <span className="text-[9px] uppercase font-black mb-1">{format(m, 'yyyy')}</span>
                    <span className="text-xs font-black">{format(m, 'MMMM')}</span>
                  </button>
                );
              })}
            </div>
            {selectedMonthStart && renderContent(currentData.monthly, `Monthly Report`, format(selectedMonthStart, 'MMMM yyyy'))}
          </TabsContent>
          
          <TabsContent value="custom" className="space-y-8 animate-in fade-in">
            <div className="px-1">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full h-16 rounded-3xl border-primary/10 bg-white font-black justify-between px-6">
                    <div className="flex items-center"><Calendar className="mr-3 h-5 w-5 text-primary" /><span>{customRange ? `${format(customRange.from, "MMM dd")} - ${format(customRange.to, "MMM dd")}` : 'Pick Range'}</span></div>
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 rounded-3xl border-none shadow-2xl" align="start">
                  <CalendarPicker mode="range" selected={customRange ? { from: customRange.from, to: customRange.to } : undefined} onSelect={(r: any) => r?.from && setCustomRange({ from: r.from, to: r.to || r.from })} />
                </PopoverContent>
              </Popover>
            </div>
            {customRange && renderContent(currentData.custom, "Custom Review", `${format(customRange.from, 'dd MMM')} to ${format(customRange.to, 'dd MMM')}`)}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}