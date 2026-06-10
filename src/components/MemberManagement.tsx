
"use client"

import React, { useState, useEffect } from 'react';
import { Plus, User, Edit2, Trash2, Check, X, ArrowLeft } from 'lucide-react';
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

  useEffect(() => {
    setMembers(storage.getMembers().sort((a, b) => a.displayOrder - b.displayOrder));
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
    storage.saveMembers(updated);
    setMembers(updated);
    toast({ variant: "destructive", title: "Removed", description: "Member has been deleted." });
  };

  const moveMember = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= members.length) return;
    
    const updated = [...members];
    const temp = updated[index];
    updated[index] = updated[newIndex];
    updated[newIndex] = temp;
    
    // Re-assign displayOrder
    const final = updated.map((m, i) => ({ ...m, displayOrder: i }));
    storage.saveMembers(final);
    setMembers(final);
  };

  return (
    <div className="px-4 py-6 space-y-6">
      <div className="flex items-center space-x-2">
        {onBack && (
          <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/5" onClick={onBack}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
        )}
        <h2 className="text-xl font-headline font-bold text-foreground">Member List</h2>
      </div>

      <div className="flex space-x-2">
        <Input 
          placeholder="New member name..." 
          value={newMemberName}
          onChange={e => setNewMemberName(e.target.value)}
          className="bg-white border-primary/20"
        />
        <Button onClick={addMember} className="bg-primary hover:bg-primary/90">
          <Plus className="w-5 h-5" />
        </Button>
      </div>

      <div className="space-y-3">
        {members.map((m, i) => (
          <Card key={m.id} className="border-none shadow-sm overflow-hidden bg-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="flex flex-col space-y-1">
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveMember(i, 'up')} disabled={i === 0}>
                    <Plus className="w-3 h-3 rotate-180" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveMember(i, 'down')} disabled={i === members.length - 1}>
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
                {editingId === m.id ? (
                  <Input 
                    value={editName} 
                    onChange={e => setEditName(e.target.value)}
                    className="h-8 py-0 min-w-[150px]"
                    autoFocus
                  />
                ) : (
                  <div className="flex items-center space-x-3">
                    <div className="bg-primary/10 p-2 rounded-full">
                      <User className="w-4 h-4 text-primary" />
                    </div>
                    <span className="font-medium">{m.name}</span>
                  </div>
                )}
              </div>

              <div className="flex space-x-1">
                {editingId === m.id ? (
                  <>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-accent" onClick={saveEdit}>
                      <Check className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setEditingId(null)}>
                      <X className="w-4 h-4" />
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => startEdit(m)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteMember(m.id)}>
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
