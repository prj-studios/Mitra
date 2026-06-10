"use client"

import React, { useState } from 'react';
import { ArrowLeft, Upload, AlertCircle } from 'lucide-react';
import { storage } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface ImportViewProps {
  onBack: () => void;
  activeProfileId: string;
}

export function ImportView({ onBack, activeProfileId }: ImportViewProps) {
  const [jsonInput, setJsonInput] = useState('');
  const [importing, setImporting] = useState(false);

  const handleImport = async () => {
    try {
      setImporting(true);
      const data = JSON.parse(jsonInput);
      
      if (data.members && Array.isArray(data.members)) {
        const currentMembers = storage.getMembers(activeProfileId);
        storage.saveMembers(activeProfileId, [...currentMembers, ...data.members]);
      }

      if (data.transactions && Array.isArray(data.transactions)) {
        const currentTxs = storage.getTransactions(activeProfileId);
        storage.saveTransactions(activeProfileId, [...currentTxs, ...data.transactions]);
      }
      
      toast({ title: "Import Successful", description: "Data merged with current account." });
      onBack();
    } catch (e) {
      toast({ variant: "destructive", title: "Invalid Data", description: "Please check your JSON format." });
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
        <h2 className="text-xl font-headline font-bold text-foreground">Import Data</h2>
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
          <Upload className="w-4 h-4 mr-2" /> {importing ? 'Importing...' : 'Start Import Process'}
        </Button>
      </div>
    </div>
  );
}