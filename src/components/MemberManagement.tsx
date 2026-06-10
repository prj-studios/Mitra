
"use client"

import React, { useState } from 'react';
import { Plus, User, Edit2, Trash2, Check, X, ArrowLeft, ChevronUp, ChevronDown } from 'lucide-react';
import { cloudStorage, Member } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';

interface MemberManagementProps {
  onBack?: () => void;
  activeProfileId: string;
}

export function MemberManagement({ onBack, activeProfileId }: MemberManagementProps) {
  const db = useFirestore();
  const { user } = useUser();
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const membersQuery = useMemoFirebase(() => {
    if (!db || !user || !activeProfileId) return null;
    return query(
      collection(db, 'users', user.uid, 'profiles', activeProfileId, 'members'),
      orderBy('displayOrder', 'asc')
    );
  }, [db, user, activeProfileId]);

  const { data: members, loading } = useCollection(membersQuery);

  const handleAdd = () => {
    if (!db || !user || !newName.trim()) return;
    cloudStorage.addMember(db, user.uid, activeProfileId, {
      name: newName,
      displayOrder: members?.length || 0
    });
    setNewName('');
    toast({ title: "Added", description: `${newName} added to cloud list.` });
  };

  const handleSaveEdit = () => {
    if (!db || !user || !editingId) return;
    cloudStorage.updateMember(db, user.uid, activeProfileId, editingId, editName);
    setEditingId(null);
    toast({ title: "Updated", description: "Member name synced." });
  };

  const handleDelete = (id: string) => {
    if (!db || !user) return;
    cloudStorage.deleteMember(db, user.uid, activeProfileId, id);
    toast({ variant: "destructive", title: "Removed", description: "Member deleted from cloud." });
  };

  return (
    <div className="px-4 py-6 space-y-6">
      <div className="flex items-center space-x-2">
        {onBack && (
          <Button variant="ghost" size="icon" className="text-primary h-10 w-10 rounded-full" onClick={onBack}>
            <ArrowLeft className="w-6 h-6" />
          </Button>
        )}
        <h2 className="text-2xl font-headline font-bold">Cloud Members</h2>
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
        {loading ? (
          <p className="text-center py-10">Syncing members...</p>
        ) : members?.map((m) => (
          <Card key={m.id} className="border-none shadow-sm bg-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="bg-primary/5 p-2 rounded-xl flex flex-col items-center">
                  <ChevronUp className="w-4 h-4 text-primary" />
                  <ChevronDown className="w-4 h-4 text-primary" />
                </div>
                {editingId === m.id ? (
                  <Input value={editName} onChange={e => setEditName(e.target.value)} className="h-9 min-w-[140px]" />
                ) : (
                  <span className="font-bold text-sm">{m.name}</span>
                )}
              </div>
              <div className="flex space-x-1">
                {editingId === m.id ? (
                  <Button variant="ghost" size="icon" className="text-accent" onClick={handleSaveEdit}>
                    <Check className="w-5 h-5" />
                  </Button>
                ) : (
                  <Button variant="ghost" size="icon" className="text-primary" onClick={() => { setEditingId(m.id); setEditName(m.name); }}>
                    <Edit2 className="w-4 h-4" />
                  </Button>
                )}
                <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDelete(m.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
