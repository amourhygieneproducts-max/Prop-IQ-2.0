
"use client";

import { notFound, useParams } from 'next/navigation';
import { useState, useEffect, useMemo, useTransition } from 'react';
import type { PropertyIntelligenceData, PropertyCalculated, SubScoreItem } from '@/lib/types';
import { formatCurrency, calculateHealthScore, getRiskStatusFromHealthScore } from '@/lib/helpers';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { BarChart, TrendingUp, Landmark, ShieldAlert, BadgePercent, Calendar, Building, Lightbulb, AlertTriangle, CheckCircle, Sparkles, Loader2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip as RechartsTooltip } from 'recharts';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { differenceInYears, parseISO, isValid } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { performRiskAnalysis } from '@/app/actions';
import { SinglePropertyCashForecast } from '@/components/cash-forecast';

type Verdict = {
  status: 'Hold & Optimize' | 'Monitor Closely' | 'Fix / Exit';
  reason: string;
  variant: 'default' | 'secondary' | 'destructive';
  icon: React.ElementType;
}

const getPropertyVerdict = (p: PropertyCalculated): Verdict => {
  if (p.riskStatus === 'High') {
    const lowestPillar = Object.entries(p.healthScoreBreakdown).sort(([, a], [, b]) => a - b)[0][0];
    const reason = `A health score of ${p.healthScore} signals high risk, driven by weakness in ${lowestPillar}. An immediate strategic review is required to address this underperformance and determine a go-forward plan (fix or exit).`;
    return { status: 'Fix / Exit', reason, variant: 'destructive', icon: AlertTriangle };
  }
  if (p.riskStatus === 'Medium') {
    const lowestPillar = Object.entries(p.healthScoreBreakdown).sort(([, a], [, b]) => a - b)[0][0];
    const reason = `With a health score of ${p.healthScore}, this property requires closer monitoring. The primary area of concern is ${lowestPillar}, which should be the focus of performance improvement efforts.`;
    return { status: 'Monitor Closely', reason, variant: 'secondary', icon: AlertTriangle };
  }
  
  const highestPillar = Object.entries(p.healthScoreBreakdown).sort(([, a], [, b]) => b - a)[0][0];
  let reason;

  if (p.healthScore < 90) {
    reason = `A solid health score of ${p.healthScore} indicates this property is a strong hold, anchored by excellent performance in ${highestPillar}. Focus should be on continued operational optimization.`;
  } else {
    const secondHighestPillar = Object.entries(p.healthScoreBreakdown).sort(([, a], [, b]) => b - a)[1][0];
    reason = `With an excellent score of ${p.healthScore}, this is a core portfolio asset. It demonstrates standout performance in both ${highestPillar} and ${secondHighestPillar}.`;
  }

  if (p.ltv < 50 && p.healthScore > 80 && p.outstandingLoan > 0) {
    const potentialCapital = p.marketValue * 0.65 - p.outstandingLoan;
    if(potentialCapital > 100000) {
         reason += ` The low LTV (${p.ltv.toFixed(0)}%) also presents a strategic opportunity to release equity for other investments.`;
    }
  }

  return { status: 'Hold & Optimize', reason, variant: 'default', icon: CheckCircle };
}

const getHealthColor = (score: number | undefined) => {
    if (score === undefined) return "";
    if (score < 50) return "text-destructive";
    if (score < 75) return "text-amber-400";
    return "text-green-500";
}

const DetailPageSkeleton = () => (
    <div className="space-y-6">
        <Card><CardHeader><Skeleton className="h-12 w-1/2" /></CardHeader><CardContent><Skeleton className="h-6 w-3/4" /></CardContent></Card>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-6">
                <Card><CardContent className="pt-6"><div className="space-y-4"><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /></div></CardContent></Card>
                <Card><CardContent className="pt-6"><div className="space-y-4"><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /></div></CardContent></Card>
                <Card><CardContent className="pt-6"><div className="space-y-4"><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /></div></CardContent></Card>
            </div>
            <div className="space-y-6">
                <Card><CardContent className="pt-6"><div className="space-y-4"><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /></div></CardContent></Card>
                <Card><CardContent className="pt-6"><div className="space-y-4"><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /></div></CardContent></Card>
                <Card><CardContent className="pt-6"><div className="space-y-4"><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /></div></CardContent></Card>
            </div>
            <div className="space-y-6">
                <Card><CardContent className="pt-6"><Skeleton className="h-64 w-full" /></CardContent></Card>
            </div>
        </div>
    </div>
);

