// src/app/lottery/explore/page.tsx
"use client";

import Link from "next/link";
import { ArrowLeft, Search, Loader2, AlertTriangle, ListX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useGetLotteries } from "@/lib/hooks/useLotteryQueries";
import LotteryCard from "@/components/lottery/LotteryCard";

// Removed QueryClientProvider and local queryClient instantiation

export default function ExploreLotteriesPage() {
  const { data: lotteries, isLoading, isError, error } = useGetLotteries();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <Button variant="outline" asChild>
          <Link href="/">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al Inicio
          </Link>
        </Button>
      </div>

      <Card className="shadow-xl border-primary/20 rounded-lg overflow-hidden bg-card">
        <CardHeader className="bg-gradient-to-r from-primary/10 to-accent/10 p-6">
          <CardTitle className="text-3xl font-bold text-primary flex items-center">
            <Search className="mr-3 h-8 w-8" />
            Explorar Sorteos
          </CardTitle>
          <CardDescription className="text-foreground/80">
            Aquí encontrarás los sorteos disponibles para participar. ¡Mucha suerte!
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          {isLoading && (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
              <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
              <p className="text-lg">Cargando sorteos...</p>
            </div>
          )}

          {isError && error && (
            <div className="flex flex-col items-center justify-center py-10 text-destructive bg-destructive/10 p-6 rounded-md">
              <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
              <p className="text-lg font-semibold">Error al Cargar Sorteos</p>
              <p className="text-sm">{error.message}</p>
            </div>
          )}

          {!isLoading && !isError && lotteries && lotteries.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <ListX className="h-16 w-16 text-primary/50 mb-6" />
              <p className="text-2xl font-semibold mb-2">No hay sorteos disponibles</p>
              <p className="text-md">Por favor, vuelve a intentarlo más tarde.</p>
            </div>
          )}

          {!isLoading && !isError && lotteries && lotteries.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {lotteries.map((lottery, index) => (
                <LotteryCard key={lottery.id} lottery={lottery} priority={index < 3} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
