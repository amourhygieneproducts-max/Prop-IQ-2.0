"use client";

import React, { useMemo, useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { formatCurrency } from "@/lib/helpers";

import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

interface ForecastData {
    period: string;
    periodIndex: number;
    revenue: number;
    rent?: number;
    recovered?: number;
    expenses: number;
    rates?: number;
    insurance?: number;
    maintenance?: number;
    management?: number;
    bodyCorp?: number;
    otherExpenses?: number;
    noi: number;
    debtService: number;
    netCashFlow: number;
}

const generateForecastDetailed = (
  inputs: {
      rent: number;
      recovered: number;
      rates: number;
      insurance: number;
      maintenance: number;
      management: number;
      bodyCorp: number;
      otherExpenses: number;
      debtService: number;
  },
  years: number = 10,
  mode: 'yearly' | 'monthly' = 'yearly',
  revenueGrowthAnnual: number = 0.03,
  expenseGrowthAnnual: number = 0.02
) => {
    const data: ForecastData[] = [];
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();
    
    // Growth assumptions (now passed as parameters)
    
    const numPeriods = mode === 'yearly' ? years : years * 12;
    
    for (let i = 0; i < numPeriods; i++) {
        let periodLabel = '';
        let revScale = 1;
        let expScale = 1;
        let periodDiv = 1;

        if (mode === 'yearly') {
            periodLabel = `${currentYear + i}`;
            revScale = Math.pow(1 + revenueGrowthAnnual, i);
            expScale = Math.pow(1 + expenseGrowthAnnual, i);
            periodDiv = 1;
        } else {
            const date = new Date(currentYear, currentMonth + i, 1);
            periodLabel = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
            
            const yearIndex = Math.floor(i / 12);
            // Growth applies year-over-year incremented stepwise (matches standard real estate modelling)
            revScale = Math.pow(1 + revenueGrowthAnnual, yearIndex);
            expScale = Math.pow(1 + expenseGrowthAnnual, yearIndex);
            periodDiv = 12;
        }

        const rent = (inputs.rent / periodDiv) * revScale;
        const recovered = (inputs.recovered / periodDiv) * revScale;
        const revenue = rent + recovered;

        const rates = (inputs.rates / periodDiv) * expScale;
        const insurance = (inputs.insurance / periodDiv) * expScale;
        const maintenance = (inputs.maintenance / periodDiv) * expScale;
        const management = (inputs.management / periodDiv) * expScale;
        const bodyCorp = (inputs.bodyCorp / periodDiv) * expScale;
        const otherExpenses = (inputs.otherExpenses / periodDiv) * expScale;
        
        const expenses = rates + insurance + maintenance + management + bodyCorp + otherExpenses;

        const debtService = inputs.debtService / periodDiv;
        const noi = revenue - expenses;
        const netCashFlow = noi - debtService;

        data.push({
            period: periodLabel,
            periodIndex: i,
            revenue: Math.round(revenue),
            rent: Math.round(rent),
            recovered: Math.round(recovered),
            expenses: Math.round(expenses),
            rates: Math.round(rates),
            insurance: Math.round(insurance),
            maintenance: Math.round(maintenance),
            management: Math.round(management),
            bodyCorp: Math.round(bodyCorp),
            otherExpenses: Math.round(otherExpenses),
            noi: Math.round(noi),
            debtService: Math.round(debtService),
            netCashFlow: Math.round(netCashFlow),
        });
    }
    return data;
};

const generateForecastCompany = (
    initialNOI: number,
    initialDebtService: number,
    years: number = 10,
    mode: 'yearly' | 'monthly' = 'yearly',
    noiGrowthAnnual: number = 0.03
) => {
    const data: ForecastData[] = [];
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();
    
    const numPeriods = mode === 'yearly' ? years : years * 12;
    
    for (let i = 0; i < numPeriods; i++) {
        let noi, debt;
        let periodLabel = '';

        if (mode === 'yearly') {
            periodLabel = `${currentYear + i}`;
            noi = initialNOI * Math.pow(1 + noiGrowthAnnual, i);
            debt = initialDebtService;
        } else {
            const date = new Date(currentYear, currentMonth + i, 1);
            periodLabel = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
            
            const yearIndex = Math.floor(i / 12);
            noi = (initialNOI / 12) * Math.pow(1 + noiGrowthAnnual, yearIndex);
            debt = initialDebtService / 12;
        }

        const netCashFlow = noi - debt;

        data.push({
            period: periodLabel,
            periodIndex: i,
            revenue: Math.round(noi), // mapping to revenue key for chart reuse
            expenses: 0,
            noi: Math.round(noi),
            debtService: Math.round(debt),
            netCashFlow: Math.round(netCashFlow),
        });
    }
    return data;
};

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border bg-background/95 p-3 shadow-sm backdrop-blur-sm">
          <p className="font-bold mb-2">{label}</p>
          {payload.map((entry: any) => (
              <div key={entry.name} className="flex justify-between items-center gap-4 text-sm">
                  <span style={{ color: entry.color }}>{entry.name}:</span>
                  <span className="font-semibold">{formatCurrency(entry.value)}</span>
              </div>
          ))}
        </div>
      );
    }
    return null;
};

