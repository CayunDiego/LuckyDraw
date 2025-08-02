
"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation'; // Importado usePathname
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase'; 
import { useFirebaseAuth } from '@/lib/hooks/useFirebaseAuth';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import AppLogo from '@/components/shared/AppLogo';
import UserAvatar from '@/components/shared/UserAvatar';
import { LayoutDashboard, PlusCircle, LogOut, TicketCheck, Home, Menu, ListChecks, PanelLeft } from 'lucide-react'; 
import {
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Sheet, SheetContent, SheetTrigger as MobileSheetTrigger } from "@/components/ui/sheet"; 
import { useIsMobile } from '@/hooks/use-mobile';
import * as React from "react"; // <--- AÑADIDO IMPORT DE REACT

export default function AdminNavbar() {
  const { user } = useFirebaseAuth();
  const router = useRouter();
  const pathname = usePathname(); // Usar usePathname para isActive
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const handleLogout = async () => {
    if (!auth) {
      toast({
        title: "Error de Configuración",
        description: "La autenticación de Firebase no está disponible. Cierre de sesión fallido.",
        variant: "destructive",
      });
      console.error("Intento de cierre de sesión fallido: Firebase auth no está inicializado. Verifique la configuración de Firebase.");
      return;
    }
    try {
      await signOut(auth);
      toast({
        title: "Sesión Cerrada",
        description: "Has cerrado sesión correctamente.",
      });
      router.push('/login');
    } catch (error: any) {
      toast({
        title: "Fallo al Cerrar Sesión",
        description: error.message || "Ocurrió un error inesperado.",
        variant: "destructive",
      });
    }
  };

  const navItems = [
    { href: "/admin", label: "Panel", icon: LayoutDashboard },
    { href: "/admin/create-lottery", label: "Crear Sorteo", icon: PlusCircle },
    { href: "/admin/manage-lotteries", label: "Gestionar Sorteos", icon: ListChecks },
  ];
  
  const NavLinks = ({onLinkClick}: {onLinkClick?: () => void}) => ( // Añadido onLinkClick opcional
     <SidebarMenu>
      {navItems.map((item) => (
        <SidebarMenuItem key={item.label}>
          <Link href={item.href} passHref legacyBehavior>
            <SidebarMenuButton
              as="a" // Cambiado a "a" para que Link funcione correctamente con legacyBehavior
              isActive={pathname === item.href}
              tooltip={{ children: item.label, side: 'right', align: 'center' }}
              onClick={onLinkClick} // Llamar a onLinkClick si se proporciona
            >
              <item.icon />
              <span>{item.label}</span>
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false); // Estado para el menú móvil

  if (isMobile) {
    return (
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/admin" className="flex items-center gap-2">
            <AppLogo iconSize={5} textSize="text-lg" />
          </Link>
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <MobileSheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-6 w-6" />
                <span className="sr-only">Alternar menú</span>
              </Button>
            </MobileSheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[340px] p-0 pt-6 bg-sidebar text-sidebar-foreground">
              <div className="mb-4 px-4">
                 {user && <UserAvatar user={user} />}
              </div>
              <nav className="flex flex-col gap-2 px-2">
                 <NavLinks onLinkClick={() => setMobileMenuOpen(false)} /> {/* Cerrar menú al hacer clic */}
                 <SidebarMenu>
                    <SidebarMenuItem>
                       <Link href="/" passHref legacyBehavior>
                        <SidebarMenuButton as="a" tooltip={{ children: "Inicio Público", side: 'right', align: 'center' }} onClick={() => setMobileMenuOpen(false)}>
                          <Home /><span>Inicio Público</span>
                        </SidebarMenuButton>
                      </Link>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton onClick={() => { handleLogout(); setMobileMenuOpen(false); }} tooltip={{ children: "Cerrar Sesión", side: 'right', align: 'center' }}>
                        <LogOut />
                        <span>Cerrar Sesión</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                 </SidebarMenu>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </header>
    );
  }

  // Desktop Sidebar Structure
  return (
    <>
      <SidebarHeader className="border-b border-sidebar-border p-2 h-14 flex items-center">
        {/* Vista para sidebar expandido */}
        <div className="flex items-center justify-between w-full group-data-[collapsible=icon]:hidden">
          <Link href="/admin" passHref legacyBehavior>
            <a className="flex items-center gap-2">
              <AppLogo iconSize={5} textSize="text-lg" />
            </a>
          </Link>
          <SidebarTrigger>
            <PanelLeft />
          </SidebarTrigger>
        </div>

        {/* Vista para sidebar colapsado (modo icono) */}
        <div className="hidden group-data-[collapsible=icon]:flex items-center justify-center w-full">
          <SidebarTrigger>
            <PanelLeft />
          </SidebarTrigger>
        </div>
      </SidebarHeader>

      <SidebarContent className="flex-1 overflow-y-auto p-2">
        <NavLinks />
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:items-center mb-2">
          {user && <UserAvatar user={user} />}
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <Link href="/" passHref legacyBehavior>
              <SidebarMenuButton as="a" tooltip={{ children: "Inicio Público", side: 'right', align: 'center' }}>
                <Home /><span>Inicio Público</span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleLogout} tooltip={{ children: "Cerrar Sesión", side: 'right', align: 'center' }}>
              <LogOut />
              <span>Cerrar Sesión</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </>
  );
}
