import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  HelpCircle,
  type LucideIcon,
} from "lucide-react";
import type { Verdict } from "@/core/allergen-engine/types";

export const VERDICTS: Verdict[] = [
  "SAFE",
  "CAUTION",
  "AVOID",
  "UNABLE_TO_VERIFY",
];

export function isVerdict(value: string): value is Verdict {
  return (VERDICTS as string[]).includes(value);
}

interface VerdictConfig {
  icon: LucideIcon;
  badgeClasses: string;
  shortLabel: string;
}

export const VERDICT_CONFIG: Record<Verdict, VerdictConfig> = {
  SAFE: {
    icon: CheckCircle2,
    badgeClasses: "bg-status-safe-bg text-status-safe",
    shortLabel: "SAFE",
  },
  CAUTION: {
    icon: AlertTriangle,
    badgeClasses: "bg-status-caution-bg text-status-caution",
    shortLabel: "CAUTION",
  },
  AVOID: {
    icon: Ban,
    badgeClasses: "bg-status-avoid-bg text-status-avoid",
    shortLabel: "AVOID",
  },
  UNABLE_TO_VERIFY: {
    icon: HelpCircle,
    badgeClasses: "bg-status-unknown-bg text-status-unknown",
    shortLabel: "UNVERIFIED",
  },
};

export function getVerdictConfig(verdict: string): VerdictConfig {
  return isVerdict(verdict)
    ? VERDICT_CONFIG[verdict]
    : VERDICT_CONFIG.UNABLE_TO_VERIFY;
}

export function VerdictBadge({ verdict }: { verdict: string }) {
  const config = getVerdictConfig(verdict);
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${config.badgeClasses}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {config.shortLabel}
    </span>
  );
}
