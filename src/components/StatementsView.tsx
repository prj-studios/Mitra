"use client"

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { format, subDays, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay, startOfWeek, endOfWeek, subWeeks, subMonths, isSameDay, isSameMonth } from 'date-fns';
import { Calendar, Share2, Sparkles, ArrowLeft, ChevronDown, ChevronUp, FileDown, Download, MessageSquare, UserPlus, FileSpreadsheet, Image as ImageIcon, FileJson } from 'lucide-react';
import { storage, Member, Transaction, ProductType } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { memberAccountSummary } from '@/ai/flows/member-account-summary';
import { toast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { toJpeg } from 'html-to-image';

interface StatementsViewProps {
  onBack?: () => void;
  onNavigate?: (view: string, product?: ProductType, memberId?: string) => void;
  activeProfileId: string;
}

export function StatementsView({ onBack, onNavigate, activeProfileId }: StatementsViewProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [aiSummaries, setAiSummaries] = useState<Record<string, string>>({});
  const [loadingAi, setLoadingAi] = useState<string | null>(null);
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);
  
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
      }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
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

  const currentData = useMemo(() => {
    return {
      weekly: getAggregatedData(selectedWeekStart, endOfWeek(selectedWeekStart, { weekStartsOn: 1 })),
      monthly: getAggregatedData(selectedMonthStart, endOfMonth(selectedMonthStart)),
      custom: getAggregatedData(customRange.from, customRange.to)
    };
  }, [members, transactions, selectedWeekStart, selectedMonthStart, customRange]);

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

  const createStatementPdf = (memberData: any, periodLabel: string) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    doc.setFontSize(22);
    doc.setTextColor(23, 109, 186); // Primary Blue
    doc.text('Milk Mitra Statement', pageWidth / 2, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(`Statement Period: ${periodLabel}`, pageWidth / 2, 28, { align: 'center' });

    doc.setDrawColor(23, 109, 186);
    doc.line(20, 32, pageWidth - 20, 32);

    // Member Info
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

    const groupedTxs: Record<string, Transaction[]> = memberData.transactions.reduce((acc: any, t: Transaction) => {
      if (!acc[t.productType]) acc[t.productType] = [];
      acc[t.productType].push(t);
      return acc;
    }, {});

    Object.entries(groupedTxs).forEach(([type, txs]: [string, any[]]) => {
      if (currentY > 240) {
        doc.addPage();
        currentY = 20;
      }

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(23, 109, 186);
      doc.text(`${type} Summary`, 20, currentY);
      currentY += 5;

      const unit = type === 'Milk' || type === 'Dahi' ? 'L' : 'Kg';
      const subUnit = type === 'Milk' || type === 'Dahi' ? 'ml' : 'g';

      const tableData = txs.map(t => [
        format(new Date(t.date), 'dd MMM yyyy'),
        `${t.quantityMain} ${unit} ${t.quantitySub} ${subUnit}`,
        `Rs. ${t.rate.toFixed(2)}`,
        `Rs. ${t.totalAmount.toFixed(2)}`
      ]);

      autoTable(doc, {
        startY: currentY,
        head: [['Date', 'Quantity', 'Rate', 'Amount']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [23, 109, 186], textColor: [255, 255, 255], fontStyle: 'bold' },
        margin: { left: 20, right: 20 },
        styles: { fontSize: 10 },
      });

      const lastY = (doc as any).lastAutoTable.finalY;
      const productTotal = memberData.productSummary[type].amount;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0);
      doc.text(`Subtotal for ${type}: Rs. ${productTotal.toFixed(2)}`, pageWidth - 20, lastY + 10, { align: 'right' });
      
      currentY = lastY + 20;
    });

    if (currentY > 260) doc.addPage(), currentY = 20;
    
    doc.setDrawColor(200);
    doc.line(20, currentY - 5, pageWidth - 20, currentY - 5);
    doc.setFontSize(16);
    doc.setTextColor(76, 176, 114); // Accent Green
    doc.text(`Grand Total Amount: Rs. ${memberData.totalAmount.toFixed(2)}`, pageWidth - 20, currentY + 10, { align: 'right' });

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

  const handleWhatsAppShare = async (memberData: any, periodLabel: string) => {
    if (!memberData.mobile) {
      toast({ variant: "destructive", title: "Mobile Missing", description: "Please add a mobile number." });
      return;
    }

    const doc = createStatementPdf(memberData, periodLabel);
    const pdfBlob = doc.output('blob');
    const fileName = `${memberData.name}_Statement_${format(new Date(), 'yyyyMMdd')}.pdf`;
    const file = new File([pdfBlob], fileName, { type: 'application/pdf' });

    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: 'Milk Mitra Statement',
          text: `Hi ${memberData.name}, please find your statement for ${periodLabel}.`
        });
        toast({ title: "Shared", description: "Statement sent successfully." });
        return;
      } catch (err) {
        console.log('Direct share cancelled or failed.');
      }
    }

    const breakdown = Object.entries(memberData.productSummary)
      .map(([type, stats]: any) => `*${type}:* ${stats.qty.toFixed(2)} units = ₹${stats.amount.toFixed(2)}`)
      .join('\n');

    const message = encodeURIComponent(
      `*Milk Mitra Statement*\n\nHi ${memberData.name},\nYour statement for *${periodLabel}* is ready.\n\n*Summary:*\n${breakdown}\n\n*Grand Total: ₹${memberData.totalAmount.toFixed(2)}*`
    );

    doc.save(fileName);
    window.open(`https://wa.me/91${memberData.mobile}?text=${message}`, '_blank');
    toast({ title: "PDF Ready", description: "Opening WhatsApp... please attach the downloaded PDF." });
  };

  const handleExportExcel = (data: any[], title: string) => {
    const rows: any[] = [];
    
    rows.push({ 'Report Title': title, 'Export Date': format(new Date(), 'dd-MM-yyyy HH:mm') });
    rows.push({});
    
    rows.push({
      'Member Name': 'Member Name',
      'Mobile': 'Mobile',
      'Date': 'Date',
      'Product': 'Product Type',
      'Qty (Main)': 'Qty (Main)',
      'Qty (Sub)': 'Qty (Sub)',
      'Rate': 'Rate (Rs)',
      'Amount': 'Amount (Rs)'
    });

    data.forEach(m => {
      m.transactions.forEach((t: Transaction) => {
        rows.push({
          'Member Name': m.name,
          'Mobile': m.mobile || 'N/A',
          'Date': format(new Date(t.date), 'dd-MM-yyyy'),
          'Product': t.productType,
          'Qty (Main)': t.quantityMain,
          'Qty (Sub)': t.quantitySub,
          'Rate': t.rate,
          'Amount': t.totalAmount
        });
      });
      rows.push({
        'Member Name': `${m.name} - TOTAL`,
        'Amount': m.totalAmount
      });
      rows.push({});
    });

    const worksheet = XLSX.utils.json_to_sheet(rows, { skipHeader: true });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Detailed Ledger");
    
    const colWidths = [
      { wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, 
      { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 15 }
    ];
    worksheet['!cols'] = colWidths;

    XLSX.writeFile(workbook, `MilkMitra_Detailed_Ledger_${format(new Date(), 'yyyyMMdd')}.xlsx`);
    toast({ title: "Detailed Excel Exported", description: "Member-wise detailed report downloaded." });
  };

  const handleExportScreenshot = async () => {
    if (!reportRef.current) return;
    try {
      const dataUrl = await toJpeg(reportRef.current, { quality: 0.95, backgroundColor: '#FFFFFF' });
      const link = document.createElement('a');
      link.download = `MilkMitra_Report_${format(new Date(), 'yyyyMMdd')}.jpeg`;
      link.href = dataUrl;
      link.click();
      toast({ title: "Screenshot Saved", description: "Report saved as JPEG image." });
    } catch (err) {
      toast({ variant: "destructive", title: "Export Failed", description: "Could not generate screenshot." });
    }
  };

  const handleExportJson = () => {
    const data = { members, transactions };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MilkMitra_Export_${format(new Date(), 'yyyyMMdd')}.json`;
    link.click();
    toast({ title: "JSON Exported", description: "Full data backup created." });
  };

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

  const renderTable = (data: any[], title: string, periodLabel: string) => (
    <div className="space-y-4" ref={reportRef}>
      <div className="flex items-center justify-between px-1">
        <h3 className="text-lg font-headline font-bold text-primary">{title}</h3>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 rounded-xl border-primary/20 text-primary hover:bg-primary/5 font-bold transition-all active:scale-95">
              <Download className="w-4 h-4 mr-2" /> Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-2xl shadow-xl border-primary/10 p-2">
            <DropdownMenuItem onClick={() => handleExportExcel(data, title)} className="rounded-xl py-3 cursor-pointer">
              <FileSpreadsheet className="w-4 h-4 mr-3 text-emerald-600" /> <span className="font-medium">Detailed Excel</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportScreenshot} className="rounded-xl py-3 cursor-pointer">
              <ImageIcon className="w-4 h-4 mr-3 text-sky-600" /> <span className="font-medium">Save as Image</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportJson} className="rounded-xl py-3 cursor-pointer">
              <FileJson className="w-4 h-4 mr-3 text-amber-600" /> <span className="font-medium">Download JSON</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="bg-white rounded-[2rem] shadow-sm border border-primary/5 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-primary/[0.03] hover:bg-primary/[0.03] border-none">
              <TableHead className="font-black text-primary uppercase text-[10px] tracking-widest py-5 px-6">Member</TableHead>
              <TableHead className="font-black text-primary uppercase text-[10px] tracking-widest text-right py-5 px-6">Amount</TableHead>
              <TableHead className="w-10 py-5"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-16 text-muted-foreground/60 font-medium italic">
                  No records found for this range.
                </TableCell>
              </TableRow>
            ) : data.map(m => (
              <React.Fragment key={m.id}>
                <TableRow 
                  className={`group cursor-pointer hover:bg-primary/[0.01] border-b border-primary/5 transition-colors ${expandedMember === m.id ? 'bg-primary/[0.02]' : ''}`}
                  onClick={() => setExpandedMember(expandedMember === m.id ? null : m.id)}
                >
                  <TableCell className="py-6 px-6">
                    <div className="flex flex-col">
                      <span className="font-bold text-foreground group-hover:text-primary transition-colors">{m.name}</span>
                      <span className="text-[10px] text-muted-foreground font-black uppercase tracking-tighter mt-0.5">{m.txCount} total entries</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right py-6 px-6">
                    <span className="font-black text-accent text-lg">₹{m.totalAmount.toFixed(2)}</span>
                  </TableCell>
                  <TableCell className="px-4">
                    <div className={`transition-transform duration-300 ${expandedMember === m.id ? 'rotate-180 text-primary' : 'text-muted-foreground/30'}`}>
                      <ChevronDown className="w-5 h-5" />
                    </div>
                  </TableCell>
                </TableRow>
                {expandedMember === m.id && (
                  <TableRow className="bg-white hover:bg-white">
                    <TableCell colSpan={3} className="p-0">
                      <div className="p-8 space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
                        <div className="flex flex-col space-y-4">
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-primary/70 px-1">Statement Services</h4>
                          <div className="grid grid-cols-2 gap-3">
                            <Button variant="outline" className="h-14 rounded-2xl bg-white border-primary/10 text-primary font-bold shadow-sm hover:border-primary/30 transition-all" onClick={() => handleDownloadPdf(m, periodLabel)}>
                              <FileDown className="w-5 h-5 mr-3" /> <span className="text-sm">Download PDF</span>
                            </Button>
                            {m.mobile ? (
                              <Button variant="outline" className="h-14 rounded-2xl bg-emerald-50/30 border-emerald-100 text-emerald-700 font-bold shadow-sm hover:bg-emerald-50 transition-all" onClick={() => handleWhatsAppShare(m, periodLabel)}>
                                <MessageSquare className="w-5 h-5 mr-3" /> <span className="text-sm">Send WhatsApp</span>
                              </Button>
                            ) : (
                              <Button 
                                variant="outline" 
                                className="h-14 rounded-2xl bg-amber-50/30 border-amber-100 text-amber-700 font-bold shadow-sm hover:bg-amber-50 transition-all"
                                onClick={() => onNavigate?.('members', undefined, m.id)}
                              >
                                <UserPlus className="w-5 h-5 mr-3" /> <span className="text-sm">Add Mobile No.</span>
                              </Button>
                            )}
                          </div>
                        </div>
                        
                        <div className="p-6 bg-primary/[0.02] rounded-3xl border border-primary/5">
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-primary/70 mb-4">Breakdown by Product</h4>
                          <div className="space-y-3">
                            {Object.entries(m.productSummary).map(([type, stats]: any) => (
                              <div key={type} className="flex justify-between items-center group/item">
                                <span className="font-bold text-muted-foreground group-hover/item:text-foreground transition-colors">{type}</span>
                                <div className="flex items-center space-x-3">
                                  <span className="text-[10px] font-bold text-muted-foreground/60">{stats.qty.toFixed(1)} units</span>
                                  <span className="font-black text-accent text-base">₹{stats.amount.toFixed(2)}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="relative overflow-hidden p-6 bg-gradient-to-br from-primary/5 to-transparent rounded-3xl border border-primary/10">
                          <div className="flex items-center justify-between relative z-10">
                            <div className="flex items-center">
                              <Sparkles className="w-5 h-5 mr-3 text-primary animate-pulse" />
                              <h4 className="text-sm font-bold text-primary">AI Account Summary</h4>
                            </div>
                            {!aiSummaries[m.id] && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-8 text-[10px] font-black uppercase tracking-wider text-primary hover:bg-primary/10" 
                                onClick={() => generateAiSummary(m)} 
                                disabled={loadingAi === m.id}
                              >
                                {loadingAi === m.id ? 'Processing...' : 'Generate Now'}
                              </Button>
                            )}
                          </div>
                          {aiSummaries[m.id] && (
                            <p className="mt-3 text-xs leading-relaxed font-medium text-primary/80 relative z-10">
                              {aiSummaries[m.id]}
                            </p>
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
    <div className="px-4 py-8 pb-32 space-y-8 bg-background">
      <div className="flex items-center space-x-3">
        {onBack && (
          <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/5 h-12 w-12 rounded-2xl shadow-sm border border-primary/5" onClick={onBack}>
            <ArrowLeft className="w-6 h-6" />
          </Button>
        )}
        <div>
          <h2 className="text-3xl font-headline font-black text-primary tracking-tight">Reports</h2>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-1">Financial Analysis</p>
        </div>
      </div>

      <Tabs defaultValue="weekly" className="w-full">
        <TabsList className="grid grid-cols-3 w-full p-1.5 rounded-3xl bg-primary/5 border border-primary/10 h-[72px]">
          <TabsTrigger value="weekly" className="rounded-2xl font-black uppercase text-[10px] tracking-widest data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-xl transition-all h-full">Weekly</TabsTrigger>
          <TabsTrigger value="monthly" className="rounded-2xl font-black uppercase text-[10px] tracking-widest data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-xl transition-all h-full">Monthly</TabsTrigger>
          <TabsTrigger value="custom" className="rounded-2xl font-black uppercase text-[10px] tracking-widest data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-xl transition-all h-full">Custom Range</TabsTrigger>
        </TabsList>
        
        <TabsContent value="weekly" className="mt-10 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-primary/5 p-4 rounded-[3rem] border border-primary/5">
            <div className="flex space-x-3 overflow-x-auto pb-2 px-1 no-scrollbar scroll-smooth">
              {weekRanges.map((range) => {
                const isSelected = isSameDay(range.start, selectedWeekStart);
                return (
                  <button 
                    key={range.start.toISOString()} 
                    onClick={() => setSelectedWeekStart(range.start)} 
                    className={`flex flex-col items-center justify-center min-w-[150px] py-6 rounded-[2rem] transition-all duration-300 ${
                      isSelected ? 'bg-white text-primary shadow-2xl scale-105 ring-2 ring-primary/5' : 'text-primary/40 hover:bg-white/50'
                    }`}
                  >
                    <span className="text-[10px] font-black uppercase tracking-widest mb-1">{format(range.start, 'MMM')}</span>
                    <span className="text-sm font-black tracking-tight">{format(range.start, 'd')} - {format(range.end, 'd')}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {renderTable(currentData.weekly, `Statement for ${format(selectedWeekStart, 'd')} - ${format(endOfWeek(selectedWeekStart, { weekStartsOn: 1 }), 'd MMMM')}`, "Selected Week")}
        </TabsContent>

        <TabsContent value="monthly" className="mt-10 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-primary/5 p-4 rounded-[3rem] border border-primary/5">
            <div className="flex space-x-3 overflow-x-auto pb-2 px-1 no-scrollbar scroll-smooth">
              {monthRanges.map((month) => {
                const isSelected = isSameMonth(month, selectedMonthStart);
                return (
                  <button 
                    key={month.toISOString()} 
                    onClick={() => setSelectedMonthStart(month)} 
                    className={`flex flex-col items-center justify-center min-w-[140px] py-6 rounded-[2rem] transition-all duration-300 ${
                      isSelected ? 'bg-white text-primary shadow-2xl scale-105 ring-2 ring-primary/5' : 'text-primary/40 hover:bg-white/50'
                    }`}
                  >
                    <span className="text-[10px] font-black uppercase tracking-widest mb-1">{format(month, 'yyyy')}</span>
                    <span className="text-sm font-black tracking-tight">{format(month, 'MMMM')}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {renderTable(currentData.monthly, `Analysis for ${format(selectedMonthStart, 'MMMM yyyy')}`, format(selectedMonthStart, 'MMMM yyyy'))}
        </TabsContent>
        
        <TabsContent value="custom" className="mt-10 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white p-2 rounded-[2.5rem] shadow-sm border border-primary/10">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" className="w-full justify-between px-8 text-primary font-black h-[72px] rounded-[2.2rem] hover:bg-primary/5 transition-all group">
                  <div className="flex items-center">
                    <Calendar className="mr-4 h-6 w-6 text-primary/60 group-hover:text-primary transition-colors" />
                    <span className="text-lg tracking-tight">{format(customRange.from, "MMM dd")} - {format(customRange.to, "MMM dd, yyyy")}</span>
                  </div>
                  <ChevronDown className="h-5 w-5 opacity-40 group-hover:opacity-100 transition-opacity" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden" align="center">
                <CalendarPicker mode="range" selected={{ from: customRange.from, to: customRange.to }} onSelect={(r: any) => r?.from && setCustomRange({ from: r.from, to: r.to || r.from })} />
              </PopoverContent>
            </Popover>
          </div>
          {renderTable(currentData.custom, "Custom Period Analysis", "Custom Range")}
        </TabsContent>
      </Tabs>
    </div>
  );
}
