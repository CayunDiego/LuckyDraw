
// src/lib/services/lotteryService.ts
"use server";

import {
  collection,
  addDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  runTransaction,
  serverTimestamp,
  Timestamp,
  orderBy,
  limit,
  updateDoc,
  deleteDoc,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  getFirestore, // Necesario para getFirestore(app)
  deleteField,
  type FirestoreErrorCode,
  type DocumentReference,
  // Firestore, // No importar la clase Firestore si no se usa instanceof
} from 'firebase/firestore';
import { app, db as globalDb, getFirebaseInitializationError } from '@/lib/firebase'; // Importar db como globalDb
import type { Firestore as FirestoreType } from 'firebase/firestore'; // Solo para el tipo
import type { Lottery, LotterySerializable, LotteryNumber, LotteryNumberFirestore, CreateLotteryData, NumberStatus, ParticipantRequest, UpdateLotteryData, WinnerData } from '@/lib/types';

// Función de validación de la instancia de Firestore simplificada al máximo
function checkDbInstance(
  dbInstance: any,
  functionName: string,
  operationContext: string
): asserts dbInstance is FirestoreType {
  const firebaseInitError = getFirebaseInitializationError();
  if (firebaseInitError) {
    const initErr = `[${functionName} CRITICAL PRE-CHECK @ ${operationContext}] Firebase app not properly initialized. Error from firebase.ts: ${firebaseInitError}`;
    console.error(initErr);
    throw new Error(initErr);
  }

  if (!app) {
    const appErr = `[${functionName} CRITICAL PRE-CHECK @ ${operationContext}] Firebase 'app' instance imported from @/lib/firebase is null or undefined.`;
    console.error(appErr);
    throw new Error(appErr);
  }

  let isValid = true;
  const checksFailed: string[] = [];
  let instanceDetailsForLog: any = {};

  if (!dbInstance || typeof dbInstance !== 'object') {
    isValid = false;
    checksFailed.push("isNotNullOrObject");
  } else {
    instanceDetailsForLog.details_dbInstance_keys = Object.keys(dbInstance); // Log keys for inspection
    if (!dbInstance.app || typeof dbInstance.app !== 'object') {
      isValid = false;
      checksFailed.push("hasAppProperty");
    } else if (!dbInstance.app.options || typeof dbInstance.app.options !== 'object') {
      isValid = false;
      checksFailed.push("hasAppOptions");
    } else {
      const projectId = String(dbInstance.app.options.projectId || '').trim();
      if (projectId === '' || ['undefined', 'null'].includes(projectId.toLowerCase())) {
        isValid = false;
        checksFailed.push("hasValidProjectIdInAppOptions");
      }
    }
  }

  if (!isValid) {
    const typeError = `[${functionName} CRITICAL @ ${operationContext}] DATABASE_TYPE_ERROR: dbInstance does not appear to be a valid Firestore instance based on basic checks. Failed checks: ${checksFailed.join(', ')}. Type: ${typeof dbInstance}, Value: ${String(dbInstance)}. Details: ${JSON.stringify(instanceDetailsForLog)}`;
    console.error(typeError);
    throw new Error(typeError);
  }
  // Si pasa las comprobaciones, asumimos que es una instancia utilizable por el SDK.
  // console.log(`[${functionName} DEBUG @ ${operationContext}] checkDbInstance: DB instance basic checks passed. ProjectId: "${String(dbInstance.app.options.projectId).trim()}"`);
}


