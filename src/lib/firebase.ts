
// src/lib/firebase.ts
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
// Importar getFirestore y el TIPO Firestore por separado
import { getFirestore, type Firestore as FirestoreType } from 'firebase/firestore'; 
import { getStorage, type FirebaseStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID, // Include if using Measurement ID
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: FirestoreType | null = null; 
let storage: FirebaseStorage | null = null;
let googleProvider: GoogleAuthProvider | null = null;
let firebaseInitializationError: string | null = null;

console.log("[firebase.ts] Usando configuración de Firebase desde variables de entorno:", firebaseConfig);

try {
  const essentialKeys: (keyof typeof firebaseConfig)[] = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
  let allEssentialKeysPresent = true;
  const missingOrInvalidKeys: string[] = [];

  for (const key of essentialKeys) {
    const value = firebaseConfig[key];
    if (!value || 
        String(value).trim() === '' || 
        String(value).toLowerCase().trim().startsWith('tu_') || 
        String(value).toLowerCase().trim() === 'undefined' || 
        String(value).toLowerCase().trim() === 'null'
    ) {
      allEssentialKeysPresent = false;
      missingOrInvalidKeys.push(key);
    }
  }

  if (firebaseConfig.storageBucket && !firebaseConfig.storageBucket.endsWith('.appspot.com')) {
    console.warn(`[firebase.ts] ADVERTENCIA: El formato de storageBucket ("${firebaseConfig.storageBucket}") podría ser incorrecto. Generalmente se espera el formato ".appspot.com" para la configuración del SDK.`);
  }
  
  if (!allEssentialKeysPresent) {
    const errorMsg = `[firebase.ts] CRITICAL_INIT_FAILURE: Faltan o son inválidas claves esenciales de Firebase en la configuración codificada: ${missingOrInvalidKeys.join(', ')}. Valores actuales: ${JSON.stringify(firebaseConfig, (k, v) => missingOrInvalidKeys.includes(k) ? `INVALID_OR_MISSING: ${v}` : v, 2)}`;
    firebaseInitializationError = errorMsg;
    throw new Error(errorMsg);
  }
  console.log("[firebase.ts] Todas las claves esenciales de Firebase están presentes y parecen válidas.");

  if (!getApps().length) {
    console.log("[firebase.ts] No hay aplicaciones de Firebase inicializadas todavía. Llamando a initializeApp() con la configuración de variables de entorno...");
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
    console.log("[firebase.ts] Aplicación de Firebase ya inicializada. Obteniendo instancia existente...");
  }

  const currentAppProjectId = app?.options?.projectId?.trim();
  const isValidAppProjectId = typeof currentAppProjectId === 'string' && currentAppProjectId !== '' && !['undefined', 'null'].includes(currentAppProjectId.toLowerCase());

  if (!app || !app.options || !isValidAppProjectId) {
    const appOptionsError = `[firebase.ts] CRITICAL_INIT_FAILURE: App de Firebase inicializada, pero app.options.projectId es inválido: "${currentAppProjectId}".`;
    firebaseInitializationError = appOptionsError;
    app = null; 
    throw new Error(appOptionsError);
  }
  console.log("[firebase.ts] Referencia de Firebase App obtenida. Nombre de la app:", app.name, ". Project ID desde app.options:", currentAppProjectId);
  
  auth = getAuth(app);
  
  console.log("[firebase.ts] About to call getFirestore(app)...");
  db = getFirestore(app);

  // Verificación de 'db' sin 'instanceof Firestore' para evitar ReferenceError en el cliente
  if (!db || typeof db !== 'object' || !db.app?.options?.projectId) {
    const dbErrorMsg = `[firebase.ts] CRITICAL_INIT_FAILURE: Instancia de Firestore (db) no es válida o no tiene un projectId válido después de getFirestore(app). db.app.options.projectId: "${db?.app?.options?.projectId}". typeof db: ${typeof db}.`;
    firebaseInitializationError = firebaseInitializationError || dbErrorMsg;
    db = null;
    throw new Error(dbErrorMsg);
  }
  const dbProjectId = String(db.app.options.projectId).trim();
  if (dbProjectId === '' || ['undefined', 'null'].includes(dbProjectId.toLowerCase())) {
    const dbProjectIdErrorMsg = `[firebase.ts] CRITICAL_INIT_FAILURE: Instancia de Firestore (db) tiene un projectId inválido: "${dbProjectId}".`;
    firebaseInitializationError = firebaseInitializationError || dbProjectIdErrorMsg;
    db = null;
    throw new Error(dbProjectIdErrorMsg);
  }
  console.log("[firebase.ts] Instancia de Firestore obtenida. Project ID desde db.app.options:", dbProjectId);

  storage = getStorage(app);
  googleProvider = new GoogleAuthProvider();
  console.log("[firebase.ts] Instancias de servicios de Firebase (auth, db, storage, googleProvider) creadas exitosamente.");

} catch (error: any) {
  const initErrorMsg = `[firebase.ts] CRITICAL_INIT_EXCEPTION: Excepción durante la inicialización de servicios de Firebase. Código: ${error.code || 'N/A'}, Mensaje: ${error.message || String(error)}. Stack: ${error.stack || 'No stack available'}`;
  if (!firebaseInitializationError) { 
    firebaseInitializationError = initErrorMsg;
  }
  console.error(initErrorMsg); 
  app = null; auth = null; db = null; storage = null; googleProvider = null;
}

export const getFirebaseInitializationError = () => firebaseInitializationError;

export { app, auth, db, storage, googleProvider };
    
