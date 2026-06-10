
"use client"

import React, { useState, useEffect } from 'react';
import { format, addDays, startOfWeek, isSameDay, subDays, differenceInDays, startOfDay, setMonth } from 'date-fns';
import { ChevronLeft, ChevronRight, Edit2, Check, ArrowLeft, Calendar as CalendarIcon, Lock } from 'lucide-react';
import { storage, Member, Transaction, ProductType } from '@/lib/storage';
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
}

export function ConsumptionView({ onBack, productType }: ConsumptionViewProps) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [members, setMembers] = useState<Member[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Transaction>>({});

  const prices = storage.getPrices();

  useEffect(() => {
    setMembers(storage.getMembers().sort((a, b) => a.displayOrder - b.displayOrder));
    setTransactions(storage.getTransactions());
  }, [productType]);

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
      toast({ variant: "destructive", title: "Locked", description: "You can only edit data from the past 3 days." });
      return;
    }
    const tx = getTx(memberId);
    setEditingMemberId(memberId);
    setEditForm(tx || {
      id: Math.random().toString(36).substr(2, 9),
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
    const qty = (editForm.quantityMain || 0) + (editForm.quantitySub || 0) / 1000;
    const totalAmount = qty * (editForm.rate || 0);
    const updatedTx = { ...editForm, totalAmount } as Transaction;
    
    storage.upsertTransaction(updatedTx);
    setTransactions(storage.getTransactions());
    setEditingMemberId(null);
    toast({ title: "Entry Updated", description: `${productType} ledger updated.` });
  };

  const unitMain = productType === 'Milk' ? 'L' : 'Kg';
  const unitSub = productType === 'Milk' ? 'ml' : 'g';
  const labelMain = productType === 'Milk' ? 'Liters' : 'Kilos';
  const labelSub = productType === 'Milk' ? 'Milliliters' : 'Grams';

  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  return (
    <div className="flex flex-col space-y-6">
      <div className="bg-primary text-white p-4 rounded-b-3xl shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            {onBack && (
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" onClick={onBack}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
            )}
            <div className="flex items-center">
              <Select 
                value={selectedDate.getMonth().toString()} 
                onValueChange={(val) => setSelectedDate(setMonth(selectedDate, parseInt(val)))}
              >
                <SelectTrigger className="bg-transparent border-none text-xl font-headline font-bold p-0 h-auto focus:ring-0 text-white">
                  <SelectValue>{format(selectedDate, 'MMM')}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {months.map((m, i) => (
                    <SelectItem key={m} value={i.toString()}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span className="text-xl font-headline font-bold ml-2">{format(selectedDate, 'd')}</span>
            </div>
          </div>
          <div className="flex space-x-1">
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" onClick={() => setSelectedDate(subDays(selectedDate, 1))}>
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" onClick={() => setSelectedDate(addDays(selectedDate, 1))}>
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </div>
        
        <div className="flex justify-between overflow-x-auto pb-2 scrollbar-hide">
          {days.map((day) => {
            const isToday = isSameDay(day, new Date());
            const isSelected = isSameDay(day, selectedDate);
            return (
              <button
                key={day.toISOString()}
                onClick={() => setSelectedDate(day)}
                className={`flex flex-col items-center min-w-[48px] p-2 rounded-2xl transition-all ${
                  isSelected ? 'bg-white text-primary' : isToday ? 'bg-accent/30 text-white' : 'text-white/70'
                }`}
              >
                <span className="text-xs font-medium uppercase">{format(day, 'EEE')}</span>
                <span className={`mt-1 text-sm font-bold flex items-center justify-center h-8 w-8 rounded-full ${
                   isSelected ? 'bg-primary text-white' : ''
                }`}>
                  {format(day, 'd')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 pb-20">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-headline font-semibold text-foreground">Member List</h3>
          {!isEditable(selectedDate) ? (
            <Badge variant="destructive" className="flex items-center">
              <Lock className="w-3 h-3 mr-1" /> Locked
            </Badge>
          ) : (
            <Badge variant="outline" className="border-primary/20 text-primary">{productType} Active</Badge>
          )}
        </div>

        <div className="space-y-3">
          {members.map((member) => {
            const tx = getTx(member.id);
            const isEditing = editingMemberId === member.id;
            const canEditDate = isEditable(selectedDate);

            return (
              <Card key={member.id} className={`overflow-hidden border-primary/5 shadow-sm ${!canEditDate ? 'opacity-80' : ''}`}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div onClick={() => !isEditing && canEditDate && handleEdit(member.id)} className="cursor-pointer flex-1">
                      <h4 className="font-headline font-bold text-base">{member.name}</h4>
                      {!isEditing && (
                        <p className="text-xs text-muted-foreground">
                          {tx ? `${tx.quantityMain}${unitMain} ${tx.quantitySub}${unitSub} @ ₹${tx.rate}` : 'No entry for today'}
                        </p>
                      )}
                    </div>
                    {!isEditing && (
                      <div className="flex items-center space-x-3">
                        <div className="text-right">
                          <p className="text-sm font-bold text-accent">₹{tx?.totalAmount.toFixed(2) || '0.00'}</p>
                        </div>
                        {canEditDate && (
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleEdit(member.id)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  {isEditing && (
                    <div className="mt-4 grid grid-cols-2 gap-3 pt-4 border-t border-dashed">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-muted-foreground">{labelMain}</label>
                        <Input 
                          type="number" 
                          value={editForm.quantityMain} 
                          onChange={e => setEditForm({...editForm, quantityMain: parseFloat(e.target.value)})}
                          className="h-8"
                          autoFocus
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-muted-foreground">{labelSub}</label>
                        <Input 
                          type="number" 
                          value={editForm.quantitySub} 
                          onChange={e => setEditForm({...editForm, quantitySub: parseFloat(e.target.value)})}
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-muted-foreground">Rate (₹)</label>
                        <Input 
                          type="number" 
                          value={editForm.rate} 
                          onChange={e => setEditForm({...editForm, rate: parseFloat(e.target.value)})}
                          className="h-8"
                        />
                      </div>
                      <div className="flex items-end">
                        <Button className="w-full h-8 bg-accent hover:bg-accent/90" onClick={saveEdit}>
                          <Check className="w-4 h-4 mr-2" /> Save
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
