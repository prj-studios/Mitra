
"use client"

import React, { useState, useEffect } from 'react';
import { format, addDays, startOfWeek, isSameDay, subDays, differenceInDays, startOfDay, setMonth } from 'date-fns';
import { ChevronLeft, ChevronRight, Edit2, Check, ArrowLeft, Lock, Palmtree, X, Calendar as CalendarIcon, Trash2, Droplet, Weight } from 'lucide-react';
import { storage, Transaction, ProductType, Prices, Inventory } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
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
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [members, setMembers] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [prices, setPrices] = useState<Prices>({ Milk: 60, Paneer: 400, Ghee: 600, Dahi: 80 });
  const [inventory, setInventory] = useState<Inventory>({ Milk: 0, Paneer: 0, Ghee: 0, Dahi: 0 });
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Transaction>>({});
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (activeProfileId && isMounted) {
      setMembers(storage.getMembers(activeProfileId).sort((a, b) => a.displayOrder - b.displayOrder));
      setTransactions(storage.getTransactions(activeProfileId));
      setPrices(storage.getPrices(activeProfileId));
      setInventory(storage.getInventory(activeProfileId, format(selectedDate, 'yyyy-MM-dd')));
    }
  }, [activeProfileId, isMounted, selectedDate]);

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
      totalAmount: 0,
      isHoliday: false,
      holidayReason: ''
    });
  };

  const saveEdit = () => {
    if (!editingMemberId) return;
    
    const isHoliday = !!editForm.isHoliday;
    const qtyMain = isHoliday ? 0 : Math.floor(Number(editForm.quantityMain) || 0);
    const qtySub = isHoliday ? 0 : (Number(editForm.quantitySub) || 0);
    const rate = Number(editForm.rate) || 0;
    
    const totalQty = qtyMain + (qtySub / 1000);
    const totalAmount = totalQty * rate;
    
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const dayInventory = storage.getInventory(activeProfileId, dateStr);
    
    const oldTx = getTx(editingMemberId);
    const oldQty = oldTx ? (oldTx.quantityMain + (oldTx.quantitySub || 0) / 1000) : 0;
    const diff = totalQty - oldQty;

    if (dayInventory[productType] < diff && !isHoliday) {
      toast({ 
        variant: "destructive", 
        title: "Stock Alert", 
        description: `Insufficient ${productType} stock for this day. Only ${dayInventory[productType].toFixed(2)} left.` 
      });
      return;
    }

    const updatedTx = { 
      ...editForm, 
      quantityMain: Math.max(0, qtyMain),
      quantitySub: Math.max(0, qtySub),
      rate: Math.max(0, rate), 
      totalAmount,
      isHoliday,
      holidayReason: editForm.holidayReason || ''
    } as Transaction;
    
    const newInventory = { ...dayInventory, [productType]: Math.max(0, dayInventory[productType] - diff) };
    storage.saveInventory(activeProfileId, newInventory, dateStr);
    setInventory(newInventory);

    const newTxs = [...transactions.filter(t => t.id !== updatedTx.id), updatedTx];
    storage.saveTransactions(activeProfileId, newTxs);
    setTransactions(newTxs);
    setEditingMemberId(null);
    toast({ title: "Entry Saved", description: `Quantities updated and ${dateStr} stock deducted.` });
  };

  const unitMain = productType === 'Milk' ? 'Liter' : 'Kilogram';
  const unitSub = productType === 'Milk' ? 'Milliliter' : 'Gram';
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const handleNumericInputChange = (field: string, val: string) => {
    const cleanVal = val.replace(/[^0-9]/g, '');
    const truncatedVal = cleanVal.slice(0, 3);
    let numericVal = parseInt(truncatedVal) || 0;
    setEditForm(prev => ({ ...prev, [field]: Math.max(0, numericVal) }));
  };

  const handleRateInputChange = (val: string) => {
    const cleanVal = val.replace(/[^0-9.]/g, '');
    const truncatedVal = cleanVal.slice(0, 5);
    let numericVal = parseFloat(truncatedVal) || 0;
    setEditForm(prev => ({ ...prev, rate: Math.max(0, numericVal) }));
  };

  if (!isMounted) return null;

  return (
    <div className="flex flex-col min-h-screen bg-background pb-20">
      <div className="bg-primary text-white p-4 rounded-b-[2rem] shadow-lg sticky top-0 z-20">
        <div className="flex items-center justify-between mb-4 px-2">
          <div className="flex items-center space-x-2">
            {onBack && (
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 h-10 w-10 rounded-full" onClick={onBack} type="button">
                <ArrowLeft className="w-6 h-6" />
              </Button>
            )}
            <Select 
              value={selectedDate.getMonth().toString()} 
              onValueChange={(v) => setSelectedDate(setMonth(selectedDate, parseInt(v)))}
            >
              <SelectTrigger className="bg-white/10 border-none text-white h-10 focus:ring-0 rounded-xl px-4 min-w-[140px]">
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
            <Button variant="ghost" size="icon" className="h-10 w-10 text-white rounded-full hover:bg-white/10" onClick={() => setSelectedDate(subDays(selectedDate, 1))} type="button">
              <ChevronLeft className="w-6 h-6" />
            </Button>
            <Button variant="ghost" size="icon" className="h-10 w-10 text-white rounded-full hover:bg-white/10" onClick={() => setSelectedDate(addDays(selectedDate, 1))} type="button">
              <ChevronRight className="w-6 h-6" />
            </Button>
          </div>
        </div>
        
        <div className="flex justify-between overflow-x-auto pb-2 px-2 space-x-2 no-scrollbar">
          {days.map((day) => {
            const isSelected = isSameDay(day, selectedDate);
            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => setSelectedDate(day)}
                className={`flex flex-col items-center flex-1 min-w-[48px] py-3 px-2 rounded-2xl transition-all duration-300 ${
                  isSelected ? 'bg-white text-primary shadow-xl scale-110' : 'text-white/60 hover:bg-white/10'
                }`}
              >
                <span className="text-[10px] font-black uppercase tracking-wider">{format(day, 'EEE')}</span>
                <span className="mt-1 text-lg font-black">{format(day, 'd')}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 py-6">
        <div className="flex items-center justify-between mb-6 px-1">
          <h3 className="text-xl font-headline font-black text-foreground">{productType} Records</h3>
          {!isEditable(selectedDate) ? (
            <Badge variant="destructive" className="rounded-full px-4 py-1.5 shadow-sm border-none">
              <Lock className="w-3.5 h-3.5 mr-2" /> Locked
            </Badge>
          ) : (
            <Badge variant="outline" className="border-accent text-accent font-black rounded-full px-4 py-1 uppercase tracking-widest text-[10px]">
              Stock: {inventory[productType].toFixed(2)} Left
            </Badge>
          )}
        </div>

        <div className="space-y-4">
          {members.map((member) => {
            const tx = getTx(member.id);
            const isEditing = editingMemberId === member.id;
            return (
              <Card key={member.id} className={`border-none shadow-sm overflow-hidden transition-all duration-300 ${isEditing ? 'ring-2 ring-primary ring-offset-2' : ''}`}>
                <CardContent className="p-0">
                  <div className="flex items-center justify-between p-5 cursor-pointer" onClick={() => !isEditing && isEditable(selectedDate) && handleEdit(member.id)}>
                    <div className="flex-1">
                      <h4 className="font-headline font-bold text-lg">{member.name}</h4>
                      {!isEditing && (
                        <>
                          {tx?.isHoliday ? (
                            <div className="flex items-center mt-1 space-x-2 text-amber-600 font-bold text-xs">
                              <Palmtree className="w-3.5 h-3.5" />
                              <span>Holiday: {tx.holidayReason || 'No Reason'}</span>
                            </div>
                          ) : (
                            <div className="flex items-center mt-1 space-x-3 text-muted-foreground font-medium text-xs">
                              <span className="flex items-center">
                                {productType === 'Milk' ? <Droplet className="w-3 h-3 mr-1 text-primary/40" /> : <Weight className="w-3 h-3 mr-1 text-primary/40" />}
                                {tx ? (
                                  <>
                                    {tx.quantityMain > 0 && `${tx.quantityMain} ${unitMain === 'Liter' ? 'L' : 'Kg'}`}
                                    {tx.quantityMain > 0 && tx.quantitySub > 0 && ' '}
                                    {tx.quantitySub > 0 && `${tx.quantitySub} ${unitSub === 'Milliliter' ? 'mL' : 'g'}`}
                                    {tx.quantityMain === 0 && tx.quantitySub === 0 && `0 ${unitMain === 'Liter' ? 'L' : 'Kg'}`}
                                  </>
                                ) : `0 ${unitMain === 'Liter' ? 'L' : 'Kg'}`}
                              </span>
                              <div className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                              <span>₹{tx?.rate || prices[productType]} / {unitMain === 'Liter' ? 'L' : 'Kg'}</span>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                    {!isEditing && (
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <p className={`text-lg font-black ${tx?.isHoliday ? 'text-muted-foreground line-through' : 'text-accent'}`}>
                            ₹{tx?.totalAmount.toFixed(2) || '0.00'}
                          </p>
                        </div>
                        {isEditable(selectedDate) && (
                          <div className="p-2 rounded-xl bg-primary/5 text-primary">
                            <Edit2 className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isEditing && (
                    <div className="p-5 bg-primary/5 space-y-5 animate-in slide-in-from-top-4 duration-300">
                      <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-primary/10 shadow-sm">
                        <div className="flex items-center space-x-3">
                          <Palmtree className="w-5 h-5 text-amber-500" />
                          <Label htmlFor="holiday-toggle" className="font-bold text-sm">Holiday (Skip Day)</Label>
                        </div>
                        <Switch 
                          id="holiday-toggle"
                          checked={editForm.isHoliday} 
                          onCheckedChange={(checked) => setEditForm({...editForm, isHoliday: checked})}
                        />
                      </div>

                      {!editForm.isHoliday ? (
                        <>
                          <div className="grid grid-cols-2 gap-3 animate-in fade-in duration-300">
                            <div className="space-y-2">
                              <label className="text-[10px] font-black text-primary uppercase tracking-widest px-1">{unitMain}</label>
                              <Input 
                                type="text"
                                inputMode="numeric"
                                value={editForm.quantityMain === 0 ? '' : editForm.quantityMain}
                                placeholder="0"
                                onChange={e => handleNumericInputChange('quantityMain', e.target.value)} 
                                className="h-12 text-lg font-bold rounded-xl border-primary/10 bg-white focus:border-primary shadow-sm" 
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-[10px] font-black text-primary uppercase tracking-widest px-1">{unitSub}</label>
                              <Input 
                                type="text"
                                inputMode="numeric"
                                value={editForm.quantitySub === 0 ? '' : editForm.quantitySub}
                                placeholder="0"
                                onChange={e => handleNumericInputChange('quantitySub', e.target.value)} 
                                className="h-12 text-lg font-bold rounded-xl border-primary/10 bg-white focus:border-primary shadow-sm" 
                              />
                            </div>
                          </div>
                          <div className="space-y-2 animate-in fade-in duration-300">
                            <label className="text-[10px] font-black text-primary uppercase tracking-widest px-1">Rate (₹ per {unitMain})</label>
                            <Input 
                              type="text"
                              inputMode="decimal"
                              value={editForm.rate === 0 ? '' : editForm.rate}
                              placeholder="0"
                              onChange={e => handleRateInputChange(e.target.value)} 
                              className="h-12 text-lg font-bold rounded-xl border-primary/10 bg-white focus:border-primary shadow-sm" 
                            />
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2 animate-in fade-in duration-300">
                          <label className="text-[10px] font-black text-primary uppercase tracking-widest px-1">Holiday Reason</label>
                          <Input 
                            placeholder="e.g., Member out of town" 
                            value={editForm.holidayReason || ''}
                            onChange={e => setEditForm({...editForm, holidayReason: e.target.value})}
                            className="h-12 rounded-xl border-primary/10 bg-white focus:border-primary shadow-sm"
                          />
                        </div>
                      )}

                      <div className="flex space-x-2">
                        <Button type="button" className="flex-1 h-12 bg-accent hover:bg-accent/90 text-white font-bold rounded-xl shadow-lg shadow-accent/20" onClick={saveEdit}>
                          <Check className="w-5 h-5 mr-2" /> Save & Deduct Stock
                        </Button>
                        <Button type="button" variant="outline" className="h-12 rounded-xl border-primary/10 text-muted-foreground font-bold px-6" onClick={() => setEditingMemberId(null)}>
                          Cancel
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
