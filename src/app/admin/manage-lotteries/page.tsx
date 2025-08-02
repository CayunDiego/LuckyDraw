// src/app/admin/manage-lotteries/page.tsx
"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ListChecks, Loader2, AlertTriangle, Inbox, Edit3, Trash2, Users, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetLotteries, useDeleteLottery } from "@/lib/hooks/useLotteryQueries";
import type { LotterySerializable } from "@/lib/types";
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";


export default function ManageLotteriesPage() {
  const { data: lotteries, isLoading, isError, error } = useGetLotteries();
  const deleteLotteryMutation = useDeleteLottery();
  const { toast } = useToast();

  const [isConfirmDeleteDialogOpen, setIsConfirmDeleteDialogOpen] = useState(false);
  const [lotteryToDelete, setLotteryToDelete] = useState<LotterySerializable | null>(null);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "No definida";
    try {
      return format(parseISO(dateString), "PPP", { locale: es });
    } catch (e) {
      return "Fecha inválida";
    }
  };

  const handleDeleteLotteryClick = (lottery: LotterySerializable) => {
    console.log("[ManageLotteriesPage] Delete button onClick directly for lottery:", lottery.title);
    if (lottery.hasChosenParticipants) {
      toast({
        title: "Acción no permitida",
        description: "Este sorteo tiene participantes confirmados y no se puede eliminar.",
        variant: "destructive",
        duration: 7000,
      });
      return;
    }
    setLotteryToDelete(lottery);
    console.log("[ManageLotteriesPage] handleDeleteLotteryClick: Setting lottery to delete:", lottery);
    setIsConfirmDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!lotteryToDelete) {
      toast({ title: "Error", description: "No se seleccionó ningún sorteo para eliminar.", variant: "destructive" });
      return;
    }
    console.log("[ManageLotteriesPage] handleDeleteConfirm: Attempting to delete lottery:", lotteryToDelete);
    console.log("[ManageLotteriesPage] Calling deleteLotteryMutation.mutate for ID:", lotteryToDelete.id);

    deleteLotteryMutation.mutate(lotteryToDelete.id, {
      onSuccess: () => {
        toast({
          title: "¡Sorteo Eliminado!",
          description: `El sorteo "${lotteryToDelete.title}" ha sido eliminado exitosamente.`,
          variant: "default",
        });
        setLotteryToDelete(null);
        setIsConfirmDeleteDialogOpen(false);
      },
      onError: (error) => {
        toast({
          title: "Error al Eliminar Sorteo",
          description: error.message || "No se pudo eliminar el sorteo.",
          variant: "destructive",
          duration: 9000,
        });
      },
    });
  };

  const renderDeleteButton = (lottery: LotterySerializable) => {
    if (lottery.isCompleted) {
      return null; // No mostrar el botón si el sorteo está completado
    }

    const isThisLotteryPendingDeletion = deleteLotteryMutation.isPending && lotteryToDelete?.id === lottery.id;
    const isDisabled = isThisLotteryPendingDeletion || !!lottery.hasChosenParticipants;
    
    const buttonContent = isThisLotteryPendingDeletion ? (
      <>
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Eliminando...
      </>
    ) : (
      <>
        <Trash2 className="mr-2 h-4 w-4" />
        Eliminar
      </>
    );

    const buttonElement = (
       <Button 
          variant="destructive" 
          size="sm" 
          onClick={() => {
            console.log("[ManageLotteriesPage] Delete button onClick directly for lottery:", lottery.title);
            handleDeleteLotteryClick(lottery);
          }}
          disabled={isDisabled}
          aria-label={lottery.hasChosenParticipants ? `Eliminar sorteo ${lottery.title} (deshabilitado, tiene participantes)` : `Eliminar sorteo ${lottery.title}`}
        >
          {buttonContent}
        </Button>
    );

    if (lottery.hasChosenParticipants) {
      return (
        <div className="flex flex-col items-end space-y-1">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0}>{buttonElement}</span> 
              </TooltipTrigger>
              <TooltipContent>
                <p>Con Participantes Confirmados, no se puede eliminar.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <Badge variant="destructive" className="text-xs whitespace-normal text-center">
            Con Participantes Confirmados, no se puede eliminar.
          </Badge>
        </div>
      );
    }
    return buttonElement;
  };


  return (
    <div className="space-y-8">
      <div className="mb-6 flex justify-between items-center">
        <Button variant="outline" asChild>
          <Link href="/admin">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al Panel
          </Link>
        </Button>
        <h1 className="text-3xl font-bold text-primary flex items-center">
          <ListChecks className="mr-3 h-8 w-8" />
          Gestionar Sorteos
        </h1>
      </div>

      {isLoading && (
        <Card className="shadow-lg border-primary/20">
          <CardHeader>
            <CardTitle>Cargando Sorteos...</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center items-center py-10">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </CardContent>
        </Card>
      )}

      {isError && error && (
        <Card className="shadow-lg border-destructive/50 bg-destructive/10">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center">
              <AlertTriangle className="mr-2 h-6 w-6" />
              Error al Cargar Sorteos
            </CardTitle>
            <CardDescription className="text-destructive/90">
              {error.message || "Ocurrió un problema al intentar obtener la lista de sorteos."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-destructive/80">Por favor, intenta recargar la página o contacta a soporte si el problema persiste.</p>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && lotteries && lotteries.length === 0 && (
        <Card className="shadow-lg border-primary/20">
          <CardHeader>
            <CardTitle>No Hay Sorteos Creados</CardTitle>
            <CardDescription>Aún no has creado ningún sorteo. ¡Crea uno para empezar!</CardDescription>
          </CardHeader>
          <CardContent className="text-center py-10">
            <Inbox className="h-20 w-20 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-6">
              Puedes crear tu primer sorteo desde el panel de administración.
            </p>
            <Button asChild>
              <Link href="/admin/create-lottery">
                Crear Nuevo Sorteo
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && lotteries && lotteries.length > 0 && (
        <div className="space-y-6">
          {lotteries.map((lottery) => (
            <Card key={lottery.id} className="shadow-md hover:shadow-lg transition-shadow border-border">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-2xl text-primary">{lottery.title}</CardTitle>
                    <CardDescription className="flex items-center space-x-2">
                      <span>ID del Sorteo: <Badge variant="secondary" className="text-xs">{lottery.id}</Badge></span>
                      {lottery.isCompleted && (
                        <Badge variant="default" className="bg-green-600 hover:bg-green-700 text-xs">
                          <CheckCircle className="mr-1 h-3 w-3" />
                          Finalizado
                        </Badge>
                      )}
                    </CardDescription>
                  </div>
                  {lottery.imageUrl && (
                     <div className="relative w-24 h-16 ml-4 rounded overflow-hidden flex-shrink-0">
                        <Image
                        src={lottery.imageUrl}
                        alt={`Imagen de ${lottery.title}`}
                        fill
                        sizes="(max-width: 768px) 10vw, 5vw"
                        style={{ objectFit: 'cover' }}
                        className="bg-muted"
                        data-ai-hint={lottery.title.substring(0,20)}
                        />
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="font-semibold">Fecha de Creación:</p>
                    <p className="text-muted-foreground">{formatDate(lottery.createdAt)}</p>
                  </div>
                  <div>
                    <p className="font-semibold">Fecha del Sorteo:</p>
                    <p className="text-muted-foreground">{formatDate(lottery.drawDate)}</p>
                  </div>
                  <div>
                    <p className="font-semibold">Precio por Número:</p>
                    <p className="text-muted-foreground">
                      {typeof lottery.pricePerNumber === 'number'
                        ? `$${lottery.pricePerNumber.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : 'No especificado'}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold">Total de Números:</p>
                    <p className="text-muted-foreground">{lottery.totalNumbers}</p>
                  </div>
                  <div>
                    <p className="font-semibold">Premios:</p>
                    <p className="text-muted-foreground">{lottery.numberOfPrizes} ({lottery.prizes.slice(0, 2).join(', ')}{lottery.prizes.length > 2 ? '...' : ''})</p>
                  </div>
                </div>
                <Separator className="my-4"/>
                 <div className="text-sm">
                    <p className="font-semibold">WhatsApp de Contacto:</p>
                    <p className="text-muted-foreground">{lottery.whatsappNumber}</p>
                  </div>
              </CardContent>
              <CardFooter className="flex flex-wrap justify-end items-start space-x-2 border-t pt-4 gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/admin/manage-lotteries/participants/${lottery.id}`}>
                    <Users className="mr-2 h-4 w-4" />
                    Ver Participantes
                  </Link>
                </Button>
                {!lottery.isCompleted && (
                  <>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/manage-lotteries/edit/${lottery.id}`}>
                        <Edit3 className="mr-2 h-4 w-4" />
                        Editar
                      </Link>
                    </Button>
                    {renderDeleteButton(lottery)}
                  </>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {lotteryToDelete && (
        <AlertDialog open={isConfirmDeleteDialogOpen} onOpenChange={setIsConfirmDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Estás seguro de que deseas eliminar este sorteo?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción no se puede deshacer. Se eliminará el sorteo "{lotteryToDelete.title}" y todos sus números asociados (ya que no tiene participantes confirmados).
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => {
                setIsConfirmDeleteDialogOpen(false);
                setLotteryToDelete(null);
              }}>
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleDeleteConfirm}
                className="bg-destructive hover:bg-destructive/90"
                disabled={deleteLotteryMutation.isPending}
              >
                {deleteLotteryMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Eliminando...
                  </>
                ) : (
                  "Confirmar Eliminación"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
