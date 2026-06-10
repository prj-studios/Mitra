
"use client"

import React, { useState } from 'react';
import { useAuth } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Milk, LogIn, UserPlus } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

export function AuthView() {
  const auth = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        toast({ title: "Welcome Back", description: "Successfully logged into Milk Mitra." });
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
        toast({ title: "Account Created", description: "Your secure cloud space is ready." });
      }
    } catch (error: any) {
      toast({ 
        variant: "destructive", 
        title: "Auth Error", 
        description: error.message || "Something went wrong." 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-none shadow-2xl rounded-3xl overflow-hidden">
        <div className="bg-primary p-8 flex flex-col items-center text-white">
          <div className="bg-white/20 p-4 rounded-full mb-4">
            <Milk className="w-12 h-12" />
          </div>
          <h1 className="text-3xl font-headline font-bold">Milk Mitra</h1>
          <p className="text-white/80 text-sm mt-2">Your Cloud Dairy Partner</p>
        </div>
        
        <CardHeader className="space-y-1 pt-8">
          <CardTitle className="text-2xl text-center">
            {isLogin ? 'Welcome Back' : 'Get Started'}
          </CardTitle>
          <CardDescription className="text-center">
            {isLogin ? 'Log in to sync your dairy data' : 'Create an account to start tracking'}
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-muted-foreground ml-1">Email Address</label>
              <Input 
                type="email" 
                placeholder="name@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="rounded-xl h-12"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-muted-foreground ml-1">Password</label>
              <Input 
                type="password" 
                placeholder="••••••••" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="rounded-xl h-12"
              />
            </div>
            <Button className="w-full h-12 rounded-xl text-lg font-bold mt-2" type="submit" disabled={loading}>
              {loading ? 'Processing...' : isLogin ? (
                <>
                  <LogIn className="w-5 h-5 mr-2" /> Log In
                </>
              ) : (
                <>
                  <UserPlus className="w-5 h-5 mr-2" /> Sign Up
                </>
              )}
            </Button>
          </form>
          
          <div className="mt-6 text-center">
            <Button variant="link" className="text-primary font-bold" onClick={() => setIsLogin(!isLogin)}>
              {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Log In"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
