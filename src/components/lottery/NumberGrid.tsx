// src/components/lottery/NumberGrid.tsx
"use client";

import type { LotteryNumber, NumberStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMemo } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge"; // If you want to add status badges

interface NumberGridProps {
  totalNumbers: number;
  lotteryNumbers: LotteryNumber[];
  selectedNumbers: number[]; // New: managed by parent
  onNumberToggle: (numberValue: number) => void; // New: handler from parent
  maxSelection: number;
}

export default function NumberGrid({ 
  totalNumbers, 
  lotteryNumbers, 
  selectedNumbers, 
  onNumberToggle,
  maxSelection 
}: NumberGridProps) {

  const numberStatusMap = useMemo(() => {
    const map = new Map<number, { status: NumberStatus; userName?: string; userSurname?: string }>();
    lotteryNumbers.forEach(num => {
      map.set(num.numberValue, { status: num.status, userName: num.userName, userSurname: num.userSurname });
    });
    return map;
  }, [lotteryNumbers]);

  const getStatusInfo = (numValue: number): { status: NumberStatus; text: string; className: string; tooltip?: string; isSelected: boolean } => {
    const numData = numberStatusMap.get(numValue);
    const isSelectedByUser = selectedNumbers.includes(numValue);

    if (numData) {
      switch (numData.status) {
        case "processing":
          return { 
            status: "processing", 
            text: "Procesando", 
            className: "bg-[hsl(var(--number-processing-bg-light))] text-[hsl(var(--number-processing-fg-light))] dark:bg-[hsl(var(--number-processing-bg-dark))] dark:text-[hsl(var(--number-processing-fg-dark))] cursor-not-allowed opacity-80",
            tooltip: `Solicitado por ${numData.userName || ''} ${numData.userSurname || ''}`.trim(),
            isSelected: false, 
          };
        case "chosen":
          return { 
            status: "chosen", 
            text: "Elegido", 
            className: "bg-[hsl(var(--number-chosen-bg-light))] text-[hsl(var(--number-chosen-fg-light))] dark:bg-[hsl(var(--number-chosen-bg-dark))] dark:text-[hsl(var(--number-chosen-fg-dark))] cursor-not-allowed opacity-70",
            tooltip: `Elegido por ${numData.userName || ''} ${numData.userSurname || ''}`.trim(),
            isSelected: false,
          };
        default: // available (but could be selected by current user)
           if (isSelectedByUser) {
            return { 
              status: "available", 
              text: "Seleccionado", 
              className: "bg-[hsl(var(--number-selected-bg-light))] text-[hsl(var(--number-selected-fg-light))] dark:bg-[hsl(var(--number-selected-bg-dark))] dark:text-[hsl(var(--number-selected-fg-dark))] border-2 border-primary ring-2 ring-primary/50",
              isSelected: true,
            };
          }
          return { 
            status: "available", 
            text: "Disponible", 
            className: "bg-[hsl(var(--number-available-bg-light))] text-[hsl(var(--number-available-fg-light))] dark:bg-[hsl(var(--number-available-bg-dark))] dark:text-[hsl(var(--number-available-fg-dark))] hover:opacity-80 transition-opacity",
            isSelected: false,
          };
      }
    }
    // Number not in lotteryNumbers means it's available
    if (isSelectedByUser) {
      return { 
        status: "available", 
        text: "Seleccionado", 
        className: "bg-[hsl(var(--number-selected-bg-light))] text-[hsl(var(--number-selected-fg-light))] dark:bg-[hsl(var(--number-selected-bg-dark))] dark:text-[hsl(var(--number-selected-fg-dark))] border-2 border-primary ring-2 ring-primary/50",
        isSelected: true,
      };
    }
    return { 
      status: "available", 
      text: "Disponible", 
      className: "bg-[hsl(var(--number-available-bg-light))] text-[hsl(var(--number-available-fg-light))] dark:bg-[hsl(var(--number-available-bg-dark))] dark:text-[hsl(var(--number-available-fg-dark))] hover:opacity-80 transition-opacity",
      isSelected: false,
    };
  };

  return (
    <TooltipProvider delayDuration={100}>
      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2 md:gap-3">
        {Array.from({ length: totalNumbers }, (_, i) => i + 1).map((numValue) => {
          const { status, className, tooltip, isSelected, text } = getStatusInfo(numValue);
          const isEffectivelyDisabled = status === "chosen" || status === "processing";
          // Disable if chosen, processing, OR if it's available but max selections reached and this number is NOT already selected
          const isDisabledForSelection = isEffectivelyDisabled || (status === "available" && !isSelected && selectedNumbers.length >= maxSelection);


          const numberButton = (
             <Button
              key={numValue}
              variant="outline"
              className={cn(
                "h-14 w-full text-lg font-bold rounded-md shadow-sm flex flex-col items-center justify-center p-1 leading-tight relative", // Added relative for badge positioning
                className
              )}
              onClick={() => !isEffectivelyDisabled && onNumberToggle(numValue)} // Only allow toggle if not chosen/processing
              disabled={isDisabledForSelection}
              aria-label={isEffectivelyDisabled ? `Número ${numValue}: ${status === 'chosen' ? 'Elegido' : 'Procesando'}` : (isSelected ? `Deseleccionar número ${numValue}` : `Elegir número ${numValue}`)}
            >
              <span className="block text-2xl">{numValue}</span>
               {/* Optional: Badge for status text, can be styled further */}
               {(status !== "available" || isSelected) && (
                 <Badge 
                    variant={isSelected ? "default" : (status === "processing" ? "secondary" : "outline")} 
                    className="absolute top-0.5 right-0.5 text-[10px] px-1 py-0 leading-none opacity-90"
                 >
                    {text}
                 </Badge>
               )}
            </Button>
          );
          
          if (isEffectivelyDisabled && tooltip) {
            return (
              <Tooltip key={numValue}>
                <TooltipTrigger asChild>{numberButton}</TooltipTrigger>
                <TooltipContent>
                  <p>{tooltip}</p>
                </TooltipContent>
              </Tooltip>
            );
          }
          return numberButton;

        })}
      </div>
      {/* Dialog is now managed by the parent component */}
    </TooltipProvider>
  );
}
