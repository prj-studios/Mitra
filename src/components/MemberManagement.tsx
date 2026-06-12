
"use client"

import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Check, ArrowLeft, ChevronUp, ChevronDown, Phone, MapPin, User, X, ExternalLink } from 'lucide-react';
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
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMobile, setNewMobile] = useState('');
  const [newAddress, setNewAddress] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Member>>({});

  useEffect(() => {
    const loadedMembers = storage.getMembers(activeProfileId).sort((a, b) => a.displayOrder - b.displayOrder);
    setMembers(loadedMembers);

    // If an initial ID is provided for editing, activate edit mode
    if (initialEditingMemberId) {
      const memberToEdit = loadedMembers.find(m => m.id === initialEditingMemberId);
      if (memberToEdit) {
        setEditingId(memberToEdit.id);
        setEditForm({ 
          name: memberToEdit.name, 
          mobile: memberToEdit.mobile, 
          address: memberToEdit.address 
        });
        
        // Scroll to the editing card after a short delay
        setTimeout(() => {
          const element = document.getElementById(`member-card-${initialEditingMemberId}`);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 300);
      }
    }
  }, [activeProfileId, initialEditingMemberId]);

  const handleMobileInputChange = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 10);
    setNewMobile(digits);
  };

  const handleEditMobileInputChange = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 10);
    setEditForm({ ...editForm, mobile: digits });
  };

  const handleAdd = () => {
    if (!newName.trim()) {
      toast({ variant: "destructive", title: "Error", description: "Name is required." });
      return;
    }

    if (newMobile && newMobile.length !== 10) {
      toast({ 
        variant: "destructive", 
        title: "Invalid Mobile", 
        description: "Mobile number must be exactly 10 digits." 
      });
      return;
    }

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
    setNewName('');
    setNewMobile('');
    setNewAddress('');
    setIsAdding(false);
    toast({ title: "Added", description: `${newName} added to list.` });
  };

  const handleStartEdit = (m: Member) => {
    setEditingId(m.id);
    setEditForm({ name: m.name, mobile: m.mobile, address: m.address });
  };

  const handleSaveEdit = () => {
    if (!editingId) return;

    if (editForm.mobile && editForm.mobile.length !== 10) {
      toast({ 
        variant: "destructive", 
        title: "Invalid Mobile", 
        description: "Mobile number must be exactly 10 digits." 
      });
      return;
    }

    const updated = members.map(m => m.id === editingId ? { ...m, ...editForm } : m);
    storage.saveMembers(activeProfileId, updated);
    setMembers(updated);
    setEditingId(null);
    toast({ title: "Updated", description: "Member details saved." });
  };

  const handleDelete = (id: string) => {
    const updated = members.filter(m => m.id !== id);
    storage.saveMembers(activeProfileId, updated);
    setMembers(updated);
    toast({ variant: "destructive", title: "Removed", description: "Member deleted." });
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

  const openInGoogleMaps = (address: string) => {
    if (!address) return;
    const encodedAddress = encodeURIComponent(address);
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}`, '_blank');
  };

  return (
    <div className="px-4 py-6 space-y-6 pb-24">
      <div className="flex items-center space-x-2">
        {onBack && (
          <Button variant="ghost" size="icon" className="text-primary h-10 w-10 rounded-full" onClick={onBack}>
            <ArrowLeft className="w-6 h-6" />
          </Button>
        )}
        <h2 className="text-2xl font-headline font-bold">Member List</h2>
      </div>

      {!isAdding ? (
        <Button 
          onClick={() => setIsAdding(true)} 
          className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 text-lg font-bold shadow-lg shadow-primary/20 transition-all active:scale-95"
        >
          <Plus className="w-6 h-6 mr-2" /> Add Member
        </Button>
      ) : (
        <Card className="border-none shadow-sm bg-primary/5 rounded-2xl overflow-hidden animate-in zoom-in-95 duration-200">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold text-primary uppercase tracking-wider">New Member Details</CardTitle>
            <Button variant="ghost" size="icon" onClick={() => setIsAdding(false)} className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive">
              <X className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-2">
            <div className="relative">
              <User className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Full Name" 
                value={newName}
                onChange={e => setNewName(e.target.value)}
                className="pl-10 h-10 rounded-xl border-primary/10 bg-white"
                autoFocus
              />
            </div>
            <div className="relative">
              <Phone className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Mobile Number (10 digits)" 
                type="text"
                inputMode="numeric"
                value={newMobile}
                onChange={e => handleMobileInputChange(e.target.value)}
                className="pl-10 h-10 rounded-xl border-primary/10 bg-white"
              />
            </div>
            <div className="relative">
              <MapPin className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Address / Location" 
                value={newAddress}
                onChange={e => setNewAddress(e.target.value)}
                className="pl-10 h-10 rounded-xl border-primary/10 bg-white"
              />
            </div>
            <div className="flex space-x-2 pt-2">
              <Button onClick={handleAdd} className="flex-1 bg-primary h-12 rounded-xl font-bold shadow-lg shadow-primary/20">
                <Check className="w-5 h-5 mr-2" /> Save Member
              </Button>
              <Button variant="outline" onClick={() => setIsAdding(false)} className="h-12 rounded-xl font-bold border-primary/10 text-muted-foreground">
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {members.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">No members found. Add your first member above.</p>
        ) : members.map((m, idx) => (
          <Card key={m.id} id={`member-card-${m.id}`} className={cn("border-none shadow-sm bg-white overflow-hidden transition-all duration-300", editingId === m.id ? "ring-2 ring-primary ring-offset-2" : "")}>
            <CardContent className="p-0 flex items-stretch">
              <div className="w-10 bg-primary/5 flex flex-col items-center justify-center border-r border-primary/10">
                <button 
                  onClick={() => moveMember(m.id, 'up')}
                  disabled={idx === 0}
                  className={cn(
                    "flex-1 w-full flex items-center justify-center transition-colors active:bg-primary/20",
                    idx === 0 ? "opacity-20 cursor-not-allowed" : "text-primary hover:bg-primary/10"
                  )}
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <div className="h-px w-4 bg-primary/20" />
                <button 
                  onClick={() => moveMember(m.id, 'down')}
                  disabled={idx === members.length - 1}
                  className={cn(
                    "flex-1 w-full flex items-center justify-center transition-colors active:bg-primary/20",
                    idx === members.length - 1 ? "opacity-20 cursor-not-allowed" : "text-primary hover:bg-primary/10"
                  )}
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 p-4">
                {editingId === m.id ? (
                  <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                    <Input value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} placeholder="Name" className="h-9" />
                    <Input 
                      value={editForm.mobile} 
                      onChange={e => handleEditMobileInputChange(e.target.value)} 
                      placeholder="Mobile (10 digits)" 
                      type="text"
                      inputMode="numeric"
                      className="h-9" 
                      autoFocus={!!initialEditingMemberId}
                    />
                    <Input value={editForm.address} onChange={e => setEditForm({...editForm, address: e.target.value})} placeholder="Address" className="h-9" />
                    <div className="flex space-x-2 pt-1">
                      <Button size="sm" className="bg-accent h-8 flex-1" onClick={handleSaveEdit}><Check className="w-4 h-4 mr-1" /> Save</Button>
                      <Button size="sm" variant="outline" className="h-8 flex-1" onClick={() => setEditingId(null)}><X className="w-4 h-4 mr-1" /> Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <h4 className="font-bold text-foreground text-lg">{m.name}</h4>
                      
                      {m.mobile && (
                        <a 
                          href={`tel:${m.mobile}`} 
                          className="flex items-center text-xs text-primary font-bold hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5 mr-2 opacity-70" /> {m.mobile}
                        </a>
                      )}
                      
                      {m.address && (
                        <button 
                          onClick={() => openInGoogleMaps(m.address!)}
                          className="flex items-center text-xs text-muted-foreground hover:text-primary transition-colors text-left group"
                        >
                          <MapPin className="w-3.5 h-3.5 mr-2 opacity-70 group-hover:opacity-100 group-hover:text-primary" /> 
                          <span className="flex-1 underline decoration-dotted underline-offset-2">{m.address}</span>
                          <ExternalLink className="w-2.5 h-2.5 ml-1.5 opacity-0 group-hover:opacity-50 transition-opacity" />
                        </button>
                      )}
                    </div>
                    <div className="flex space-x-1">
                      <Button variant="ghost" size="icon" className="text-primary h-9 w-9 rounded-xl hover:bg-primary/5" onClick={() => handleStartEdit(m)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive h-9 w-9 rounded-xl hover:bg-destructive/5" onClick={() => handleDelete(m.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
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
