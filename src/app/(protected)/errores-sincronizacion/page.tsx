import { PhasePlaceholder } from "@/components/core/phase-placeholder";

export default function ErroresSincronizacionPage() {
  return (
    <PhasePlaceholder
      title="Errores de sincronización"
      description="Registro y seguimiento de incidencias guardadas en core.sync_errors."
      phase="Planificado para Fase 1"
      scopeSummary="Mostrará fallos de sincronización entre aplicaciones cliente y el backend para diagnóstico rápido."
    />
  );
}
