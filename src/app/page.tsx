
"use client"

import React, { useState, useEffect } from 'react';
import { Splash } from '@/components/Splash';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import { Dashboard } from '@/components/Dashboard';
import { ConsumptionView } from '@/components/ConsumptionView';
import { MemberManagement } from '@/components/MemberManagement';
import { StatementsView } from '@/components/StatementsView';
import { Toaster } from '@/components/ui/toaster';

export default function Home() {
  const [showSplash, setShowSplash] = useState(true);
  const [currentView, setCurrentView] = useState('home');

  // Simple hydration fix
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  if (showSplash) {
    return <Splash onComplete={() => setShowSplash(false)} />;
  }

  const renderContent = () => {
    const onBack = () => setCurrentView('home');
    
    switch (currentView) {
      case 'home':
        return <Dashboard onNavigate={setCurrentView} />;
      case 'consumption':
        return <ConsumptionView onBack={onBack} />;
      case 'members':
        return <MemberManagement onBack={onBack} />;
      case 'statements':
      case 'accounts':
        return <StatementsView onBack={onBack} />;
      default:
        return <Dashboard onNavigate={setCurrentView} />;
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
