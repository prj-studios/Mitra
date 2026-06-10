
"use client"

import React, { useState } from 'react';
import { ArrowLeft, Upload, FileJson, AlertCircle } from 'lucide-react';
import { storage } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface ImportViewProps {
  onBack: () => void;
}

export function ImportView({ onBack }: ImportViewProps) {
  const [jsonInput, setJsonInput] = useState('');

  const handleImport = () => {
    try {
      const data = JSON.parse(jsonInput);
      
      if (data.members) {
        storage.saveMembers(data.members);
      }
      if (data.transactions) {
        storage.saveTransactions(data.transactions);
      }
      
      toast({ 
        title: "Import Successful", 
        description: `Imported ${data.members?.length || 0} members and ${data.transactions?.length || 0} transactions.` 
      });
      onBack();
    } catch (e) {
      toast({ 
        variant: "destructive", 
        title: "Invalid Data", 
        description: "Please check your JSON format." 
      });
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
          Paste your JSON statement data below. This will overwrite existing data for the current active account.
        </AlertDescription>
      </Alert>

      <div className="space-y-4">
        <div className="flex items-center space-x-2 text-muted-foreground">
          <FileJson className="w-4 h-4" />
          <span className="text-xs font-bold uppercase">JSON Data Input</span>
        </div>
        <Textarea 
          placeholder='{"members": [...], "transactions": [...]}' 
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          className="min-h-[300px] font-mono text-xs bg-white border-primary/10 focus:border-primary"
        />
        <Button onClick={handleImport} className="w-full bg-primary hover:bg-primary/90 h-12 shadow-lg shadow-primary/20">
          <Upload className="w-4 h-4 mr-2" /> Start Import Process
        </Button>
      </div>

      <div className="pt-6 border-t border-dashed">
        <h3 className="text-sm font-bold text-muted-foreground mb-4 uppercase">Data Schema Example</h3>
        <pre className="p-4 bg-muted rounded-xl text-[10px] overflow-x-auto">
{`{
  "members": [
    { "id": "1", "name": "Rajesh Kumar", "displayOrder": 0 }
  ],
  "transactions": [
    {
      "memberId": "1",
      "productType": "Milk",
      "date": "2023-10-25",
      "quantityMain": 1,
      "quantitySub": 500,
      "rate": 60,
      "totalAmount": 90
    }
  ]
}`}
        </pre>
      </div>
    </div>
  );
}
