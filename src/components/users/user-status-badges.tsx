import { Badge } from "@/components/ui/badge";
import {
  GLOBAL_USER_STATUS_LABELS,
  MEMBERSHIP_STATUS_LABELS,
  PLAN_TIER_SHORT_LABELS,
} from "@/modules/core/constants";
import type {
  CorePlanTier,
  GlobalUserStatus,
  MembershipStatus,
} from "@/modules/core/types";

export function GlobalStatusBadge({ status }: { status: GlobalUserStatus }) {
  if (status === "banned") {
    return (
      <Badge variant="destructive" className="font-medium">
        {GLOBAL_USER_STATUS_LABELS.banned}
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="font-medium">
      {GLOBAL_USER_STATUS_LABELS.active}
    </Badge>
  );
}

export function MembershipStatusBadge({
  status,
}: {
  status: MembershipStatus;
}) {
  if (status === "suspended") {
    return (
      <Badge variant="destructive" className="font-medium">
        {MEMBERSHIP_STATUS_LABELS.suspended}
      </Badge>
    );
  }
  if (status === "pending_verification") {
    return (
      <Badge className="bg-primary text-primary-foreground font-medium">
        {MEMBERSHIP_STATUS_LABELS.pending_verification}
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="font-medium">
      {MEMBERSHIP_STATUS_LABELS.active}
    </Badge>
  );
}

export function PlanTierBadge({ tier }: { tier: CorePlanTier }) {
  if (tier === "premium") {
    return (
      <Badge className="bg-primary text-primary-foreground font-medium">
        {PLAN_TIER_SHORT_LABELS.premium}
      </Badge>
    );
  }
  if (tier === "no_ads") {
    return (
      <Badge variant="outline" className="border-secondary text-secondary font-medium">
        {PLAN_TIER_SHORT_LABELS.no_ads}
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-muted-foreground font-normal">
      {PLAN_TIER_SHORT_LABELS.free}
    </Badge>
  );
}