export async function createLotteryDocument(data: CreateLotteryData): Promise<string> {
  const functionName = 'createLotteryDocument';
  console.log(`[${functionName} SERVER ACTION] Entered. Title: "${data.title}"`);
  checkDbInstance(globalDb, functionName, "creando sorteo");

  try {
    const lotteryToCreate = {
      ...data,
      pricePerNumber: Number(data.pricePerNumber),
      createdAt: serverTimestamp() as Timestamp,
      updatedAt: serverTimestamp() as Timestamp,
      drawDate: data.drawDate ? Timestamp.fromDate(data.drawDate) : null,
      isCompleted: false,
      winners: [],
    };
    
    const docRef = await addDoc(collection(globalDb, "lotteries"), lotteryToCreate);
    console.log(`[${functionName} SUCCESS] Lottery document created with ID: ${docRef.id}`);
    return docRef.id;
  } catch (error: any) {
    console.error(`[${functionName} CATCH_BLOCK_ERROR] Error creating lottery document:`, error, "Stack:", error.stack);
    if (error instanceof Error && typeof (error as any).code === 'string') {
        const firebaseError = error as { code: string; message: string };
        throw new Error(`FIREBASE_ERROR (${firebaseError.code}): ${firebaseError.message}. No se pudo crear el sorteo.`);
    }
    throw new Error(`SERVER_ACTION_ERROR: Ocurrió un error desconocido al intentar crear el sorteo: ${String(error)}`);
  }
}

export async function updateLotteryDocument(lotteryId: string, updates: UpdateLotteryData): Promise<void> {
  const functionName = 'updateLotteryDocument';
  console.log(`[${functionName} SERVER ACTION] Entered. LotteryId: "${lotteryId}"`);
  checkDbInstance(globalDb, functionName, `actualizando sorteo ID: ${lotteryId}`);
  
  try {
    const lotteryRef = doc(globalDb, "lotteries", lotteryId);
    const dataToUpdate: { [key: string]: any } = { ...updates, updatedAt: serverTimestamp() }; 
    
    if (updates.drawDate && updates.drawDate instanceof Date) {
      dataToUpdate.drawDate = Timestamp.fromDate(updates.drawDate);
    } else if (updates.drawDate === null) { 
      dataToUpdate.drawDate = null;
    } else if (updates.hasOwnProperty('drawDate') && updates.drawDate === undefined) {
       delete dataToUpdate.drawDate;
    }

    if (updates.hasOwnProperty('imageUrl') && (updates.imageUrl === undefined || updates.imageUrl === null)) {
        dataToUpdate.imageUrl = deleteField();
    }

    for (const key in dataToUpdate) {
      if (dataToUpdate[key] === undefined && key !== 'imageUrl') { 
        delete dataToUpdate[key];
      }
    }
    
    await updateDoc(lotteryRef, dataToUpdate);
    console.log(`[${functionName} SUCCESS] Lottery document "${lotteryId}" updated.`);
  } catch (error: any) {
    console.error(`[${functionName} CATCH_BLOCK_ERROR] Error updating lottery document ${lotteryId}:`, error, "Stack:", error.stack);
    if (error instanceof Error && typeof (error as any).code === 'string') {
      const firebaseError = error as { code: string; message: string };
      throw new Error(`FIREBASE_ERROR (${firebaseError.code}): ${firebaseError.message}. No se pudo actualizar el sorteo.`);
    }
    throw new Error(`SERVER_ACTION_ERROR: Ocurrió un error desconocido al intentar actualizar el sorteo: ${String(error)}`);
  }
}

