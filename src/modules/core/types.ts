export type AppScope = "all" | "taxiya" | "karrito";

export type CoreAppSlug = "taxiya_pasajeros" | "taxiya_conductores" | "karrito";

export type CorePlanTier = "free" | "no_ads" | "premium";

export interface CoreAppSummary {
  id: string;
  name: string;
  isActive: boolean | null;
}

export type CoreAppsConnectionResult =
  | {
      connected: true;
      totalCount: number;
      apps: CoreAppSummary[];
      checkedAt: string;
    }
  | {
      connected: false;
      errorMessage: string;
      errorCode: string | null;
      checkedAt: string;
    };
