// src/components/lottery/LotteryCard.tsx
"use client";

import type { LotterySerializable } from "@/lib/types";
import Image from "next/image";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Ticket, Gift, Users, BadgeDollarSign, CalendarDays } from "lucide-react"; 
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

interface LotteryCardProps {
  lottery: LotterySerializable;
  priority?: boolean;
}

export default function LotteryCard({ lottery, priority = false }: LotteryCardProps) {
  const formattedCreatedAt = lottery.createdAt && typeof lottery.createdAt === 'string'
    ? formatDistanceToNow(parseISO(lottery.createdAt), { addSuffix: true, locale: es })
    : 'Fecha desconocida';

  const formattedDrawDate = lottery.drawDate && typeof lottery.drawDate === 'string'
    ? format(parseISO(lottery.drawDate), "P", { locale: es })
    : 'Próximamente';

  return (
    <Card className="flex flex-col h-full overflow-hidden rounded-lg shadow-lg hover:shadow-xl transition-shadow duration-300 ease-in-out border-border bg-card">
      <Link href={`/lottery/${lottery.id}`} className="flex flex-col h-full">
        <CardHeader className="p-0">
          <div className="relative w-full h-48">
            <Image
              src={lottery.imageUrl || `https://picsum.photos/seed/${lottery.id}/400/300`}
              alt={lottery.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              style={{ objectFit: "cover" }}
              className="transition-transform duration-300 group-hover:scale-105"
              priority={priority}
              data-ai-hint={lottery.imageUrl ? lottery.title.substring(0,20) : "lottery prize"}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent"></div>
             <div className="absolute bottom-0 left-0 p-4">
                <CardTitle className="text-2xl font-bold text-primary-foreground drop-shadow-md leading-tight">
                  {lottery.title}
                </CardTitle>
              </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 flex-grow">
          <CardDescription className="text-muted-foreground text-sm mb-3">
            Creado {formattedCreatedAt}
          </CardDescription>
          <div className="space-y-2 text-sm text-foreground/90">
            <div className="flex items-center">
              <CalendarDays className="mr-2 h-4 w-4 text-primary" />
              <span>Sortea el: {formattedDrawDate}</span>
            </div>
            <div className="flex items-center">
              <Gift className="mr-2 h-4 w-4 text-primary" />
              <span>{lottery.numberOfPrizes} Premio{lottery.numberOfPrizes > 1 ? 's' : ''}: {lottery.prizes.slice(0,2).join(', ')}{lottery.prizes.length > 2 ? '...' : ''}</span>
            </div>
            <div className="flex items-center">
              <Ticket className="mr-2 h-4 w-4 text-primary" />
              <span>{lottery.totalNumbers} números en total</span>
            </div>
            <div className="flex items-center">
              <BadgeDollarSign className="mr-2 h-4 w-4 text-primary" />
              <span>Precio por número: 
                {typeof lottery.pricePerNumber === 'number' ?
                  ` $${lottery.pricePerNumber.toLocaleString('es-AR', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
                  : ' Precio no disponible'
                }
              </span>
            </div>
          </div>
        </CardContent>
        <CardFooter className="p-4 border-t border-border/50">
          <Button variant="default" className="w-full shadow-md hover:shadow-lg transition-shadow" aria-label={`Ver detalles del sorteo ${lottery.title}`}>
            Ver Sorteo y Participar
            <Users className="ml-2 h-4 w-4" />
          </Button>
        </CardFooter>
      </Link>
    </Card>
  );
}
