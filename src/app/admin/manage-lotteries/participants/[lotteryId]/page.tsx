
// src/app/admin/manage-lotteries/participants/[lotteryId]/page.tsx
"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  AlertTriangle,
  Users,
  UserCheck,
  UserX,
  Clock,
  Inbox,
  Hash,
  Phone,
  UserCircle,
  TicketCheck,
  Ticket,
  Hourglass,
  List, 
  PlayCircle, 
  Trophy, 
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
  useUpdateLotteryNumberStatus,
} from "@/lib/hooks/useLotteryQueries";
import type { LotteryNumber, NumberStatus } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast"; 

export default function LotteryParticipantsPage() {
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
  } = useGetLotteryById(lotteryId);
  const {
    data: lotteryNumbers,
    isLoading: isLoadingNumbers,
    isError: isErrorNumbers,
    error: errorNumbers,
  } = useGetLotteryNumbers(lotteryId);

  const updateStatusMutation = useUpdateLotteryNumberStatus();

  const handleAcceptParticipant = (participant: LotteryNumber) => {
    if (!lotteryId) {
        toast({ title: "Error", description: "ID de sorteo no encontrado.", variant: "destructive"});
        return;
    }
    updateStatusMutation.mutate(
      { lotteryNumberId: participant.id, lotteryId: lotteryId, newStatus: "chosen" },
      {
        onSuccess: () => {
          toast({
            title: "Participante Aceptado",
            description: `El número ${participant.numberValue} ha sido confirmado para ${participant.userName}.`,
            variant: "default",
          });
        },
        onError: (error) => {
          toast({
            title: "Error al Aceptar",
            description: error.message || "No se pudo actualizar el estado del participante.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleRejectParticipant = (participant: LotteryNumber) => {
    if (!lotteryId) {
        toast({ title: "Error", description: "ID de sorteo no encontrado.", variant: "destructive"});
        return;
    }
    updateStatusMutation.mutate(
      { lotteryNumberId: participant.id, lotteryId: lotteryId, newStatus: "available" },
      {
        onSuccess: () => {
          toast({
            title: "Solicitud Rechazada",
            description: `El número ${participant.numberValue} para ${participant.userName} ha sido rechazado y vuelve a estar disponible.`,
            variant: "default",
          });
        },
        onError: (error) => {
          toast({
            title: "Error al Rechazar",
            description: error.message || "No se pudo actualizar el estado del participante.",
            variant: "destructive",
          });
        },
      }
    );
  };


  const processingParticipants =
    lotteryNumbers?.filter((p) => p.status === "processing") || [];
  const chosenParticipants =
    lotteryNumbers?.filter((p) => p.status === "chosen") || [];

  const chosenCount = chosenParticipants.length;
  const processingCount = processingParticipants.length;
  const totalNumbersInLottery = lottery?.totalNumbers || 0;
  const availableCount = totalNumbersInLottery - chosenCount - processingCount;


  const formatDateSafe = (dateString: string | null | undefined) => {
    if (!dateString) return "N/A";
    try {
      return format(parseISO(dateString), "Pp", { locale: es });
    } catch (e) {
      return "Fecha inválida";
    }
  };

  if (isLoadingLottery || isLoadingNumbers) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-8 w-3/4 mb-2" />
        <Skeleton className="h-24 w-full mb-4" /> {/* Skeleton for dashboard */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
            <CardContent><Skeleton className="h-20 w-full" /></CardContent>
          </Card>
          <Card>
            <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
            <CardContent><Skeleton className="h-20 w-full" /></CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isErrorLottery || isErrorNumbers) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <AlertTriangle className="w-16 h-16 text-destructive mb-4" />
        <h2 className="text-2xl font-semibold text-destructive mb-2">
          Error al Cargar Datos
        </h2>
        <p className="text-muted-foreground mb-6 text-center">
          {errorLottery?.message ||
            errorNumbers?.message ||
            "No se pudo cargar la información de los participantes."}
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

  if (!lottery) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <AlertTriangle className="w-16 h-16 text-primary/50 mb-4" />
        <h2 className="text-2xl font-semibold text-primary/80 mb-2">
          Sorteo no Encontrado
        </h2>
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

  const StatCard = ({ title, value, icon: Icon, colorClass }: { title: string; value: string | number; icon: React.ElementType; colorClass?: string }) => (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className={`h-5 w-5 ${colorClass || 'text-muted-foreground'}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );


  const ParticipantCard = ({ participant, onAccept, onReject }: { participant: LotteryNumber, onAccept: (p: LotteryNumber) => void, onReject: (p: LotteryNumber) => void }) => (
    <Card className="shadow-sm hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center">
          <UserCircle className="mr-2 h-5 w-5 text-primary" />
          {participant.userName} {participant.userSurname}
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          ID de Solicitud: {participant.id}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="flex items-center">
          <Hash className="mr-2 h-4 w-4 text-muted-foreground" />
          Número Solicitado: <Badge variant="secondary" className="ml-1">{participant.numberValue}</Badge>
        </div>
        {participant.userPhoneNumber && (
          <div className="flex items-center">
            <Phone className="mr-2 h-4 w-4 text-muted-foreground" />
            Teléfono: {participant.userPhoneNumber}
          </div>
        )}
        <div className="flex items-center">
          <Clock className="mr-2 h-4 w-4 text-muted-foreground" />
          Solicitado: {formatDateSafe(participant.requestedAt)}
        </div>
        {participant.status === "chosen" && participant.chosenAt && (
           <div className="flex items-center text-green-600 dark:text-green-400">
            <UserCheck className="mr-2 h-4 w-4" />
            Confirmado: {formatDateSafe(participant.chosenAt)}
          </div>
        )}
      </CardContent>
      {participant.status === "processing" && (
        <CardFooter className="border-t pt-3 flex justify-end space-x-2">
          <Button
            variant="outline"
            size="sm"
            className="border-red-500 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30"
            onClick={() => onReject(participant)}
            disabled={updateStatusMutation.isPending && updateStatusMutation.variables?.lotteryNumberId === participant.id && updateStatusMutation.variables?.newStatus === "available"}
          >
            {(updateStatusMutation.isPending && updateStatusMutation.variables?.lotteryNumberId === participant.id && updateStatusMutation.variables?.newStatus === "available") ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <UserX className="mr-1.5 h-4 w-4" />
            )}
            Rechazar
          </Button>
          <Button
            variant="default"
            size="sm"
            className="bg-green-500 hover:bg-green-600 text-white"
            onClick={() => onAccept(participant)}
            disabled={updateStatusMutation.isPending && updateStatusMutation.variables?.lotteryNumberId === participant.id && updateStatusMutation.variables?.newStatus === "chosen"}
          >
            {(updateStatusMutation.isPending && updateStatusMutation.variables?.lotteryNumberId === participant.id && updateStatusMutation.variables?.newStatus === "chosen") ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <UserCheck className="mr-1.5 h-4 w-4" />
            )}
            Aceptar
          </Button>
        </CardFooter>
      )}
    </Card>
  );

  return (
    <div className="space-y-8">
      <div className="mb-6">
        <Button variant="outline" asChild>
          <Link href="/admin/manage-lotteries">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a Gestionar Sorteos
          </Link>
        </Button>
      </div>

      <Card className="shadow-lg border-primary/20">
        <CardHeader>
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div>
              <CardTitle className="text-3xl font-bold text-primary flex items-center">
                <Users className="mr-3 h-8 w-8" />
                Participantes del Sorteo: {lottery.title}
              </CardTitle>
              <CardDescription>
                Administra los participantes y sus números para este sorteo.
              </CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 items-center">
              {lottery && !lottery.isCompleted && (
                <Button asChild size="lg">
                  <Link href={`/admin/lottery/${lotteryId}/draw`}>
                    <PlayCircle className="mr-2 h-5 w-5" />
                    Realizar Sorteo
                  </Link>
                </Button>
              )}
              {lottery && lottery.isCompleted && (
                <>
                  <Badge variant="default" className="text-md px-3 py-1.5 bg-green-600 hover:bg-green-700 whitespace-nowrap">
                    Sorteo Finalizado
                  </Badge>
                  <Button 
                    variant="outline" 
                    size="lg" 
                    asChild
                    className="border-amber-500 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/30"
                  >
                    <Link href={`/admin/lottery/${lotteryId}/winners`}>
                      <Trophy className="mr-2 h-5 w-5" />
                      Ver Ganadores
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-8">
          {/* Mini Dashboard de Estadísticas */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Resumen del Sorteo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard title="Total de Números" value={totalNumbersInLottery} icon={List} colorClass="text-blue-500" />
                <StatCard title="Confirmados (Vendidos)" value={chosenCount} icon={TicketCheck} colorClass="text-green-500" />
                <StatCard title="Pendientes" value={processingCount} icon={Hourglass} colorClass="text-orange-500" />
                <StatCard title="Disponibles" value={availableCount} icon={Ticket} colorClass="text-gray-500" />
              </div>
            </CardContent>
          </Card>

          <Separator />

          {/* Sección de Participantes Pendientes */}
          <Card className="border-orange-400 dark:border-orange-600">
            <CardHeader>
              <CardTitle className="text-xl text-orange-600 dark:text-orange-400 flex items-center">
                <Clock className="mr-2 h-5 w-5" />
                Solicitudes Pendientes ({processingParticipants.length})
              </CardTitle>
              <CardDescription>
                Estos participantes han solicitado números y están esperando aprobación.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {processingParticipants.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {processingParticipants.map((p) => (
                    <ParticipantCard key={p.id} participant={p} onAccept={handleAcceptParticipant} onReject={handleRejectParticipant} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center text-center py-8 text-muted-foreground">
                  <Inbox className="h-12 w-12 mb-3" />
                  <p>No hay solicitudes pendientes en este momento.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Separator />

          {/* Sección de Participantes Confirmados */}
          <Card className="border-green-500 dark:border-green-600">
            <CardHeader>
              <CardTitle className="text-xl text-green-600 dark:text-green-400 flex items-center">
                <UserCheck className="mr-2 h-5 w-5" />
                Participantes Confirmados ({chosenParticipants.length})
              </CardTitle>
              <CardDescription>
                Estos participantes tienen sus números confirmados para el sorteo.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {chosenParticipants.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {chosenParticipants.map((p) => (
                     <ParticipantCard key={p.id} participant={p} onAccept={handleAcceptParticipant} onReject={handleRejectParticipant} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center text-center py-8 text-muted-foreground">
                  <Inbox className="h-12 w-12 mb-3" />
                  <p>Aún no hay participantes confirmados.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}

