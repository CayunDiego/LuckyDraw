
"use client";

import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import type { ReactNode} from 'react';
import { createContext, useEffect, useState } from 'react';
import { auth, getFirebaseInitializationError } from '@/lib/firebase'; 
import type { UserProfile } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import AppLogo from '@/components/shared/AppLogo';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  firebaseAvailable: boolean; 
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  firebaseAvailable: false,
});

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [firebaseAvailable, setFirebaseAvailable] = useState(false);
  const [firebaseErrorDetails, setFirebaseErrorDetails] = useState<string | null>(null);


  useEffect(() => {
    const initError = getFirebaseInitializationError();
    if (initError) {
      setFirebaseAvailable(false);
      let detailedErrorMessage = `AuthProvider: La inicialización de Firebase falló. Error detectado en firebase.ts: ${initError}. `;
      detailedErrorMessage += "Por favor, revisa los logs de la consola del servidor (donde ejecutas 'npm run dev') que provienen de 'src/lib/firebase.ts' para ver exactamente qué variables de entorno y valores se están utilizando.";
      if (typeof window !== 'undefined') {
        detailedErrorMessage += `\n\nEstás accediendo desde: ${window.location.hostname}`;
      }
      setFirebaseErrorDetails(detailedErrorMessage);
      setLoading(false);
      console.error("AuthProvider: La inicialización de Firebase falló. Error detectado en firebase.ts:", initError);
      return;
    }

    if (!auth) { 
      let authUnavailableMsg = "AuthProvider: El servicio de autenticación de Firebase (auth) no está disponible desde firebase.ts, aunque no se reportó un error de inicialización explícito. Esto es inesperado y puede indicar un problema de configuración sutil. Verifica los logs del servidor.";
      if (typeof window !== 'undefined') {
        authUnavailableMsg += `\n\nEstás accediendo desde: ${window.location.hostname}`;
      }
      setFirebaseAvailable(false);
      setFirebaseErrorDetails(authUnavailableMsg);
      setLoading(false);
      console.error(authUnavailableMsg);
      return;
    }

    setFirebaseAvailable(true); 
    let unsubscribe: (() => void) | undefined;

    const handleError = (error: any, contextMessage: string) => {
      console.error(`${contextMessage}:`, error);
      setFirebaseAvailable(false); // Assume Firebase might not be usable
      setUser(null);
      setLoading(false);
      let errorMessage = "Ocurrió un error relacionado con Firebase. ";
      const currentHostname = typeof window !== 'undefined' ? window.location.hostname : 'desconocido (entorno de servidor)';

      if (error.code === 'auth/network-request-failed') {
        errorMessage += "Error de red. Verifica tu conexión a internet.";
      } else if (error.code === 'auth/unauthorized-domain') {
        errorMessage = `Error (auth/unauthorized-domain): El dominio desde el cual intentas autenticar ("${currentHostname}") no está autorizado. Asegúrate de que "${currentHostname}" (o el dominio de despliegue principal) esté añadido a la lista de "Dominios autorizados" en la Consola de Firebase (Authentication > Settings). Este es un paso crucial.`;
      } else if (error.code === 'auth/configuration-not-found') {
        errorMessage = `Error (auth/configuration-not-found): Problema de configuración en la Consola de Firebase. Asegúrate de que tu dominio actual ("${currentHostname}") esté en 'Dominios autorizados' y que los proveedores de inicio de sesión (ej. Google) estén habilitados.`;
      } else if (error.code === 'auth/invalid-api-key') {
        errorMessage = "Error (auth/invalid-api-key): Tu API Key de Firebase es incorrecta. Verifica el valor en la configuración de Firebase (actualmente incrustada en `src/lib/firebase.ts` o en tu .env.local si vuelves a usarlo).";
      } else if (error.code) {
        errorMessage += `Código de error: ${error.code}. Mensaje: ${error.message || 'No hay mensaje específico del error.'}`;
      } else {
        errorMessage += `Error desconocido. Mensaje: ${error.message || String(error)}`;
      }
      setFirebaseErrorDetails(errorMessage + " Revisa la consola del desarrollador para más detalles.");
    };


    try {
      unsubscribe = onAuthStateChanged(auth, (firebaseUser: User | null) => {
        if (firebaseUser) {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
          });
        } else {
          setUser(null);
        }
        setLoading(false);
      }, (error: any) => { 
        handleError(error, "Error en el listener de onAuthStateChanged (asíncrono)");
      });
    } catch (error: any) { 
      handleError(error, "Error al suscribirse a onAuthStateChanged (síncrono)");
    }
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4">
        <Skeleton className="h-12 w-12 rounded-full mb-4" />
        <Skeleton className="h-8 w-48 mb-2" />
        <Skeleton className="h-6 w-32" />
      </div>
    );
  }

  if (!firebaseAvailable && typeof window !== 'undefined') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background to-secondary/30 p-4">
        <Card className="w-full max-w-lg shadow-2xl z-10 border-2 border-destructive/50">
          <CardHeader className="text-center">
            <div className="mx-auto mb-6">
              <AppLogo iconSize={8} textSize="text-2xl" />
            </div>
            <CardTitle className="text-3xl font-bold text-destructive">Error de Configuración de Firebase</CardTitle>
            <CardDescription className="text-foreground/80">
              No se pudo inicializar o usar Firebase correctamente. La aplicación puede no funcionar como se espera.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-4 p-6 text-center">
            {firebaseErrorDetails && (
              <p className="text-destructive font-semibold mb-3 bg-destructive/10 p-3 rounded-md border border-destructive/30 whitespace-pre-wrap text-sm">
                {firebaseErrorDetails}
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              Por favor, verifica lo siguiente para solucionar el problema:
            </p>
            <ul className="list-disc list-inside text-sm text-muted-foreground text-left space-y-1.5">
              <li>Si el error es `auth/unauthorized-domain` o `auth/configuration-not-found`, asegúrate de que el dominio desde el que accedes (probablemente "{typeof window !== 'undefined' ? window.location.hostname : 'desconocido'}") esté en la lista de "Dominios autorizados" en tu Consola de Firebase (Authentication &gt; Settings).</li>
              <li>Si usas variables de entorno (archivo <code>.env.local</code>): que todas las variables de Firebase (ej. <code>NEXT_PUBLIC_FIREBASE_API_KEY</code>, <code>NEXT_PUBLIC_FIREBASE_PROJECT_ID</code>) estén correctamente establecidas y **no sean valores placeholder como "TU_API_KEY" o simplemente estén vacías.**</li>
              <li>Que hayas **reiniciado el servidor de desarrollo** después de modificar el archivo <code>.env.local</code> (si aplica).</li>
              <li>En la <strong>Consola de Firebase</strong> (sección Authentication &gt; pestaña Sign-in method), verifica que los proveedores de inicio de sesión que deseas usar (ej. Google) estén habilitados.</li>
              <li>Revisa la consola del desarrollador en tu navegador y, muy importante, **la consola de tu servidor (terminal donde ejecutas `npm run dev`)** para mensajes de error más detallados que puedan indicar el problema específico con la inicialización de Firebase.</li>
            </ul>
            <p className="text-xs text-muted-foreground/70 mt-3">
              Si el problema persiste, consulta la documentación de Firebase o busca ayuda en la comunidad.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading, firebaseAvailable }}>
      {children}
    </AuthContext.Provider>
  );
}