export async function getLotteries(count: number = 20): Promise<LotterySerializable[]> {
  const functionName = 'getLotteries';
  console.log(`[${functionName} SERVER ACTION] Entered. Count: ${count}`);
  checkDbInstance(globalDb, functionName, "obteniendo lista de sorteos");

  try {
    const lotteriesRef = collection(globalDb, "lotteries");
    const q = query(lotteriesRef, orderBy("createdAt", "desc"), limit(count));
    const querySnapshot = await getDocs(q);
    const lotteriesData: LotterySerializable[] = [];
    
    for (const docSnap of querySnapshot.docs) {
      const data = docSnap.data() as Omit<Lottery, 'id'>; 
      const createdAtTimestamp = data.createdAt;
      const drawDateTimestamp = data.drawDate;
      const updatedAtTimestamp = data.updatedAt;

      const numbersRef = collection(globalDb, "lotteryNumbers");
      const qChosen = query(numbersRef, where("lotteryId", "==", docSnap.id), where("status", "==", "chosen"), limit(1));
      const chosenSnapshot = await getDocs(qChosen);

      lotteriesData.push({ 
        id: docSnap.id, 
        ...data,
        pricePerNumber: typeof data.pricePerNumber === 'number' ? data.pricePerNumber : 0,
        createdAt: createdAtTimestamp instanceof Timestamp ? createdAtTimestamp.toDate().toISOString() : (typeof createdAtTimestamp === 'string' ? createdAtTimestamp : null),
        drawDate: drawDateTimestamp instanceof Timestamp ? drawDateTimestamp.toDate().toISOString() : (typeof drawDateTimestamp === 'string' ? drawDateTimestamp : null),
        updatedAt: updatedAtTimestamp instanceof Timestamp ? updatedAtTimestamp.toDate().toISOString() : (typeof updatedAtTimestamp === 'string' ? updatedAtTimestamp : null),
        isCompleted: data.isCompleted ?? false,
        winners: data.winners ?? [],
        hasChosenParticipants: !chosenSnapshot.empty,
      }); 
    }
    console.log(`[${functionName} SUCCESS] Fetched ${lotteriesData.length} lotteries.`);
    return lotteriesData;
  } catch (error: any) {
    console.error(`[${functionName} CATCH_BLOCK_ERROR] Error fetching lotteries:`, error, "Stack:", error.stack);
    if (error instanceof Error && typeof (error as any).code === 'string') {
        const firebaseError = error as { code: string; message: string };
        throw new Error(`FIREBASE_ERROR (${firebaseError.code}): ${firebaseError.message}. No se pudieron obtener los sorteos.`);
    }
    throw new Error(`SERVER_ACTION_ERROR: No se pudieron obtener los sorteos: ${String(error)}`);
  }
}

export async function getLotteryById(lotteryId: string): Promise<LotterySerializable | null> {
  const functionName = 'getLotteryById';
  console.log(`[${functionName} SERVER ACTION] Entered. lotteryId: "${lotteryId}"`);
  checkDbInstance(globalDb, functionName, `getting lottery by ID: ${lotteryId}`);

  try {
    const lotteryRef = doc(globalDb, "lotteries", lotteryId);
    const docSnap = await getDoc(lotteryRef);
    if (docSnap.exists()) {
      const data = docSnap.data() as Omit<Lottery, 'id'>;
      const createdAtTimestamp = data.createdAt;
      const drawDateTimestamp = data.drawDate;
      const updatedAtTimestamp = data.updatedAt;
      console.log(`[${functionName} SUCCESS] Lottery found with ID ${lotteryId}.`);
      return { 
        id: docSnap.id, 
        ...data,
        pricePerNumber: typeof data.pricePerNumber === 'number' ? data.pricePerNumber : 0,
        createdAt: createdAtTimestamp instanceof Timestamp ? createdAtTimestamp.toDate().toISOString() : (typeof createdAtTimestamp === 'string' ? createdAtTimestamp : null),
        drawDate: drawDateTimestamp instanceof Timestamp ? drawDateTimestamp.toDate().toISOString() : (typeof drawDateTimestamp === 'string' ? drawDateTimestamp : null),
        updatedAt: updatedAtTimestamp instanceof Timestamp ? updatedAtTimestamp.toDate().toISOString() : (typeof updatedAtTimestamp === 'string' ? updatedAtTimestamp : null),
        isCompleted: data.isCompleted ?? false,
        winners: data.winners ?? [],
      };
    }
    console.warn(`[${functionName} NOT_FOUND] Lottery with ID ${lotteryId} not found.`);
    return null;
  } catch (error: any) {
    console.error(`[${functionName} CATCH_BLOCK_ERROR] Error fetching lottery with ID ${lotteryId}:`, error, "Stack:", error.stack);
     if (error instanceof Error && typeof (error as any).code === 'string') {
        const firebaseError = error as { code: string; message: string };
        throw new Error(`FIREBASE_ERROR (${firebaseError.code}): ${firebaseError.message}. No se pudo obtener el sorteo.`);
    }
    throw new Error(`SERVER_ACTION_ERROR: No se pudo obtener el sorteo: ${String(error)}`);
  }
}

