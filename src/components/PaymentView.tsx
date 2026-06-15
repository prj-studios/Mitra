"use client"

import React, { useState, useEffect, useMemo } from 'react';
import { format } from 'date-fns';
import { ArrowLeft, IndianRupee, Calendar as CalendarIcon, Save, User, FileText, CheckCircle2, CreditCard, Banknote, Search, X } from 'lucide-react';
import { storage, Member, Payment, PaymentMode } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface PaymentViewProps {
  onBack: () => void;
  activeProfileId: string;
}

const MAX_PAYMENT_AMOUNT = 100000;

export function PaymentView({ onBack, activeProfileId }: PaymentViewProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>('');
  const [mode, setMode] = useState<PaymentMode>('Cash');
  const [note, setNote] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    setDate(format(new Date(), 'yyyy-MM-dd'));
  }, []);

  useEffect(() => {
    if (activeProfileId && isMounted) {
      setMembers(storage.getMembers(activeProfileId).sort((a, b) => a.displayOrder - b.displayOrder));
    }
  }, [activeProfileId, isMounted]);

  const filteredMembers = useMemo(() => {
    const query = memberSearchQuery.toLowerCase();
    return members.filter(m => 
      m.name.toLowerCase().includes(query) || 
      m.mobile?.includes(query) || 
      m.address?.toLowerCase().includes(query)
    );
  }, [members, memberSearchQuery]);

  const handleAmountChange = (val: string) => {
    const cleanVal = val.replace(/[^0-9.]/g, '');
    const truncatedVal = cleanVal.slice(0, 6);
    const num = parseFloat(truncatedVal);
    
    if (!isNaN(num) && num > MAX_PAYMENT_AMOUNT) {
      setAmount(truncatedVal);
      toast({ 
        variant: "destructive", 
        title: "Limit Warning", 
        description: `Amount exceeds the ₹${MAX_PAYMENT_AMOUNT.toLocaleString()} limit.` 
      });
    } else {
      setAmount(truncatedVal);
    }
  };

  const handleSavePayment = () => {
    if (!selectedMemberId) {
      toast({ variant: "destructive", title: "Missing Member", description: "Please select a member." });
      return;
    }
    
    const numAmount = parseFloat(amount);
    
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      toast({ variant: "destructive", title: "Invalid Amount", description: "Please enter a valid positive amount." });
      return;
    }

    if (numAmount > MAX_PAYMENT_AMOUNT) {
      toast({ 
        variant: "destructive", 
        title: "Amount Too High", 
        description: `Payment amount cannot exceed ₹${MAX_PAYMENT_AMOUNT.toLocaleString()}.` 
      });
      return;
    }

    setIsSaving(true);
    const newPayment: Payment = {
      id: `pay-${Date.now()}-${selectedMemberId}`,
      memberId: selectedMemberId,
      amount: numAmount,
      date: date,
      mode: mode,
      note: note.trim()
    };

    const currentPayments = storage.getPayments(activeProfileId);
    storage.savePayments(activeProfileId, [...currentPayments, newPayment]);

    toast({
      title: "Payment Recorded",
      description: `₹${numAmount.toLocaleString()} received via ${mode} from ${members.find(m => m.id === selectedMemberId)?.name}`,
    });

    setAmount('');
    setNote('');
    setIsSaving(false);
  };

  if (!isMounted) return null;

  return (
    <div className="flex flex-col min-h-screen bg-background pb-24">
      <div className="bg-primary text-white p-6 rounded-b-[2.5rem] shadow-xl sticky top-0 z-30">
        <div className="flex items-center space-x-4 mb-6">
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 h-10 w-10 rounded-full" onClick={onBack}>
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <h2 className="text-2xl font-headline font-black">Record Payment</h2>
        </div>
        <div className="bg-white/10 p-4 rounded-3xl border border-white/20 backdrop-blur-sm">
          <p className="text-[10px] uppercase font-black tracking-widest text-white/60 mb-1">Status</p>
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 text-accent" />
            <span className="font-bold">Ready to record new deposit</span>
          </div>
        </div>
      </div>

      <div className="px-4 py-8 space-y-6">
        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-black uppercase tracking-widest text-primary flex items-center justify-between">
              <div className="flex items-center">
                <User className="w-4 h-4 mr-2" /> Member Selection
              </div>
              {selectedMemberId && (
                <Badge variant="outline" className="text-[10px] font-bold border-primary/20 text-primary bg-primary/5">
                  Member Selected
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input 
                placeholder="Smart Search member..." 
                value={memberSearchQuery}
                onChange={e => setMemberSearchQuery(e.target.value)}
                className="pl-10 h-12 rounded-xl border-primary/10 bg-primary/5 focus:border-primary shadow-none"
              />
              {memberSearchQuery && (
                <button 
                  onClick={() => setMemberSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            
            <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
              <SelectTrigger className="h-14 rounded-2xl border-primary/10 bg-primary/5 focus:ring-primary focus:ring-offset-0 text-lg font-bold">
                <SelectValue placeholder={filteredMembers.length === 0 ? "No members found" : "Choose from list"} />
              </SelectTrigger>
              <SelectContent className="rounded-2xl max-h-[300px]">
                {filteredMembers.length === 0 ? (
                  <div className="p-4 text-center text-xs text-muted-foreground font-medium">No members match your search</div>
                ) : (
                  filteredMembers.map(m => (
                    <SelectItem key={m.id} value={m.id} className="py-3 font-bold">{m.name}</SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-black uppercase tracking-widest text-primary flex items-center">
              <IndianRupee className="w-4 h-4 mr-2" /> Payment Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Amount (₹)</label>
              <div className="relative">
                <Input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={amount}
                  onChange={e => handleAmountChange(e.target.value)}
                  className="h-16 text-3xl font-black rounded-2xl border-primary/10 bg-primary/5 focus:border-primary px-6"
                />
                <IndianRupee className="absolute right-6 top-1/2 -translate-y-1/2 text-primary/30 w-8 h-8" />
              </div>
              <p className="text-[10px] text-muted-foreground px-1">Max limit: ₹1,00,000 (1 Lakh)</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button 
                variant="outline" 
                className="h-12 rounded-xl font-bold border-primary/10 text-primary hover:bg-primary/5"
                onClick={() => handleAmountChange((parseFloat(amount || '0') + 500).toString())}
              >+ ₹500</Button>
              <Button 
                variant="outline" 
                className="h-12 rounded-xl font-bold border-primary/10 text-primary hover:bg-primary/5"
                onClick={() => handleAmountChange((parseFloat(amount || '0') + 1000).toString())}
              >+ ₹1000</Button>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Payment Mode</label>
              <RadioGroup value={mode} onValueChange={(v) => setMode(v as PaymentMode)} className="grid grid-cols-2 gap-4">
                <div>
                  <RadioGroupItem value="Cash" id="cash" className="peer sr-only" />
                  <Label
                    htmlFor="cash"
                    className={cn(
                      "flex flex-col items-center justify-between rounded-2xl border-2 border-primary/5 bg-primary/5 p-4 hover:bg-primary/10 cursor-pointer transition-all",
                      mode === 'Cash' && "border-primary bg-primary/10"
                    )}
                  >
                    <Banknote className="mb-2 h-6 w-6 text-primary" />
                    <span className="font-bold text-sm">Cash</span>
                  </Label>
                </div>
                <div>
                  <RadioGroupItem value="Online" id="online" className="peer sr-only" />
                  <Label
                    htmlFor="online"
                    className={cn(
                      "flex flex-col items-center justify-between rounded-2xl border-2 border-primary/5 bg-primary/5 p-4 hover:bg-primary/10 cursor-pointer transition-all",
                      mode === 'Online' && "border-primary bg-primary/10"
                    )}
                  >
                    <CreditCard className="mb-2 h-6 w-6 text-primary" />
                    <span className="font-bold text-sm">Online</span>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="grid grid-cols-1 gap-4 pt-2">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Payment Date</label>
                <div className="relative">
                  <Input
                    type="date"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="h-12 rounded-xl border-primary/10 bg-primary/5 pl-10 font-bold"
                  />
                  <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-primary w-4 h-4" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Notes (Optional)</label>
                <div className="relative">
                  <Input
                    placeholder="e.g., Monthly Advance, Weekly Payment"
                    value={note}
                    onChange={e => setNote(e.target.value)}
                    className="h-12 rounded-xl border-primary/10 bg-primary/5 pl-10 font-medium"
                  />
                  <FileText className="absolute left-3 top-1/2 -translate-y-1/2 text-primary w-4 h-4" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Button 
          className="w-full h-16 rounded-3xl bg-accent hover:bg-accent/90 text-white font-black text-xl shadow-xl shadow-accent/20 transition-all active:scale-95"
          onClick={handleSavePayment}
          disabled={isSaving}
        >
          {isSaving ? 'Processing...' : (
            <>
              <Save className="w-6 h-6 mr-3" /> Confirm Payment
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
