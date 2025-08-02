import Link from 'next/link';
import { Button } from '@/components/ui/button';
import AppLogo from '@/components/shared/AppLogo';
import Image from 'next/image';

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-background to-secondary/30 p-4 text-center">
      <header className="mb-12">
        <AppLogo iconSize={12} textSize="text-4xl" />
      </header>
      
      <main className="max-w-2xl">
        <h1 className="text-5xl font-bold text-primary mb-6 drop-shadow-md">
          ¡Bienvenido al Gestor de Sorteos!
        </h1>
        <p className="text-lg text-foreground/80 mb-10 leading-relaxed">
          Crea, gestiona y comparte fácilmente tus sorteos numéricos. Permite que los participantes elijan sus números de la suerte y agiliza tu proceso de sorteo, todo en un solo lugar.
        </p>

        <div className="relative w-full max-w-md mx-auto h-64 rounded-xl shadow-2xl overflow-hidden mb-12 group">
           <Image 
            src="https://picsum.photos/seed/luckydraw/600/400" 
            alt="Emocionante sorteo" 
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            style={{ objectFit: "cover" }}
            className="transform group-hover:scale-105 transition-transform duration-500 ease-in-out"
            data-ai-hint="lottery tickets"
            priority
          />
          <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-colors duration-300"></div>
        </div>

        <div className="space-y-4 md:space-y-0 md:space-x-6 flex flex-col md:flex-row justify-center items-center">
          <Button asChild size="lg" className="shadow-lg hover:shadow-xl transition-shadow">
            <Link href="/admin">Panel de Administración</Link>
          </Button>
          <p className="text-foreground/70">o</p>
          <Button variant="outline" size="lg" asChild className="shadow-lg hover:shadow-xl transition-shadow">
            <Link href="/lottery/explore">Explorar Sorteos Públicos</Link> 
          </Button>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          (Administradores: Inicien sesión para crear y gestionar sus sorteos. Usuarios: Hagan clic en explorar para encontrar sorteos activos.)
        </p>
      </main>

      <footer className="mt-16 text-sm text-foreground/60">
        <p>&copy; {new Date().getFullYear()} LuckyDraw Manager. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
