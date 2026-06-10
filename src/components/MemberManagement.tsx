"use client"

import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Check, ArrowLeft, ChevronUp, ChevronDown } from 'lucide-react';
import { storage, Member } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface MemberManagementProps {
  onBack?: () => void;
  activeProfileId: string;
}

export function MemberManagement({ onBack, activeProfileId }: MemberManagementProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    setMembers(storage.getMembers(activeProfileId).sort((a, b) => a.displayOrder - b.displayOrder));
  }, [activeProfileId]);

  const handleAdd = () => {
    if (!newName.trim()) return;
    const newMember: Member = { 
      id: Date.now().toString(), 
      name: newName, 
      displayOrder: members.length 
    };
    const updated = [...members, newMember];
    storage.saveMembers(activeProfileId, updated);
    setMembers(updated);
    setNewName('');
    toast({ title: "Added", description: `${newName} added to list.` });
  };

  const handleSaveEdit = () => {
    if (!editingId) return;
    const updated = members.map(m => m.id === editingId ? { ...m, name: editName } : m);
    storage.saveMembers(activeProfileId, updated);
    setMembers(updated);
    setEditingId(null);
    toast({ title: "Updated", description: "Member name saved." });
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

  return (
    <div className="px-4 py-6 space-y-6">
      <div className="flex items-center space-x-2">
        {onBack && (
          <Button variant="ghost" size="icon" className="text-primary h-10 w-10 rounded-full" onClick={onBack}>
            <ArrowLeft className="w-6 h-6" />
          </Button>
        )}
        <h2 className="text-2xl font-headline font-bold">Local Members</h2>
      </div>

      <div className="flex space-x-2 bg-white p-2 rounded-2xl shadow-sm border border-primary/5">
        <Input 
          placeholder="New member name..." 
          value={newName}
          onChange={e => setNewName(e.target.value)}
          className="border-none focus-visible:ring-0"
        />
        <Button onClick={handleAdd} className="bg-primary h-10 w-10 p-0 rounded-xl">
          <Plus className="w-5 h-5" />
        </Button>
      </div>

      <div className="space-y-3">
        {members.map((m, idx) => (
          <Card key={m.id} className="border-none shadow-sm bg-white overflow-hidden">
            <CardContent className="p-0 flex items-stretch">
              {/* Modern Sliding Sequence Controller */}
              <div className="w-12 bg-primary/5 flex flex-col items-center justify-center border-r border-primary/10">
                <button 
                  onClick={() => moveMember(m.id, 'up')}
                  disabled={idx === 0}
                  className={cn(
                    "flex-1 w-full flex items-center justify-center transition-colors active:bg-primary/20",
                    idx === 0 ? "opacity-20 cursor-not-allowed" : "text-primary hover:bg-primary/10"
                  )}
                >
                  <ChevronUp className="w-5 h-5" />
                </button>
                <div className="h-px w-6 bg-primary/20" />
                <button 
                  onClick={() => moveMember(m.id, 'down')}
                  disabled={idx === members.length - 1}
                  className={cn(
                    "flex-1 w-full flex items-center justify-center transition-colors active:bg-primary/20",
                    idx === members.length - 1 ? "opacity-20 cursor-not-allowed" : "text-primary hover:bg-primary/10"
                  )}
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 p-4 flex items-center justify-between">
                <div className="flex-1">
                  {editingId === m.id ? (
                    <Input value={editName} onChange={e => setEditName(e.target.value)} className="h-9 min-w-[140px]" />
                  ) : (
                    <span className="font-bold text-sm text-foreground">{m.name}</span>
                  )}
                </div>
                <div className="flex space-x-1">
                  {editingId === m.id ? (
                    <Button variant="ghost" size="icon" className="text-accent h-8 w-8" onClick={handleSaveEdit}>
                      <Check className="w-5 h-5" />
                    </Button>
                  ) : (
                    <Button variant="ghost" size="icon" className="text-primary h-8 w-8" onClick={() => { setEditingId(m.id); setEditName(m.name); }}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={() => handleDelete(m.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
