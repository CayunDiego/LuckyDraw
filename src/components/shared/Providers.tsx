
"use client";

import * as React from "react"; // Added import for React
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { Toaster } from "@/components/ui/toaster";

// Create a new QueryClient instance here, within the Client Component
// It's important to create this instance only once per application lifecycle on the client.
// useState ensures it's stable across re-renders of this component.
function 안정된쿼리클라이언트생성() {
  return new QueryClient();
}

export function Providers({ children }: { children: ReactNode }) {
  // Use React.useState to ensure QueryClient is only created once per client session
  const [queryClient] = React.useState(() => 안정된쿼리클라이언트생성());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {children}
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

