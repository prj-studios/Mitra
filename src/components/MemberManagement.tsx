"use client"

import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Check, ArrowLeft, ChevronUp, ChevronDown, Phone, MapPin, User, X, Search, Filter } from 'lucide-react';
import { storage, Member } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface MemberManagementProps {
  onBack?: () => void;
  activeProfileId: string;
  initialEditingMemberId?: string;
}

export function MemberManagement({ onBack, activeProfileId, initialEditingMemberId }: MemberManagementProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMobile, setNewMobile] = useState('');
  const [newAddress, setNewAddress] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Member>>({});

  useEffect(() => {
    const loadedMembers = storage.getMembers(activeProfileId).sort((a, b) => a.displayOrder - b.displayOrder);
    setMembers(loadedMembers);

    if (initialEditingMemberId) {
      const memberToEdit = loadedMembers.find(m => m.id === initialEditingMemberId);
      if (memberToEdit) {
        setEditingId(memberToEdit.id);
        setEditForm({ name: memberToEdit.name, mobile: memberToEdit.mobile, address: memberToEdit.address });
        setTimeout(() => {
          document.getElementById(`member-card-${initialEditingMemberId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 300);
      }
    }
  }, [activeProfileId, initialEditingMemberId]);

  const filteredMembers = members.filter(m => 
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    m.mobile?.includes(searchQuery) ||
    m.address?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAdd = () => {
    if (!newName.trim()) return toast({ variant: "destructive", title: "Name required" });
    if (newMobile && newMobile.length !== 10) return toast({ variant: "destructive", title: "10-digit Mobile required" });

    const newMember: Member = { 
      id: Date.now().toString(), 
      name: newName, 
      mobile: newMobile,
      address: newAddress,
      displayOrder: members.length 
    };
    const updated = [...members, newMember];
    storage.saveMembers(activeProfileId, updated);
    setMembers(updated);
    setNewName(''); setNewMobile(''); setNewAddress(''); setIsAdding(false);
    toast({ title: "Member Added" });
  };

  const handleSaveEdit = () => {
    if (!editingId) return;
    if (editForm.mobile && editForm.mobile.length !== 10) return toast({ variant: "destructive", title: "Invalid Mobile" });

    const updated = members.map(m => m.id === editingId ? { ...m, ...editForm } : m);
    storage.saveMembers(activeProfileId, updated);
    setMembers(updated);
    setEditingId(null);
    toast({ title: "Member Updated" });
  };

  const handleDelete = (member: Member) => {
    if (!confirm(`Move "${member.name}" to Recycle Bin?`)) return;

    // Move to bin
    storage.moveToBin(activeProfileId, 'member', member);
    
    // Update active list
    const updated = members.filter(m => m.id !== member.id);
    storage.saveMembers(activeProfileId, updated);
    setMembers(updated);
    
    toast({ title: "Moved to Bin", description: "You can restore members from the bin." });
  };

  const moveMember = (id: string, direction: 'up' | 'down') => {
    const index = members.findIndex(m => m.id === id);
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === members.length - 1)) return;
    const newMembers = [...members];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newMembers[index], newMembers[targetIndex]] = [newMembers[targetIndex], newMembers[index]];
    const updated = newMembers.map((m, i) => ({ ...m, displayOrder: i }));
    storage.saveMembers(activeProfileId, updated);
    setMembers(updated);
  };

  return (
    <div className="px-4 py-6 space-y-6 pb-24">
      <div className="flex items-center space-x-2">
        {onBack && <Button variant="ghost" size="icon" className="text-primary h-10 w-10 rounded-full" onClick={onBack}><ArrowLeft className="w-6 h-6" /></Button>}
        <h2 className="text-2xl font-headline font-black">Route Master</h2>
      </div>

      {/* Quick Search Bar */}
      <div className="relative group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
        <Input 
          placeholder="Search by name, phone or village..." 
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="pl-12 h-14 rounded-2xl border-primary/10 bg-white focus:border-primary shadow-sm"
        />
      </div>

      {!isAdding ? (
        <Button onClick={() => setIsAdding(true)} className="w-full h-14 rounded-2xl bg-primary text-white font-black shadow-lg">
          <Plus className="w-5 h-5 mr-2" /> Add New Member
        </Button>
      ) : (
        <Card className="border-none shadow-sm bg-primary/5 rounded-2xl overflow-hidden animate-in zoom-in-95">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-black text-primary uppercase tracking-widest">Register Member</CardTitle>
            <Button variant="ghost" size="icon" onClick={() => setIsAdding(false)}><X className="w-4 h-4" /></Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-2">
            <Input placeholder="Full Name" value={newName} onChange={e => setNewName(e.target.value)} className="h-12 rounded-xl border-primary/10" autoFocus />
            <Input placeholder="Mobile (10 digits)" type="text" inputMode="numeric" value={newMobile} onChange={e => setNewMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} className="h-12 rounded-xl border-primary/10" />
            <Input placeholder="Address / Location" value={newAddress} onChange={e => setNewAddress(e.target.value)} className="h-12 rounded-xl border-primary/10" />
            <div className="flex space-x-2 pt-2">
              <Button onClick={handleAdd} className="flex-1 bg-primary h-12 rounded-xl font-bold shadow-lg">Confirm</Button>
              <Button variant="outline" onClick={() => setIsAdding(false)} className="h-12 rounded-xl">Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {filteredMembers.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-primary/10">
            <User className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
            <p className="text-muted-foreground font-medium">No matches found in your route.</p>
          </div>
        ) : filteredMembers.map((m, idx) => (
          <Card key={m.id} id={`member-card-${m.id}`} className={cn("border-none shadow-sm bg-white overflow-hidden transition-all", editingId === m.id ? "ring-2 ring-primary ring-offset-2" : "")}>
            <CardContent className="p-0 flex items-stretch">
              <div className="w-10 bg-primary/5 flex flex-col items-center justify-center border-r border-primary/10">
                <button onClick={() => moveMember(m.id, 'up')} disabled={idx === 0} className={cn("flex-1 w-full flex items-center justify-center transition-colors", idx === 0 ? "opacity-20" : "text-primary hover:bg-primary/10")}><ChevronUp className="w-4 h-4" /></button>
                <div className="h-px w-4 bg-primary/20" />
                <button onClick={() => moveMember(m.id, 'down')} disabled={idx === filteredMembers.length - 1} className={cn("flex-1 w-full flex items-center justify-center transition-colors", idx === filteredMembers.length - 1 ? "opacity-20" : "text-primary hover:bg-primary/10")}><ChevronDown className="w-4 h-4" /></button>
              </div>

              <div className="flex-1 p-5">
                {editingId === m.id ? (
                  <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                    <Input value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} placeholder="Name" className="h-10" />
                    <Input value={editForm.mobile} onChange={e => setEditForm({...editForm, mobile: e.target.value.replace(/\D/g, '').slice(0, 10)})} placeholder="Mobile" type="text" inputMode="numeric" className="h-10" />
                    <Input value={editForm.address} onChange={e => setEditForm({...editForm, address: e.target.value})} placeholder="Address" className="h-10" />
                    <div className="flex space-x-2 pt-1">
                      <Button size="sm" className="bg-accent h-9 flex-1" onClick={handleSaveEdit}><Check className="w-4 h-4 mr-1" /> Save</Button>
                      <Button size="sm" variant="outline" className="h-9 flex-1" onClick={() => setEditingId(null)}><X className="w-4 h-4 mr-1" /> Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-black text-foreground text-lg tracking-tight">{m.name}</h4>
                      {m.mobile && <a href={`tel:${m.mobile}`} className="flex items-center text-xs text-primary font-bold mt-1.5"><Phone className="w-3.5 h-3.5 mr-2 opacity-70" /> {m.mobile}</a>}
                      {m.address && <div className="flex items-center text-[10px] text-muted-foreground font-medium mt-1"><MapPin className="w-3.5 h-3.5 mr-2 opacity-70" /> {m.address}</div>}
                    </div>
                    <div className="flex space-x-1">
                      <Button variant="ghost" size="icon" className="text-primary h-9 w-9 rounded-xl hover:bg-primary/5" onClick={() => { setEditingId(m.id); setEditForm({ name: m.name, mobile: m.mobile, address: m.address }); }}><Edit2 className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" className="text-destructive h-9 w-9 rounded-xl hover:bg-destructive/5" onClick={() => handleDelete(m)}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}