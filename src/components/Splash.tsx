
"use client"

import React, { useEffect } from 'react';
import { Milk } from 'lucide-react';

export function Splash({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 2500); // Slightly faster splash for better feel
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background animate-in fade-in duration-500">
      <div className="relative mb-8">
        <div className="p-8 bg-primary/5 rounded-full ring-4 ring-primary/10">
          <Milk className="w-24 h-24 text-primary" strokeWidth={1.5} />
        </div>
        {/* Animated milk drops */}
        <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
          <div className="w-2 h-4 bg-primary/40 rounded-full milk-drop" style={{ animationDelay: '0.2s' }}></div>
          <div className="w-2 h-4 bg-primary/60 rounded-full milk-drop" style={{ animationDelay: '0.5s' }}></div>
          <div className="w-2 h-4 bg-primary/20 rounded-full milk-drop" style={{ animationDelay: '0.8s' }}></div>
        </div>
      </div>
      
      <div className="text-center animate-in slide-in-from-bottom-4 duration-700">
        <h1 className="text-4xl font-headline font-bold text-primary tracking-tight">
          MILK <span className="text-foreground">Mitra</span>
        </h1>
        <p className="mt-2 text-muted-foreground font-medium">Your Local Dairy Partner</p>
      </div>

      <div className="absolute bottom-12 text-center opacity-40">
        <p className="text-sm font-medium text-muted-foreground">
          Developed by <span className="text-primary font-bold">RJ Studios</span>
        </p>
      </div>
    </div>
  );
}
