
"use client";

import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase'; // auth and googleProvider can now be null
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { LogIn } from 'lucide-react'; // Using LogIn, as Google specific icon might require more setup

export default function LoginButton() {
  const { toast } = useToast();

  const handleLogin = async () => {
    if (!auth || !googleProvider) {
      toast({
        title: "Error de Configuración",
        description: "La autenticación de Firebase no está disponible. Por favor, contacta a soporte o revisa la consola.",
        variant: "destructive",
      });
      console.error("Intento de inicio de sesión fallido: Firebase auth o googleProvider no está inicializado. Verifique la configuración de Firebase.");
      return;
    }

    try {
      await signInWithPopup(auth, googleProvider);
      toast({
        title: "Inicio de Sesión Exitoso",
        description: "¡Bienvenido de nuevo!",
      });
      // Redirect is handled by the LoginPage's useEffect
    } catch (error: any) {
      console.error("Error durante el inicio de sesión con Google:", error);
      toast({
        title: "Fallo al Iniciar Sesión",
        description: error.message || "Ocurrió un error inesperado. Por favor, inténtalo de nuevo.",
        variant: "destructive",
      });
    }
  };

  return (
    <Button 
      onClick={handleLogin} 
      className="w-full shadow-md hover:shadow-lg transition-shadow" 
      size="lg"
      disabled={!auth || !googleProvider} // Optionally disable button if Firebase isn't configured
    >
      <LogIn className="mr-2 h-5 w-5" /> Iniciar sesión con Google
    </Button>
  );
}
