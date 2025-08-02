
// src/app/admin/lottery/[lotteryId]/winners/page.tsx
"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, AlertTriangle, Trophy, Users, Gift, Phone, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetLotteryById } from "@/lib/hooks/useLotteryQueries";
import type { WinnerData } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";
import LotteryBallSpinner from "@/components/lottery/LotteryBallSpinner";

export default function LotteryWinnersPage() {
  const params = useParams();
  const router = useRouter();
  const lotteryId = typeof params.lotteryId === "string" ? params.lotteryId : "";

  const {
    data: lottery,
    isLoading: isLoadingLottery,
    isError: isErrorLottery,
    error: errorLottery,
  } = useGetLotteryById(lotteryId);

  const generateWhatsAppLink = (winner: WinnerData) => {
    if (!winner.userPhoneNumber || !lottery) return "#";

    const cleanPhoneNumber = winner.userPhoneNumber.replace(/\D/g, ""); // Remove non-digits
    let message = `¡🎉🥳 Felicitaciones ${winner.userName || ''} ${winner.userSurname || ''}! 🥳🎉\n\n`;
    message += `¡Has ganado: *${winner.prizeDescription}* con el número *${winner.numberValue}* en el sorteo "${lottery.title}"!\n\n`;
    message += `Nos pondremos en contacto contigo pronto para coordinar la entrega del premio.`;
    
    const encodedMessage = encodeURIComponent(message);
    return `https://wa.me/${cleanPhoneNumber}?text=${encodedMessage}`;
  };

  if (isLoadingLottery) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-10 w-40 mb-6" />
        <Card className="shadow-lg">
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2 mt-2" />
          </CardHeader>
          <CardContent className="space-y-4 mt-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-12 w-1/2 mx-auto" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isErrorLottery) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <AlertTriangle className="h-16 w-16 text-destructive mx-auto mb-4" />
        <h2 className="text-2xl font-semibold text-destructive mb-2">
          Error al Cargar Datos del Sorteo
        </h2>
        <p className="text-muted-foreground mb-6">
          {errorLottery?.message || "No se pudo cargar la información necesaria."}
        </p>
        <Button variant="outline" asChild>
          <Link href={`/admin/manage-lotteries/participants/${lotteryId}`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a Participantes
          </Link>
        </Button>
      </div>
    );
  }

  if (!lottery) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <AlertTriangle className="h-16 w-16 text-primary/70 mx-auto mb-4" />
        <h2 className="text-2xl font-semibold mb-2">Sorteo no Encontrado</h2>
        <p className="text-muted-foreground mb-6">
          El sorteo que buscas no existe o fue eliminado.
        </p>
        <Button variant="outline" asChild>
          <Link href="/admin/manage-lotteries">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a Gestionar Sorteos
          </Link>
        </Button>
      </div>
    );
  }

  if (!lottery.isCompleted || !lottery.winners || lottery.winners.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Button variant="outline" asChild>
            <Link href={`/admin/manage-lotteries/participants/${lotteryId}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver a Participantes
            </Link>
          </Button>
        </div>
        <Card className="shadow-xl border-primary/20">
          <CardHeader className="text-center">
            <ListChecks className="h-16 w-16 text-primary mx-auto mb-3" />
            <CardTitle className="text-3xl font-bold text-primary">
              Resultados del Sorteo: {lottery.title}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 text-center">
            <p className="text-lg text-muted-foreground">
              Este sorteo aún no ha finalizado o no tiene ganadores registrados.
            </p>
            {!lottery.isCompleted && (
                 <Button className="mt-4" asChild>
                    <Link href={`/admin/lottery/${lotteryId}/draw`}>Realizar Sorteo</Link>
                 </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <div className="flex justify-between items-center">
        <Button variant="outline" asChild>
          <Link href={`/admin/manage-lotteries/participants/${lotteryId}`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a Participantes
          </Link>
        </Button>
      </div>

      <Card className="shadow-xl border-green-500 dark:border-green-600">
        <CardHeader className="text-center bg-gradient-to-r from-green-500/10 to-green-600/10">
          <Trophy className="h-16 w-16 text-green-600 mx-auto mb-3" />
          <CardTitle className="text-4xl font-bold text-green-700 dark:text-green-300">
            ¡Ganadores del Sorteo: {lottery.title}!
          </CardTitle>
          <CardDescription className="text-lg text-green-600 dark:text-green-400">
            Lista oficial de ganadores y sus premios. Haz clic en el número de teléfono para enviar un mensaje de WhatsApp.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          <div className="grid grid-cols-1 gap-6">
            {lottery.winners.map((winner: WinnerData) => (
              <Card key={`winner-card-${winner.prizeIndex}`} className="border-amber-400 dark:border-amber-600 shadow-md">
                <CardHeader className="pb-4 bg-amber-50 dark:bg-amber-900/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex-1">
                    <CardTitle className="text-xl text-amber-700 dark:text-amber-300 flex items-center mb-1">
                      <Gift className="mr-2 h-6 w-6" />
                      {winner.prizeIndex + 1}. {winner.prizeDescription}
                    </CardTitle>
                    <div className="space-y-1">
                      <p className="font-medium text-foreground text-md flex items-center">
                        <Users className="inline mr-2 h-5 w-5 text-muted-foreground" />
                        Ganador: {winner.userName || "N/A"} {winner.userSurname || ""}
                      </p>
                      {winner.userPhoneNumber && (
                        <Button 
                          variant="link" 
                          asChild 
                          className="text-md p-0 h-auto text-muted-foreground hover:text-primary"
                        >
                          <a href={generateWhatsAppLink(winner)} target="_blank" rel="noopener noreferrer">
                            <Phone className="inline mr-2 h-5 w-5" />
                            {winner.userPhoneNumber} (Enviar WhatsApp)
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                  {lottery && (
                    <LotteryBallSpinner
                      targetNumber={winner.numberValue}
                      maxNumber={lottery.totalNumbers}
                      isSpinning={false}
                      className="scale-90" 
                    />
                  )}
                </CardHeader>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
