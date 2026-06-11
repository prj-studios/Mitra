
"use client"

import React, { useState, useRef } from 'react';
import { ArrowLeft, Upload, AlertCircle, FileText, FileCode, CheckCircle2 } from 'lucide-react';
import { storage } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import * as XLSX from 'xlsx';

interface ImportViewProps {
  onBack: () => void;
  activeProfileId: string;
}

export function ImportView({ onBack, activeProfileId }: ImportViewProps) {
  const [jsonInput, setJsonInput] = useState('');
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processImportedData = (data: any) => {
    let importedMembers = 0;
    let importedTxs = 0;

    if (data.members && Array.isArray(data.members)) {
      const currentMembers = storage.getMembers(activeProfileId);
      // Merge by ID to avoid duplicates if possible, or just append
      storage.saveMembers(activeProfileId, [...currentMembers, ...data.members]);
      importedMembers = data.members.length;
    }

    if (data.transactions && Array.isArray(data.transactions)) {
      const currentTxs = storage.getTransactions(activeProfileId);
      storage.saveTransactions(activeProfileId, [...currentTxs, ...data.transactions]);
      importedTxs = data.transactions.length;
    }

    return { importedMembers, importedTxs };
  };

  const handleTextImport = async () => {
    try {
      setImporting(true);
      const data = JSON.parse(jsonInput);
      const { importedMembers, importedTxs } = processImportedData(data);
      toast({ 
        title: "Import Successful", 
        description: `Imported ${importedMembers} members and ${importedTxs} transactions.` 
      });
      onBack();
    } catch (e) {
      toast({ variant: "destructive", title: "Invalid Data", description: "Please check your JSON format." });
    } finally {
      setImporting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    const extension = file.name.split('.').pop()?.toLowerCase();

    reader.onload = (event) => {
      try {
        setImporting(true);
        const result = event.target?.result;

        if (extension === 'json') {
          const data = JSON.parse(result as string);
          const { importedMembers, importedTxs } = processImportedData(data);
          toast({ title: "JSON Imported", description: `Merged ${importedMembers} members and ${importedTxs} records.` });
          onBack();
        } else if (extension === 'xlsx' || extension === 'xls') {
          const workbook = XLSX.read(result, { type: 'binary' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const data = XLSX.utils.sheet_to_json(worksheet);
          
          // Simple Excel structure expected: Name, Product, Date, QuantityMain, QuantitySub, Rate, Total
          // For now, let's treat Excel as a way to import transactions primarily
          const transactions = data.map((row: any, idx) => ({
            id: `imported-${Date.now()}-${idx}`,
            memberId: 'unknown', // Excel import would need pre-existing member matching in a full system
            productType: row.Product || 'Milk',
            date: row.Date || new Date().toISOString().split('T')[0],
            quantityMain: Number(row.QuantityMain) || 0,
            quantitySub: Number(row.QuantitySub) || 0,
            rate: Number(row.Rate) || 0,
            totalAmount: Number(row.Total) || 0
          }));

          processImportedData({ transactions });
          toast({ title: "Excel Imported", description: `Imported ${transactions.length} records.` });
          onBack();
        }
      } catch (err) {
        toast({ variant: "destructive", title: "File Error", description: "Could not read file format." });
      } finally {
        setImporting(false);
      }
    };

    if (extension === 'json') {
      reader.readAsText(file);
    } else {
      reader.readAsBinaryString(file);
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

      <div className="grid grid-cols-1 gap-4">
        <Button 
          variant="outline" 
          className="h-24 rounded-2xl border-dashed border-primary/30 flex flex-col space-y-2 hover:bg-primary/5"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="w-6 h-6 text-primary" />
          <div className="text-center">
            <span className="block font-bold text-sm">Upload Data File</span>
            <span className="text-[10px] text-muted-foreground">Supports .xlsx, .json</span>
          </div>
        </Button>
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept=".json,.xlsx,.xls" 
          onChange={handleFileUpload}
        />
      </div>

      <Alert className="bg-primary/5 border-primary/20 rounded-2xl">
        <AlertCircle className="h-4 w-4 text-primary" />
        <AlertTitle className="text-primary font-bold">Import Notice</AlertTitle>
        <AlertDescription className="text-xs">
          Importing data will merge records into your current active business account. Existing records with the same ID might be duplicated.
        </AlertDescription>
      </Alert>

      <div className="space-y-4 pt-4 border-t border-dashed">
        <div className="flex items-center space-x-2 text-muted-foreground">
          <FileCode className="w-4 h-4" />
          <span className="text-[10px] font-black uppercase tracking-widest">Manual JSON Input</span>
        </div>
        <Textarea 
          placeholder='{"members": [...], "transactions": [...]}' 
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          className="min-h-[200px] font-mono text-xs bg-white border-primary/10 focus:border-primary rounded-2xl"
        />
        <Button 
          onClick={handleTextImport} 
          disabled={importing || !jsonInput.trim()}
          className="w-full bg-primary hover:bg-primary/90 h-12 rounded-2xl shadow-lg shadow-primary/20 font-bold"
        >
          {importing ? 'Processing...' : 'Merge JSON Content'}
        </Button>
      </div>
    </div>
  );
}
