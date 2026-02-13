"use client";

import { Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { type ScanStatus } from "@/lib/types";

interface StatusIndicatorProps {
  status: ScanStatus;
}

export function StatusIndicator({ status }: StatusIndicatorProps) {
  const getStatusConfig = (status: ScanStatus) => {
    switch (status) {
      case "queued":
        return {
          icon: Clock,
          label: "Queued",
          variant: "secondary" as const,
          className: "text-slate-400",
        };
      case "processing":
        return {
          icon: Loader2,
          label: "Processing",
          variant: "secondary" as const,
          className: "text-blue-400 animate-spin",
        };
      case "completed":
        return {
          icon: CheckCircle2,
          label: "Completed",
          variant: "success" as const,
          className: "text-green-400",
        };
      case "failed":
        return {
          icon: XCircle,
          label: "Failed",
          variant: "destructive" as const,
          className: "text-red-400",
        };
    }
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className="flex items-center gap-1.5">
      <Icon className={`h-3.5 w-3.5 ${config.className}`} />
      <span>{config.label}</span>
    </Badge>
  );
}
