"use client"

import React, { useState, useRef } from 'react';
import { ArrowLeft, Upload, AlertCircle, FileText, FileCode, CheckCircle2, Database, Info, FileSpreadsheet, Download, Copy } from 'lucide-react';
import { storage } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import * as XLSX from 'xlsx';
import { cn } from '@/lib/utils';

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
    let duplicateTxs = 0;

    if (data.members && Array.isArray(data.members)) {
      const currentMembers = storage.getMembers(activeProfileId);
      const newMembers = [...currentMembers];
      data.members.forEach((m: any) => {
        if (!newMembers.find(em => em.id === m.id)) {
          newMembers.push(m);
          importedMembers++;
        }
      });
      storage.saveMembers(activeProfileId, newMembers);
    }

    if (data.transactions && Array.isArray(data.transactions)) {
      const currentTxs = storage.getTransactions(activeProfileId);
      const newTxs = [...currentTxs];
      data.transactions.forEach((t: any) => {
        const existing = currentTxs.find(et => et.id === t.id);
        if (existing) {
          // Add as duplicate record
          newTxs.push({
            ...t,
            id: `${t.id}-dup-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            isDuplicate: true,
            originalId: t.id
          });
          duplicateTxs++;
        } else {
          newTxs.push(t);
          importedTxs++;
        }
      });
      storage.saveTransactions(activeProfileId, newTxs);
    }

    if (data.payments && Array.isArray(data.payments)) {
      const currentPayments = storage.getPayments(activeProfileId);
      const newPayments = [...currentPayments];
      data.payments.forEach((p: any) => {
        const existing = currentPayments.find(ep => ep.id === p.id);
        if (existing) {
          newPayments.push({
            ...p,
            id: `${p.id}-dup-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            isDuplicate: true,
            originalId: p.id
          });
        } else {
          newPayments.push(p);
        }
      });
      storage.savePayments(activeProfileId, newPayments);
    }

    return { importedMembers, importedTxs, duplicateTxs };
  };

  const handleTextImport = async () => {
    try {
      setImporting(true);
      const data = JSON.parse(jsonInput);
      const { importedMembers, importedTxs, duplicateTxs } = processImportedData(data);
      toast({ 
        title: "Import Successful", 
        description: `Imported ${importedMembers} members, ${importedTxs} new records, and found ${duplicateTxs} duplicates.` 
      });
      setJsonInput('');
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
          const { importedMembers, importedTxs, duplicateTxs } = processImportedData(data);
          toast({ title: "JSON Imported", description: `Merged ${importedMembers} members, ${importedTxs} records. ${duplicateTxs} duplicates flagged.` });
          onBack();
        } else if (extension === 'xlsx' || extension === 'xls') {
          const dataBuffer = result as ArrayBuffer;
          const workbook = XLSX.read(dataBuffer, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const data = XLSX.utils.sheet_to_json(worksheet);
          
          const transactions = data.map((row: any, idx) => ({
            id: `imported-${Date.now()}-${idx}`,
            memberId: 'unknown', 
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
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };

    if (extension === 'json') {
      reader.readAsText(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background pb-24">
      <div className="bg-primary text-white p-6 rounded-b-[2.5rem] shadow-xl sticky top-0 z-30">
        <div className="flex items-center space-x-4 mb-6">
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 h-10 w-10 rounded-full" onClick={onBack}>
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <h2 className="text-2xl font-headline font-black">Import Center</h2>
        </div>
        <div className="bg-white/10 p-4 rounded-3xl border border-white/20 backdrop-blur-sm">
          <p className="text-[10px] uppercase font-black tracking-widest text-white/60 mb-1">Local Ledger</p>
          <div className="flex items-center space-x-2">
            <Database className="w-5 h-5 text-accent" />
            <span className="font-bold">Merging into your active route</span>
          </div>
        </div>
      </div>

      <div className="px-4 py-8 space-y-8 animate-in fade-in duration-500">
        <section className="space-y-4">
          <div className="flex items-center space-x-2 px-1">
            <Download className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-headline font-black text-foreground">File Upload</h3>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="group flex flex-col items-center justify-center p-6 bg-white border-2 border-dashed border-primary/20 rounded-[2rem] hover:border-primary/40 hover:bg-primary/5 transition-all active:scale-95"
            >
              <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl mb-3 group-hover:scale-110 transition-transform">
                <FileSpreadsheet className="w-8 h-8" />
              </div>
              <span className="font-black text-xs tracking-tight">Excel (.xlsx)</span>
            </button>
            
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="group flex flex-col items-center justify-center p-6 bg-white border-2 border-dashed border-primary/20 rounded-[2rem] hover:border-primary/40 hover:bg-primary/5 transition-all active:scale-95"
            >
              <div className="p-4 bg-amber-50 text-amber-600 rounded-2xl mb-3 group-hover:scale-110 transition-transform">
                <FileCode className="w-8 h-8" />
              </div>
              <span className="font-black text-xs tracking-tight">JSON Data</span>
            </button>
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept=".json,.xlsx,.xls" 
            onChange={handleFileUpload}
          />
        </section>

        <Alert className="bg-primary/5 border-primary/20 rounded-[2rem] p-6">
          <Info className="h-5 w-5 text-primary" />
          <AlertTitle className="text-primary font-black ml-2 mb-2">Import Safeguard</AlertTitle>
          <AlertDescription className="text-xs font-medium leading-relaxed opacity-70">
            Importing data will merge records. If a duplicate entry is detected, it will be flagged and shown in reports with a special symbol for comparison.
          </AlertDescription>
        </Alert>

        <section className="space-y-4 pt-4 border-t border-dashed">
          <div className="flex items-center space-x-2 px-1">
            <FileText className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-headline font-black text-foreground">Manual Paste</h3>
          </div>
          
          <div className="relative">
            <Textarea 
              placeholder='Paste your JSON backup data here...' 
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              className="min-h-[250px] font-mono text-xs p-6 bg-white border-primary/10 focus:ring-primary focus:border-primary rounded-[2rem] shadow-sm resize-none"
            />
            {jsonInput && (
              <div className="absolute bottom-4 right-4 animate-in fade-in duration-300">
                <CheckCircle2 className="w-6 h-6 text-accent opacity-40" />
              </div>
            )}
          </div>
          
          <Button 
            onClick={handleTextImport} 
            disabled={importing || !jsonInput.trim()}
            className="w-full h-16 rounded-3xl bg-primary hover:bg-primary/90 text-white font-black text-xl shadow-xl shadow-primary/20 transition-all active:scale-95"
          >
            {importing ? 'Processing Ledger...' : (
              <>
                <CheckCircle2 className="w-6 h-6 mr-3" /> Merge JSON Records
              </>
            )}
          </Button>
        </section>
      </div>
    </div>
  );
}