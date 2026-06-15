"use client"

import React from 'react';
import { Menu, Milk, Heart, Trash2, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface AppHeaderProps {
  onMenuClick: (view: string) => void;
}

export function AppHeader({ onMenuClick }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-primary/10 shadow-sm">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-primary/10 p-2 rounded-lg">
            <Milk className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-headline font-bold text-foreground">
              Milk <span className="text-primary">Mitra</span>
            </h1>
            <p className="text-[10px] text-muted-foreground flex items-center">
              Developed with <Heart className="w-2.5 h-2.5 mx-1 text-accent fill-accent" /> by RJ Studios
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-1">
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary transition-colors" onClick={() => onMenuClick('import')}>
            <Download className="w-5 h-5" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="text-primary">
                <Menu className="w-6 h-6" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={() => onMenuClick('home')}>Home Dashboard</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMenuClick('accounts')}>Accounts Summary</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMenuClick('consumption')}>Daily Consumption</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMenuClick('members')}>Member List</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMenuClick('statements')}>Generate Reports</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMenuClick('import')}>Import Data</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMenuClick('bin')}>Recycle Bin</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}