"use client";

import Link from 'next/link';
import { useFirebaseAuth } from '@/lib/hooks/useFirebaseAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PlusCircle, ListChecks } from 'lucide-react';
import Image from 'next/image';

// This page will be enhanced to list existing lotteries.
export default function AdminDashboardPage() {
  const { user } = useFirebaseAuth();

  return (
    <div className="space-y-8">
      <Card className="shadow-lg border-primary/20">
        <CardHeader>
          <CardTitle className="text-3xl font-bold text-primary">Panel de Administración</CardTitle>
          <CardDescription>¡Bienvenido, {user?.displayName || 'Administrador'}! Gestiona tus sorteos aquí.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-6">
            Desde este panel, puedes crear nuevos sorteos, ver los activos y gestionar las solicitudes de los participantes.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Link href="/admin/create-lottery" passHref>
              <Card className="hover:shadow-xl transition-shadow cursor-pointer h-full flex flex-col bg-gradient-to-br from-card to-accent/10">
                <CardHeader className="flex-row items-center space-x-4 pb-2">
                  <PlusCircle className="h-10 w-10 text-primary" />
                  <div>
                    <CardTitle className="text-xl">Crear Nuevo Sorteo</CardTitle>
                    <CardDescription>Configura un nuevo sorteo.</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="flex-grow flex items-center justify-center">
                  <Image 
                    src="https://picsum.photos/seed/createlottery/300/200" 
                    alt="Crear sorteo" 
                    width={300} 
                    height={200} 
                    className="rounded-md object-cover"
                    data-ai-hint="ticket creation" 
                    priority
                  />
                </CardContent>
              </Card>
            </Link>
            <Link href="/admin/manage-lotteries" passHref> {/* This link will be implemented later */}
              <Card className="hover:shadow-xl transition-shadow cursor-pointer h-full flex flex-col bg-gradient-to-br from-card to-secondary/10">
                <CardHeader className="flex-row items-center space-x-4 pb-2">
                  <ListChecks className="h-10 w-10 text-primary" />
                  <div>
                    <CardTitle className="text-xl">Gestionar Sorteos</CardTitle>
                    <CardDescription>Ver y editar sorteos existentes.</CardDescription>
                  </div>
                </CardHeader>
                 <CardContent className="flex-grow flex items-center justify-center">
                   <Image 
                    src="https://picsum.photos/seed/managelottery/300/200" 
                    alt="Gestionar sorteos" 
                    width={300} 
                    height={200} 
                    className="rounded-md object-cover"
                    data-ai-hint="list tasks"
                    priority
                  />
                </CardContent>
              </Card>
            </Link>
          </div>
        </CardContent>
      </Card>
      
      <Card className="shadow-lg border-border">
        <CardHeader>
          <CardTitle>Estadísticas Rápidas</CardTitle>
          <CardDescription>Resumen de tus actividades de sorteos (próximamente).</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-3xl font-bold text-primary">0</p>
              <p className="text-sm text-muted-foreground">Sorteos Activos</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-primary">0</p>
              <p className="text-sm text-muted-foreground">Solicitudes Pendientes</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-primary">0</p>
              <p className="text-sm text-muted-foreground">Números Vendidos</p>
            </div>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