export default function PropertyDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const [isMounted, setIsMounted] = useState(false);
  const [property, setProperty] = useState<PropertyCalculated | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [isAnalyzing, startAnalysis] = useTransition();
  const [analysisResult, setAnalysisResult] = useState<string[] | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted || !id) return;
    setLoading(true);
    try {
        const storedProperties = localStorage.getItem('properties');
        if (storedProperties) {
            const properties: PropertyIntelligenceData[] = JSON.parse(storedProperties);
            const foundProperty = properties.find((p) => String(p.id) === id);
            if (foundProperty) {
                 const { totalScore, pillarScores, pillarSubScores } = calculateHealthScore(foundProperty);
                 setProperty({
                    ...foundProperty,
                    healthScore: totalScore,
                    healthScoreBreakdown: pillarScores,
                    pillarSubScores,
                    riskStatus: getRiskStatusFromHealthScore(totalScore),
                    netProfit: foundProperty.noi - foundProperty.annualInterest,
                 });
            }
        }
    } catch (error) {
        console.error("Failed to load property from localStorage", error);
    } finally {
        setLoading(false);
    }
  }, [isMounted, id]);

  const verdict = useMemo(() => property ? getPropertyVerdict(property) : null, [property]);
  
  const yearsHeld = useMemo(() => {
    if (!isMounted || !property?.acquisitionDate) return 'N/A';
    const date = new Date(property.acquisitionDate);
    if (!isValid(date)) {
        const isoDate = parseISO(property.acquisitionDate);
        if (!isValid(isoDate)) return 'N/A';
        return differenceInYears(new Date(), isoDate);
    }
    return differenceInYears(new Date(), date);
  }, [isMounted, property?.acquisitionDate]);

  if (!isMounted || loading) {
    return <DetailPageSkeleton />;
  }

  if (!property || !verdict) {
    notFound();
  }

  const valueCreation = property.marketValue - property.purchasePrice;
  const valueIncrement = property.purchasePrice > 0 ? (valueCreation / property.purchasePrice) * 100 : 0;
  
  const handleAnalyze = () => {
    if (!property) return;
    startAnalysis(async () => {
      const result = await performRiskAnalysis({
        propertyName: property.name,
        company: property.companyName,
        city: property.city,
        marketValue: property.marketValue,
        outstandingLoan: property.outstandingLoan,
        rentalYield: property.yieldMv,
        dscr: property.dscr,
        collectionPercentage: 100, // Defaulting as it's not explicitly in the model
        rentalOverdueDays: 0, // Defaulting as it's not explicitly in the model
        operatingMargin: property.opMargin,
        cashRunway: 12, // Defaulting as it's not explicitly in the model
        interestCoverageRatio: property.icr,
      });

      if (result.success && result.data) {
        setAnalysisResult(result.data);
        setIsDialogOpen(true);
      } else {
        toast({
          title: "Analysis Failed",
          description: result.error || "An unknown error occurred.",
          variant: "destructive"
        });
      }
    });
  };

  const expenseBreakdownData = (property.expenses && property.expenses.total > 0) ? [
      {name: 'Rates', value: property.expenses.rates},
      {name: 'Insurance', value: property.expenses.insurance},
      {name: 'Maintenance', value: property.expenses.maintenance},
      {name: 'Management', value: property.expenses.management},
      {name: 'Body Corp', value: property.expenses.bodyCorp},
  ].filter(d => d.value > 0) : [];

  const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

  return (
    <TooltipProvider>
    <div className="space-y-6">
      {/* Header */}
      <Card className="overflow-hidden">
        <CardHeader className="p-0">
          <div className={cn("p-6 flex justify-between items-start", {
            "bg-green-500/10": verdict.variant === 'default',
            "bg-amber-500/10": verdict.variant === 'secondary',
            "bg-destructive/10": verdict.variant === 'destructive',
          })}>
            <div>
              <CardTitle className="text-3xl">{property.name}</CardTitle>
              <CardDescription>{property.companyName} - {property.city}</CardDescription>
            </div>
            <div className="text-right space-y-2 flex-shrink-0 flex flex-col items-end">
                 <Badge variant={verdict.variant} className="text-sm flex gap-2 justify-end w-fit">
                    <verdict.icon className="h-4 w-4"/>
                    {verdict.status}
                  </Badge>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <div className="text-sm font-medium cursor-help">
                            Health Score: <span className={cn('font-bold', getHealthColor(property.healthScore))}>{property.healthScore} / 100</span>
                        </div>
                    </TooltipTrigger>
                    {property.healthScoreBreakdown && property.pillarSubScores && (
                         <TooltipContent className="w-80">
                            <div className="space-y-3 p-2">
                                <p className="font-bold text-center mb-2">Health Score Breakdown</p>
                                <PillarBreakdown title="Capital & Value" pillarScore={property.healthScoreBreakdown.capital} maxScore={25} subScores={property.pillarSubScores.capital} />
                                <PillarBreakdown title="Income & Returns" pillarScore={property.healthScoreBreakdown.income} maxScore={25} subScores={property.pillarSubScores.income} />
                                <PillarBreakdown title="Leverage & Risk" pillarScore={property.healthScoreBreakdown.leverage} maxScore={20} subScores={property.pillarSubScores.leverage} />
                                <PillarBreakdown title="Cash Flow & Coverage" pillarScore={property.healthScoreBreakdown.cashFlow} maxScore={20} subScores={property.pillarSubScores.cashFlow} />
                                <PillarBreakdown title="Operations & Tenant" pillarScore={property.healthScoreBreakdown.ops} maxScore={10} subScores={property.pillarSubScores.ops} />
                            </div>
                        </TooltipContent>
                    )}
                </Tooltip>
                <Button onClick={handleAnalyze} disabled={isAnalyzing} variant="outline" size="sm" className="mt-2">
                    {isAnalyzing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                    AI Risk Assessment
                </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 bg-card">
            <div className="flex items-start gap-2">
                <Lightbulb className="h-5 w-5 text-primary flex-shrink-0 mt-1"/>
                <p className="text-sm font-medium">{verdict.reason}</p>
            </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl">
              <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-primary" />
                      AI Risk Assessment
                  </DialogTitle>
                  <DialogDescription>
                      Automated risk analysis based on current property metrics.
                  </DialogDescription>
              </DialogHeader>
              {analysisResult && (
                  <div className="space-y-4 mt-4">
                      <ul className="list-disc pl-5 space-y-2">
                          {analysisResult.map((factor, index) => (
                              <li key={index} className="text-sm text-muted-foreground">{factor}</li>
                          ))}
                      </ul>
                  </div>
              )}
          </DialogContent>
      </Dialog>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList>
           <TabsTrigger value="overview">Overview</TabsTrigger>
           <TabsTrigger value="forecast">Cash Forecast</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4">
            <div className="space-y-6">
          <PointerCard icon={TrendingUp} title="Capital & Value">
              <KpiGrid>
                  <KpiItem label="Value Creation" value={formatCurrency(valueCreation)} formula="Market Value - Purchase Price" />
                  <KpiItem label="% Increment" value={`${valueIncrement.toFixed(0)}%`} formula="(Value Creation / Purchase Price) * 100" />
                  <KpiItem label="CAGR" value={property.cagr ? `${property.cagr.toFixed(2)}%` : 'N/A'} />
                  <KpiItem label="Acquisition Date" value={property.acquisitionDate || 'N/A'} />
                  <KpiItem label="Years Held" value={String(yearsHeld)} />
                  <KpiItem label="Brightline Status" value={property.brightline} badge={property.brightline === 'OVER' ? 'default' : 'secondary'} />
              </KpiGrid>
              <div className="mt-4">
                  <h4 className="text-xs text-muted-foreground font-semibold mb-1">Value Creation</h4>
                  <Progress value={(property.purchasePrice / property.marketValue) * 100} className="h-3 bg-primary/20" />
                  <div className="flex justify-between text-xs mt-1">
                      <div>
                          <div className="text-muted-foreground">Purchase Value</div>
                          <div className="font-bold">{formatCurrency(property.purchasePrice)}</div>
                      </div>
                      <div className="text-right">
                          <div className="text-muted-foreground">Market Value</div>
                          <div className="font-bold">{formatCurrency(property.marketValue)}</div>
                      </div>
                  </div>
              </div>
          </PointerCard>
          <PointerCard icon={BarChart} title="Income & Returns">
              <KpiGrid>
                  <KpiItem label="Annualized Rent" value={formatCurrency(property.annualRent)} />
                  <KpiItem label="Yield on MV" value={`${property.yieldMv.toFixed(1)}%`} />
                  <KpiItem label="Yield on Cost" value={`${property.yieldAc.toFixed(1)}%`} />
                  <KpiItem label="Op. Margin" value={`${property.opMargin.toFixed(0)}%`} />
              </KpiGrid>
          </PointerCard>
            <PointerCard icon={Building} title="Tenant & Operations">
              <KpiGrid>
                  <KpiItem label="Lessee" value={property.lessee} />
                  <KpiItem label="Tenant Type" value={property.lessee.includes('Trust') || property.lessee.includes('Ltd') ? 'Govt/Corporate' : 'Private'} badge={property.lessee.includes('Trust') || property.lessee.includes('Ltd') ? 'default' : 'secondary'} />
                  <KpiItem label="Rent Frequency" value={property.rentFrequency === 'W' ? 'Weekly' : 'Monthly'} />
              </KpiGrid>
          </PointerCard>
        </div>

        <div className="space-y-6">
           <PointerCard icon={Landmark} title="Leverage & Risk">
              <KpiGrid>
                  <KpiItem label="Outstanding Loan" value={formatCurrency(property.outstandingLoan)} />
                  <KpiItem label="LTV" value={typeof property.ltv === 'number' ? `${property.ltv.toFixed(0)}%` : property.ltv} />
                  <KpiItem label="Headroom" value={formatCurrency(property.marketValue * 0.65 - property.outstandingLoan)} />
                  <KpiItem label="Headroom %" value={`${(property.marketValue > 0 ? ((property.marketValue * 0.65 - property.outstandingLoan) / property.marketValue) * 100 : 0).toFixed(1)}%`} />
              </KpiGrid>
               <div className="mt-4">
                  <h4 className="text-xs text-muted-foreground font-semibold mb-1">Loan to Value (LTV)</h4>
                  <Progress value={property.ltv} className="h-4" />
              </div>
          </PointerCard>
          
           <PointerCard icon={ShieldAlert} title="Cash & Coverage">
              <KpiGrid>
                  <KpiItem label="DSCR" value={property.outstandingLoan === 0 ? 'N/A' : (typeof property.dscr === 'number' ? property.dscr.toFixed(2) : property.dscr)} badge={property.outstandingLoan === 0 ? 'default' : (property.dscr < 1.2 ? 'destructive' : property.dscr < 1.5 ? 'secondary' : 'default')} />
                  <KpiItem label="ICR" value={property.outstandingLoan === 0 ? 'N/A' : (typeof property.icr === 'number' ? property.icr.toFixed(2) : property.icr)} />
                  <KpiItem label="NOI" value={formatCurrency(property.noi)} />
                  <KpiItem label="Debt Service" value={formatCurrency(property.annualDebtService)} />
                  <KpiItem label="Interest Paid" value={formatCurrency(property.annualInterest)} />
                  <KpiItem label="Principal Repaid" value={formatCurrency(property.annualDebtService - property.annualInterest)} formula="Annual Debt Service - Annual Interest" />
              </KpiGrid>
          </PointerCard>
          <PointerCard icon={Calendar} title="Financing Structure">
               <KpiGrid>
                  <KpiItem label="Lender" value={property.lender || 'N/A'} />
                  <KpiItem label="Facility" value={property.facilityName || 'N/A'} />
                  <KpiItem label="Interest Rate" value={property.interestRate ? `${property.interestRate.toFixed(2)}%` : 'N/A'} />
                  <KpiItem label="Rate Type" value={property.rateType || 'N/A'} badge={property.rateType === 'Fixed' ? 'default' : 'secondary'} />
                  <KpiItem label="Review/Expiry" value={property.rateReviewExpiryDate || 'N/A'} />
                  <KpiItem label="Loan Type" value={property.isInterestOnly ? 'Interest Only' : 'Amortizing'} badge={property.isInterestOnly ? 'secondary' : 'default'}/>
               </KpiGrid>
          </PointerCard>
        </div>

         <div className="space-y-6">
            <PointerCard icon={BadgePercent} title="Cost Structure">
                 <div className="mb-4 flex flex-col gap-2">
                    <div>
                        <h4 className="text-xs text-muted-foreground font-semibold">Net Expenses as % of Rent</h4>
                        <p className="text-2xl font-bold">{property.annualRent > 0 ? (((property.expenses.total - (property.expenses.recovered || 0)) / property.annualRent) * 100).toFixed(0) : 0}%</p>
                    </div>
                    {property.expenses.recovered > 0 && (
                        <div>
                            <h4 className="text-xs text-muted-foreground font-semibold">Recovered from Tenant</h4>
                            <p className="text-sm font-semibold text-green-600">+{formatCurrency(property.expenses.recovered)}</p>
                        </div>
                    )}
                 </div>
                 <h4 className="text-xs text-muted-foreground font-semibold mb-2">Expense Breakdown</h4>
                  <ResponsiveContainer width="100%" height={250}>
                    {expenseBreakdownData.length > 0 ? (
                        <PieChart>
                            <Pie data={expenseBreakdownData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                                {expenseBreakdownData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                            </Pie>
                            <RechartsTooltip formatter={(value) => formatCurrency(value as number)} />
                            <Legend/>
                        </PieChart>
                    ) : (
                        <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                            No expense breakdown available.
                        </div>
                    )}
                    </ResponsiveContainer>
            </PointerCard>
        </div>
      </div>
      </TabsContent>
      <TabsContent value="forecast" className="pt-4">
          <SinglePropertyCashForecast property={property} />
      </TabsContent>
    </Tabs>
    </div>
    </TooltipProvider>
  );
}

const PointerCard = ({ icon: Icon, title, children }: { icon: React.ElementType, title: string, children: React.ReactNode }) => (
    <Card>
        <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-2">
            <Icon className="h-5 w-5 text-primary"/>
            <CardTitle className="text-base font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent>
            {children}
        </CardContent>
    </Card>
);

const KpiGrid = ({ children }: { children: React.ReactNode }) => (
    <div className="grid grid-cols-2 gap-x-4 gap-y-3">{children}</div>
);

const KpiItem = ({ label, value, badge, formula }: { label: string, value: string | number, badge?: 'default' | 'secondary' | 'destructive' | null, formula?: string}) => (
    <Tooltip>
        <TooltipTrigger asChild>
            <div className={formula ? 'cursor-help' : ''}>
                <p className="text-xs text-muted-foreground">{label}</p>
                {badge ? (
                    <Badge variant={badge} className="text-sm">{value}</Badge>
                ) : (
                    <p className="text-sm font-bold">{value}</p>
                )}
            </div>
        </TooltipTrigger>
        {formula && (
            <TooltipContent>
                <p>Formula: {formula}</p>
            </TooltipContent>
        )}
    </Tooltip>
);

const PillarBreakdown = ({ title, pillarScore, maxScore, subScores }: {
    title: string;
    pillarScore: number;
    maxScore: number;
    subScores: SubScoreItem[];
}) => (
    <div>
        <div className="flex justify-between font-semibold">
            <span>{title}</span>
            <span>{pillarScore} / {maxScore}</span>
        </div>
        <div className="pl-2 mt-1 space-y-1 text-xs">
            {subScores.map(sub => (
                <div key={sub.name} className="flex justify-between items-center text-muted-foreground">
                    <span>{sub.name}: <span className="font-medium text-foreground">{sub.value}</span></span>
                    <span className="font-semibold text-foreground">{sub.score} / {sub.max}</span>
                </div>
            ))}
        </div>
    </div>
);
