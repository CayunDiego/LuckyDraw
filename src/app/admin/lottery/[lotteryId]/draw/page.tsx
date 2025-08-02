
// src/app/admin/lottery/[lotteryId]/draw/page.tsx
"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  ArrowLeft,
  Loader2,
  AlertTriangle,
  Trophy,
  Users,
  ListChecks,
  PlayCircle,
  CheckCircle,
  Gift,
  Phone,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  useGetLotteryById,
  useGetLotteryNumbers,
  usePerformLotteryDraw,
} from "@/lib/hooks/useLotteryQueries";
import type { WinnerData } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import LotteryBallSpinner from "@/components/lottery/LotteryBallSpinner";

const SPINNER_ANIMATION_MS = 8000; 
const POST_SPIN_VISIBLE_DURATION_MS = 3000; 


export default function LotteryDrawPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const lotteryId =
    typeof params.lotteryId === "string" ? params.lotteryId : "";

  const {
    data: lottery,
    isLoading: isLoadingLottery,
    isError: isErrorLottery,
    error: errorLottery,
    refetch: refetchLottery,
  } = useGetLotteryById(lotteryId);

  const {
    data: lotteryNumbers,
    isLoading: isLoadingNumbers,
    isError: isErrorNumbers,
    error: errorNumbers,
  } = useGetLotteryNumbers(lotteryId);

  const performLotteryDrawMutation = usePerformLotteryDraw();

  const [isRevealing, setIsRevealing] = useState(false);
  const [currentPrizeBeingRevealedIndex, setCurrentPrizeBeingRevealedIndex] = useState<number | null>(null);
  const [revealedWinnersForDisplay, setRevealedWinnersForDisplay] = useState<WinnerData[]>([]);
  const [isAwaitingNextSpin, setIsAwaitingNextSpin] = useState(false); 
  const [isAwaitingWinnerCardReveal, setIsAwaitingWinnerCardReveal] = useState(false); 

  const revealWinnerDetailsTimeoutIdRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (lottery?.isCompleted && lottery.winners && !isRevealing && !performLotteryDrawMutation.isPending && !isAwaitingNextSpin) {
      setRevealedWinnersForDisplay(lottery.winners);
      setCurrentPrizeBeingRevealedIndex(null); 
      setIsAwaitingNextSpin(false);
    }
  }, [lottery, isRevealing, performLotteryDrawMutation.isPending, isAwaitingNextSpin]);
  
  const advanceToNextPrizeOrFinish = useCallback(() => {
    if (currentPrizeBeingRevealedIndex === null || !performLotteryDrawMutation.data) {
      return;
    }
    const allWinnersFromServer = performLotteryDrawMutation.data;
    if (currentPrizeBeingRevealedIndex + 1 < allWinnersFromServer.length) {
      setCurrentPrizeBeingRevealedIndex(prev => (prev !== null ? prev + 1 : 0));
      setIsAwaitingNextSpin(false); 
    } else {
      setIsRevealing(false);
      setIsAwaitingNextSpin(false);
      refetchLottery(); 
      toast({
        title: "¡Sorteo Finalizado!",
        description: "Todos los ganadores han sido revelados.",
        variant: "default",
        duration: 7000,
      });
      performLotteryDrawMutation.reset();
    }
  }, [currentPrizeBeingRevealedIndex, performLotteryDrawMutation, refetchLottery, toast]);


  const handleCurrentPrizeAnimationEnd = useCallback(() => {
    if (currentPrizeBeingRevealedIndex === null || !performLotteryDrawMutation.data) {
      return;
    }
    setIsAwaitingWinnerCardReveal(true);

    if (revealWinnerDetailsTimeoutIdRef.current) {
      clearTimeout(revealWinnerDetailsTimeoutIdRef.current);
    }

    revealWinnerDetailsTimeoutIdRef.current = setTimeout(() => {
      const allWinnersFromServer = performLotteryDrawMutation.data!;
      const currentWinnerData = allWinnersFromServer[currentPrizeBeingRevealedIndex];

      setRevealedWinnersForDisplay((prev) => {
        const alreadyExists = prev.some(w => w.prizeIndex === currentWinnerData.prizeIndex);
        if (!alreadyExists) {
          return [...prev, currentWinnerData];
        }
        return prev;
      });
      
      setIsAwaitingWinnerCardReveal(false); 

      if (currentPrizeBeingRevealedIndex + 1 < allWinnersFromServer.length) {
        setIsAwaitingNextSpin(true); 
      } else {
        advanceToNextPrizeOrFinish(); 
      }
    }, POST_SPIN_VISIBLE_DURATION_MS);

  }, [currentPrizeBeingRevealedIndex, performLotteryDrawMutation.data, advanceToNextPrizeOrFinish]);

  useEffect(() => {
    return () => {
      if (revealWinnerDetailsTimeoutIdRef.current) {
        clearTimeout(revealWinnerDetailsTimeoutIdRef.current);
      }
    };
  }, []);

  const handleContinueToNextPrize = useCallback(() => {
    if (currentPrizeBeingRevealedIndex === null || !performLotteryDrawMutation.data) {
      return;
    }
    setIsAwaitingNextSpin(false); 
    advanceToNextPrizeOrFinish();
  }, [currentPrizeBeingRevealedIndex, performLotteryDrawMutation.data, advanceToNextPrizeOrFinish]);


  useEffect(() => {
    if (performLotteryDrawMutation.isSuccess && performLotteryDrawMutation.data && currentPrizeBeingRevealedIndex === null && !isRevealing && !lottery?.isCompleted) {
      const allWinnersFromServer = performLotteryDrawMutation.data;
      if (allWinnersFromServer.length > 0) {
        setIsRevealing(true);
        setRevealedWinnersForDisplay([]); 
        setCurrentPrizeBeingRevealedIndex(0);
        setIsAwaitingNextSpin(false);
        setIsAwaitingWinnerCardReveal(false);
      } else {
        setIsRevealing(false);
        toast({
          title: "Sorteo Procesado",
          description: "El proceso de sorteo se completó pero no se generaron ganadores.",
          variant: "default"
        });
        refetchLottery();
        performLotteryDrawMutation.reset();
      }
    }
  }, [performLotteryDrawMutation.isSuccess, performLotteryDrawMutation.data, currentPrizeBeingRevealedIndex, isRevealing, toast, refetchLottery, lottery?.isCompleted, performLotteryDrawMutation]);

  const confirmedParticipants =
    lotteryNumbers?.filter((p) => p.status === "chosen") || [];

  const handlePerformDraw = useCallback(() => {
    if (!lotteryId || !lottery || lottery.isCompleted || isRevealing || performLotteryDrawMutation.isPending) return;

    if (confirmedParticipants.length < lottery.numberOfPrizes) {
      toast({
        title: "Participantes Insuficientes",
        description: `Se necesitan al menos ${lottery.numberOfPrizes} participantes confirmados para sortear todos los premios. Actualmente hay ${confirmedParticipants.length}.`,
        variant: "destructive",
        duration: 7000,
      });
      return;
    }
    setRevealedWinnersForDisplay([]);
    setCurrentPrizeBeingRevealedIndex(null);
    setIsAwaitingNextSpin(false);
    setIsAwaitingWinnerCardReveal(false);
    performLotteryDrawMutation.mutate(lotteryId, {
      onError: (error) => {
        toast({
          title: "Error al Realizar el Sorteo",
          description: error.message || "No se pudo completar el sorteo.",
          variant: "destructive",
        });
        setIsRevealing(false);
        setCurrentPrizeBeingRevealedIndex(null);
        setIsAwaitingNextSpin(false);
        setIsAwaitingWinnerCardReveal(false);
      },
    });
  }, [lotteryId, lottery, confirmedParticipants.length, performLotteryDrawMutation, toast, isRevealing]);


  if (isLoadingLottery || isLoadingNumbers) {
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

  if (isErrorLottery || isErrorNumbers) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <AlertTriangle className="h-16 w-16 text-destructive mx-auto mb-4" />
        <h2 className="text-2xl font-semibold text-destructive mb-2">
          Error al Cargar Datos del Sorteo
        </h2>
        <p className="text-muted-foreground mb-6">
          {errorLottery?.message ||
            errorNumbers?.message ||
            "No se pudo cargar la información necesaria."}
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

  const canPerformDraw = confirmedParticipants.length >= lottery.numberOfPrizes;
  const isDrawButtonDisabled = !canPerformDraw || performLotteryDrawMutation.isPending || isRevealing || lottery.isCompleted;

  const winnersToShowInList = (lottery.isCompleted && lottery.winners && !isRevealing && !isAwaitingNextSpin)
    ? lottery.winners
    : revealedWinnersForDisplay;

  const activePrizeDataForSpinner = (performLotteryDrawMutation.data && currentPrizeBeingRevealedIndex !== null)
    ? performLotteryDrawMutation.data[currentPrizeBeingRevealedIndex]
    : null;

  const showContinueButton = isRevealing && isAwaitingNextSpin && activePrizeDataForSpinner &&
    currentPrizeBeingRevealedIndex! < (performLotteryDrawMutation.data?.length ?? 0) - 1;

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

      <Card className="shadow-xl border-primary/20">
        <CardHeader className="text-center bg-gradient-to-r from-primary/10 to-accent/10">
          <Trophy className="h-16 w-16 text-primary mx-auto mb-3" />
          <CardTitle className="text-4xl font-bold text-primary">
            Sorteo: {lottery.title}
          </CardTitle>
          <CardDescription className="text-lg">
            {lottery.isCompleted && !isRevealing && !isAwaitingNextSpin ? "¡Este sorteo ya ha finalizado!" : "¡Es hora de conocer a los afortunados!"}
          </CardDescription>
        </CardHeader>

        <CardContent className="p-6 space-y-6">

          {!isRevealing && !performLotteryDrawMutation.isPending && !lottery.isCompleted && (
            <div className="text-center space-y-4">
              <Alert>
                <ListChecks className="h-5 w-5" />
                <AlertTitle className="font-semibold">Detalles del Sorteo</AlertTitle>
                <AlertDescription>
                  <div>Total de premios a sortear: <Badge variant="secondary">{lottery.numberOfPrizes}</Badge></div>
                  <div>Participantes confirmados: <Badge variant="secondary">{confirmedParticipants.length}</Badge></div>
                  {lottery.prizes.length > 0 && (
                    <div className="mt-2">
                      <p className="font-medium">Premios:</p>
                      <ul className="list-decimal list-inside text-sm">
                        {lottery.prizes.map((prize, index) => (
                          <li key={index}>{prize}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </AlertDescription>
              </Alert>

              {!canPerformDraw && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-5 w-5" />
                  <AlertTitle>No se puede realizar el sorteo</AlertTitle>
                  <AlertDescription>
                    Se necesitan al menos {lottery.numberOfPrizes} participantes confirmados para sortear todos los premios. Actualmente hay {confirmedParticipants.length}.
                  </AlertDescription>
                </Alert>
              )}

              <Button
                size="lg"
                className="w-full md:w-auto bg-green-500 hover:bg-green-600 text-white text-lg py-3 px-8 shadow-lg"
                onClick={handlePerformDraw}
                disabled={isDrawButtonDisabled}
              >
                <PlayCircle className="mr-2 h-5 w-5" />
                ¡Comenzar Sorteo!
              </Button>
            </div>
          )}

          {performLotteryDrawMutation.isPending && !isRevealing && (
            <div className="text-center space-y-4">
              <Loader2 className="h-12 w-12 text-primary mx-auto animate-spin" />
              <p className="text-xl font-semibold text-primary">Contactando al servidor para el sorteo...</p>
              <p className="text-muted-foreground">¡Mucha suerte a todos los participantes!</p>
            </div>
          )}

          {isRevealing && activePrizeDataForSpinner && (
            <div className="text-center space-y-6 my-8 p-6 bg-card rounded-lg shadow-2xl border border-primary/30">
              <p className="text-2xl font-bold text-primary animate-pulse">
                {`¡Sorteando ${activePrizeDataForSpinner.prizeIndex + 1}º Premio!`}
              </p>
              <p className="text-xl font-semibold text-accent">
                {activePrizeDataForSpinner.prizeDescription}
              </p>
              <LotteryBallSpinner
                key={`spinning-${activePrizeDataForSpinner.prizeIndex}`}
                targetNumber={activePrizeDataForSpinner.numberValue}
                maxNumber={lottery.totalNumbers}
                isSpinning={!isAwaitingNextSpin && !isAwaitingWinnerCardReveal}
                spinDuration={SPINNER_ANIMATION_MS}
                onSpinEnd={handleCurrentPrizeAnimationEnd}
              />
              {showContinueButton && (
                <Button onClick={handleContinueToNextPrize} size="lg" className="mt-4">
                  Continuar con el sorteo del premio N°{currentPrizeBeingRevealedIndex! + 2}
                  <ChevronRight className="ml-2 h-5 w-5" />
                </Button>
              )}
            </div>
          )}

          {winnersToShowInList.length > 0 && (
            <div className="space-y-6 mt-6">
              <Alert variant={"default"} className="bg-green-50 dark:bg-green-900/30 border-green-500">
                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                <AlertTitle className="text-xl font-semibold text-green-700 dark:text-green-300">
                  {lottery.isCompleted && !isRevealing && !isAwaitingNextSpin && !isAwaitingWinnerCardReveal ? "¡Sorteo Realizado! Estos son los ganadores:" : "Ganadores Revelados Hasta Ahora:"}
                </AlertTitle>
              </Alert>

              <div className="grid grid-cols-1 gap-4"> {/* Changed to grid-cols-1 for vertical stacking */}
                {winnersToShowInList.map((winner) => (
                  <Card key={`winner-card-${winner.prizeIndex}`} className="border-amber-400 dark:border-amber-600 shadow-md animate-in fade-in-50 slide-in-from-bottom-5 duration-500">
                    <CardHeader className="pb-3 bg-amber-50 dark:bg-amber-900/30 flex flex-row items-center justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg text-amber-700 dark:text-amber-300 flex items-center">
                          <Gift className="mr-2 h-5 w-5" />
                          {winner.prizeIndex + 1}. {winner.prizeDescription}
                        </CardTitle>
                        <p className="font-medium text-foreground text-sm mt-1">
                          <Users className="inline mr-1.5 h-4 w-4 text-muted-foreground" />
                          Ganador: {winner.userName || "N/A"} {winner.userSurname || ""}
                        </p>
                        {/* Phone number display removed as per request */}
                      </div>
                      {lottery && (
                        <LotteryBallSpinner
                          key={`static-ball-${winner.prizeIndex}`}
                          targetNumber={winner.numberValue}
                          maxNumber={lottery.totalNumbers}
                          isSpinning={false}
                          className="scale-75"
                        />
                      )}
                    </CardHeader>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {lottery.isCompleted && (!lottery.winners || lottery.winners.length === 0) && !isRevealing && !isAwaitingNextSpin && !isAwaitingWinnerCardReveal && (
            <p className="text-center text-muted-foreground">No se encontraron ganadores registrados para este sorteo o el sorteo no produjo ganadores.</p>
          )}
        </CardContent>
        {(lottery.isCompleted && !isRevealing && !isAwaitingNextSpin && !isAwaitingWinnerCardReveal) && (
          <CardFooter className="justify-center border-t pt-4">
            <Badge variant="default" className="text-md px-4 py-2 bg-primary hover:bg-primary/90">
              Este sorteo ya ha finalizado.
            </Badge>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}

