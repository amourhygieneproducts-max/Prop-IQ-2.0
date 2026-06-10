
"use client";

import { useState, useMemo, useEffect, useTransition } from 'react';
import { PropertiesTable } from '@/components/properties-table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DscrLtvBubbleChart } from '@/components/charts/dscr-ltv-bubble-chart';
import type { PropertyIntelligenceData, PropertyCalculated } from "@/lib/types";
import { Building, ShieldAlert, DollarSign, TrendingDown, Sparkles, Loader2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { KpiCard } from '@/components/kpi-card';
import { formatCurrency, calculateHealthScore, getRiskStatusFromHealthScore } from '@/lib/helpers';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { Button } from '@/components/ui/button';
import { performPortfolioAnalysis } from '@/app/actions';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { PortfolioAnalysisOutput } from '@/ai/flows/property-portfolio-analysis';


const RISK_COLORS = {
    High: 'hsl(var(--destructive))',
    Medium: 'hsl(var(--chart-4))',
    Low: 'hsl(var(--chart-3))',
};

export default function PropertiesPage() {
    const [rawProperties, setRawProperties] = useState<PropertyIntelligenceData[]>([]);
    const [selectedCompany, setSelectedCompany] = useState<string>('all');
    const [isMounted, setIsMounted] = useState(false);
    const [isAnalyzing, startAnalysis] = useTransition();
    const [analysisResult, setAnalysisResult] = useState<PortfolioAnalysisOutput | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const { toast } = useToast();
    
    useEffect(() => {
        setIsMounted(true);
    }, []);

    // Load data from localStorage on mount
    useEffect(() => {
        if (isMounted) {
            try {
                const storedProperties = localStorage.getItem('properties');
                if (storedProperties) {
                    setRawProperties(JSON.parse(storedProperties));
                } else {
                    setRawProperties([]);
                }
            } catch (error) {
                console.error("Failed to load properties from localStorage", error);
                localStorage.removeItem('properties');
                setRawProperties([]);
            }
        }
    }, [isMounted]);

    const calculatedProperties = useMemo((): PropertyCalculated[] => {
      if (!rawProperties) return [];
      return rawProperties.map(p => {
        const { totalScore, pillarScores, pillarSubScores } = calculateHealthScore(p);
        return {
          ...p,
          healthScore: totalScore,
          healthScoreBreakdown: pillarScores,
          pillarSubScores,
          riskStatus: getRiskStatusFromHealthScore(totalScore),
          netProfit: p.noi - p.annualInterest,
        }
      });
    }, [rawProperties]);

    const companies = useMemo(() => {
        const companyNames = new Set(calculatedProperties.map(p => p.companyName).filter(name => name && name.trim()));
        return ['all', ...Array.from(companyNames)];
    }, [calculatedProperties]);

    const filteredProperties = useMemo(() => {
        const actualProperties = calculatedProperties.filter(p => p.marketValue > 0 || p.purchasePrice > 0);
        if (selectedCompany === 'all') {
            return actualProperties;
        }
        return actualProperties.filter(p => p.companyName === selectedCompany);
    }, [calculatedProperties, selectedCompany]);
    
    const chartData = useMemo(() => {
    if (!filteredProperties) return [];
    return filteredProperties.filter(d => 
      typeof d.dscr === 'number' && isFinite(d.dscr) &&
      typeof d.ltv === 'number' && isFinite(d.ltv) &&
      typeof d.marketValue === 'number' && isFinite(d.marketValue)
    ).map(p => ({
        name: p.name,
        dscr: p.dscr,
        ltv: p.ltv,
        risk: p.riskStatus,
        marketValue: p.marketValue,
    }));
  }, [filteredProperties]);

    const portfolioStats = useMemo(() => {
        const totalProperties = filteredProperties.length;
        if (totalProperties === 0) {
            return { totalMarketValue: 0, totalOutstandingDebt: 0, highRiskCount: 0, riskDistribution: [] };
        }
        const totalMarketValue = filteredProperties.reduce((acc, p) => acc + p.marketValue, 0);
        const totalOutstandingDebt = filteredProperties.reduce((acc, p) => acc + p.outstandingLoan, 0);
        const highRiskCount = filteredProperties.filter(p => p.riskStatus === 'High').length;
        
        const riskCounts = filteredProperties.reduce((acc, p) => {
            acc[p.riskStatus] = (acc[p.riskStatus] || 0) + 1;
            return acc;
        }, {} as Record<'Low' | 'Medium' | 'High', number>);

        const riskDistribution = Object.entries(riskCounts)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => {
                const order = { 'High': 0, 'Medium': 1, 'Low': 2 };
                return order[a.name as keyof typeof order] - order[b.name as keyof typeof order];
            });

        return { totalMarketValue, totalOutstandingDebt, highRiskCount, riskDistribution };
    }, [filteredProperties]);

    const handleAnalyze = () => {
        startAnalysis(async () => {
            const result = await performPortfolioAnalysis({
                properties: filteredProperties.map(p => ({
                    id: p.id,
                    name: p.name,
                    companyName: p.companyName,
                    city: p.city,
                    marketValue: p.marketValue,
                    outstandingLoan: p.outstandingLoan,
                    dscr: p.dscr,
                    ltv: p.ltv,
                    noi: p.noi,
                    healthScore: p.healthScore,
                    riskStatus: p.riskStatus
                }))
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

    if (!isMounted || rawProperties.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center p-4">
                <Card className="w-full max-w-lg">
                    <CardHeader>
                        <CardTitle>Property Portfolio</CardTitle>
                        <CardDescription>
                            Your property portfolio is empty. Please click the Sync button in the header to import data.
                        </CardDescription>
                    </CardHeader>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <KpiCard title="Total Properties" value={filteredProperties.length.toString()} icon={Building} />
                <KpiCard title="Total Market Value" value={formatCurrency(portfolioStats.totalMarketValue)} icon={DollarSign} />
                <KpiCard title="Total Debt" value={formatCurrency(portfolioStats.totalOutstandingDebt)} icon={TrendingDown} />
                <KpiCard title="High-Risk Assets" value={portfolioStats.highRiskCount.toString()} icon={ShieldAlert} className={portfolioStats.highRiskCount > 0 ? "text-destructive" : ""} />
            </div>
            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Portfolio Risk Profile</CardTitle>
                        <CardDescription>DSCR vs. LTV for each property. Bubble size represents market value.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <DscrLtvBubbleChart data={chartData} />
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Property Risk Distribution</CardTitle>
                        <CardDescription>Count of properties by risk status.</CardDescription>
                    </CardHeader>
                    <CardContent className="pl-0">
                        <ResponsiveContainer width="100%" height={350}>
                            <BarChart data={portfolioStats.riskDistribution}>
                                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                                <Tooltip cursor={{fill: 'hsl(var(--muted))'}}/>
                                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                    {portfolioStats.riskDistribution.map((entry) => (
                                        <Cell key={`cell-${entry.name}`} fill={RISK_COLORS[entry.name as keyof typeof RISK_COLORS]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
            <Card>
                <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between">
                    <div>
                        <CardTitle>Property Portfolio</CardTitle>
                        <CardDescription>
                            A comprehensive list of all properties. Click a column header to sort.
                        </CardDescription>
                    </div>
                    <div className="flex flex-col md:flex-row gap-2 mt-4 md:mt-0">
                        <Button onClick={handleAnalyze} disabled={isAnalyzing} variant="outline">
                            {isAnalyzing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                            AI Analysis
                        </Button>
                         <Select value={selectedCompany} onValueChange={setSelectedCompany}>
                            <SelectTrigger className="w-full md:w-[180px]">
                                <SelectValue placeholder="Filter by company..." />
                            </SelectTrigger>
                            <SelectContent>
                                {companies.map(c => (
                                    <SelectItem key={c} value={c}>{c === 'all' ? 'All Companies' : c}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </CardHeader>
                <CardContent>
                    <PropertiesTable properties={filteredProperties} />
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Sparkles className="h-5 w-5 text-primary" />
                            AI Portfolio Analysis
                        </DialogTitle>
                        <DialogDescription>
                            Insights generated by Genkit based on the current portfolio data.
                        </DialogDescription>
                    </DialogHeader>
                    {analysisResult && (
                        <div className="space-y-6 mt-4">
                            <div>
                                <h3 className="text-lg font-semibold mb-2">Summary</h3>
                                <p className="text-muted-foreground">{analysisResult.summary}</p>
                            </div>
                            
                            {analysisResult.keyTrends.length > 0 && (
                                <div>
                                    <h3 className="text-lg font-semibold mb-2">Key Trends</h3>
                                    <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                                        {analysisResult.keyTrends.map((trend, i) => (
                                            <li key={i}>{trend}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {analysisResult.outliers.length > 0 && (
                                <div>
                                    <h3 className="text-lg font-semibold mb-2">Outliers</h3>
                                    <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                                        {analysisResult.outliers.map((outlier, i) => (
                                            <li key={i}>{outlier}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {analysisResult.underperformingProperties.length > 0 && (
                                <div>
                                    <h3 className="text-lg font-semibold mb-2 text-destructive">Underperforming Properties</h3>
                                    <div className="space-y-3">
                                        {analysisResult.underperformingProperties.map((prop, i) => (
                                            <div key={i} className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                                                <div className="font-medium text-destructive">{prop.name}</div>
                                                <div className="text-sm text-muted-foreground mt-1">{prop.reason}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}

    
