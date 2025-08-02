// src/lib/hooks/useLotteryQueries.ts
"use client";

import { useQuery, useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import {
  getLotteries,
  getLotteryById,
  getLotteryNumbersByLotteryId,
  requestMultipleLotteryNumbers,
  updateLotteryNumberStatus,
  deleteLotteryDocument,
  updateLotteryDocument, 
  performLotteryDraw, // Nueva importación
} from "@/lib/services/lotteryService";
import type { LotterySerializable, LotteryNumber, ParticipantRequest, UpdateLotteryNumberStatusData, UpdateLotteryData, WinnerData } from "@/lib/types"; 

export const LOTTERY_QUERY_KEYS = {
  lotteries: ["lotteries"] as QueryKey,
  lotteryById: (id: string | undefined) => ["lottery", id] as QueryKey,
  lotteryNumbers: (lotteryId: string | undefined) => ["lotteryNumbers", lotteryId] as QueryKey,
};

export function useGetLotteries() {
  return useQuery<LotterySerializable[], Error>({ 
    queryKey: LOTTERY_QUERY_KEYS.lotteries,
    queryFn: () => getLotteries(),
  });
}

export function useGetLotteryById(lotteryId: string | undefined) {
  return useQuery<LotterySerializable | null, Error>({ 
    queryKey: LOTTERY_QUERY_KEYS.lotteryById(lotteryId),
    queryFn: () => (lotteryId ? getLotteryById(lotteryId) : Promise.resolve(null)),
    enabled: !!lotteryId, 
  });
}

export function useGetLotteryNumbers(lotteryId: string | undefined) {
  return useQuery<LotteryNumber[], Error>({
    queryKey: LOTTERY_QUERY_KEYS.lotteryNumbers(lotteryId),
    queryFn: () => (lotteryId ? getLotteryNumbersByLotteryId(lotteryId) : Promise.resolve([])),
    enabled: !!lotteryId,
  });
}

interface RequestMultipleNumbersVariables {
  lotteryId: string;
  requests: ParticipantRequest[];
}

export function useRequestMultipleLotteryNumbers() {
  const queryClient = useQueryClient();
  return useMutation<string[], Error, RequestMultipleNumbersVariables>({
    mutationFn: ({ lotteryId, requests }) => 
      requestMultipleLotteryNumbers(lotteryId, requests),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: LOTTERY_QUERY_KEYS.lotteryNumbers(variables.lotteryId) });
    },
    onError: (error, variables) => {
      console.error('[useLotteryQueries] onError - useRequestMultipleLotteryNumbers failed:', error);
      console.error('[useLotteryQueries] onError - Variables for failed useRequestMultipleLotteryNumbers:', variables);
    }
  });
}

export function useUpdateLotteryNumberStatus() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, UpdateLotteryNumberStatusData>({
    mutationFn: ({ lotteryNumberId, newStatus }) => 
      updateLotteryNumberStatus(lotteryNumberId, newStatus),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: LOTTERY_QUERY_KEYS.lotteryNumbers(variables.lotteryId) });
       // Opcionalmente, invalidar el sorteo específico si el estado de los números es crítico para su visualización
      queryClient.invalidateQueries({ queryKey: LOTTERY_QUERY_KEYS.lotteryById(variables.lotteryId) });
    },
    onError: (error, variables) => {
      console.error('[useLotteryQueries] onError - useUpdateLotteryNumberStatus failed:', error);
      console.error('[useLotteryQueries] onError - Variables for failed useUpdateLotteryNumberStatus:', variables);
    }
  });
}

interface UpdateLotteryVariables {
  lotteryId: string;
  updates: UpdateLotteryData;
}
export function useUpdateLottery() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, UpdateLotteryVariables>({
    mutationFn: ({ lotteryId, updates }) => updateLotteryDocument(lotteryId, updates),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: LOTTERY_QUERY_KEYS.lotteries });
      queryClient.invalidateQueries({ queryKey: LOTTERY_QUERY_KEYS.lotteryById(variables.lotteryId) });
    },
     onError: (error, variables) => {
      console.error('[useLotteryQueries] onError - useUpdateLottery failed:', error);
      console.error('[useLotteryQueries] onError - Variables for failed useUpdateLottery:', variables);
    }
  });
}

export function useDeleteLottery() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({ 
    mutationFn: (lotteryId) => deleteLotteryDocument(lotteryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LOTTERY_QUERY_KEYS.lotteries });
    },
    onError: (error, lotteryId) => {
      console.error(`[useLotteryQueries] onError - useDeleteLottery failed for lotteryId ${lotteryId}:`, error);
    }
  });
}

// Nuevo hook para realizar el sorteo
export function usePerformLotteryDraw() {
  const queryClient = useQueryClient();
  return useMutation<WinnerData[], Error, string>({ // Devuelve WinnerData[], el error es Error, y recibe lotteryId (string)
    mutationFn: (lotteryId) => performLotteryDraw(lotteryId),
    onSuccess: (data, lotteryId) => {
      // Invalidar el sorteo específico para actualizar su estado (isCompleted, winners)
      queryClient.invalidateQueries({ queryKey: LOTTERY_QUERY_KEYS.lotteryById(lotteryId) });
      // Invalidar la lista de sorteos si se muestra el estado isCompleted en ella
      queryClient.invalidateQueries({ queryKey: LOTTERY_QUERY_KEYS.lotteries });
      // No es necesario invalidar lotteryNumbers aquí a menos que su estado cambie durante el sorteo (lo cual no es el caso)
    },
    onError: (error, lotteryId) => {
      console.error(`[useLotteryQueries] onError - usePerformLotteryDraw failed for lotteryId ${lotteryId}:`, error);
    }
  });
}
