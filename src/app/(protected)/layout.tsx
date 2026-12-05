import { Suspense } from "react";
import { AdminShell } from "@/components/layout/admin-shell";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";

function ProtectedLayoutFallback() {
  return (
    <div className="flex min-h-screen bg-background">
      <div className="hidden w-64 shrink-0 border-r border-border bg-sidebar md:block" />
      <div className="flex flex-1 flex-col">
        <div className="h-14 border-b border-border bg-card" />
        <div className="p-6">
          <div className="h-32 w-full max-w-3xl animate-pulse rounded-xl border border-border bg-card" />
        </div>
      </div>
    </div>
  );
}

async function ProtectedGuard({ children }: { children: React.ReactNode }) {
  const session = await requireSuperadmin();

  return <AdminShell userEmail={session.email}>{children}</AdminShell>;
}

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<ProtectedLayoutFallback />}>
      <ProtectedGuard>{children}</ProtectedGuard>
    </Suspense>
  );
}
