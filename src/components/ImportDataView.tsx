
"use client"

import React, { useState } from 'react';
import { ArrowLeft, Upload, FileJson, AlertCircle } from 'lucide-react';
import { cloudStorage } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useFirestore, useUser } from '@/firebase';

interface ImportViewProps {
  onBack: () => void;
  activeProfileId: string;
}

export function ImportView({ onBack, activeProfileId }: ImportViewProps) {
  const db = useFirestore();
  const { user } = useUser();
  const [jsonInput, setJsonInput] = useState('');
  const [importing, setImporting] = useState(false);

  const handleImport = async () => {
    if (!db || !user || !activeProfileId) return;
    
    try {
      setImporting(true);
      const data = JSON.parse(jsonInput);
      
      let memberCount = 0;
      let txCount = 0;

      if (data.members && Array.isArray(data.members)) {
        for (const member of data.members) {
          await cloudStorage.addMember(db, user.uid, activeProfileId, {
            name: member.name,
            displayOrder: member.displayOrder || 0
          });
          memberCount++;
        }
      }

      if (data.transactions && Array.isArray(data.transactions)) {
        for (const tx of data.transactions) {
          // Ensure we have a unique ID for the cloud entry
          const cloudTx = {
            ...tx,
            id: tx.id || `${tx.memberId}-${tx.date}-${tx.productType}-${Math.random().toString(36).substr(2, 9)}`
          };
          await cloudStorage.upsertTransaction(db, user.uid, activeProfileId, cloudTx);
          txCount++;
        }
      }
      
      toast({ 
        title: "Import Successful", 
        description: `Synced ${memberCount} members and ${txCount} transactions to cloud.` 
      });
      onBack();
    } catch (e) {
      toast({ 
        variant: "destructive", 
        title: "Invalid Data", 
        description: "Please check your JSON format." 
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="px-4 py-6 space-y-6">
      <div className="flex items-center space-x-2">
        <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/5" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h2 className="text-xl font-headline font-bold text-foreground">Cloud Import</h2>
      </div>

      <Alert className="bg-primary/5 border-primary/20">
        <AlertCircle className="h-4 w-4 text-primary" />
        <AlertTitle className="text-primary font-bold">Import Notice</AlertTitle>
        <AlertDescription className="text-xs">
          Paste your JSON data below. This will add new records to your current active account.
        </AlertDescription>
      </Alert>

      <div className="space-y-4">
        <div className="flex items-center space-x-2 text-muted-foreground">
          <span className="text-xs font-bold uppercase">JSON Data Input</span>
        </div>
        <Textarea 
          placeholder='{"members": [...], "transactions": [...]}' 
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          className="min-h-[300px] font-mono text-xs bg-white border-primary/10 focus:border-primary"
        />
        <Button 
          onClick={handleImport} 
          disabled={importing || !jsonInput.trim()}
          className="w-full bg-primary hover:bg-primary/90 h-12 shadow-lg shadow-primary/20"
        >
          <Upload className="w-4 h-4 mr-2" /> {importing ? 'Syncing to Cloud...' : 'Start Import Process'}
        </Button>
      </div>
    </div>
  );
}
