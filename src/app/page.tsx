"use client"

import React, { useState, useEffect, useRef } from 'react';
import { Splash } from '@/components/Splash';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import { Dashboard } from '@/components/Dashboard';
import { ConsumptionView } from '@/components/ConsumptionView';
import { MemberManagement } from '@/components/MemberManagement';
import { StatementsView } from '@/components/StatementsView';
import { ImportView } from '@/components/ImportDataView';
import { AccountManagement } from '@/components/AccountManagement';
import { PaymentView } from '@/components/PaymentView';
import { BinView } from '@/components/BinView';
import { InventoryView } from '@/components/InventoryView';
import { Toaster } from '@/components/ui/toaster';
import { ProductType, storage } from '@/lib/storage';

export default function Home() {
  const [showSplash, setShowSplash] = useState(true);
  const [currentView, setCurrentView] = useState('home');
  const [selectedProduct, setSelectedProduct] = useState<ProductType>('Milk');
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [initialMemberId, setInitialMemberId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setActiveProfileId(storage.getActiveProfileId());
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo(0, 0);
    }
    window.scrollTo(0, 0);
  }, [currentView]);

  const handleSetProfile = (id: string | null) => {
    setActiveProfileId(id);
    storage.setActiveProfileId(id);
  };

  if (showSplash) {
    return <Splash onComplete={() => setShowSplash(false)} />;
  }

  const navigateTo = (view: string, product?: ProductType, memberId?: string) => {
    if (product) setSelectedProduct(product);
    if (memberId) setInitialMemberId(memberId);
    else setInitialMemberId(null);
    setCurrentView(view);
  };

  const renderContent = () => {
    const onBack = () => {
      setInitialMemberId(null);
      setCurrentView('home');
    };
    
    if (!activeProfileId && currentView !== 'accounts') {
      return <AccountManagement onBack={onBack} onSelectProfile={handleSetProfile} />;
    }

    switch (currentView) {
      case 'home':
        return <Dashboard onNavigate={navigateTo} activeProfileId={activeProfileId!} />;
      case 'consumption':
        return <ConsumptionView onBack={onBack} productType={selectedProduct} activeProfileId={activeProfileId!} />;
      case 'members':
        return (
          <MemberManagement 
            onBack={onBack} 
            activeProfileId={activeProfileId!} 
            initialEditingMemberId={initialMemberId || undefined}
          />
        );
      case 'statements':
        return <StatementsView onBack={onBack} onNavigate={navigateTo} activeProfileId={activeProfileId!} />;
      case 'import':
        return <ImportView onBack={onBack} activeProfileId={activeProfileId!} />;
      case 'accounts':
        return <AccountManagement onBack={onBack} onSelectProfile={handleSetProfile} />;
      case 'payments':
        return <PaymentView onBack={onBack} activeProfileId={activeProfileId!} />;
      case 'bin':
        return <BinView onBack={onBack} activeProfileId={activeProfileId!} />;
      case 'inventory':
        return <InventoryView onBack={onBack} activeProfileId={activeProfileId!} />;
      default:
        return <Dashboard onNavigate={navigateTo} activeProfileId={activeProfileId!} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary/20">
      <AppHeader onMenuClick={(view) => navigateTo(view)} />
      
      <main ref={scrollRef} className="flex-1 pb-12 overflow-y-auto scroll-smooth">
        <div className="container mx-auto max-w-md">
          {renderContent()}
        </div>
      </main>

      <AppFooter />
      <Toaster />
    </div>
  );
}