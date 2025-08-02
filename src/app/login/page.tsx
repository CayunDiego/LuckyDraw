"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebaseAuth } from '@/lib/hooks/useFirebaseAuth';
import LoginButton from '@/components/auth/LoginButton';
import AppLogo from '@/components/shared/AppLogo';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';

export default function LoginPage() {
  const { user, loading } = useFirebaseAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.push('/admin');
    }
  }, [user, loading, router]);

  if (loading || (!loading && user)) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <p>Cargando...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background to-secondary/30 p-4">
      <div className="absolute inset-0 overflow-hidden z-0">
        <Image 
          src="https://picsum.photos/seed/loginbg/1920/1080" 
          alt="Fondo abstracto" 
          fill
          sizes="100vw"
          style={{ objectFit: "cover" }}
          className="opacity-20 blur-sm"
          data-ai-hint="abstract pattern"
          priority
        />
      </div>
      <Card className="w-full max-w-md shadow-2xl z-10 border-2 border-primary/20">
        <CardHeader className="text-center">
          <div className="mx-auto mb-6">
            <AppLogo iconSize={8} textSize="text-2xl" />
          </div>
          <CardTitle className="text-3xl font-bold text-primary">Acceso Administrador</CardTitle>
          <CardDescription className="text-foreground/80">
            Accede a tu panel para gestionar los sorteos.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center space-y-6 p-8">
          <p className="text-sm text-muted-foreground">
            Por favor, inicia sesión con tu cuenta de Google para continuar.
          </p>
          <LoginButton />
          <p className="text-xs text-muted-foreground/70 mt-4">
            Solo los administradores autorizados pueden acceder al panel.
          </p>
        </CardContent>
      </Card>
       <footer className="mt-8 text-sm text-foreground/60 z-10">
        <p>&copy; {new Date().getFullYear()} LuckyDraw Manager.</p>
      </footer>
    </div>
  );
}
