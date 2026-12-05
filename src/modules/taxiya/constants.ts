/**
 * Reglas operativas fijas del módulo TaxiYa.
 * Se aplicarán en los módulos específicos de Fase 4.
 */
export const TAXIYA_APP_IDS = [
  "taxiya_pasajeros",
  "taxiya_conductores",
] as const;

export const TAXIYA_IMMUTABLE_RULES = {
  calculatesFares: false,
  inAppTripPayments: false,
  tripCommissions: false,
} as const;
