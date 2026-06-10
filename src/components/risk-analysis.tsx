
"use client";

import { useState, useTransition } from 'react';
import { Wand2, Loader2, ServerCrash, Flag } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { performRiskAnalysis } from '@/app/actions';
import type { PropertyIntelligenceData } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function RiskAnalysis({ property }: { property: PropertyIntelligenceData }) {
  const [isPending, startTransition] = useTransition();
  const [riskFactors, setRiskFactors] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalysis = () => {
    setError(null);
    setRiskFactors(null);
    startTransition(async () => {
      const propertyDataForAI = {
        propertyName: property.name,
        company: property.companyName,
        city: property.city,
        marketValue: property.marketValue,
        outstandingLoan: property.outstandingLoan,
        rentalYield: property.yieldMv, // Mapping from available data
        dscr: property.dscr,
        collectionPercentage: 100, // Placeholder as data not available
        rentalOverdueDays: 0, // Placeholder as data not available
        operatingMargin: property.opMargin,
        cashRunway: 0, // Placeholder as data not available
        interestCoverageRatio: property.icr,
      };

      const result = await performRiskAnalysis(propertyDataForAI);
      if (result.success) {
        setRiskFactors(result.data ?? null);
      } else {
        setError(result.error ?? null);
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Automated Risk Assessment</CardTitle>
        <CardDescription>Use AI to analyze property data and flag potential risks and opportunities.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button onClick={handleAnalysis} disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Wand2 className="mr-2 h-4 w-4" />
              Analyze with AI
            </>
          )}
        </Button>
        
        {error && (
            <Alert variant="destructive">
                <ServerCrash className="h-4 w-4" />
                <AlertTitle>Analysis Failed</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        )}

        {riskFactors && (
            <div>
                <h3 className="font-semibold mb-2">AI-Generated Action Flags:</h3>
                {riskFactors.length > 0 ? (
                    <ul className="space-y-2">
                        {riskFactors.map((factor, index) => (
                            <li key={index} className="flex items-center gap-2 text-sm">
                                <Flag className="h-4 w-4 text-accent" />
                                <span>{factor}</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-sm text-muted-foreground">No specific risk factors or opportunities identified by AI.</p>
                )}
            </div>
        )}
      </CardContent>
    </Card>
  );
}
