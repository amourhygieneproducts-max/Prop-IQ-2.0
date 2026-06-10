
"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { PropertyCalculated } from "@/lib/types";

export function SignalStrip({ alerts }: { alerts: (PropertyCalculated & { ltv?: number })[] }) {
    if (!alerts || alerts.length === 0) {
        return null;
    }

    const highRiskProperties = alerts.filter(a => a.riskStatus === 'High');
    const covenantBreaches = alerts.filter(a => typeof a.ltv === 'number' && a.ltv > 75).slice(0, 1);

    if (highRiskProperties.length === 0 && covenantBreaches.length === 0) {
        return null;
    }

    return (
        <div className="w-full bg-card border-b p-2">
            <div className="flex items-start gap-4">
                <span className="text-sm font-semibold whitespace-nowrap text-amber-400 flex items-center gap-2 pt-1">
                    <ShieldAlert className="h-4 w-4"/>
                    Signals:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                    {covenantBreaches.map(alert => (
                         <Link key={alert.id} href={`/properties/${alert.id}`}>
                            <Badge variant="destructive" className="cursor-pointer hover:bg-destructive/80">
                                Covenant Breach: {alert.name} (LTV {alert.ltv!.toFixed(0)}%)
                            </Badge>
                        </Link>
                    ))}
                    {highRiskProperties.map(alert => (
                        <Link key={alert.id} href={`/properties/${alert.id}`}>
                            <Badge variant="destructive" className="cursor-pointer hover:bg-destructive/80">
                                High Risk: {alert.name}
                            </Badge>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