export function SinglePropertyCashForecast({ property }: { property: any }) {
    const [period, setPeriod] = useState<"yearly" | "monthly">("yearly");
    const [view, setView] = useState<"chart" | "table">("chart");
    const [revenueGrowth, setRevenueGrowth] = useState<number>(3);
    const [expenseGrowth, setExpenseGrowth] = useState<number>(2);

    const [inputs, setInputs] = useState({
        rent: 0,
        recovered: 0,
        rates: 0,
        insurance: 0,
        maintenance: 0,
        management: 0,
        bodyCorp: 0,
        otherExpenses: 0,
        debtService: 0
    });

    useEffect(() => {
        if (property) {
            const sumKnown = (property.expenses?.rates || 0) + 
                             (property.expenses?.insurance || 0) + 
                             (property.expenses?.maintenance || 0) + 
                             (property.expenses?.management || 0) + 
                             (property.expenses?.bodyCorp || 0);
            const total = property.expenses?.total || 0;
            const tempOther = total - sumKnown;
            
            setInputs({
                rent: property.annualRent || 0,
                recovered: property.expenses?.recovered || 0,
                rates: property.expenses?.rates || 0,
                insurance: property.expenses?.insurance || 0,
                maintenance: property.expenses?.maintenance || 0,
                management: property.expenses?.management || 0,
                bodyCorp: property.expenses?.bodyCorp || 0,
                otherExpenses: tempOther > 0 ? tempOther : 0,
                debtService: property.annualDebtService || 0
            });
        }
    }, [property]);

    const handleInput = (key: keyof typeof inputs, val: string) => {
        const num = parseFloat(val);
        setInputs(prev => ({ ...prev, [key]: isNaN(num) ? 0 : num }));
    }

    const forecast = useMemo(() => {
        if (!property) return [];
        return generateForecastDetailed(inputs, 10, period, revenueGrowth / 100, expenseGrowth / 100);
    }, [property, period, revenueGrowth, expenseGrowth, inputs]);

    return (
        <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between space-y-4 sm:space-y-0">
               <div>
                   <CardTitle>10-Year Cash Flow Forecast</CardTitle>
                   <CardDescription>
                       Projected cash flow based on adjustable growth assumptions and constant debt service.
                   </CardDescription>
               </div>
               <div className="flex flex-col sm:flex-row items-center gap-2">
                   <Tabs value={period} onValueChange={(val) => setPeriod(val as any)} className="w-[160px]">
                       <TabsList className="grid w-full grid-cols-2">
                           <TabsTrigger value="yearly">Yearly</TabsTrigger>
                           <TabsTrigger value="monthly">Monthly</TabsTrigger>
                       </TabsList>
                   </Tabs>
                   <Tabs value={view} onValueChange={(val) => setView(val as any)} className="w-[160px]">
                       <TabsList className="grid w-full grid-cols-2">
                           <TabsTrigger value="chart">Chart</TabsTrigger>
                           <TabsTrigger value="table">Data</TabsTrigger>
                       </TabsList>
                   </Tabs>
               </div>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-4 mt-2">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label>Annual Rent Growth (%)</Label>
                            <span className="text-sm font-semibold text-primary">{revenueGrowth}%</span>
                        </div>
                        <Slider 
                           value={[revenueGrowth]} 
                           onValueChange={(val) => setRevenueGrowth(val[0])} 
                           max={15} 
                           step={0.5} 
                           min={-5} 
                        />
                    </div>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label>Annual Expense Growth (%)</Label>
                            <span className="text-sm font-semibold text-primary">{expenseGrowth}%</span>
                        </div>
                        <Slider 
                           value={[expenseGrowth]} 
                           onValueChange={(val) => setExpenseGrowth(val[0])} 
                           max={15} 
                           step={0.5} 
                           min={-5} 
                        />
                    </div>
                </div>

                <Accordion type="single" collapsible className="mb-6 w-full">
                    <AccordionItem value="adjustments" className="border rounded-md px-4">
                        <AccordionTrigger className="hover:no-underline text-sm font-medium">
                            Manual Adjustments (Initial Values)
                        </AccordionTrigger>
                        <AccordionContent>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-2">
                                <div className="space-y-2">
                                    <Label className="text-xs">Annual Rent</Label>
                                    <Input type="number" value={inputs.rent || ''} onChange={(e) => handleInput('rent', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs">Recovered Exp.</Label>
                                    <Input type="number" value={inputs.recovered || ''} onChange={(e) => handleInput('recovered', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs">Debt Service</Label>
                                    <Input type="number" value={inputs.debtService || ''} onChange={(e) => handleInput('debtService', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs">Rates</Label>
                                    <Input type="number" value={inputs.rates || ''} onChange={(e) => handleInput('rates', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs">Insurance</Label>
                                    <Input type="number" value={inputs.insurance || ''} onChange={(e) => handleInput('insurance', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs">Maintenance</Label>
                                    <Input type="number" value={inputs.maintenance || ''} onChange={(e) => handleInput('maintenance', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs">Management</Label>
                                    <Input type="number" value={inputs.management || ''} onChange={(e) => handleInput('management', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs">Body Corp / Strata</Label>
                                    <Input type="number" value={inputs.bodyCorp || ''} onChange={(e) => handleInput('bodyCorp', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs">Other Expenses</Label>
                                    <Input type="number" value={inputs.otherExpenses || ''} onChange={(e) => handleInput('otherExpenses', e.target.value)} />
                                </div>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>

                {view === "chart" ? (
                    <div className="h-[400px] w-full mt-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={forecast} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted-foreground)/0.2)" />
                                <XAxis 
                                    dataKey="period" 
                                    fontSize={12} 
                                    tickLine={false} 
                                    axisLine={false} 
                                    minTickGap={20}
                                />
                                <YAxis 
                                    yAxisId="left" 
                                    fontSize={12} 
                                    tickLine={false} 
                                    axisLine={false} 
                                    tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`} 
                                />
                                <YAxis 
                                    yAxisId="right" 
                                    orientation="right" 
                                    fontSize={12} 
                                    tickLine={false} 
                                    axisLine={false} 
                                    tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`} 
                                />
                                <RechartsTooltip content={<CustomTooltip />} />
                                <Legend />
                                <Bar yAxisId="left" dataKey="netCashFlow" name="Net Cash Flow" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                                <Line yAxisId="right" type="monotone" dataKey="revenue" name="Total Revenue" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ r: period === 'yearly' ? 4 : 0 }} />
                                <Line yAxisId="left" type="monotone" dataKey="debtService" name="Debt Service" stroke="hsl(var(--chart-5))" strokeWidth={2} dot={{ r: period === 'yearly' ? 4 : 0 }} />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <ScrollArea className="h-[400px] w-full mt-4 rounded-md border">
                        <Table>
                            <TableHeader className="sticky top-0 bg-background/95 backdrop-blur z-10 shadow-[0_1px_3px_0_rgb(0,0,0,0.1)]">
                                <TableRow>
                                    <TableHead className="min-w-[120px]">Period</TableHead>
                                    <TableHead className="text-right">Rent</TableHead>
                                    <TableHead className="text-right">Recovered</TableHead>
                                    <TableHead className="text-right font-bold text-primary">Rev.</TableHead>
                                    
                                    <TableHead className="text-right text-muted-foreground">Rates</TableHead>
                                    <TableHead className="text-right text-muted-foreground">Insurance</TableHead>
                                    <TableHead className="text-right text-muted-foreground">Maint.</TableHead>
                                    <TableHead className="text-right text-muted-foreground">Mgmt</TableHead>
                                    <TableHead className="text-right text-muted-foreground">Body C.</TableHead>
                                    <TableHead className="text-right text-muted-foreground">Other</TableHead>
                                    <TableHead className="text-right font-bold text-primary">Exp.</TableHead>

                                    <TableHead className="text-right font-bold bg-muted/20">NOI</TableHead>
                                    <TableHead className="text-right text-muted-foreground">Debt</TableHead>
                                    <TableHead className="text-right font-bold text-primary">NCF</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {forecast.map((row, idx) => (
                                    <TableRow key={idx}>
                                        <TableCell className="font-medium whitespace-nowrap">{row.period}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(row.rent || 0)}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(row.recovered || 0)}</TableCell>
                                        <TableCell className="text-right font-bold text-primary">{formatCurrency(row.revenue)}</TableCell>

                                        <TableCell className="text-right text-muted-foreground">{formatCurrency(row.rates || 0)}</TableCell>
                                        <TableCell className="text-right text-muted-foreground">{formatCurrency(row.insurance || 0)}</TableCell>
                                        <TableCell className="text-right text-muted-foreground">{formatCurrency(row.maintenance || 0)}</TableCell>
                                        <TableCell className="text-right text-muted-foreground">{formatCurrency(row.management || 0)}</TableCell>
                                        <TableCell className="text-right text-muted-foreground">{formatCurrency(row.bodyCorp || 0)}</TableCell>
                                        <TableCell className="text-right text-muted-foreground">{formatCurrency(row.otherExpenses || 0)}</TableCell>
                                        <TableCell className="text-right font-bold text-primary">{formatCurrency(row.expenses)}</TableCell>

                                        <TableCell className="text-right font-bold bg-muted/20">{formatCurrency(row.noi)}</TableCell>
                                        <TableCell className="text-right text-muted-foreground">{formatCurrency(row.debtService)}</TableCell>
                                        <TableCell className="text-right font-bold text-primary">{formatCurrency(row.netCashFlow)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                )}
            </CardContent>
        </Card>
    );
}

export function CompanyCashForecast({ company }: { company: any }) {
    const [period, setPeriod] = useState<"yearly" | "monthly">("yearly");
    const [view, setView] = useState<"chart" | "table">("chart");
    const [noiGrowth, setNoiGrowth] = useState<number>(3);

    const forecast = useMemo(() => {
        if (!company) return [];
        const initialNOI = (company.monthlyNOI || 0) * 12;
        const initialDebtService = (company.monthlyDebtService || 0) * 12;
        return generateForecastCompany(initialNOI, initialDebtService, 10, period, noiGrowth / 100);
    }, [company, period, noiGrowth]);

    return (
        <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between space-y-4 sm:space-y-0">
               <div>
                   <CardTitle>10-Year Aggregate Cash Flow Forecast</CardTitle>
                   <CardDescription>
                       Projected portfolio cash flow based on adjustable NOI growth and constant debt service obligations.
                   </CardDescription>
               </div>
               <div className="flex flex-col sm:flex-row items-center gap-2">
                   <Tabs value={period} onValueChange={(val) => setPeriod(val as any)} className="w-[160px]">
                       <TabsList className="grid w-full grid-cols-2">
                           <TabsTrigger value="yearly">Yearly</TabsTrigger>
                           <TabsTrigger value="monthly">Monthly</TabsTrigger>
                       </TabsList>
                   </Tabs>
                   <Tabs value={view} onValueChange={(val) => setView(val as any)} className="w-[160px]">
                       <TabsList className="grid w-full grid-cols-2">
                           <TabsTrigger value="chart">Chart</TabsTrigger>
                           <TabsTrigger value="table">Data</TabsTrigger>
                       </TabsList>
                   </Tabs>
               </div>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-6 mt-2">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label>Annual NOI Growth (%)</Label>
                            <span className="text-sm font-semibold text-primary">{noiGrowth}%</span>
                        </div>
                        <Slider 
                           value={[noiGrowth]} 
                           onValueChange={(val) => setNoiGrowth(val[0])} 
                           max={15} 
                           step={0.5} 
                           min={-5} 
                        />
                    </div>
                </div>
                {view === "chart" ? (
                    <div className="h-[400px] w-full mt-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={forecast} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted-foreground)/0.2)" />
                                <XAxis 
                                    dataKey="period" 
                                    fontSize={12} 
                                    tickLine={false} 
                                    axisLine={false} 
                                    minTickGap={20}
                                />
                                <YAxis 
                                    yAxisId="left" 
                                    fontSize={12} 
                                    tickLine={false} 
                                    axisLine={false} 
                                    tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`} 
                                />
                                <RechartsTooltip content={<CustomTooltip />} />
                                <Legend />
                                <Bar yAxisId="left" dataKey="netCashFlow" name="Net Free Cash Flow" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                                <Line yAxisId="left" type="monotone" dataKey="noi" name="Total NOI" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ r: period === 'yearly' ? 4 : 0 }} />
                                <Line yAxisId="left" type="monotone" dataKey="debtService" name="Total Debt Service" stroke="hsl(var(--chart-5))" strokeWidth={2} dot={{ r: period === 'yearly' ? 4 : 0 }} />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <ScrollArea className="h-[400px] w-full mt-4 rounded-md border">
                        <Table>
                            <TableHeader className="sticky top-0 bg-background/95 backdrop-blur z-10 shadow-[0_1px_3px_0_rgb(0,0,0,0.1)]">
                                <TableRow>
                                    <TableHead className="min-w-[120px]">Period</TableHead>
                                    <TableHead className="text-right">NOI</TableHead>
                                    <TableHead className="text-right text-muted-foreground">Debt Service</TableHead>
                                    <TableHead className="text-right font-bold text-primary">Net Free Cash Flow</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {forecast.map((row, idx) => (
                                    <TableRow key={idx}>
                                        <TableCell className="font-medium whitespace-nowrap">{row.period}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(row.noi)}</TableCell>
                                        <TableCell className="text-right text-muted-foreground">{formatCurrency(row.debtService)}</TableCell>
                                        <TableCell className="text-right font-bold text-primary">{formatCurrency(row.netCashFlow)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                )}
            </CardContent>
        </Card>
    );
}
