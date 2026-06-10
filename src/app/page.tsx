
// Triggering rebuild to resolve potential platform/container startup issues.
'use client';

import {
  DollarSign,
  TrendingDown,
  ShieldAlert,
  HeartPulse,
  AlertOctagon,
  Lightbulb,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { formatCurrency } from "@/lib/helpers";
import { KpiCard } from "@/components/kpi-card";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { SignalStrip } from "@/components/signal-strip";
import type { PropertyIntelligenceData, Company, PropertyCalculated } from "@/lib/types";
import React, { useState, useEffect, useMemo } from "react";
import * as calcs from '@/lib/helpers';
import {
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as RechartsTooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";


type ActionItem = {
    id: string;
    propertyId: string;
    propertyName: string;
    companyName: string;
    title: string;
    description: string;
    priority: 'Critical' | 'High' | 'Opportunity';
    metric: string;
    metricLabel: string;
    formula?: string;
};

const generateActionItems = (properties: PropertyCalculated[]): ActionItem[] => {
    const items: ActionItem[] = [];

    properties.forEach(p => {
        if (p.riskStatus === 'High' && !items.some(i => i.propertyId === p.id && i.priority === 'Critical')) {
             items.push({
                id: `${p.id}-health-critical`,
                propertyId: p.id,
                propertyName: p.name,
                companyName: p.companyName,
                title: 'High Risk (Low Health Score)',
                description: `Property has a very low health score of ${p.healthScore}. Immediate investigation required.`,
                priority: 'Critical',
                metric: p.healthScore.toFixed(0),
                metricLabel: 'Health Score',
                formula: 'Health score is based on a weighted average of 5 pillars. See property detail page for breakdown.',
            });
        }
        if (p.ltv > 75 && !items.some(i => i.propertyId === p.id && i.priority === 'Critical')) {
            items.push({
                id: `${p.id}-ltv-critical`,
                propertyId: p.id,
                propertyName: p.name,
                companyName: p.companyName,
                title: 'De-Leverage Asset (Covenant Breach)',
                description: 'LTV is in breach territory. Prioritize reducing debt immediately.',
                priority: 'Critical',
                metric: `${p.ltv.toFixed(1)}%`,
                metricLabel: 'LTV',
                formula: '(Outstanding Loan / Market Value) * 100',
            });
        }
        if (p.outstandingLoan > 0 && p.dscr < 1.1 && !items.some(i => i.propertyId === p.id && i.priority === 'Critical')) {
            items.push({
                id: `${p.id}-dscr-critical`,
                propertyId: p.id,
                propertyName: p.name,
                companyName: p.companyName,
                title: 'Address Cash Flow Deficit',
                description: 'DSCR is critically low, indicating cash flow may not cover debt payments.',
                priority: 'Critical',
                metric: p.dscr.toFixed(2),
                metricLabel: 'DSCR',
                formula: 'Net Operating Income / Annual Debt Service',
            });
        }

        if (p.riskStatus === 'Medium' && !items.some(i => i.propertyId === p.id && (i.priority === 'Critical' || i.priority === 'High'))) {
             items.push({
                id: `${p.id}-health-high`,
                propertyId: p.id,
                propertyName: p.name,
                companyName: p.companyName,
                title: 'Medium Risk (Low Health Score)',
                description: `Property has a low health score of ${p.healthScore}. Monitor performance closely.`,
                priority: 'High',
                metric: p.healthScore.toFixed(0),
                metricLabel: 'Health Score',
                formula: 'Health score is based on a weighted average of 5 pillars. See property detail page for breakdown.',
            });
        }

        if (p.ltv < 50 && p.healthScore > 80) {
            const potentialCapital = p.marketValue * 0.65 - p.outstandingLoan;
            if (potentialCapital > 500000) {
                items.push({
                    id: `${p.id}-ltv-opportunity`,
                    propertyId: p.id,
                    propertyName: p.name,
                    companyName: p.companyName,
                    title: 'Capital Release Opportunity',
                    description: `Low leverage allows for potential capital release of ~${formatCurrency(potentialCapital)}.`,
                    priority: 'Opportunity',
                    metric: `${p.ltv.toFixed(1)}%`,
                    metricLabel: 'LTV',
                    formula: 'Potential Capital = (Market Value * 65%) - Outstanding Loan',
                });
            }
        }
    });

    const priorityOrder = { 'Critical': 0, 'High': 1, 'Opportunity': 2 };
    return items.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
};


const ActionItemCard = ({ item }: { item: ActionItem }) => {
    const priorityConfig = {
        'Critical': { icon: AlertOctagon, color: 'border-destructive bg-destructive/5 text-destructive', badge: 'destructive' },
        'High': { icon: ShieldAlert, color: 'border-amber-500 bg-amber-500/5 text-amber-500', badge: 'secondary' },
        'Opportunity': { icon: Lightbulb, color: 'border-green-500 bg-green-500/5 text-green-600', badge: 'default' },
    } as const;

    const config = priorityConfig[item.priority];
    const Icon = config.icon;

    return (
        <div className={`p-4 rounded-lg border flex items-start gap-4 ${config.color}`}>
            <Icon className="h-6 w-6 mt-1 flex-shrink-0" />
            <div className="flex-grow min-w-0">
                <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-2">
                    <h4 className="font-semibold">{item.title}</h4>
                    <Badge variant={config.badge} className="flex-shrink-0 whitespace-nowrap">{item.priority}</Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                 <div className="flex flex-col sm:flex-row justify-between sm:items-end mt-2 gap-2 sm:gap-4">
                    <Link href={`/properties/${item.propertyId}`} className="text-sm font-medium hover:underline truncate" title={`${item.propertyName} (${item.companyName})`}>
                        {item.propertyName} <span className="text-muted-foreground truncate">({item.companyName})</span>
                    </Link>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className="text-left sm:text-right flex-shrink-0 cursor-help">
                                     <div className="text-xs text-muted-foreground">{item.metricLabel}</div>
                                    <div className="text-lg font-bold">{item.metric}</div>
                                </div>
                            </TooltipTrigger>
                            {item.formula && (
                                <TooltipContent>
                                    <p>Formula: {item.formula}</p>
                                </TooltipContent>
                            )}
                        </Tooltip>
                    </TooltipProvider>
                </div>
            </div>
        </div>
    );
};

const StrategicListItem = ({property, metric, metricLabel, healthScore}: {property: PropertyCalculated, metric: string, metricLabel: string, healthScore?: number}) => {
    const getHealthColor = (score?: number) => {
        if (!score) return "";
        if (score < 50) return "text-destructive";
        if (score < 75) return "text-amber-400";
        return "text-green-500";
    }

    return (
        <div className="flex items-center gap-4 py-3">
            <div className="flex-1 min-w-0">
                <Link href={`/properties/${property.id}`} className="font-medium hover:underline block truncate" title={property.name}>{property.name}</Link>
                <div className="text-xs text-muted-foreground truncate" title={property.companyName}>{property.companyName}</div>
            </div>
            {healthScore && (
                 <div className={`text-right font-semibold flex-shrink-0 px-2 ${getHealthColor(healthScore)}`}>{healthScore}</div>
            )}
            <div className="text-right flex-shrink-0 w-28">
                <div className="font-bold truncate">{metric}</div>
                <div className="text-xs text-muted-foreground truncate">{metricLabel}</div>
            </div>
        </div>
    )
};

const RISK_COLORS = {
    High: 'hsl(var(--destructive))',
    Medium: 'hsl(var(--chart-4))',
    Low: 'hsl(var(--chart-3))',
};

export default function DashboardPage() {
  const [rawProperties, setRawProperties] = useState<PropertyIntelligenceData[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [expandedLenders, setExpandedLenders] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted) {
      try {
        const storedRawProperties = localStorage.getItem('properties');
        const storedCompanies = localStorage.getItem('companies');
        if (storedRawProperties) {
          setRawProperties(JSON.parse(storedRawProperties));
        } else {
          setRawProperties([]);
        }
        if (storedCompanies) {
          setCompanies(JSON.parse(storedCompanies));
        } else {
          setCompanies([]);
        }
      } catch (error) {
        console.error("Failed to load portfolio data from localStorage", error);
        localStorage.removeItem('properties');
        localStorage.removeItem('companies');
        setRawProperties([]);
        setCompanies([]);
      }
    }
  }, [isMounted]);
  
  const calculatedProperties = useMemo((): PropertyCalculated[] => {
    if (!isMounted || !rawProperties) return [];
    return rawProperties.map(p => {
      const { totalScore, pillarScores, pillarSubScores } = calcs.calculateHealthScore(p);
      return {
        ...p,
        healthScore: totalScore,
        healthScoreBreakdown: pillarScores,
        pillarSubScores,
        riskStatus: calcs.getRiskStatusFromHealthScore(totalScore),
        netProfit: (Number(p.noi) || 0) - (Number(p.annualInterest) || 0),
      }
    });
  }, [isMounted, rawProperties]);
  
  const data = useMemo(() => {
    if (!isMounted || calculatedProperties.length === 0) return null;

    const actualProperties = calculatedProperties.filter(p => p.marketValue > 0 || p.purchasePrice > 0);

    const totalOutstandingDebt = calculatedProperties.reduce((acc, p) => acc + p.outstandingLoan, 0);
    const totalMarketValue = actualProperties.reduce((acc, p) => acc + p.marketValue, 0);
    const portfolioLTV = totalMarketValue > 0 ? (totalOutstandingDebt / totalMarketValue) * 100 : 0;
    
    const groupLevelNOI = actualProperties.reduce((acc, p) => acc + p.noi, 0);
    const groupAnnualDebtService = calculatedProperties.reduce((acc, p) => acc + p.annualDebtService, 0);
    const portfolioDSCR = groupAnnualDebtService > 0 ? groupLevelNOI / groupAnnualDebtService : 0;

    const alerts = actualProperties.filter(p => p.riskStatus === 'High' || p.riskStatus === 'Medium');
    
    const totalWeightedHealthScore = actualProperties.reduce((acc, p) => acc + p.healthScore * p.marketValue, 0);
    const portfolioHealthScore = totalMarketValue > 0 ? Math.round(totalWeightedHealthScore / totalMarketValue) : 0;
    
    const riskDistribution = actualProperties.reduce((acc, p) => {
        acc[p.riskStatus] = (acc[p.riskStatus] || 0) + 1;
        return acc;
    }, {} as Record<'Low' | 'Medium' | 'High', number>);

    const riskDistributionData = Object.entries(riskDistribution)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => {
            const order = { 'High': 0, 'Medium': 1, 'Low': 2 };
            return order[a.name as keyof typeof order] - order[b.name as keyof typeof order];
        });

    const companyExposure = calculatedProperties.reduce((acc, p) => {
        if (!p.companyName) return acc;
        if (!acc[p.companyName]) {
            acc[p.companyName] = { marketValue: 0, debt: 0 };
        }
        if (p.marketValue > 0 || p.purchasePrice > 0) {
            acc[p.companyName].marketValue += p.marketValue;
        }
        acc[p.companyName].debt += p.outstandingLoan;
        return acc;
    }, {} as Record<string, {marketValue: number, debt: number}>);

    const companyExposureData = Object.entries(companyExposure).map(([name, values]) => ({
        name,
        ...values,
    })).sort((a,b) => b.marketValue - a.marketValue);

    const lenderExposure = calculatedProperties.reduce((acc, p) => {
        if (p.outstandingLoan <= 0) return acc;

        const lenderName = p.lender && p.lender.trim() !== '' ? p.lender : "Term Loan";

        if (!acc[lenderName]) {
            acc[lenderName] = {
                marketValue: 0,
                debt: 0,
                noi: 0,
                annualInterest: 0,
                propertyCount: 0,
                weightedInterestRateSum: 0,
                annualDebtService: 0,
                items: [],
            };
        }

        acc[lenderName].marketValue += p.marketValue || 0;
        acc[lenderName].debt += p.outstandingLoan;
        acc[lenderName].noi += p.noi || 0;
        acc[lenderName].annualInterest += p.annualInterest;
        acc[lenderName].propertyCount += 1;
        
        // Sum of (Outstanding Loan * Interest Rate)
        if (p.interestRate && p.outstandingLoan) {
            acc[lenderName].weightedInterestRateSum += (p.interestRate * p.outstandingLoan);
        }
        
        acc[lenderName].annualDebtService += p.annualDebtService;
        acc[lenderName].items.push(p);
        return acc;
    }, {} as Record<string, {marketValue: number, debt: number, noi: number, annualInterest: number, propertyCount: number, weightedInterestRateSum: number, annualDebtService: number, items: PropertyCalculated[]}>);

    const lenderExposureData = Object.entries(lenderExposure).map(([name, values]) => {
        const lvr = values.marketValue > 0 ? (values.debt / values.marketValue) * 100 : 0;
        
        // Formula: Total net operating income (Lender specific) / Total Debt Service (Lender specific)
        const dscr = values.annualDebtService > 0 ? (values.noi / values.annualDebtService) : Infinity;
        
        // Formula: Total net operating income (Lender specific) / Annual Interest (Lender specific)
        const icr = values.annualInterest > 0 ? (values.noi / values.annualInterest) : Infinity;
        
        // Formula: Sum of (Outstanding Loan * Interest Rate) / Sum of Outstanding Loan (Lender specific)
        const weightedAvgInterestRate = values.debt > 0 ? (values.weightedInterestRateSum / values.debt) : 0;
        
        return {
            name,
            ...values,
            lvr,
            icr,
            weightedAvgInterestRate,
            dscr,
        };
    }).sort((a,b) => b.debt - a.debt);

    return {
        totalOutstandingDebt,
        portfolioLTV,
        portfolioDSCR,
        portfolioHealthScore,
        alerts,
        properties: actualProperties,
        riskDistributionData,
        companyExposureData,
        lenderExposureData,
        allLoansAndProperties: calculatedProperties,
    }
  }, [isMounted, calculatedProperties]);

  if (!isMounted || !data) {
    return (
       <div className="flex flex-col items-center justify-center h-full text-center p-4">
        <Card className="w-full max-w-lg">
            <CardHeader>
                <CardTitle>Dashboard</CardTitle>
                <CardDescription>
                    Your portfolio overview is empty. Please click the Sync button in the header to import property data.
                </CardDescription>
            </CardHeader>
        </Card>
      </div>
    );
  }

  const toggleLender = (lenderName: string) => {
    setExpandedLenders(prev => ({
        ...prev,
        [lenderName]: !prev[lenderName]
    }));
  };

  const actionItems = generateActionItems(data.properties);

  const criticalActions = actionItems.filter(i => i.priority === 'Critical');
  const highPriorityActions = actionItems.filter(i => i.priority === 'High');
  const opportunities = actionItems.filter(i => i.priority === 'Opportunity');

  const topDebtProperties = [...data.allLoansAndProperties].sort((a,b) => b.outstandingLoan - a.outstandingLoan).slice(0, 3);
  const lowestDscrProperties = [...data.properties].filter(p => p.outstandingLoan > 0).sort((a,b) => a.dscr - b.dscr).slice(0, 3);
  const topProfitProperties = [...data.properties].sort((a,b) => b.netProfit - a.netProfit).slice(0, 3);
  const capitalReleaseProperties = opportunities.slice(0, 3).map(op => data.properties.find(p => p.id === op.propertyId)).filter(Boolean) as PropertyCalculated[];
  
  return (
    <div className="space-y-6">
      <SignalStrip alerts={data.alerts}/>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
         <KpiCard
          title="Portfolio Value"
          value={formatCurrency(data.properties.reduce((acc, p) => acc + p.marketValue, 0))}
          subValue="Total Market Value"
          icon={DollarSign}
        />
        <KpiCard
          title="Outstanding Debt"
          value={formatCurrency(data.totalOutstandingDebt)}
          subValue={`LTV: ${data.portfolioLTV.toFixed(1)}%`}
          icon={TrendingDown}
        />
        <KpiCard
          title="Portfolio DSCR"
          value={data.portfolioDSCR > 0 ? data.portfolioDSCR.toFixed(2) : 'N/A'}
          subValue="Group Level"
          icon={ShieldAlert}
          className={data.portfolioDSCR > 0 && data.portfolioDSCR < 1.5 ? "text-amber-500" : ""}
          tooltipContent="Formula: Group Level NOI / Group Annual Debt Service (including company-level loans)"
        />
        <KpiCard
          title="Portfolio Health"
          value={data.portfolioHealthScore.toString()}
          subValue="Weighted Avg. Score / 100"
          icon={HeartPulse}
          className={data.portfolioHealthScore < 70 ? "text-amber-500" : ""}
          tooltipContent={
            <div className="text-sm p-1">
                <p className="font-bold mb-1">Portfolio Health Calculation</p>
                <p>A weighted average of each property&apos;s health score, based on its market value.</p>
                <p className="mt-2 text-xs text-muted-foreground">Formula: (Σ (Score * Value)) / Σ Value</p>
            </div>
          }
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
            <CardHeader>
                <CardTitle>Portfolio Risk Distribution</CardTitle>
                <CardDescription>Property count by risk status.</CardDescription>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                        <Pie
                        data={data.riskDistributionData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={({ name, value }) => `${name}: ${value}`}
                        >
                        {data.riskDistributionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={RISK_COLORS[entry.name as keyof typeof RISK_COLORS]} />
                        ))}
                        </Pie>
                        <RechartsTooltip formatter={(value) => `${value} properties`} />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Company Exposure</CardTitle>
                <CardDescription>Market value vs. outstanding debt by company.</CardDescription>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={data.companyExposureData} layout="vertical" margin={{ left: 20, right: 20, top: 5, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" tickFormatter={(value) => `$${(value as number) / 1000000}M`} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="name" width={80} interval={0} axisLine={false} tickLine={false} tick={{width: 70}}/>
                        <RechartsTooltip
                            formatter={(value) => formatCurrency(value as number)}
                            cursor={{fill: 'hsl(var(--muted))'}}
                            labelStyle={{ fontWeight: 'bold' }}
                        />
                        <Legend />
                        <Bar dataKey="marketValue" name="Market Value" fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} />
                        <Bar dataKey="debt" name="Outstanding Debt" fill="hsl(var(--destructive))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
      </div>
      
      <Card>
          <CardHeader>
              <CardTitle className="text-xl">Portfolio Action Center</CardTitle>
              <CardDescription>Prioritized actions based on portfolio-wide risk and opportunity analysis.</CardDescription>
          </CardHeader>
          <CardContent>
              <Accordion type="single" collapsible defaultValue="critical" className="w-full">
                <AccordionItem value="critical">
                  <AccordionTrigger>
                    <span className="flex items-center">
                      Critical Actions <Badge variant="destructive" className="ml-2">{criticalActions.length}</Badge>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-4">
                      {criticalActions.length > 0 ? (
                          criticalActions.map(item => <ActionItemCard key={item.id} item={item} />)
                      ) : (
                          <p className="text-muted-foreground text-center py-4">No critical actions at this time.</p>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="high-priority">
                  <AccordionTrigger>
                    <span className="flex items-center">
                      High Priority <Badge variant="secondary" className="ml-2">{highPriorityActions.length}</Badge>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-4">
                      {highPriorityActions.length > 0 ? (
                          highPriorityActions.map(item => <ActionItemCard key={item.id} item={item} />)
                      ) : (
                          <p className="text-muted-foreground text-center py-4">No high-priority actions identified.</p>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="opportunities">
                  <AccordionTrigger>
                    <span className="flex items-center">
                      Opportunities <Badge className="ml-2">{opportunities.length}</Badge>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-4">
                      {opportunities.length > 0 ? (
                          opportunities.map(item => <ActionItemCard key={item.id} item={item} />)
                      ) : (
                          <p className="text-muted-foreground text-center py-4">No specific opportunities flagged by the system.</p>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
          </CardContent>
      </Card>


       <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Risk Concentration</CardTitle>
            <CardDescription>Assets driving the majority of portfolio risk.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             <div className="divide-y">
                <h4 className="font-semibold text-sm mb-2 px-4">Top 3 by Outstanding Debt</h4>
                {topDebtProperties.length > 0 ? (
                    topDebtProperties.map(p => (
                        <StrategicListItem key={p.id} property={p} metric={formatCurrency(p.outstandingLoan)} metricLabel="Outstanding Loan" healthScore={p.healthScore}/>
                    ))
                ) : (
                    <p className="py-4 text-center text-sm text-muted-foreground">No properties to display.</p>
                )}
             </div>
             <div className="divide-y">
                <h4 className="font-semibold text-sm mb-2 mt-4 px-4">Top 3 by Lowest DSCR</h4>
                {lowestDscrProperties.length > 0 ? (
                    lowestDscrProperties.map(p => (
                        <StrategicListItem key={p.id} property={p} metric={typeof p.dscr === 'number' ? p.dscr.toFixed(2) : String(p.dscr)} metricLabel="DSCR" healthScore={p.healthScore}/>
                    ))
                ) : (
                    <p className="py-4 text-center text-sm text-muted-foreground">No properties with debt to display.</p>
                )}
             </div>
          </CardContent>
        </Card>
         <Card>
          <CardHeader>
            <CardTitle>Performance &amp; Opportunity</CardTitle>
            <CardDescription>Top performers and assets with potential for capital release.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
              <div className="divide-y">
                <h4 className="font-semibold text-sm mb-2 px-4">Top 3 by Net Profit</h4>
                {topProfitProperties.length > 0 ? (
                    topProfitProperties.map(p => (
                        <StrategicListItem key={p.id} property={p} metric={formatCurrency(p.netProfit)} metricLabel="Net Profit" healthScore={p.healthScore} />
                    ))
                ) : (
                    <p className="py-4 text-center text-sm text-muted-foreground">No properties to display.</p>
                )}
             </div>
              <div className="divide-y">
                <h4 className="font-semibold text-sm mb-2 mt-4 px-4">Top Capital Release Opportunities</h4>
                {capitalReleaseProperties.length > 0 ? (
                    capitalReleaseProperties.map(p => (
                        <StrategicListItem key={p.id} property={p} metric={`${p.ltv.toFixed(1)}%`} metricLabel="LTV" healthScore={p.healthScore}/>
                    ))
                ) : (
                   <p className="py-4 text-center text-sm text-muted-foreground">No opportunities identified.</p>
                )}
             </div>
          </CardContent>
        </Card>
       </div>

        <Card>
          <CardHeader>
            <CardTitle>Group-Level Funding View</CardTitle>
            <CardDescription>Properties and facilities grouped by lender. Aggregate metrics (Rate, DSCR, ICR) are debt-weighted for accuracy.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lender / Asset</TableHead>
                  <TableHead className="text-right">Market Value</TableHead>
                  <TableHead className="text-right">Debt</TableHead>
                  <TableHead className="text-right">LVR</TableHead>
                  <TableHead className="text-right">W. Avg Rate</TableHead>
                  <TableHead className="text-right">DSCR</TableHead>
                  <TableHead className="text-right">ICR</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.lenderExposureData.length > 0 ? (
                  data.lenderExposureData.map(lender => (
                    <React.Fragment key={lender.name}>
                      <TableRow 
                        className="cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() => toggleLender(lender.name)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                             {expandedLenders[lender.name] ? (
                                <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                             ) : (
                                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                             )}
                             <div>
                                <div className="font-medium">{lender.name}</div>
                                <div className="text-sm text-muted-foreground">{lender.propertyCount} {lender.propertyCount > 1 ? 'items' : 'item'}</div>
                             </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(lender.marketValue)}</TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(lender.debt)}</TableCell>
                        <TableCell className="text-right">{lender.lvr.toFixed(2)}%</TableCell>
                        <TableCell className="text-right">{lender.weightedAvgInterestRate.toFixed(2)}%</TableCell>
                        <TableCell className="text-right">{isFinite(lender.dscr) ? lender.dscr.toFixed(2) : 'N/A'}</TableCell>
                        <TableCell className="text-right">{isFinite(lender.icr) ? lender.icr.toFixed(2) : 'N/A'}</TableCell>
                      </TableRow>
                      {expandedLenders[lender.name] && lender.items.map(item => (
                        <TableRow key={item.id} className="bg-muted/30 border-l-2 border-l-primary/30 text-xs">
                          <TableCell className="pl-10">
                            <Link href={`/properties/${item.id}`} className="font-medium hover:underline text-primary">
                              {item.name}
                            </Link>
                             <div className="text-[10px] text-muted-foreground mt-0.5">{item.companyName}</div>
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">{formatCurrency(item.marketValue)}</TableCell>
                          <TableCell className="text-right font-medium">{formatCurrency(item.outstandingLoan)}</TableCell>
                          <TableCell className="text-right">{item.ltv.toFixed(2)}%</TableCell>
                          <TableCell className="text-right">{item.interestRate ? `${item.interestRate.toFixed(2)}%` : 'N/A'}</TableCell>
                          <TableCell className="text-right">{isFinite(item.dscr) ? item.dscr.toFixed(2) : 'N/A'}</TableCell>
                          <TableCell className="text-right">{isFinite(item.icr) ? item.icr.toFixed(2) : 'N/A'}</TableCell>
                        </TableRow>
                      ))}
                    </React.Fragment>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      No debt data to display funding view.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

    </div>
  );
}
