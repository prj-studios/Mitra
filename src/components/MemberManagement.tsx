
"use client"

import React, { useState, useEffect } from 'react';
import { Plus, User, Edit2, Trash2, Check, X, ArrowLeft, ChevronUp, ChevronDown, GripVertical } from 'lucide-react';
import { storage, Member } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';

interface MemberManagementProps {
  onBack?: () => void;
}

export function MemberManagement({ onBack }: MemberManagementProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [newMemberName, setNewMemberName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  // Initial load
  useEffect(() => {
    const loadedMembers = storage.getMembers().sort((a, b) => a.displayOrder - b.displayOrder);
    setMembers(loadedMembers);
  }, []);

  const addMember = () => {
    if (!newMemberName.trim()) return;
    const newMember: Member = {
      id: Date.now().toString(),
      name: newMemberName,
      displayOrder: members.length
    };
    const updated = [...members, newMember];
    storage.saveMembers(updated);
    setMembers(updated);
    setNewMemberName('');
    toast({ title: "Member Added", description: `${newMemberName} joined the list.` });
  };

  const startEdit = (m: Member) => {
    setEditingId(m.id);
    setEditName(m.name);
  };

  const saveEdit = () => {
    if (!editingId) return;
    const updated = members.map(m => m.id === editingId ? { ...m, name: editName } : m);
    storage.saveMembers(updated);
    setMembers(updated);
    setEditingId(null);
    toast({ title: "Updated", description: "Member name changed successfully." });
  };

  const deleteMember = (id: string) => {
    const updated = members.filter(m => m.id !== id);
    // Re-assign displayOrder to prevent gaps
    const reordered = updated.map((m, i) => ({ ...m, displayOrder: i }));
    storage.saveMembers(reordered);
    setMembers(reordered);
    toast({ variant: "destructive", title: "Removed", description: "Member has been deleted." });
  };

  const moveMember = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    // Bounds check
    if (targetIndex < 0 || targetIndex >= members.length) return;
    
    const updatedMembers = [...members];
    // Swap positions
    const temp = updatedMembers[index];
    updatedMembers[index] = updatedMembers[targetIndex];
    updatedMembers[targetIndex] = temp;
    
    // Re-assign displayOrder values based on new array indices
    const finalized = updatedMembers.map((m, i) => ({
      ...m,
      displayOrder: i
    }));
    
    storage.saveMembers(finalized);
    setMembers(finalized);
  };

  return (
    <div className="px-4 py-6 space-y-6">
      <div className="flex items-center space-x-2">
        {onBack && (
          <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/5 h-10 w-10 rounded-full" onClick={onBack}>
            <ArrowLeft className="w-6 h-6" />
          </Button>
        )}
        <h2 className="text-2xl font-headline font-bold text-foreground">Member List</h2>
      </div>

      <div className="flex space-x-2 bg-white p-2 rounded-2xl shadow-sm border border-primary/5">
        <Input 
          placeholder="New member name..." 
          value={newMemberName}
          onChange={e => setNewMemberName(e.target.value)}
          className="bg-transparent border-none shadow-none focus-visible:ring-0"
        />
        <Button onClick={addMember} className="bg-primary hover:bg-primary/90 h-10 w-10 p-0 rounded-xl">
          <Plus className="w-5 h-5" />
        </Button>
      </div>

      <div className="space-y-3">
        {members.map((m, i) => (
          <Card key={m.id} className="border-none shadow-sm overflow-hidden bg-white hover:shadow-md transition-all duration-300">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                {/* Modern Rocker-Style Sliding Sequence Control */}
                <div className="flex flex-col bg-primary/5 rounded-xl border border-primary/10 overflow-hidden shadow-inner">
                  <button
                    onClick={() => moveMember(i, 'up')}
                    disabled={i === 0}
                    className="p-2 hover:bg-primary/10 disabled:opacity-20 active:bg-primary/20 transition-all"
                    title="Move Up"
                  >
                    <ChevronUp className="w-5 h-5 text-primary" />
                  </button>
                  <div className="h-[1px] bg-primary/10 w-full" />
                  <button
                    onClick={() => moveMember(i, 'down')}
                    disabled={i === members.length - 1}
                    className="p-2 hover:bg-primary/10 disabled:opacity-20 active:bg-primary/20 transition-all"
                    title="Move Down"
                  >
                    <ChevronDown className="w-5 h-5 text-primary" />
                  </button>
                </div>

                <div className="flex items-center space-x-2">
                  <GripVertical className="w-4 h-4 text-muted-foreground/20" />
                  {editingId === m.id ? (
                    <Input 
                      value={editName} 
                      onChange={e => setEditName(e.target.value)}
                      className="h-9 py-0 min-w-[140px] border-primary/20 focus:border-primary"
                      autoFocus
                    />
                  ) : (
                    <div className="flex items-center space-x-3">
                      <div className="bg-primary/10 p-2 rounded-full hidden sm:block">
                        <User className="w-4 h-4 text-primary" />
                      </div>
                      <span className="font-bold text-foreground text-sm truncate max-w-[120px]">{m.name}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex space-x-1">
                {editingId === m.id ? (
                  <>
                    <Button variant="ghost" size="icon" className="h-9 w-9 text-accent hover:bg-accent/10" onClick={saveEdit}>
                      <Check className="w-5 h-5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/10" onClick={() => setEditingId(null)}>
                      <X className="w-5 h-5" />
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-full" onClick={() => startEdit(m)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/10 rounded-full" onClick={() => deleteMember(m.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
