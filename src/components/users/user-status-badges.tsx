import { PlanBadge } from "@/components/aurora/plan-badge";
import { StatusBadge } from "@/components/aurora/status-badge";
import {
  GLOBAL_USER_STATUS_LABELS,
  MEMBERSHIP_STATUS_LABELS,
} from "@/modules/core/constants";
import type {
  CorePlanTier,
  GlobalUserStatus,
  MembershipStatus,
} from "@/modules/core/types";

export function GlobalStatusBadge({ status }: { status: GlobalUserStatus }) {
  return (
    <StatusBadge
      tone={status === "banned" ? "error" : "success"}
      label={GLOBAL_USER_STATUS_LABELS[status]}
    />
  );
}

export function MembershipStatusBadge({
  status,
}: {
  status: MembershipStatus;
}) {
  const tone =
    status === "suspended"
      ? "error"
      : status === "pending_verification"
        ? "warning"
        : "success";

  return (
    <StatusBadge tone={tone} label={MEMBERSHIP_STATUS_LABELS[status]} />
  );
}

export function PlanTierBadge({
  tier,
  subtitle,
}: {
  tier: CorePlanTier;
  subtitle?: string;
}) {
  return <PlanBadge tier={tier} subtitle={subtitle} />;
}