export async function getLotteryNumbersByLotteryId(lotteryId: string): Promise<LotteryNumber[]> {
  const functionName = 'getLotteryNumbersByLotteryId';
  console.log(`[${functionName} SERVER ACTION] Entered. lotteryId: "${lotteryId}"`);
  checkDbInstance(globalDb, functionName, `getting numbers for lottery ID: ${lotteryId}`);
  
  try {
    const numbersRef = collection(globalDb, "lotteryNumbers");
    const q = query(numbersRef, where("lotteryId", "==", lotteryId), orderBy("numberValue", "asc"));
    const querySnapshot = await getDocs(q);
    const numbers: LotteryNumber[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data() as Omit<LotteryNumberFirestore, 'id'>;
      const requestedAtTimestamp = data.requestedAt;
      const chosenAtTimestamp = data.chosenAt;
      numbers.push({ 
        id: docSnap.id, 
        ...data,
        userPhoneNumber: data.userPhoneNumber || undefined,
        requestedAt: requestedAtTimestamp instanceof Timestamp ? requestedAtTimestamp.toDate().toISOString() : (typeof requestedAtTimestamp === 'string' ? requestedAtTimestamp : null),
        chosenAt: chosenAtTimestamp instanceof Timestamp ? chosenAtTimestamp.toDate().toISOString() : (typeof chosenAtTimestamp === 'string' ? chosenAtTimestamp : null),
      });
    });
    console.log(`[${functionName} SUCCESS] Fetched ${numbers.length} numbers for lottery ${lotteryId}.`);
    return numbers;
  } catch (error: any) {
    console.error(`[${functionName} CATCH_BLOCK_ERROR] Error fetching numbers for lottery ${lotteryId}:`, error, "Stack:", error.stack);
    if (error instanceof Error && typeof (error as { code?: FirestoreErrorCode })?.code === 'string') {
        const firebaseError = error as { code: FirestoreErrorCode; message: string };
        if (firebaseError.code === 'failed-precondition') {
             throw new Error(`FIREBASE_ERROR (${firebaseError.code}): ${firebaseError.message}. Esta consulta requiere un índice compuesto en Firestore. Por favor, crea el índice en la consola de Firebase para la colección 'lotteryNumbers' con los campos 'lotteryId' (ascendente) y 'numberValue' (ascendente). Si ya lo creaste, espera unos minutos a que se active.`);
        }
        throw new Error(`FIREBASE_ERROR (${firebaseError.code}): ${firebaseError.message}. No se pudieron obtener los números del sorteo.`);
    }
    throw new Error(`SERVER_ACTION_ERROR: No se pudieron obtener los números del sorteo: ${String(error)}`);
  }
}

