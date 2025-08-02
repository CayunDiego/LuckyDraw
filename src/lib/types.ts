import type { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface WinnerData {
  prizeIndex: number; // 0 para el primer premio, 1 para el segundo, etc.
  prizeDescription: string;
  numberValue: number;
  userName?: string;
  userSurname?: string;
  userPhoneNumber?: string; // Mantenemos el teléfono por si se quiere contactar al ganador
}

// Original Lottery type representing Firestore data structure
export interface Lottery {
  id: string; // Firestore document ID
  title: string;
  adminUid: string;
  totalNumbers: 50 | 100 | 200 | 500;
  pricePerNumber: number;
  numberOfPrizes: 1 | 2 | 3 | 4;
  prizes: string[];
  imageUrl?: string;
  whatsappNumber: string;
  createdAt: Timestamp | null; // Firestore Timestamp
  drawDate: Timestamp | null; // Firestore Timestamp for the draw date
  updatedAt?: Timestamp | null; // Firestore Timestamp for updates
  isCompleted?: boolean; // Indica si el sorteo ya se realizó
  winners?: WinnerData[]; // Array para almacenar los ganadores
}

// Serializable Lottery type for client components
export interface LotterySerializable extends Omit<Lottery, 'createdAt' | 'drawDate' | 'updatedAt'> {
  createdAt: string | null; // ISO date string
  drawDate: string | null; // ISO date string for the draw date
  updatedAt?: string | null; // ISO date string for updates
  hasChosenParticipants?: boolean; 
  isCompleted?: boolean;
  winners?: WinnerData[];
}


export type NumberStatus = "available" | "processing" | "chosen";

// Original LotteryNumber type representing Firestore data structure
export interface LotteryNumberFirestore {
  id: string; // Firestore document ID (auto-generated)
  lotteryId: string; // Foreign key to the Lottery
  numberValue: number; // The actual number (1 to totalNumbers)
  status: NumberStatus;
  userName?: string;
  userSurname?: string;
  userPhoneNumber?: string;
  requestedAt?: Timestamp | null; // Firestore Timestamp
  chosenAt?: Timestamp | null; // Firestore Timestamp
}

// Serializable LotteryNumber type for client components
export interface LotteryNumber extends Omit<LotteryNumberFirestore, 'requestedAt' | 'chosenAt'> {
  requestedAt: string | null; // ISO date string
  chosenAt: string | null; // ISO date string
}


export interface CreateLotteryData extends Omit<Lottery, 'id' | 'createdAt' | 'drawDate' | 'updatedAt' | 'isCompleted' | 'winners'> {
  drawDate: Date; // JS Date object from the form
  imageUrl?: string;
}

// This interface is used when a participant requests numbers.
export interface ParticipantRequest {
  numberValue: number;
  userName: string;
  userSurname: string;
  userPhoneNumber: string;
}

// Data structure for the form in RequestNumberDialog
export interface ParticipantDetails {
  userName: string;
  userSurname: string;
  userPhoneNumber: string;
}

// Data for updating a lottery number's status
export interface UpdateLotteryNumberStatusData {
  lotteryNumberId: string;
  lotteryId: string; // Needed for query invalidation
  newStatus: Extract<NumberStatus, "chosen" | "available">;
}

// Data for updating a lottery document
export interface UpdateLotteryData {
  title?: string;
  drawDate?: Date | null;
  numberOfPrizes?: 1 | 2 | 3 | 4;
  prizes?: string[];
  whatsappNumber?: string;
  imageUrl?: string | undefined | null; 
}
