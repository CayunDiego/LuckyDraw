// src/app/lottery/[id]/page.tsx
"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Loader2, AlertTriangle, Gift, Ticket, MessageSquare, Info, ShoppingCart, BadgeDollarSign, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetLotteryById, useGetLotteryNumbers } from "@/lib/hooks/useLotteryQueries";
import NumberGrid from "@/components/lottery/NumberGrid";
import RequestNumberDialog from "@/components/lottery/RequestNumberDialog"; 
import { Skeleton } from "@/components/ui/skeleton";
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { useState, useMemo } from "react";
import type { LotteryNumber as LotteryNumberType } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";

const MAX_SELECTED_NUMBERS = 5;

export default function LotteryDetailPage() {
  const params = useParams();
  const router = useRouter();
  const lotteryId = typeof params.id === "string" ? params.id : undefined;
  const { toast } = useToast();

  const { data: lottery, isLoading: isLoadingLottery, isError: isErrorLottery, error: errorLottery } = useGetLotteryById(lotteryId);
  const { data: lotteryNumbersData, isLoading: isLoadingNumbers, isError: isErrorNumbers, error: errorNumbers, refetch: refetchNumbers } = useGetLotteryNumbers(lotteryId);

  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);

  const availableNumbersMap = useMemo(() => {
    const map = new Map<number, LotteryNumberType>();
    if (lotteryNumbersData) {
      lotteryNumbersData.forEach(num => {
        if (num.status === 'available') {
          map.set(num.numberValue, num);
        }
      });
    }
    return map;
  }, [lotteryNumbersData]);


  const handleNumberToggle = (numberValue: number) => {
    const numData = lotteryNumbersData?.find(n => n.numberValue === numberValue);
    const isAvailable = !numData || numData.status === 'available';

    setSelectedNumbers(prevSelected => {
      if (prevSelected.includes(numberValue)) {
        return prevSelected.filter(n => n !== numberValue);
      } else {
        if (!isAvailable) {
          toast({ title: "Número no disponible", description: `El número ${numberValue} no está disponible para selección.`, variant: "destructive" });
          return prevSelected;
        }
        if (prevSelected.length < MAX_SELECTED_NUMBERS) {
          return [...prevSelected, numberValue];
        } else {
          toast({ title: "Límite alcanzado", description: `Puedes seleccionar hasta ${MAX_SELECTED_NUMBERS} números.`, variant: "default" });
          return prevSelected;
        }
      }
    });
  };

  const handleOpenRequestDialog = () => {
    if (selectedNumbers.length === 0) {
        toast({ title: "Ningún número seleccionado", description: "Por favor, selecciona al menos un número.", variant: "default" });
        return;
    }
    if (selectedNumbers.length > MAX_SELECTED_NUMBERS) {
      toast({ title: "Límite Excedido", description: `Solo puedes seleccionar hasta ${MAX_SELECTED_NUMBERS} números. Actualmente tienes ${selectedNumbers.length}.`, variant: "destructive" });
      return;
    }
    setIsRequestDialogOpen(true);
  };
  
  const handleNumbersRequested = () => {
    setSelectedNumbers([]); 
    setIsRequestDialogOpen(false);
    refetchNumbers(); 
  };


  if (isLoadingLottery || isLoadingNumbers) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Skeleton className="h-10 w-36" />
        </div>
        <Card className="shadow-lg border-primary/20">
          <CardHeader>
            <Skeleton className="h-8 w-3/4 mb-2" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-6 p-6">
            <Skeleton className="h-64 w-full rounded-md" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div>
              <Skeleton className="h-6 w-1/4 mb-2" />
              <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
                {Array.from({ length: 20 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-md" />
                ))}
              </div>
            </div>
            <div className="flex justify-center mt-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isErrorLottery || isErrorNumbers) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <AlertTriangle className="h-16 w-16 text-destructive mx-auto mb-4" />
        <h2 className="text-2xl font-semibold text-destructive mb-2">Error al cargar el sorteo</h2>
        <p className="text-muted-foreground mb-4">
          {errorLottery?.message || errorNumbers?.message || "No se pudo obtener la información del sorteo."}
        </p>
        <Button onClick={() => router.push("/lottery/explore")}>Volver a Explorar Sorteos</Button>
      </div>
    );
  }

  if (!lottery) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <Info className="h-16 w-16 text-primary mx-auto mb-4" />
        <h2 className="text-2xl font-semibold mb-2">Sorteo no encontrado</h2>
        <p className="text-muted-foreground mb-4">El sorteo que buscas no existe o fue eliminado.</p>
        <Button onClick={() => router.push("/lottery/explore")}>Volver a Explorar Sorteos</Button>
      </div>
    );
  }
  
  const formattedCreatedAt = lottery.createdAt && typeof lottery.createdAt === 'string'
    ? format(parseISO(lottery.createdAt), "PPPp", { locale: es })
    : 'Fecha desconocida';

  const formattedDrawDate = lottery.drawDate && typeof lottery.drawDate === 'string'
    ? format(parseISO(lottery.drawDate), "PPP", { locale: es })
    : 'No definida';

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <Button variant="outline" asChild>
          <Link href="/lottery/explore">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a Explorar
          </Link>
        </Button>
      </div>

      <Card className="shadow-xl border-primary/20 rounded-lg overflow-hidden bg-card">
        <CardHeader className="p-0">
           {lottery.imageUrl && (
            <div className="relative w-full h-64 md:h-80">
              <Image
                src={lottery.imageUrl}
                alt={lottery.title}
                fill
                sizes="100vw"
                style={{ objectFit: 'cover' }}
                className="bg-muted"
                priority
                data-ai-hint={lottery.title.substring(0,20)}
              />
            </div>
          )}
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="border-b border-border pb-6 mb-6">
            <CardTitle className="text-4xl font-extrabold text-primary tracking-tight mb-2">{lottery.title}</CardTitle>
            <CardDescription className="text-md text-muted-foreground">
              Publicado el: {formattedCreatedAt}
            </CardDescription>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            <div className="space-y-3">
              <h3 className="text-xl font-semibold text-foreground flex items-center"><Gift className="mr-2 h-5 w-5 text-primary" />Premios del Sorteo:</h3>
              <ul className="list-disc list-inside pl-2 space-y-1 text-foreground/90">
                {lottery.prizes.map((prize, index) => (
                  <li key={index} className="ml-2">{prize}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-3">
              <h3 className="text-xl font-semibold text-foreground flex items-center"><Ticket className="mr-2 h-5 w-5 text-primary" />Detalles del Sorteo:</h3>
              <p className="text-foreground/90 flex items-center">
                <CalendarDays className="mr-1.5 h-5 w-5 text-primary" />
                <span className="font-medium">Fecha del Sorteo:</span>&nbsp;
                <span className="font-bold">{formattedDrawDate}</span>
              </p>
              <p className="text-foreground/90 flex items-center">
                <BadgeDollarSign className="mr-1.5 h-5 w-5 text-primary" />
                <span className="font-medium">Precio por número:</span>&nbsp;
                <span className="font-bold">
                  {typeof lottery.pricePerNumber === 'number' ?
                    `$${lottery.pricePerNumber.toLocaleString('es-AR', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
                    : 'Precio no disponible'
                  }
                </span>
              </p>
            </div>
          </div>

          <div className="border-t border-border pt-6 mt-6">
            <h3 className="text-2xl font-semibold text-primary mb-2 text-center">¡Elige tus números de la suerte!</h3>
            <p className="text-sm text-muted-foreground text-center mb-4">Puedes seleccionar entre 1 y {MAX_SELECTED_NUMBERS} números.</p>
            {lotteryNumbersData && lottery.id && (
              <NumberGrid 
                totalNumbers={lottery.totalNumbers} 
                lotteryNumbers={lotteryNumbersData}
                selectedNumbers={selectedNumbers}
                onNumberToggle={handleNumberToggle}
                maxSelection={MAX_SELECTED_NUMBERS}
              />
            )}
             {selectedNumbers.length > 0 && (
              <div className="mt-6 flex flex-col items-center space-y-3">
                <p className="text-lg font-medium text-foreground">
                  Números seleccionados: {selectedNumbers.join(', ')} ({selectedNumbers.length}/{MAX_SELECTED_NUMBERS})
                </p>
                <Button onClick={handleOpenRequestDialog} size="lg" className="shadow-md hover:shadow-lg">
                  <ShoppingCart className="mr-2 h-5 w-5" />
                  Elegir {selectedNumbers.length} Número{selectedNumbers.length > 1 ? 's' : ''}
                </Button>
              </div>
            )}
          </div>

           <div className="border-t border-border pt-6 mt-6">
             <h3 className="text-xl font-semibold text-foreground mb-3 flex items-center"><MessageSquare className="mr-2 h-5 w-5 text-primary" />Contacto:</h3>
             <p className="text-foreground/90 mb-2">Para consultas sobre tu participación, contacta al administrador via WhatsApp:</p>
             <Button variant="outline" asChild className="bg-green-500 hover:bg-green-600 text-white font-semibold">
               <a href={`https://wa.me/${lottery.whatsappNumber.replace(/\+/g, '')}`} target="_blank" rel="noopener noreferrer">
                 Contactar por WhatsApp ({lottery.whatsappNumber})
               </a>
             </Button>
           </div>
        </CardContent>
      </Card>

      {lottery && isRequestDialogOpen && (
        <RequestNumberDialog
          isOpen={isRequestDialogOpen}
          onOpenChange={setIsRequestDialogOpen}
          lottery={lottery}
          selectedNumbers={selectedNumbers}
          onNumbersRequested={handleNumbersRequested}
        />
      )}
    </div>
  );
}