export async function requestMultipleLotteryNumbers(
  lotteryId: string,
  requests: ParticipantRequest[]
): Promise<string[]> {
  const functionName = 'requestMultipleLotteryNumbers';
  console.log(`[${functionName} SERVER ACTION] Entered. LotteryId: "${lotteryId}", Number of requests: ${requests.length}`);
  checkDbInstance(globalDb, functionName, `processing requests for lottery ID: ${lotteryId}`);

  if (!lotteryId || typeof lotteryId !== 'string' || lotteryId.trim() === '') {
    throw new Error(`[${functionName} INVALID_ARGUMENT] lotteryId es inválido.`);
  }
  if (!Array.isArray(requests) || requests.length === 0) {
    throw new Error(`[${functionName} INVALID_ARGUMENT] El array 'requests' está vacío o no es un array.`);
  }
  for (const req of requests) {
    if (!req || typeof req.numberValue !== 'number' || req.numberValue <= 0 || 
        !req.userName || typeof req.userName !== 'string' || req.userName.trim() === '' ||
        !req.userSurname || typeof req.userSurname !== 'string' || req.userSurname.trim() === '' ||
        !req.userPhoneNumber || typeof req.userPhoneNumber !== 'string' || req.userPhoneNumber.trim() === '') {
      throw new Error(`[${functionName} INVALID_ARGUMENT] Datos inválidos en una de las solicitudes: ${JSON.stringify(req)}.`);
    }
  }

  const successfulRequestDocIds: string[] = [];
  const numbersCollectionRef = collection(globalDb, "lotteryNumbers");
  
  for (const request of requests) {
    const { numberValue, userName, userSurname, userPhoneNumber } = request;
    let docRefToProcess: DocumentReference<DocumentData>;
    let existingDocData: LotteryNumberFirestore | null = null;
    let isNewDocument = true;

    try {
      const q = query(
        numbersCollectionRef,
        where("lotteryId", "==", lotteryId),
        where("numberValue", "==", numberValue),
        limit(1)
      );
      const querySnapshotOutsideTx = await getDocs(q);

      if (!querySnapshotOutsideTx.empty) {
        docRefToProcess = querySnapshotOutsideTx.docs[0].ref;
        existingDocData = querySnapshotOutsideTx.docs[0].data() as LotteryNumberFirestore;
        isNewDocument = false;
      } else {
        docRefToProcess = doc(numbersCollectionRef); // Firestore generará ID al usar transaction.set
      }
      
      await runTransaction(globalDb, async (transaction) => {
        const currentDocSnapshot = await transaction.get(docRefToProcess);
        
        if (currentDocSnapshot.exists()) {
          const docDataFromTransaction = currentDocSnapshot.data() as LotteryNumberFirestore;
          if (docDataFromTransaction.status === "chosen") {
            throw new Error(`El número ${numberValue} ya está elegido por ${docDataFromTransaction.userName || 'otro participante'}.`);
          }
          if (docDataFromTransaction.status === "processing" && 
              (docDataFromTransaction.userName !== userName.trim() || docDataFromTransaction.userSurname !== userSurname.trim())) {
             throw new Error(`El número ${numberValue} ya está siendo procesado por ${docDataFromTransaction.userName || 'otro participante'}. Intenta con otro número.`);
          }
          transaction.update(docRefToProcess, {
            status: "processing" as NumberStatus,
            userName: userName.trim(),
            userSurname: userSurname.trim(),
            userPhoneNumber: userPhoneNumber.trim(),
            requestedAt: serverTimestamp() as Timestamp,
            chosenAt: null, 
          });
        } else { // El documento no existe, debemos crearlo
          transaction.set(docRefToProcess, {
            lotteryId,
            numberValue,
            status: "processing" as NumberStatus,
            userName: userName.trim(),
            userSurname: userSurname.trim(),
            userPhoneNumber: userPhoneNumber.trim(),
            requestedAt: serverTimestamp() as Timestamp,
            chosenAt: null,
          });
        }
      });
      successfulRequestDocIds.push(docRefToProcess.id);
      console.log(`[${functionName} SUCCESS_SINGLE_REQUEST] Number ${numberValue} processed for lottery ${lotteryId}. Doc ID: ${docRefToProcess.id}`);

    } catch (error: any) {
      console.error(`[${functionName} CATCH_BLOCK_ERROR_SINGLE_REQUEST] Error processing number ${numberValue} for lottery ${lotteryId}:`, error, error.stack);
      let errorMessage = error.message || `Ocurrió un error al procesar el número ${numberValue}.`;
      if (error instanceof Error && typeof (error as any).code === 'string') {
          const firebaseError = error as { code: string; message: string };
          errorMessage = `FIREBASE_ERROR (${firebaseError.code}) para número ${numberValue}: ${firebaseError.message}.`;
      }
      throw new Error(errorMessage);
    }
  }
  console.log(`[${functionName} SUCCESS_ALL_REQUESTS] Processed ${successfulRequestDocIds.length} numbers successfully.`);
  return successfulRequestDocIds;
}

