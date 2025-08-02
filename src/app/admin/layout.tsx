"use client";

import type { ReactNode} from 'react';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebaseAuth } from '@/lib/hooks/useFirebaseAuth';
import AdminNavbar from '@/components/admin/AdminNavbar';
import { SidebarProvider, Sidebar, SidebarInset } from '@/components/ui/sidebar'; // Removed SidebarContent as it's not used directly here
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useFirebaseAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4">
        <Skeleton className="h-12 w-12 rounded-full mb-4" />
        <Skeleton className="h-8 w-48 mb-2" />
        <Skeleton className="h-6 w-32" />
        <p className="mt-4 text-muted-foreground">Cargando área de administración...</p>
      </div>
    );
  }

  return (
    <SidebarProvider defaultOpen> {/* defaultOpen puede ser true o false según preferencia inicial */}
      <Sidebar collapsible="icon"> {/* <--- AÑADIDO collapsible="icon" AQUÍ */}
        <AdminNavbar />
      </Sidebar>
      <SidebarInset>
        <div className="min-h-screen bg-background">
          <main className="p-4 md:p-8 pt-20 md:pt-8"> {/* Add padding top for fixed navbar on mobile */}
            {children}
          </main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
