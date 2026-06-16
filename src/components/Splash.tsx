
"use client"

import React, { useEffect } from 'react';
import { Milk, Droplets, Sparkles, Heart } from 'lucide-react';

export function Splash({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 2800); // Perfect duration for the sequence
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background overflow-hidden">
      {/* Background Decorative Elements */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl opacity-50" />
      <div className="absolute top-1/4 right-1/4 w-32 h-32 bg-accent/10 rounded-full blur-2xl animate-float" />
      <div className="absolute bottom-1/4 left-1/4 w-40 h-40 bg-primary/10 rounded-full blur-2xl animate-float" style={{ animationDelay: '1s' }} />

      {/* Main Content Container */}
      <div className="relative flex flex-col items-center z-10">
        {/* Ripple Effects */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-24 h-24 rounded-full border-2 border-primary/20 animate-ripple" />
          <div className="w-24 h-24 rounded-full border-2 border-primary/10 animate-ripple" style={{ animationDelay: '0.5s' }} />
          <div className="w-24 h-24 rounded-full border-2 border-primary/5 animate-ripple" style={{ animationDelay: '1s' }} />
        </div>

        {/* Icon Container */}
        <div className="relative mb-10 animate-milk-drop">
          <div className="p-10 glass-morphism rounded-[2.5rem] shadow-2xl shadow-primary/10 animate-float">
            <div className="relative">
              <Milk className="w-28 h-28 text-primary" strokeWidth={1.2} />
              <Sparkles className="absolute -top-2 -right-2 w-8 h-8 text-accent animate-pulse" />
              <Droplets className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-10 h-10 text-primary/40 animate-bounce" style={{ animationDuration: '2s' }} />
            </div>
          </div>
        </div>

        {/* Text Sequence */}
        <div className="text-center space-y-4">
          <div className="animate-text-reveal" style={{ animationDelay: '0.5s' }}>
            <h1 className="text-5xl font-headline font-black tracking-tighter">
              <span className="text-primary">MILK</span>
              <span className="text-foreground ml-3">Mitra</span>
            </h1>
          </div>
          
          <div className="animate-text-reveal opacity-0" style={{ animationDelay: '0.9s' }}>
            <div className="flex items-center justify-center space-x-2 text-muted-foreground font-bold tracking-widest text-[10px] uppercase">
              <span className="w-8 h-[1px] bg-primary/20"></span>
              <span>Daily Dairy Management</span>
              <span className="w-8 h-[1px] bg-primary/20"></span>
            </div>
          </div>
        </div>

        {/* Modern Progress Bar */}
        <div className="mt-16 w-48 h-1 bg-primary/5 rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full animate-progress shadow-[0_0_10px_rgba(23,109,186,0.5)]" />
        </div>
      </div>

      {/* Footer Branding - Anchored to bottom to avoid intersection */}
      <div className="absolute bottom-12 flex flex-col items-center animate-text-reveal opacity-0" style={{ animationDelay: '1.2s' }}>
        <p className="text-xs font-black text-muted-foreground/60 uppercase tracking-[0.2em] flex items-center">
          Crafted with <Heart className="w-3 h-3 mx-2 text-accent fill-accent" /> by
        </p>
        <p className="mt-1 text-primary font-black text-lg tracking-tight">RJ Studios</p>
      </div>
    </div>
  );
}
