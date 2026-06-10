
"use client"

import React from 'react';
import { Milk, Droplets, Package, ShoppingBasket, ArrowRight, UserPlus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface DashboardProps {
  onNavigate: (view: string) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const products = [
    { name: 'Dudh (Milk)', icon: Milk, color: 'text-primary', bg: 'bg-primary/10', action: 'consumption' },
    { name: 'Paneer', icon: Package, color: 'text-orange-500', bg: 'bg-orange-50', action: 'paneer' },
    { name: 'Ghee', icon: Droplets, color: 'text-yellow-600', bg: 'bg-yellow-50', action: 'ghee' },
    { name: 'Dahi', icon: ShoppingBasket, color: 'text-blue-400', bg: 'bg-blue-50', action: 'dahi' },
  ];

  return (
    <div className="px-4 py-6 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-headline font-bold text-foreground">Our Products</h2>
          <Button variant="ghost" size="sm" className="text-primary font-bold">See All</Button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {products.map((p) => (
            <Card key={p.name} className="border-none shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => onNavigate(p.action)}>
              <CardContent className="p-6 flex flex-col items-center text-center">
                <div className={`${p.bg} p-4 rounded-2xl mb-4`}>
                  <p.icon className={`w-8 h-8 ${p.color}`} />
                </div>
                <h3 className="font-headline font-semibold text-sm">{p.name}</h3>
                <ArrowRight className="w-4 h-4 mt-2 text-muted-foreground opacity-50" />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-primary/5 p-6 rounded-3xl border border-primary/10">
        <h2 className="text-lg font-headline font-bold text-primary mb-2">Quick Actions</h2>
        <div className="grid grid-cols-1 gap-3">
          <Button variant="outline" className="justify-start h-12 border-primary/20 text-foreground" onClick={() => onNavigate('members')}>
            <UserPlus className="w-5 h-5 mr-3 text-primary" /> Add New Member
          </Button>
          <Button variant="outline" className="justify-start h-12 border-primary/20 text-foreground" onClick={() => onNavigate('statements')}>
            <Package className="w-5 h-5 mr-3 text-primary" /> Monthly Statement
          </Button>
        </div>
      </section>

      <section>
        <Card className="border-none bg-accent/10 shadow-none">
          <CardContent className="p-6">
            <h3 className="text-accent font-headline font-bold text-lg mb-1">Today's Summary</h3>
            <p className="text-sm text-muted-foreground mb-4">You have recorded 12 deliveries so far.</p>
            <div className="flex items-center space-x-4">
              <div className="bg-white px-4 py-2 rounded-xl shadow-sm">
                <p className="text-[10px] uppercase font-bold text-muted-foreground">Total Milk</p>
                <p className="text-lg font-bold text-foreground">45.5 L</p>
              </div>
              <div className="bg-white px-4 py-2 rounded-xl shadow-sm">
                <p className="text-[10px] uppercase font-bold text-muted-foreground">Collected</p>
                <p className="text-lg font-bold text-accent">₹2,730</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
