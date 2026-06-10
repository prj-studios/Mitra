
"use client"

import React, { useState, useEffect } from 'react';
import { format, addDays, startOfWeek, isSameDay, subDays, differenceInDays, startOfDay, setMonth } from 'date-fns';
import { ChevronLeft, ChevronRight, Edit2, Check, ArrowLeft, Lock } from 'lucide-react';
import { storage, Transaction, ProductType, Prices } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from '@/hooks/use-toast';

interface ConsumptionViewProps {
  onBack?: () => void;
  productType: ProductType;
  activeProfileId: string;
}

export function ConsumptionView({ onBack, productType, activeProfileId }: ConsumptionViewProps) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [members, setMembers] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [prices, setPrices] = useState<Prices>({ Milk: 60, Paneer: 400, Ghee: 600, Dahi: 80 });
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Transaction>>({});

  useEffect(() => {
    setMembers(storage.getMembers(activeProfileId).sort((a, b) => a.displayOrder - b.displayOrder));
    setTransactions(storage.getTransactions(activeProfileId));
    setPrices(storage.getPrices(activeProfileId));
  }, [activeProfileId]);

  const weekStart = startOfWeek(selectedDate);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getTx = (memberId: string) => {
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    return transactions.find(t => t.memberId === memberId && t.date === dateStr && t.productType === productType);
  };

  const isEditable = (date: Date) => {
    const diff = differenceInDays(startOfDay(new Date()), startOfDay(date));
    return diff >= 0 && diff <= 3;
  };

  const handleEdit = (memberId: string) => {
    if (!isEditable(selectedDate)) {
      toast({ variant: "destructive", title: "Locked", description: "Entries older than 3 days are locked." });
      return;
    }
    const tx = getTx(memberId);
    setEditingMemberId(memberId);
    setEditForm(tx || {
      id: `${memberId}-${format(selectedDate, 'yyyyMMdd')}-${productType}`,
      memberId,
      date: format(selectedDate, 'yyyy-MM-dd'),
      productType: productType,
      quantityMain: 0,
      quantitySub: 0,
      rate: prices[productType],
      totalAmount: 0
    });
  };

  const saveEdit = () => {
    if (!editingMemberId) return;
    const qty = (Number(editForm.quantityMain) || 0) + (Number(editForm.quantitySub) || 0) / 1000;
    const rate = Number(editForm.rate) || 0;
    const totalAmount = qty * rate;
    const updatedTx = { ...editForm, rate, totalAmount } as Transaction;
    
    const newTxs = [...transactions.filter(t => t.id !== updatedTx.id), updatedTx];
    storage.saveTransactions(activeProfileId, newTxs);
    setTransactions(newTxs);
    setEditingMemberId(null);
    toast({ title: "Saved", description: "Entry updated successfully." });
  };

  const unitMain = productType === 'Milk' || productType === 'Dahi' ? 'Liters' : 'Kg';
  const unitSub = productType === 'Milk' || productType === 'Dahi' ? 'ml' : 'g';
  const rateLabel = productType === 'Milk' || productType === 'Dahi' ? 'Rate / Liter' : 'Rate / Kg';
  
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return (
    <div className="flex flex-col space-y-6">
      <div className="bg-primary text-white p-4 rounded-b-3xl shadow-lg">
        <div className="flex items-center justify-between mb-4 px-2">
          <div className="flex items-center space-x-2">
            {onBack && (
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 h-8 w-8" onClick={onBack}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
            )}
            <Select 
              value={selectedDate.getMonth().toString()} 
              onValueChange={(v) => setSelectedDate(setMonth(selectedDate, parseInt(v)))}
            >
              <SelectTrigger className="bg-white/10 border-none text-white h-9 focus:ring-0">
                <SelectValue>{format(selectedDate, 'MMMM yyyy')}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {months.map((m, i) => (
                  <SelectItem key={m} value={i.toString()}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex space-x-1">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-white" onClick={() => setSelectedDate(subDays(selectedDate, 1))}>
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-white" onClick={() => setSelectedDate(addDays(selectedDate, 1))}>
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </div>
        
        <div className="flex justify-between overflow-x-auto pb-2 px-2 space-x-2 scrollbar-hide">
          {days.map((day) => {
            const isSelected = isSameDay(day, selectedDate);
            return (
              <button
                key={day.toISOString()}
                onClick={() => setSelectedDate(day)}
                className={`flex flex-col items-center flex-1 min-w-[44px] p-2 rounded-2xl transition-all ${
                  isSelected ? 'bg-white text-primary shadow-md' : 'text-white/70 hover:bg-white/5'
                }`}
              >
                <span className="text-[10px] font-bold uppercase">{format(day, 'EEE')}</span>
                <span className="mt-1 text-sm font-bold">{format(day, 'd')}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 pb-20">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-headline font-semibold text-foreground">Daily Ledger</h3>
          {!isEditable(selectedDate) ? (
            <Badge variant="destructive" className="rounded-full">
              <Lock className="w-3 h-3 mr-1" /> Locked
            </Badge>
          ) : (
            <Badge variant="outline" className="border-primary/20 text-primary">Live: {productType}</Badge>
          )}
        </div>

        <div className="space-y-3">
          {members.map((member) => {
            const tx = getTx(member.id);
            const isEditing = editingMemberId === member.id;
            return (
              <Card key={member.id} className="border-primary/5 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 cursor-pointer" onClick={() => !isEditing && isEditable(selectedDate) && handleEdit(member.id)}>
                      <h4 className="font-headline font-bold">{member.name}</h4>
                      {!isEditing && (
                        <p className="text-xs text-muted-foreground">
                          {tx ? `${tx.quantityMain}${unitMain === 'Liters' ? 'L' : 'Kg'} ${tx.quantitySub}${unitSub} @ ₹${tx.rate}` : 'No records today'}
                        </p>
                      )}
                    </div>
                    {!isEditing && (
                      <div className="flex items-center space-x-3">
                        <p className="text-sm font-bold text-accent">₹{tx?.totalAmount.toFixed(2) || '0.00'}</p>
                        {isEditable(selectedDate) && (
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleEdit(member.id)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  {isEditing && (
                    <div className="mt-4 grid grid-cols-3 gap-2 pt-4 border-t border-dashed">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-muted-foreground uppercase">{unitMain}</label>
                        <Input 
                          type="number" 
                          value={editForm.quantityMain} 
                          onChange={e => setEditForm({...editForm, quantityMain: parseFloat(e.target.value) || 0})} 
                          className="h-9 focus:ring-primary" 
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-muted-foreground uppercase">{unitSub}</label>
                        <Input 
                          type="number" 
                          value={editForm.quantitySub} 
                          onChange={e => setEditForm({...editForm, quantitySub: parseFloat(e.target.value) || 0})} 
                          className="h-9 focus:ring-primary" 
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-muted-foreground uppercase">Rate (₹)</label>
                        <Input 
                          type="number" 
                          value={editForm.rate} 
                          onChange={e => setEditForm({...editForm, rate: parseFloat(e.target.value) || 0})} 
                          className="h-9 focus:ring-primary" 
                        />
                      </div>
                      <div className="flex items-end col-span-3 mt-2">
                        <Button className="w-full h-9 bg-accent hover:bg-accent/90 font-bold" onClick={saveEdit}>
                          <Check className="w-4 h-4 mr-2" /> Update Entry
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
