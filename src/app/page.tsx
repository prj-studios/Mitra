
"use client"

import React, { useState, useEffect } from 'react';
import { Splash } from '@/components/Splash';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import { Dashboard } from '@/components/Dashboard';
import { ConsumptionView } from '@/components/ConsumptionView';
import { MemberManagement } from '@/components/MemberManagement';
import { StatementsView } from '@/components/StatementsView';
import { ImportView } from '@/components/ImportDataView';
import { AccountManagement } from '@/components/AccountManagement';
import { AuthView } from '@/components/AuthView';
import { Toaster } from '@/components/ui/toaster';
import { ProductType } from '@/lib/storage';
import { useUser } from '@/firebase';

export default function Home() {
  const { user, loading } = useUser();
  const [showSplash, setShowSplash] = useState(true);
  const [currentView, setCurrentView] = useState('home');
  const [selectedProduct, setSelectedProduct] = useState<ProductType>('Milk');
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

  useEffect(() => {
    // Attempt to load last active profile from local storage as a hint
    const saved = localStorage.getItem('milkmitra_active_profile_id');
    if (saved) setActiveProfileId(saved);
  }, []);

  const handleSetProfile = (id: string) => {
    setActiveProfileId(id);
    localStorage.setItem('milkmitra_active_profile_id', id);
  };

  if (showSplash) {
    return <Splash onComplete={() => setShowSplash(false)} />;
  }

  if (loading) return null;

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <AuthView />
        <Toaster />
      </div>
    );
  }

  const navigateTo = (view: string, product?: ProductType) => {
    if (product) setSelectedProduct(product);
    setCurrentView(view);
  };

  const renderContent = () => {
    const onBack = () => setCurrentView('home');
    
    if (!activeProfileId && currentView !== 'accounts') {
      return <AccountManagement onBack={onBack} onSelectProfile={handleSetProfile} />;
    }

    switch (currentView) {
      case 'home':
        return <Dashboard onNavigate={navigateTo} activeProfileId={activeProfileId!} />;
      case 'consumption':
        return <ConsumptionView onBack={onBack} productType={selectedProduct} activeProfileId={activeProfileId!} />;
      case 'members':
        return <MemberManagement onBack={onBack} activeProfileId={activeProfileId!} />;
      case 'statements':
        return <StatementsView onBack={onBack} activeProfileId={activeProfileId!} />;
      case 'import':
        return <ImportView onBack={onBack} activeProfileId={activeProfileId!} />;
      case 'accounts':
        return <AccountManagement onBack={onBack} onSelectProfile={handleSetProfile} />;
      default:
        return <Dashboard onNavigate={navigateTo} activeProfileId={activeProfileId!} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary/20">
      <AppHeader onMenuClick={setCurrentView} />
      
      <main className="flex-1 pb-12 overflow-y-auto">
        <div className="container mx-auto max-w-md">
          {renderContent()}
        </div>
      </main>

      <AppFooter />
      <Toaster />
    </div>
  );
}
