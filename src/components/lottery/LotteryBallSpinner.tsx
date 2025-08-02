
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { cn } from '@/lib/utils';
import styles from './LotteryBallSpinner.module.css'; // Importa el CSS Module

const getNumberOfDigits = (maxNum: 50 | 100 | 200 | 500): number => {
  if (maxNum <= 99) return 2; // Para 50 y 100 (ej. 01-50, 01-99)
  return 3; // Para 200 y 500 (ej. 001-200, 001-500)
};

const numberToPaddedStringArray = (num: number, numDigits: number): string[] => {
  return num.toString().padStart(numDigits, '0').split('');
};

interface LotteryBallSpinnerProps {
  targetNumber: number;
  maxNumber: 50 | 100 | 200 | 500;
  isSpinning: boolean;
  spinDuration?: number;
  onSpinEnd?: () => void;
  className?: string;
}

const LotteryBallSpinner: React.FC<LotteryBallSpinnerProps> = ({
  targetNumber,
  maxNumber,
  isSpinning,
  spinDuration = 3000, // Default spin duration
  onSpinEnd,
  className,
}) => {
  const numberOfDigits = useMemo(() => getNumberOfDigits(maxNumber), [maxNumber]);
  const [currentDigits, setCurrentDigits] = useState<string[]>(() => 
    numberToPaddedStringArray(isSpinning ? 0 : targetNumber, numberOfDigits)
  );
  const [isInternalSpinning, setIsInternalSpinning] = useState(isSpinning);

  const finalTargetDigits = useMemo(
    () => numberToPaddedStringArray(targetNumber, numberOfDigits),
    [targetNumber, numberOfDigits]
  );

  // Lógica de giro de los dígitos individuales
  useEffect(() => {
    setIsInternalSpinning(isSpinning); // Sincronizar estado interno con prop

    if (isSpinning) {
      const intervals = currentDigits.map((_, ballIndex) => {
        return setInterval(() => {
          setCurrentDigits(prevDigits => {
            const newDigits = [...prevDigits];
            let maxFirstDigitValue = 9;

            if (numberOfDigits === 3 && ballIndex === 0) { // Primera bolilla de un número de 3 dígitos
                maxFirstDigitValue = Math.floor(maxNumber / 100);
                 if (maxNumber === 500 && targetNumber > 0 && targetNumber <= 500) { // Ajuste específico para 500
                    // Permite que el primer dígito sea hasta el primer dígito del número máximo
                } else if (maxNumber === 200 && targetNumber > 0 && targetNumber <= 200) { // Ajuste para 200
                    // Idem
                }

            } else if (numberOfDigits === 2 && ballIndex === 0) { // Primera bolilla de un número de 2 dígitos
                maxFirstDigitValue = Math.floor(maxNumber / 10);
                 if (maxNumber === 50 && targetNumber > 0 && targetNumber <= 50) { // Ajuste para 50
                    // Idem
                 }
            }
            // Para las otras bolillas (0-9) o si no hay restricciones específicas
            newDigits[ballIndex] = Math.floor(Math.random() * (maxFirstDigitValue + 1)).toString();
            return newDigits;
          });
        }, 80 + ballIndex * 20); // Cambiar números a diferentes velocidades para un efecto más aleatorio
      });

      const timeoutId = setTimeout(() => {
        intervals.forEach(clearInterval);
        setCurrentDigits(finalTargetDigits);
        setIsInternalSpinning(false); // Detener el giro interno
        if (onSpinEnd) {
          onSpinEnd();
        }
      }, spinDuration);

      return () => {
        intervals.forEach(clearInterval);
        clearTimeout(timeoutId);
      };
    } else {
      // Si no debe girar, mostrar el número objetivo
      setCurrentDigits(finalTargetDigits);
      setIsInternalSpinning(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSpinning, spinDuration, finalTargetDigits, numberOfDigits, onSpinEnd, maxNumber]); // Añadido maxNumber a dependencias
  
  return (
    <div
      className={cn(styles.ballContainer, className)}
      role="status"
      aria-live={isInternalSpinning ? "polite" : "off"}
    >
      {currentDigits.map((digit, index) => (
        <div
          key={index}
          // Aplica la clase de color para el dígito actual y la clase base .ball
          className={cn(styles.ball, styles[`digit${digit}` as keyof typeof styles])}
          // El atributo data-number se usaba en tu CSS original para los fondos,
          // ahora lo manejamos con clases dinámicas styles.digitX
        >
          <div className={styles.number}>{digit}</div>
        </div>
      ))}
    </div>
  );
};

export default LotteryBallSpinner;
