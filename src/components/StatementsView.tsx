"use client"

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { format, subDays, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay, startOfWeek, endOfWeek, subWeeks, subMonths, isSameDay, isSameMonth } from 'date-fns';
import { Calendar, Sparkles, ArrowLeft, ChevronDown, ChevronUp, FileDown, Download, UserPlus, FileSpreadsheet, Image as ImageIcon, FileJson, TrendingUp, Users, Palmtree, IndianRupee, Wallet, Landmark, CreditCard, Banknote, ShoppingBag, Copy, AlertCircle } from 'lucide-react';
import { storage, Member, Transaction, ProductType, Payment } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  const reportRef = useRef<HTMLDivElement>(null);
  
  const [selectedWeekStart, setSelectedWeekStart] = useState<Date | null>(null);
  const [selectedMonthStart, setSelectedMonthStart] = useState<Date | null>(null);
  const [customRange, setCustomRange] = useState<{from: Date, to: Date} | null>(null);

  useEffect(() => {
    setIsMounted(true);
    setSelectedWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));
    setSelectedMonthStart(startOfMonth(new Date()));
    setCustomRange({
      from: subDays(new Date(), 7),
      to: new Date()
    });
  }, []);

  useEffect(() => {
    if (activeProfileId && isMounted) {
      setMembers(storage.getMembers(activeProfileId));
      setTransactions(storage.getTransactions(activeProfileId));
      setPayments(storage.getPayments(activeProfileId));
    }
  }, [activeProfileId, isMounted]);

  const getAggregatedData = (start: Date, end: Date) => {
    if (!members.length) return [];
    
    return members.map(member => {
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
        // Only count non-duplicate amounts for the main summary totals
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
  }, [members, transactions, payments, selectedWeekStart, selectedMonthStart, customRange, isMounted]);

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
    return Array.from({ length: 12 }, (_, i) => {
      return startOfMonth(subMonths(new Date(), i));
    });
  }, [isMounted]);

  const createStatementPdf = (memberData: any, periodLabel: string) => {
    const doc = new jspdf();
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(22);
    doc.setTextColor(23, 109, 186);
    doc.text('Milk Mitra Statement', pageWidth / 2, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(`Statement Period: ${periodLabel}`, pageWidth / 2, 28, { align: 'center' });

    doc.setDrawColor(23, 109, 186);
    doc.line(20, 32, pageWidth - 20, 32);

    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.text('Member Details:', 20, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text(`Name: ${memberData.name}`, 20, 48);
    if (memberData.mobile) doc.text(`Mobile: ${memberData.mobile}`, 20, 54);
    if (memberData.address) doc.text(`Address: ${memberData.address}`, 20, 60);

    let currentY = 70;

    if (memberData.transactions.length > 0) {
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Consumption Ledger:', 20, currentY);
      currentY += 10;

      const groupedTxs: Record<string, Transaction[]> = memberData.transactions.reduce((acc: any, t: Transaction) => {
        if (!acc[t.productType]) acc[t.productType] = [];
        acc[t.productType].push(t);
        return acc;
      }, {});

      Object.entries(groupedTxs).forEach(([type, txs]: [string, any[]]) => {
        if (currentY > 240) { doc.addPage(); currentY = 20; }
        doc.setFontSize(11);
        doc.setTextColor(23, 109, 186);
        doc.text(`${type} Summary`, 20, currentY);
        currentY += 5;

        const unit = type === 'Milk' ? 'Liter' : 'Kilogram';
        const subUnit = type === 'Milk' ? 'Milliliter' : 'Gram';

        const tableData = txs.map(t => [
          `${format(new Date(t.date), 'dd MMM')}${t.isDuplicate ? ' (Dup)' : ''}`,
          t.isHoliday ? `Holiday (${t.holidayReason || 'N/A'})` : `${t.quantityMain} ${unit} ${t.quantitySub} ${subUnit}`,
          t.isHoliday ? '-' : `Rs. ${t.rate.toFixed(2)}`,
          `Rs. ${t.totalAmount.toFixed(2)}`
        ]);

        autoTable(doc, {
          startY: currentY,
          head: [['Date', 'Quantity', 'Rate', 'Amount']],
          body: tableData,
          theme: 'striped',
          headStyles: { fillColor: [23, 109, 186], textColor: [255, 255, 255] },
          margin: { left: 20, right: 20 },
          styles: { fontSize: 9 },
        });
        currentY = (doc as any).lastAutoTable.finalY + 15;
      });
    }

    if (memberData.memberPayments.length > 0) {
      if (currentY > 240) { doc.addPage(); currentY = 20; }
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0);
      doc.text('Payments Received:', 20, currentY);
      currentY += 10;

      const paymentData = memberData.memberPayments.map((p: Payment) => [
        `${format(new Date(p.date), 'dd MMM yyyy')}${p.isDuplicate ? ' (Dup)' : ''}`,
        p.mode || 'Cash',
        p.note || '-',
        `Rs. ${p.amount.toFixed(2)}`
      ]);

      autoTable(doc, {
        startY: currentY,
        head: [['Date', 'Mode', 'Note', 'Amount']],
        body: paymentData,
        theme: 'grid',
        headStyles: { fillColor: [76, 176, 114], textColor: [255, 255, 255] },
        margin: { left: 20, right: 20 },
        styles: { fontSize: 10 },
      });
      currentY = (doc as any).lastAutoTable.finalY + 20;
    }

    if (currentY > 240) { doc.addPage(); currentY = 20; }
    doc.setDrawColor(200);
    doc.line(20, currentY - 5, pageWidth - 20, currentY - 5);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Total Consumption: Rs. ${memberData.totalConsumption.toFixed(2)}`, pageWidth - 20, currentY, { align: 'right' });
    doc.text(`Total Deposited: Rs. ${memberData.totalDeposited.toFixed(2)}`, pageWidth - 20, currentY + 6, { align: 'right' });
    
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(memberData.pendingBalance > 0 ? 200 : 76, memberData.pendingBalance > 0 ? 0 : 176, memberData.pendingBalance > 0 ? 0 : 114);
    doc.text(`${memberData.pendingBalance > 0 ? 'Pending' : 'Advance'}: Rs. ${Math.abs(memberData.pendingBalance).toFixed(2)}`, pageWidth - 20, currentY + 18, { align: 'right' });

    doc.setFontSize(10);
    doc.setTextColor(150);
    doc.text('Generated by Milk Mitra - RJ Studios', pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' });

    return doc;
  };

  const handleDownloadPdf = (memberData: any, periodLabel: string) => {
    const doc = createStatementPdf(memberData, periodLabel);
    doc.save(`${memberData.name}_Statement_${format(new Date(), 'yyyyMMdd')}.pdf`);
    toast({ title: "PDF Generated", description: `Statement for ${memberData.name} is ready.` });
  };

  const handleExportJson = (data: any[], periodLabel: string) => {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MilkMitra_Report_${periodLabel.replace(/ /g, '_')}_${format(new Date(), 'yyyyMMdd')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast({ title: "JSON Exported", description: "Report data downloaded successfully." });
  };

  const handleExportExcel = (data: any[], periodLabel: string) => {
    const worksheet = XLSX.utils.json_to_sheet(data.map(m => ({
      Name: m.name,
      Mobile: m.mobile || '',
      Address: m.address || '',
      Total_Consumption: m.totalConsumption,
      Total_Deposited: m.totalDeposited,
      Current_Balance: m.pendingBalance,
      Status: m.pendingBalance > 0 ? 'Due' : 'Advance',
      Transactions_Count: m.txCount
    })));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Financial Report");
    XLSX.writeFile(workbook, `MilkMitra_Report_${periodLabel.replace(/ /g, '_')}.xlsx`);
    toast({ title: "Excel Exported", description: "Financial summary saved to spreadsheet." });
  };

  const handleWhatsAppShare = async (memberData: any, periodLabel: string) => {
    if (!memberData.mobile) {
      toast({ variant: "destructive", title: "Mobile Missing", description: "Please add a mobile number." });
      return;
    }

    const message = encodeURIComponent(
      `*Milk Mitra Statement*\n\nHi ${memberData.name},\nYour account summary for *${periodLabel}*:\n\n` +
      `📦 *Consumption:* ₹${memberData.totalConsumption.toFixed(2)}\n` +
      `💰 *Payments:* ₹${memberData.totalDeposited.toFixed(2)}\n` +
      `📑 *${memberData.pendingBalance > 0 ? 'Pending Due' : 'Advance Credit'}:* ₹${Math.abs(memberData.pendingBalance).toFixed(2)}\n\n` +
      `Generated by RJ Studios.`
    );

    window.open(`https://wa.me/91${memberData.mobile}?text=${message}`, '_blank');
  };

  const renderContent = (data: any[], title: string, periodLabel: string) => (
    <div className="space-y-6" ref={reportRef}>
      <div className="flex items-center justify-between px-1">
        <div className="space-y-1">
          <h3 className="text-xl font-headline font-black text-primary">{title}</h3>
          <p className="text-xs text-muted-foreground font-medium flex items-center">
            <Users className="w-3 h-3 mr-1" /> {data.length} Members tracked
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="rounded-xl border-primary/20 text-primary h-10 px-4 bg-white/50 backdrop-blur-sm">
              <Download className="w-4 h-4 mr-2" /> Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-2xl">
            <DropdownMenuItem className="py-3 px-4 cursor-pointer" onClick={() => handleExportExcel(data, periodLabel)}>
              <FileSpreadsheet className="w-4 h-4 mr-3 text-emerald-600" /> Excel (.xlsx)
            </DropdownMenuItem>
            <DropdownMenuItem className="py-3 px-4 cursor-pointer" onClick={() => handleExportJson(data, periodLabel)}>
              <FileJson className="w-4 h-4 mr-3 text-amber-600" /> JSON (.json)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="space-y-4">
        {data.length === 0 ? (
          <div className="py-20 text-center space-y-3 bg-white/50 rounded-3xl border border-dashed border-primary/20">
            <div className="p-4 bg-primary/5 rounded-full w-fit mx-auto">
              <TrendingUp className="w-8 h-8 text-primary/30" />
            </div>
            <p className="text-muted-foreground font-bold">No active data for this period.</p>
          </div>
        ) : data.map(m => (
          <Card 
            key={m.id} 
            className={`border-none shadow-sm rounded-3xl overflow-hidden transition-all duration-500 ${expandedMember === m.id ? 'ring-2 ring-primary ring-offset-4' : 'hover:shadow-md'}`}
          >
            <CardContent className="p-0">
              <div 
                className="flex items-center justify-between p-6 cursor-pointer group" 
                onClick={() => setExpandedMember(expandedMember === m.id ? null : m.id)}
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary font-black text-xl">
                    {m.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-headline font-black text-lg text-foreground group-hover:text-primary transition-colors">{m.name}</h4>
                    <p className={`text-[10px] font-black uppercase tracking-widest ${m.pendingBalance > 0 ? 'text-destructive' : 'text-accent'}`}>
                      {m.pendingBalance > 0 ? 'Pending' : 'Advance'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-6">
                  <div className="text-right">
                    <p className={`text-xl font-black ${m.pendingBalance > 0 ? 'text-destructive' : 'text-accent'}`}>
                      ₹{Math.abs(m.pendingBalance).toFixed(0)}
                    </p>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Balance</p>
                  </div>
                  <div className={`p-2 rounded-xl transition-all duration-300 ${expandedMember === m.id ? 'bg-primary text-white rotate-180' : 'bg-primary/5 text-primary'}`}>
                    <ChevronDown className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {expandedMember === m.id && (
                <div className="px-6 pb-6 animate-in slide-in-from-top-4 duration-500">
                  <div className="h-px bg-primary/5 w-full mb-6" />
                  
                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <Button 
                      className="bg-primary hover:bg-primary/90 hover:scale-[1.02] active:scale-[0.98] transition-all text-white rounded-2xl h-14 font-black shadow-lg shadow-primary/20"
                      onClick={() => handleDownloadPdf(m, periodLabel)}
                    >
                      <FileDown className="w-5 h-5 mr-2" /> PDF Statement
                    </Button>
                    <Button 
                      variant="outline" 
                      className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:scale-[1.02] active:scale-[0.98] transition-all rounded-2xl h-14 font-black" 
                      onClick={() => handleWhatsAppShare(m, periodLabel)}
                    >
                      <WhatsAppIcon className="w-5 h-5 mr-2" /> Share
                    </Button>
                  </div>

                  <div className="space-y-4 mb-6">
                    <h5 className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center">
                      <ShoppingBag className="w-3 h-3 mr-2" /> Product Consumption
                    </h5>
                    <div className="grid grid-cols-1 gap-4">
                      {Object.entries(m.productSummary).map(([productType, summary]: [string, any]) => {
                        const productTxs = m.transactions.filter((t: Transaction) => t.productType === productType);
                        return (
                          <div key={productType} className="space-y-2">
                            <div className="flex items-center justify-between p-3 bg-primary/5 rounded-2xl border border-primary/5">
                              <div>
                                <p className="text-xs font-black text-foreground">{productType}</p>
                                <p className="text-[10px] text-muted-foreground font-bold">
                                  {summary.qty.toFixed(2)} {productType === 'Milk' ? 'L' : 'Kg'} 
                                  {summary.holidays > 0 && ` (${summary.holidays} Holidays)`}
                                </p>
                              </div>
                              <p className="font-black text-primary">₹{summary.amount.toFixed(2)}</p>
                            </div>
                            
                            {/* Render individual transactions, highlighting duplicates */}
                            <div className="ml-4 space-y-1">
                              {productTxs.map((t: Transaction) => (
                                <div key={t.id} className={cn(
                                  "flex items-center justify-between text-[10px] px-3 py-1.5 rounded-lg",
                                  t.isDuplicate ? "bg-amber-50 border border-amber-100 italic" : "bg-muted/30"
                                )}>
                                  <div className="flex items-center space-x-2">
                                    {t.isDuplicate && <Copy className="w-3 h-3 text-amber-600" />}
                                    <span className="font-bold">{format(new Date(t.date), 'dd MMM')}</span>
                                    {t.isDuplicate && (
                                      <Badge variant="outline" className="h-4 px-1 text-[8px] border-amber-200 text-amber-700 bg-amber-100/50 uppercase">Duplicate Entry</Badge>
                                    )}
                                  </div>
                                  <span className={cn(t.isDuplicate && "text-amber-700 font-bold")}>₹{t.totalAmount.toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 mb-4">
                    <div className="bg-primary/5 rounded-3xl p-5 border border-primary/10">
                      <h5 className="text-[10px] font-black uppercase tracking-widest text-primary mb-4 flex items-center">
                        <Wallet className="w-3 h-3 mr-2" /> Financial Status
                      </h5>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-muted-foreground">Total Consumption</span>
                          <span className="font-black">₹{m.totalConsumption.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-muted-foreground">Deposited Amount</span>
                          <span className="font-black text-accent">₹{m.totalDeposited.toFixed(2)}</span>
                        </div>
                        <div className="h-px bg-primary/10 w-full" />
                        <div className="flex justify-between items-center pt-1">
                          <span className="text-sm font-black text-foreground">Current Balance</span>
                          <span className={`text-lg font-black ${m.pendingBalance > 0 ? 'text-destructive' : 'text-accent'}`}>
                            ₹{Math.abs(m.pendingBalance).toFixed(2)}
                            <span className="text-[10px] ml-1 uppercase">{m.pendingBalance > 0 ? 'Due' : 'Credit'}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  if (!isMounted) return null;

  return (
    <div className="flex flex-col min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-primary/5 px-4 py-4">
        <div className="flex items-center space-x-3">
          {onBack && (
            <Button variant="ghost" size="icon" className="text-primary h-10 w-10 rounded-full hover:bg-primary/5" onClick={onBack}>
              <ArrowLeft className="w-6 h-6" />
            </Button>
          )}
          <h2 className="text-2xl font-headline font-black text-primary">Financial Reports</h2>
        </div>
      </div>

      <div className="px-4 pt-6">
        <Tabs defaultValue="weekly" className="w-full">
          <TabsList className="grid grid-cols-3 w-full h-14 p-1.5 bg-primary/5 rounded-2xl mb-8">
            <TabsTrigger value="weekly" className="rounded-xl font-black data-[state=active]:bg-white data-[state=active]:text-primary">Weekly</TabsTrigger>
            <TabsTrigger value="monthly" className="rounded-xl font-black data-[state=active]:bg-white data-[state=active]:text-primary">Monthly</TabsTrigger>
            <TabsTrigger value="custom" className="rounded-xl font-black data-[state=active]:bg-white data-[state=active]:text-primary">Custom</TabsTrigger>
          </TabsList>
          
          <TabsContent value="weekly" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="flex space-x-3 overflow-x-auto pb-4 no-scrollbar px-1">
              {weekRanges.map((range) => {
                const isSelected = selectedWeekStart && isSameDay(range.start, selectedWeekStart);
                return (
                  <button 
                    key={range.start.toISOString()} 
                    onClick={() => setSelectedWeekStart(range.start)} 
                    className={`flex flex-col items-center justify-center min-w-[140px] p-4 rounded-3xl transition-all duration-300 border-2 ${
                      isSelected ? 'bg-primary border-primary text-white shadow-xl scale-105' : 'bg-white border-primary/5 text-muted-foreground'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-black tracking-widest mb-1">{format(range.start, 'MMM yyyy')}</span>
                    <span className="text-sm font-black whitespace-nowrap">{format(range.start, 'd')} - {format(range.end, 'd')}</span>
                  </button>
                );
              })}
            </div>
            {selectedWeekStart && renderContent(currentData.weekly, `Weekly Balance`, `${format(selectedWeekStart, 'dd MMM')} - ${format(endOfWeek(selectedWeekStart, { weekStartsOn: 1 }), 'dd MMM yyyy')}`)}
          </TabsContent>

          <TabsContent value="monthly" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="flex space-x-3 overflow-x-auto pb-4 no-scrollbar px-1">
              {monthRanges.map((month) => {
                const isSelected = selectedMonthStart && isSameMonth(month, selectedMonthStart);
                return (
                  <button 
                    key={month.toISOString()} 
                    onClick={() => setSelectedMonthStart(month)} 
                    className={`flex flex-col items-center justify-center min-w-[120px] p-4 rounded-3xl transition-all duration-300 border-2 ${
                      isSelected ? 'bg-primary border-primary text-white shadow-xl scale-105' : 'bg-white border-primary/5 text-muted-foreground'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-black tracking-widest mb-1">{format(month, 'yyyy')}</span>
                    <span className="text-sm font-black">{format(month, 'MMMM')}</span>
                  </button>
                );
              })}
            </div>
            {selectedMonthStart && renderContent(currentData.monthly, `Monthly Balance`, format(selectedMonthStart, 'MMMM yyyy'))}
          </TabsContent>
          
          <TabsContent value="custom" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="px-1">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full h-16 rounded-3xl border-primary/10 bg-white/50 backdrop-blur-sm text-left font-black justify-between px-6">
                    <div className="flex items-center">
                      <Calendar className="mr-3 h-5 w-5 text-primary" />
                      <span>{customRange ? `${format(customRange.from, "LLL dd")} - ${format(customRange.to, "LLL dd, y")}` : 'Select Range'}</span>
                    </div>
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 rounded-3xl overflow-hidden border-none shadow-2xl" align="start">
                  <CalendarPicker mode="range" selected={customRange ? { from: customRange.from, to: customRange.to } : undefined} onSelect={(r: any) => r?.from && setCustomRange({ from: r.from, to: r.to || r.from })} />
                </PopoverContent>
              </Popover>
            </div>
            {customRange && renderContent(currentData.custom, "Custom Review", `${format(customRange.from, 'dd MMM yyyy')} to ${format(customRange.to, 'dd MMM yyyy')}`)}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}