
"use client"

import React, { useState, useEffect } from 'react';
import { format, subDays, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { FileText, Calendar, Filter, Share2, Sparkles, ArrowLeft } from 'lucide-react';
import { storage, Member, Transaction } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { memberAccountSummary } from '@/ai/flows/member-account-summary';
import { toast } from '@/hooks/use-toast';

interface StatementsViewProps {
  onBack?: () => void;
}

export function StatementsView({ onBack }: StatementsViewProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [aiSummaries, setAiSummaries] = useState<Record<string, string>>({});
  const [loadingAi, setLoadingAi] = useState<string | null>(null);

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
      
      const totalLiters = memberTxs.reduce((sum, t) => sum + (t.quantityLiters || 0) + (t.quantityML || 0) / 1000, 0);
      const totalAmount = memberTxs.reduce((sum, t) => sum + t.totalAmount, 0);

      return {
        ...member,
        totalLiters,
        totalAmount,
        txCount: memberTxs.length,
        transactions: memberTxs
      };
    });
  };

  const weeklyData = getAggregatedData(subDays(new Date(), 7), new Date());
  const monthlyData = getAggregatedData(startOfMonth(new Date()), endOfMonth(new Date()));

  const generateAiSummary = async (memberData: any) => {
    setLoadingAi(memberData.id);
    try {
      const result = await memberAccountSummary({
        memberId: memberData.name,
        transactions: memberData.transactions.map((t: any) => ({
          type: 'consumption',
          date: t.date,
          amount: t.totalAmount,
          milkQuantityLiters: (t.quantityLiters || 0) + (t.quantityML || 0) / 1000,
          ratePerLiter: t.rate
        }))
      });
      setAiSummaries(prev => ({ ...prev, [memberData.id]: result.summaryText }));
    } catch (e) {
      toast({ variant: "destructive", title: "AI Error", description: "Offline AI processing failed." });
    } finally {
      setLoadingAi(null);
    }
  };

  const renderTable = (data: any[], title: string) => (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <h3 className="font-headline font-bold text-primary">{title}</h3>
        <Button variant="outline" size="sm" className="h-8">
          <Share2 className="w-3 h-3 mr-2" /> Export
        </Button>
      </div>
      <div className="bg-white rounded-2xl shadow-sm border border-primary/5 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-primary/5">
              <TableHead className="font-bold">Member</TableHead>
              <TableHead className="font-bold">Qty (L)</TableHead>
              <TableHead className="font-bold text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map(m => (
              <React.Fragment key={m.id}>
                <TableRow className="group cursor-pointer hover:bg-primary/5">
                  <TableCell className="font-medium py-4">
                    <div className="flex flex-col">
                      <span>{m.name}</span>
                      <span className="text-[10px] text-muted-foreground">{m.txCount} entries</span>
                    </div>
                  </TableCell>
                  <TableCell>{m.totalLiters.toFixed(2)}</TableCell>
                  <TableCell className="text-right font-bold text-accent">₹{m.totalAmount.toFixed(2)}</TableCell>
                </TableRow>
                <TableRow>
                   <TableCell colSpan={3} className="bg-muted/30 p-2">
                      {aiSummaries[m.id] ? (
                        <div className="text-xs bg-white p-3 rounded-lg border border-accent/20 flex items-start animate-in slide-in-from-top-1">
                          <Sparkles className="w-3 h-3 mr-2 text-accent shrink-0 mt-0.5" />
                          <span>{aiSummaries[m.id]}</span>
                        </div>
                      ) : (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-7 text-[10px] text-primary"
                          onClick={() => generateAiSummary(m)}
                          disabled={loadingAi === m.id}
                        >
                          <Sparkles className="w-3 h-3 mr-2" /> {loadingAi === m.id ? 'Analyzing...' : 'Analyze with AI'}
                        </Button>
                      )}
                   </TableCell>
                </TableRow>
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );

  return (
    <div className="px-4 py-6">
      <div className="flex items-center space-x-2 mb-6">
        {onBack && (
          <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/5" onClick={onBack}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
        )}
        <h2 className="text-2xl font-headline font-bold text-foreground flex items-center">
          <FileText className="w-6 h-6 mr-3 text-primary" /> Reports & Statements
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

        <TabsContent value="custom">
          <Card className="border-dashed border-2 border-primary/20 bg-primary/5">
             <CardContent className="p-10 flex flex-col items-center text-center">
                <Calendar className="w-12 h-12 text-primary opacity-40 mb-4" />
                <h4 className="font-headline font-bold mb-2">Generate Custom Statement</h4>
                <p className="text-sm text-muted-foreground mb-6">Select a date range to generate a specific ledger report for your members.</p>
                <Button className="bg-primary shadow-lg shadow-primary/20">
                  <Filter className="w-4 h-4 mr-2" /> Select Range
                </Button>
             </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
