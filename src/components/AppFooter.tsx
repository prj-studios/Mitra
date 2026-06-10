
"use client"

import React from 'react';
import { Heart } from 'lucide-react';

export function AppFooter() {
  return (
    <footer className="w-full py-6 mt-auto border-t border-primary/5 bg-white/50 text-center">
      <p className="text-sm text-muted-foreground font-medium flex items-center justify-center">
        Developed with <Heart className="w-3 h-3 mx-1 text-accent fill-accent" /> by <span className="ml-1 font-bold text-primary">RJ Studios</span>
      </p>
    </footer>
  );
}
