"use client";

import Header from "@/components/layout/header";
import Sidebar from "@/components/layout/sidebar";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { ReactNode } from "react";

function DashboardLayoutContent({ children }: { children: ReactNode }) {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Cargando el panel…</p>
      </div>
    );
  }

  return (
    <div className="grid min-h-dvh w-full max-w-[100vw] md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <Sidebar />
      <div className="flex min-w-0 flex-col">
        <Header />
        <main className="flex min-w-0 flex-1 flex-col gap-4 overflow-x-hidden bg-background p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-4 lg:gap-6 lg:p-6">
          <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-1 flex-col gap-4 lg:gap-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </AuthProvider>
  );
}
