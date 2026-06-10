"use client"

import React, { useState, useEffect } from 'react';
import { ArrowLeft, UserCircle, Plus, Trash2 } from 'lucide-react';
import { storage, Profile } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';

interface AccountManagementProps {
  onBack: () => void;
  onSelectProfile?: (id: string | null) => void;
}

export function AccountManagement({ onBack, onSelectProfile }: AccountManagementProps) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [newProfileName, setNewProfileName] = useState('');

  useEffect(() => {
    setProfiles(storage.getProfiles());
  }, []);

  const switchAccount = (id: string) => {
    if (onSelectProfile) {
      onSelectProfile(id);
      toast({ title: "Account Switched", description: "Loading local data ledger..." });
      onBack();
    }
  };

  const handleAddAccount = () => {
    if (!newProfileName.trim()) return;
    const newProfile: Profile = { id: Date.now().toString(), name: newProfileName };
    const updated = [...profiles, newProfile];
    storage.saveProfiles(updated);
    setProfiles(updated);
    setNewProfileName('');
    toast({ title: "Account Created", description: `"${newProfileName}" added locally.` });
  };

  const handleDeleteAccount = (id: string) => {
    const updated = profiles.filter(p => p.id !== id);
    storage.saveProfiles(updated);
    setProfiles(updated);
    toast({ variant: "destructive", title: "Deleted", description: "Account removed." });
  };

  return (
    <div className="px-4 py-6 space-y-6">
      <div className="flex items-center space-x-2">
        <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/5" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h2 className="text-xl font-headline font-bold text-foreground">Switch Account</h2>
      </div>

      <div className="space-y-3">
        {profiles.length === 0 ? (
          <p className="text-center text-muted-foreground py-10">No accounts created yet.</p>
        ) : (
          profiles.map((p) => (
            <Card 
              key={p.id} 
              className="border-2 transition-all cursor-pointer border-transparent hover:border-primary/20"
              onClick={() => switchAccount(p.id)}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-full bg-muted text-muted-foreground">
                    <UserCircle className="w-5 h-5" />
                  </div>
                  <span className="font-bold">{p.name}</span>
                </div>
                <Button variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={(e) => { e.stopPropagation(); handleDeleteAccount(p.id); }}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <div className="pt-6 border-t border-dashed">
        <h3 className="text-sm font-bold text-muted-foreground mb-4 uppercase">Add New Account</h3>
        <div className="flex space-x-2">
          <Input 
            placeholder="Account Name (e.g. Morning Route)" 
            value={newProfileName}
            onChange={e => setNewProfileName(e.target.value)}
            className="bg-white border-primary/20"
          />
          <Button onClick={handleAddAccount} className="bg-primary hover:bg-primary/90">
            <Plus className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}