export async function updateLotteryNumberStatus(
  lotteryNumberId: string,
  newStatus: Extract<NumberStatus, "chosen" | "available">
): Promise<void> {
  const functionName = 'updateLotteryNumberStatus';
  console.log(`[${functionName} SERVER ACTION] Entered. lotteryNumberId: "${lotteryNumberId}", newStatus: "${newStatus}"`);
  checkDbInstance(globalDb, functionName, `actualizando estado para lotteryNumber ID: ${lotteryNumberId}`);
  
  if (!lotteryNumberId || typeof lotteryNumberId !== 'string' || lotteryNumberId.trim() === '') {
    throw new Error(`[${functionName} INVALID_ARGUMENT] lotteryNumberId es inválido: "${lotteryNumberId}"`);
  }
  if (newStatus !== "chosen" && newStatus !== "available") {
    throw new Error(`[${functionName} INVALID_ARGUMENT] newStatus es inválido: "${newStatus}"`);
  }

  try {
    const numberDocRef = doc(globalDb, "lotteryNumbers", lotteryNumberId);
    let updateData: Partial<Omit<LotteryNumberFirestore, 'id' | 'lotteryId' | 'numberValue'>> = { status: newStatus };

    if (newStatus === "chosen") {
      updateData.chosenAt = serverTimestamp() as Timestamp;
    } else if (newStatus === "available") {
      updateData = {
        ...updateData,
        userName: deleteField(),
        userSurname: deleteField(),
        userPhoneNumber: deleteField(),
        requestedAt: deleteField(), 
        chosenAt: deleteField(),    
      };
    }
    
    await updateDoc(numberDocRef, updateData);
    console.log(`[${functionName} SUCCESS] Status updated for lotteryNumber ${lotteryNumberId} to ${newStatus}.`);
  } catch (error: any) {
    console.error(`[${functionName} CATCH_BLOCK_ERROR] Error updating status for lotteryNumber ${lotteryNumberId}:`, error, "Stack:", error.stack);
    if (error instanceof Error && typeof (error as any).code === 'string') {
      const firebaseError = error as { code: string; message: string };
      throw new Error(`FIREBASE_ERROR (${firebaseError.code}): ${firebaseError.message}. No se pudo actualizar el estado del número.`);
    }
    throw new Error(`SERVER_ACTION_ERROR: Ocurrió un error desconocido al actualizar el estado del número: ${String(error)}`);
  }
}

export async function deleteLotteryDocument(lotteryId: string): Promise<void> {
  const functionName = 'deleteLotteryDocument';
  console.log(`[${functionName} SERVER ACTION] Entered. LotteryId: "${lotteryId}"`);
  checkDbInstance(globalDb, functionName, `eliminando sorteo ID: ${lotteryId}`);

  if (!lotteryId) {
    throw new Error(`[${functionName} INVALID_ARGUMENT] ID de sorteo inválido.`);
  }

  try {
    const numbersCollectionRef = collection(globalDb, 'lotteryNumbers');
    const qChosen = query(numbersCollectionRef, where("lotteryId", "==", lotteryId), where("status", "==", "chosen"), limit(1));
    const chosenSnapshot = await getDocs(qChosen);

    if (!chosenSnapshot.empty) {
      console.warn(`[${functionName} FORBIDDEN] Attempt to delete lottery "${lotteryId}" which has chosen participants.`);
      throw new Error("Este sorteo tiene participantes confirmados y no se puede eliminar.");
    }

    const batch = writeBatch(globalDb);
    
    const lotteryDocRef = doc(globalDb, 'lotteries', lotteryId);
    batch.delete(lotteryDocRef);

    const qAllNumbersForLottery = query(numbersCollectionRef, where("lotteryId", "==", lotteryId));
    const allNumbersSnapshot = await getDocs(qAllNumbersForLottery);
    allNumbersSnapshot.forEach(docSnap => {
      batch.delete(docSnap.ref);
    });

    await batch.commit();
    console.log(`[${functionName} SUCCESS] Lottery "${lotteryId}" and its associated numbers deleted.`);
  } catch (error: any) {
    console.error(`[${functionName} CATCH_BLOCK_ERROR] Error deleting lottery ${lotteryId}:`, error, "Stack:", error.stack);
    if (error instanceof Error) {
      if (error.message.startsWith("Este sorteo tiene participantes confirmados")) {
        throw error;
      }
      if (typeof (error as any).code === 'string') {
        const firebaseError = error as { code: string; message: string };
        throw new Error(`FIREBASE_ERROR (${firebaseError.code}): ${firebaseError.message}. No se pudo eliminar el sorteo.`);
      }
    }
    throw new Error(`SERVER_ACTION_ERROR: Ocurrió un error desconocido al intentar eliminar el sorteo: ${String(error)}`);
  }
}

