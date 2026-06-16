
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
  // Determine initial splash state: Show on refresh/navigate, hide on back/forward
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === 'undefined') return true;
    
    // Check navigation type to avoid splash on "Back"
    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (navEntries.length > 0 && navEntries[0].type === 'back_forward') {
      return false;
    }
    return true;
  });

  const [currentView, setCurrentView] = useState('home');
  const [selectedProduct, setSelectedProduct] = useState<ProductType>('Milk');
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [initialMemberId, setInitialMemberId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setActiveProfileId(storage.getActiveProfileId());
    
    // Set initial history state for the home page if none exists
    if (typeof window !== 'undefined' && !window.history.state) {
      window.history.replaceState({ view: 'home', product: 'Milk', memberId: null }, "", "");
    }
  }, []);

  // Listen for browser back/forward buttons
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state) {
        const { view, product, memberId } = event.state;
        setCurrentView(view || 'home');
        if (product) setSelectedProduct(product);
        setInitialMemberId(memberId || null);
      } else {
        setCurrentView('home');
        setInitialMemberId(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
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
    // If logging in (profile select), we can optionally show splash 
    // but per user request to avoid irritation, we keep it false if already false
  };

  const handleSplashComplete = () => {
    setShowSplash(false);
  };

  const navigateTo = (view: string, product?: ProductType, memberId?: string) => {
    const prod = product || selectedProduct;
    const mid = memberId || null;

    // Push to browser history so back button works
    if (typeof window !== 'undefined') {
      window.history.pushState({ view, product: prod, memberId: mid }, "", "");
    }

    if (product) setSelectedProduct(product);
    if (memberId) setInitialMemberId(memberId);
    else setInitialMemberId(null);
    setCurrentView(view);
  };

  const handleBackAction = () => {
    if (currentView !== 'home') {
      window.history.back();
    } else {
      setInitialMemberId(null);
      setCurrentView('home');
    }
  };

  const renderContent = () => {
    if (!activeProfileId && currentView !== 'accounts') {
      return <AccountManagement onBack={handleBackAction} onSelectProfile={handleSetProfile} />;
    }

    switch (currentView) {
      case 'home':
        return <Dashboard onNavigate={navigateTo} activeProfileId={activeProfileId!} />;
      case 'consumption':
        return <ConsumptionView onBack={handleBackAction} productType={selectedProduct} activeProfileId={activeProfileId!} />;
      case 'members':
        return (
          <MemberManagement 
            onBack={handleBackAction} 
            activeProfileId={activeProfileId!} 
            initialEditingMemberId={initialMemberId || undefined}
          />
        );
      case 'statements':
        return <StatementsView onBack={handleBackAction} onNavigate={navigateTo} activeProfileId={activeProfileId!} />;
      case 'import':
        return <ImportView onBack={handleBackAction} activeProfileId={activeProfileId!} />;
      case 'accounts':
        return <AccountManagement onBack={handleBackAction} onSelectProfile={handleSetProfile} />;
      case 'payments':
        return <PaymentView onBack={handleBackAction} activeProfileId={activeProfileId!} />;
      case 'bin':
        return <BinView onBack={handleBackAction} activeProfileId={activeProfileId!} />;
      case 'inventory':
        return <InventoryView onBack={handleBackAction} activeProfileId={activeProfileId!} />;
      default:
        return <Dashboard onNavigate={navigateTo} activeProfileId={activeProfileId!} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary/20">
      {showSplash && <Splash onComplete={handleSplashComplete} />}
      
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