export async function performLotteryDraw(lotteryId: string): Promise<WinnerData[]> {
  const functionName = 'performLotteryDraw';
  console.log(`[${functionName} SERVER ACTION] Entered. LotteryId: "${lotteryId}"`);
  checkDbInstance(globalDb, functionName, `realizando sorteo para ID: ${lotteryId}`);

  try {
    const lotteryRef = doc(globalDb, "lotteries", lotteryId);
    const lotterySnap = await getDoc(lotteryRef);

    if (!lotterySnap.exists()) {
      throw new Error("Sorteo no encontrado.");
    }

    const lotteryData = lotterySnap.data() as Lottery;
    if (lotteryData.isCompleted) {
      throw new Error("Este sorteo ya ha sido realizado.");
    }

    const numbersCollectionRef = collection(globalDb, "lotteryNumbers");
    const qChosen = query(numbersCollectionRef, where("lotteryId", "==", lotteryId), where("status", "==", "chosen"));
    const chosenSnapshot = await getDocs(qChosen);

    const confirmedParticipants: LotteryNumberFirestore[] = [];
    chosenSnapshot.forEach(doc => {
      confirmedParticipants.push({ id: doc.id, ...doc.data() } as LotteryNumberFirestore);
    });

    if (confirmedParticipants.length === 0) {
      throw new Error("No hay participantes confirmados para realizar el sorteo.");
    }
    
    const numberOfPrizesToDraw = lotteryData.numberOfPrizes;
    if (confirmedParticipants.length < numberOfPrizesToDraw) {
      throw new Error(`No hay suficientes participantes confirmados (${confirmedParticipants.length}) para sortear ${numberOfPrizesToDraw} premios.`);
    }

    const shuffledParticipants = [...confirmedParticipants].sort(() => 0.5 - Math.random());
    
    const winners: WinnerData[] = [];
    for (let i = 0; i < numberOfPrizesToDraw; i++) {
      if (shuffledParticipants[i]) { 
        const winnerDoc = shuffledParticipants[i];
        winners.push({
          prizeIndex: i,
          prizeDescription: lotteryData.prizes[i] || `Premio ${i + 1}`,
          numberValue: winnerDoc.numberValue,
          userName: winnerDoc.userName,
          userSurname: winnerDoc.userSurname,
          userPhoneNumber: winnerDoc.userPhoneNumber
        });
      }
    }

    await updateDoc(lotteryRef, {
      isCompleted: true,
      winners: winners,
      updatedAt: serverTimestamp()
    });
    console.log(`[${functionName} SUCCESS] Lottery draw completed for "${lotteryId}". Winners:`, winners);
    return winners;

  } catch (error: any) {
    console.error(`[${functionName} CATCH_BLOCK_ERROR] Error performing lottery draw for ${lotteryId}:`, error, "Stack:", error.stack);
    if (error instanceof Error) {
        throw error; 
    }
    throw new Error(`SERVER_ACTION_ERROR: Ocurrió un error desconocido al realizar el sorteo: ${String(error)}`);
  }
}

    