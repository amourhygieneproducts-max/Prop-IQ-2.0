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
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { formatCurrency, calculateHealthScore, getRiskStatusFromHealthScore } from "@/lib/helpers";
import { Progress } from "@/components/ui/progress";
import type { PropertyIntelligenceData, Company } from "@/lib/types";
import { AlertCircle, Landmark, ShieldAlert, Target, TrendingDown, TrendingUp, ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CompanyCashForecast } from "@/components/cash-forecast";

const RISK_COLORS = {
    High: 'hsl(var(--destructive))',
    Medium: 'hsl(var(--chart-4))',
    Low: 'hsl(var(--chart-3))',
};

type PropertyForList = PropertyIntelligenceData & { netProfit: number; riskStatus: 'Low' | 'Medium' | 'High' };

const getCompanyActions = (company: any) => {
    const actions: { text: string; priority: 'High' | 'Medium' | 'Low'; formula?: string }[] = [];
    if (company.avgLtv > 65) {
        actions.push({ text: `High Leverage: Average LTV is ${company.avgLtv.toFixed(0)}%. Consider deleveraging or holding cash reserves.`, priority: 'High', formula: 'Avg LTV = (Total Group Debt / Total Market Value) * 100' });
    }
    if (company.avgDscr < 1.5) {
        actions.push({ text: `DSCR Alert: Aggregate DSCR is ${company.avgDscr.toFixed(2)}. Review underperforming assets or company-level debt service.`, priority: 'High', formula: 'Aggregate DSCR = Total NOI / Total Group Debt Service' });
    }
    if (company.ioExposure > 40) {
        actions.push({ text: `High I/O Exposure: ${company.ioExposure.toFixed(0)}% of total group debt is interest-only.`, priority: 'Medium', formula: 'I/O Exposure = (Total I/O Loan Amount / Total Group Debt) * 100' });
    }
    if(actions.length === 0) {
        actions.push({ text: 'Company metrics are within healthy benchmarks. Focus on optimization.', priority: 'Low' });
    }
    return actions;
};

export type CompanyData = {
    id: string;
    name: string;
    totalMarketValue: number;
    totalOutstandingLoan: number;
    netEquity: number;
    avgLtv: number;
    avgDscr: number;
    avgIcr: number;
    netProfit: number;
    riskProfileData: { subject: string; value: number }[];
    debtConcentration: number;
    ioExposure: number;
    monthlyNOI: number;
    monthlyDebtService: number;
    netFreeCashFlow: number;
    operatingMargin: number;
    valueCreators: PropertyForList[];
    cashDestroyers: PropertyForList[];
    riskDistributionData: { name: string; value: number }[];
    companyLevelLoans: PropertyIntelligenceData[];
    actions: { text: string; priority: 'High' | 'Medium' | 'Low'; formula?: string }[];
    headroom?: number;
    headroomPercentage?: number;
    lenderExposureData?: any[];
};

const getGroupActions = (group: any) => {
    const actions: { text: string; priority: 'High' | 'Medium' | 'Low'; formula?: string }[] = [];
    if (group.avgLtv > 65) {
        actions.push({ text: `Portfolio Leverage Alert: Ramwall Group's overall LTV is ${group.avgLtv.toFixed(1)}%. Consider equity injections or holding cash.`, priority: 'High', formula: 'Combined Avg LTV = (Total Group Debt / Total Group Market Value) * 100' });
    }
    if (group.avgDscr < 1.5) {
        actions.push({ text: `Group Cashflow Under Pressure: Combined DSCR is ${group.avgDscr.toFixed(2)}. Assess company-level debt service and net operating income.`, priority: 'High', formula: 'Aggregate DSCR = Total Combined NOI / Total Combined Debt Service' });
    }
    if (group.ioExposure > 40) {
        actions.push({ text: `Interest-Only exposure is high representing ${group.ioExposure.toFixed(0)}% of Group debt. Review interest-rate hedge and future roll-offs.`, priority: 'Medium', formula: 'Group I/O Exposure = (Combined I/O Loan / Total Combined Debt) * 100' });
    }
    if (actions.length === 0) {
        actions.push({ text: 'Ramwall Group metrics are strong and healthy across all entities.', priority: 'Low' });
    }
    return actions;
};

const processCompaniesData = (companies: Company[], properties: PropertyIntelligenceData[]): CompanyData[] => {
  const companyDataList = companies.map((company) => {
    const companyPropertiesAndLoans = properties.filter(
      (p) => p.companyName === company.name
    );

    if (companyPropertiesAndLoans.length === 0) return null;

    const actualProperties = companyPropertiesAndLoans.filter(p => p.marketValue > 0 || p.purchasePrice > 0);
    const companyLevelLoans = companyPropertiesAndLoans.filter(p => !(p.marketValue > 0 || p.purchasePrice > 0) && p.outstandingLoan > 0);

    const propsWithNetProfit: PropertyForList[] = actualProperties.map(p => {
        const { totalScore } = calculateHealthScore(p);
        return {
            ...p,
            netProfit: p.noi - p.annualInterest,
            riskStatus: getRiskStatusFromHealthScore(totalScore),
        };
    });

    const totalMarketValue = propsWithNetProfit.reduce((acc, p) => acc + p.marketValue, 0);
    const totalOutstandingLoan = companyPropertiesAndLoans.reduce((acc, p) => acc + p.outstandingLoan, 0);
    const totalNetProfit = companyPropertiesAndLoans.reduce((acc, p) => acc + (p.noi - p.annualInterest), 0);
    
    const totalNOI = propsWithNetProfit.reduce((acc, p) => acc + p.noi, 0);
    const totalDebtService = companyPropertiesAndLoans.reduce((acc, p) => acc + p.annualDebtService, 0);
    const totalInterest = companyPropertiesAndLoans.reduce((acc, p) => acc + p.annualInterest, 0);

    const avgLtv = totalMarketValue > 0 ? (totalOutstandingLoan / totalMarketValue) * 100 : 0;
    const avgDscr = totalDebtService > 0 ? totalNOI / totalDebtService : (totalNOI > 0 ? Infinity : 0);
    const avgIcr = totalInterest > 0 ? totalNOI / totalInterest : (totalNOI > 0 ? Infinity : 0);

    const propsLtvOver70 = propsWithNetProfit.length > 0 ? (propsWithNetProfit.filter(p => p.ltv > 70).length / propsWithNetProfit.length) * 100 : 0;
    const propsDscrUnder125 = propsWithNetProfit.length > 0 ? (propsWithNetProfit.filter(p => p.dscr < 1.25).length / propsWithNetProfit.length) * 100 : 0;

    const sortedByLoan = [...companyPropertiesAndLoans].sort((a,b) => b.outstandingLoan - a.outstandingLoan);
    const top3LoanSum = sortedByLoan.slice(0,3).reduce((acc, p) => acc + p.outstandingLoan, 0);
    const debtConcentration = totalOutstandingLoan > 0 ? (top3LoanSum / totalOutstandingLoan) * 100 : 0;

    const ioLoanSum = companyPropertiesAndLoans.filter(p => p.isInterestOnly).reduce((acc, p) => acc + p.outstandingLoan, 0);
    const ioExposure = totalOutstandingLoan > 0 ? (ioLoanSum / totalOutstandingLoan) * 100 : 0;

    const riskProfileData = [
      { subject: 'LTV > 70%', value: propsLtvOver70 },
      { subject: 'DSCR < 1.25', value: propsDscrUnder125 },
      { subject: 'Debt Conc.', value: debtConcentration },
      { subject: 'I/O Exposure', value: ioExposure },
    ];
    
    const monthlyNOI = totalNOI / 12;
    const monthlyDebtService = totalDebtService / 12;

    const avgOperatingMargin = propsWithNetProfit.length > 0 ? propsWithNetProfit.reduce((acc,p) => acc + p.opMargin, 0) / propsWithNetProfit.length : 0;
    
    const valueCreators = [...propsWithNetProfit].sort((a,b) => (b.marketValue - b.purchasePrice) - (a.marketValue - a.purchasePrice)).slice(0,5);
    const cashDestroyers = [...propsWithNetProfit].sort((a,b) => (a.noi - a.annualDebtService) - (b.noi - b.annualDebtService)).slice(0,5);

    const riskDistribution = propsWithNetProfit.reduce((acc, p) => {
        acc[p.riskStatus] = (acc[p.riskStatus] || 0) + 1;
        return acc;
    }, {} as Record<'Low' | 'Medium' | 'High', number>);

    const riskDistributionData = Object.entries(riskDistribution)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => {
            const order = { 'High': 0, 'Medium': 1, 'Low': 2 };
            return order[a.name as keyof typeof order] - order[b.name as keyof typeof order];
        });

    const maxLtvLimit = 75;
    const maxCompanyLoan = totalMarketValue * (maxLtvLimit / 100);
    const headroom = maxCompanyLoan - totalOutstandingLoan;
    const headroomPercentage = maxCompanyLoan > 0 ? (headroom / maxCompanyLoan) * 100 : 0;

    const companyData = {
      id: company.id,
      name: company.name,
      totalMarketValue,
      totalOutstandingLoan,
      netEquity: totalMarketValue - totalOutstandingLoan,
      avgLtv,
      avgDscr,
      avgIcr,
      netProfit: totalNetProfit,
      riskProfileData,
      debtConcentration,
      ioExposure,
      monthlyNOI,
      monthlyDebtService,
      netFreeCashFlow: monthlyNOI - monthlyDebtService,
      operatingMargin: avgOperatingMargin,
      valueCreators,
      cashDestroyers,
      riskDistributionData,
      companyLevelLoans,
      headroom,
      headroomPercentage,
    };

    return {
        ...companyData,
        actions: getCompanyActions(companyData as any),
    }

  }).filter(Boolean) as CompanyData[];

  if (companyDataList.length === 0) return [];

  // Construct combined Group Level overview
  const groupProperties = properties;
  const actualProperties = groupProperties.filter(p => p.marketValue > 0 || p.purchasePrice > 0);
  const companyLevelLoans = groupProperties.filter(p => !(p.marketValue > 0 || p.purchasePrice > 0) && p.outstandingLoan > 0);

  const propsWithNetProfit: PropertyForList[] = actualProperties.map(p => {
      const { totalScore } = calculateHealthScore(p);
      return {
          ...p,
          netProfit: p.noi - p.annualInterest,
          riskStatus: getRiskStatusFromHealthScore(totalScore),
      };
  });

  const totalMarketValue = propsWithNetProfit.reduce((acc, p) => acc + p.marketValue, 0);
  const totalOutstandingLoan = groupProperties.reduce((acc, p) => acc + p.outstandingLoan, 0);
  const totalNetProfit = groupProperties.reduce((acc, p) => acc + (p.noi - p.annualInterest), 0);
  
  const totalNOI = propsWithNetProfit.reduce((acc, p) => acc + p.noi, 0);
  const totalDebtService = groupProperties.reduce((acc, p) => acc + p.annualDebtService, 0);
  const totalInterest = groupProperties.reduce((acc, p) => acc + p.annualInterest, 0);

  const avgLtv = totalMarketValue > 0 ? (totalOutstandingLoan / totalMarketValue) * 100 : 0;
  const avgDscr = totalDebtService > 0 ? totalNOI / totalDebtService : (totalNOI > 0 ? Infinity : 0);
  const avgIcr = totalInterest > 0 ? totalNOI / totalInterest : (totalNOI > 0 ? Infinity : 0);

  const propsLtvOver70 = propsWithNetProfit.length > 0 ? (propsWithNetProfit.filter(p => p.ltv > 70).length / propsWithNetProfit.length) * 100 : 0;
  const propsDscrUnder125 = propsWithNetProfit.length > 0 ? (propsWithNetProfit.filter(p => p.dscr < 1.25).length / propsWithNetProfit.length) * 100 : 0;

  const sortedByLoan = [...groupProperties].sort((a,b) => b.outstandingLoan - a.outstandingLoan);
  const top3LoanSum = sortedByLoan.slice(0,3).reduce((acc, p) => acc + p.outstandingLoan, 0);
  const debtConcentration = totalOutstandingLoan > 0 ? (top3LoanSum / totalOutstandingLoan) * 100 : 0;

  const ioLoanSum = groupProperties.filter(p => p.isInterestOnly).reduce((acc, p) => acc + p.outstandingLoan, 0);
  const ioExposure = totalOutstandingLoan > 0 ? (ioLoanSum / totalOutstandingLoan) * 100 : 0;

  const riskProfileData = [
    { subject: 'LTV > 70%', value: propsLtvOver70 },
    { subject: 'DSCR < 1.25', value: propsDscrUnder125 },
    { subject: 'Debt Conc.', value: debtConcentration },
    { subject: 'I/O Exposure', value: ioExposure },
  ];
  
  const monthlyNOI = totalNOI / 12;
  const monthlyDebtService = totalDebtService / 12;

  const avgOperatingMargin = propsWithNetProfit.length > 0 ? propsWithNetProfit.reduce((acc,p) => acc + p.opMargin, 0) / propsWithNetProfit.length : 0;
  
  const valueCreators = [...propsWithNetProfit].sort((a,b) => (b.marketValue - b.purchasePrice) - (a.marketValue - a.purchasePrice)).slice(0,5);
  const cashDestroyers = [...propsWithNetProfit].sort((a,b) => (a.noi - a.annualDebtService) - (b.noi - b.annualDebtService)).slice(0,5);

  const riskDistribution = propsWithNetProfit.reduce((acc, p) => {
      acc[p.riskStatus] = (acc[p.riskStatus] || 0) + 1;
      return acc;
  }, {} as Record<'Low' | 'Medium' | 'High', number>);

  const riskDistributionData = Object.entries(riskDistribution)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => {
          const order = { 'High': 0, 'Medium': 1, 'Low': 2 };
          return order[a.name as keyof typeof order] - order[b.name as keyof typeof order];
      });

  // Calculate Group Lender Exposure
  const groupLenderExposure = groupProperties.reduce((acc, p) => {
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
  }, {} as Record<string, {marketValue: number, debt: number, noi: number, annualInterest: number, propertyCount: number, weightedInterestRateSum: number, annualDebtService: number, items: PropertyIntelligenceData[]}>);

  const groupLenderExposureData = Object.entries(groupLenderExposure).map(([name, values]) => {
    const lvr = values.marketValue > 0 ? (values.debt / values.marketValue) * 100 : 0;
    const dscr = values.annualDebtService > 0 ? (values.noi / values.annualDebtService) : Infinity;
    const icr = values.annualInterest > 0 ? (values.noi / values.annualInterest) : Infinity;
    const weightedAvgInterestRate = values.debt > 0 ? (values.weightedInterestRateSum / values.debt) : 0;

    // Lender level headroom based on 75% LTV covenant
    const maxLtvLimit = 75;
    const maxLoan = values.marketValue * (maxLtvLimit / 100);
    const headroom = maxLoan - values.debt;
    const headroomPercentage = maxLoan > 0 ? (headroom / maxLoan) * 100 : 0;

    return {
        name,
        ...values,
        lvr,
        icr,
        weightedAvgInterestRate,
        dscr,
        headroom,
        headroomPercentage,
    };
  }).sort((a,b) => b.debt - a.debt);

  // Group overall Headroom calculation based on a high-level 75% LTV covenant limit
  const maxGroupLoan = totalMarketValue * 0.75;
  const headroom = maxGroupLoan - totalOutstandingLoan;
  const headroomPercentage = maxGroupLoan > 0 ? (headroom / maxGroupLoan) * 100 : 0;

  const groupData = {
    id: 'group-level',
    name: 'Group Level (Overall)',
    totalMarketValue,
    totalOutstandingLoan,
    netEquity: totalMarketValue - totalOutstandingLoan,
    avgLtv,
    avgDscr,
    avgIcr,
    netProfit: totalNetProfit,
    riskProfileData,
    debtConcentration,
    ioExposure,
    monthlyNOI,
    monthlyDebtService,
    netFreeCashFlow: monthlyNOI - monthlyDebtService,
    operatingMargin: avgOperatingMargin,
    valueCreators,
    cashDestroyers,
    riskDistributionData,
    companyLevelLoans,
    headroom,
    headroomPercentage,
    lenderExposureData: groupLenderExposureData,
  };

  const groupWithActions = {
      ...groupData,
      actions: getGroupActions(groupData),
  };

  return [groupWithActions, ...companyDataList];
};

export default function CompaniesPage() {
  const [rawProperties, setRawProperties] = useState<PropertyIntelligenceData[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [expandedLenders, setExpandedLenders] = useState<Record<string, boolean>>({});

  const toggleLender = (lenderName: string) => {
    setExpandedLenders(prev => ({
        ...prev,
        [lenderName]: !prev[lenderName]
    }));
  };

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
        }
        if (storedCompanies) {
          setCompanies(JSON.parse(storedCompanies));
        }
      } catch (error) {
        console.error("Failed to load company data from localStorage", error);
        localStorage.removeItem('properties');
        localStorage.removeItem('companies');
      }
    }
  }, [isMounted]);
  
  const companiesData = useMemo(() => processCompaniesData(companies, rawProperties), [companies, rawProperties]);

  if (!companiesData || companiesData.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center p-4">
            <Card className="w-full max-w-lg">
                <CardHeader>
                    <CardTitle>Company Performance</CardTitle>
                    <CardDescription>
                        Your company overview is empty. Please click the Sync button in the header to import property data.
                    </CardDescription>
                </CardHeader>
            </Card>
        </div>
    );
  }

  return (
    <div className="space-y-6">
        <Tabs defaultValue={companiesData[0].id} className="w-full">
            <TabsList className="grid h-auto w-full grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
                 {companiesData.map((company) => (
                    <TabsTrigger key={company.id} value={company.id}>{company.name}</TabsTrigger>
                ))}
            </TabsList>
            {companiesData.map((company) => (
                <TabsContent key={company.id} value={company.id} className="mt-6">
                 <Tabs defaultValue="overview" className="w-full">
                    <TabsList>
                       <TabsTrigger value="overview">Overview</TabsTrigger>
                       <TabsTrigger value="forecast">Cash Forecast</TabsTrigger>
                    </TabsList>
                    <TabsContent value="overview" className="mt-6 space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>{company.id === 'group-level' ? "Group Health Scorecard" : "Company Health Scorecard"}</CardTitle>
                            <CardDescription>At-a-glance financial health for {company.name}, including company-level debt.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                                <KpiTile icon={Landmark} title="Market Value" value={formatCurrency(company.totalMarketValue)} />
                                <KpiTile icon={TrendingDown} title="Total Group Debt" value={formatCurrency(company.totalOutstandingLoan)} formula="Includes both property-specific and company-level loans" />
                                <KpiTile icon={Landmark} title="Net Equity" value={formatCurrency(company.netEquity)} />
                                <KpiTile icon={Target} title="Avg. LTV" value={`${company.avgLtv.toFixed(1)}%`} isRiskMetric={company.avgLtv > 65} formula="(Total Group Debt / Total Market Value) * 100"/>
                                <KpiTile icon={ShieldAlert} title="Avg. DSCR" value={isFinite(company.avgDscr) ? company.avgDscr.toFixed(2) : 'N/A'} isRiskMetric={company.avgDscr < 1.5} formula="Aggregate Ratio: Total NOI / Total Group Debt Service" />
                                <KpiTile icon={ShieldAlert} title="Avg. ICR" value={isFinite(company.avgIcr) ? company.avgIcr.toFixed(2) : 'N/A'} isRiskMetric={company.avgIcr < 1.75} formula="Aggregate Ratio: Total NOI / Total Group Interest Expense" />
                                <KpiTile icon={TrendingUp} title="Net Profit (Ann.)" value={formatCurrency(company.netProfit)} formula="Total Group NOI - Total Group Interest Expense"/>
                                {typeof company.headroom === 'number' && (
                                    <KpiTile 
                                        icon={Landmark} 
                                        title="Lenders LTV Headroom" 
                                        value={formatCurrency(company.headroom)} 
                                        isRiskMetric={company.headroom <= 0}
                                        formula="Dynamic buffer based on 75% LTV covenant limit: (Market Value * 75%) - Total Outstanding Loan"
                                    />
                                )}
                                {typeof company.headroomPercentage === 'number' && (
                                    <KpiTile 
                                        icon={Target} 
                                        title="Headroom %" 
                                        value={`${company.headroomPercentage.toFixed(1)}%`} 
                                        isRiskMetric={company.headroomPercentage <= 0}
                                        formula="Remaining borrowing capacity as % of maximum allowed: (LTV Headroom / Max Allowed Loan at 75% LTV) * 100"
                                    />
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                        <div className="lg:col-span-2 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Company Risk Profile</CardTitle>
                                    <CardDescription>Structural risk from leverage, concentration, and loan types.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                                        <div className="h-60">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={company.riskProfileData}>
                                                <PolarGrid />
                                                <PolarAngleAxis dataKey="subject" />
                                                <Radar name={company.name} dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.6} />
                                                <RechartsTooltip content={<CustomTooltip />} />
                                                </RadarChart>
                                            </ResponsiveContainer>
                                        </div>
                                        <div className="h-60">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie
                                                        data={company.riskDistributionData}
                                                        dataKey="value"
                                                        nameKey="name"
                                                        cx="50%"
                                                        cy="50%"
                                                        innerRadius={40}
                                                        outerRadius={70}
                                                        paddingAngle={5}
                                                        label={({ name, value }) => `${name}: ${value}`}
                                                    >
                                                        {company.riskDistributionData.map((entry, index) => (
                                                            <Cell key={`cell-${index}`} fill={RISK_COLORS[entry.name as keyof typeof RISK_COLORS]} />
                                                        ))}
                                                    </Pie>
                                                    <RechartsTooltip formatter={(value) => `${value} properties`} />
                                                    <Legend />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>
                                    <div className="space-y-4 mt-6">
                                        <div>
                                            <div className="flex justify-between text-sm mb-1">
                                                <span className="font-medium">Debt Concentration</span>
                                                <span className="font-bold">{company.debtConcentration.toFixed(0)}%</span>
                                            </div>
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger className="w-full">
                                                        <Progress value={company.debtConcentration} />
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        <p>Formula: (Sum of Top 3 Loans / Total Group Debt) * 100</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                            <p className="text-xs text-muted-foreground mt-1">Top 3 properties/loans</p>
                                        </div>
                                        <div>
                                            <div className="flex justify-between text-sm mb-1">
                                                <span className="font-medium">Interest-Only Exposure</span>
                                                <span className="font-bold">{company.ioExposure.toFixed(0)}%</span>
                                            </div>
                                             <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger className="w-full">
                                                        <Progress value={company.ioExposure} />
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        <p>Formula: (Sum of I/O Loans / Total Group Debt) * 100</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                            <p className="text-xs text-muted-foreground mt-1">% of total group debt</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                             <Card>
                                <CardHeader>
                                    <CardTitle>Cash & Profitability Health</CardTitle>
                                    <CardDescription>Survivability and operating strength analysis.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="h-40">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={[{name: 'Cash Flow', NOI: company.monthlyNOI, DebtService: company.monthlyDebtService }]} layout="vertical" margin={{left: 10, right: 10}}>
                                                <XAxis type="number" hide />
                                                <YAxis type="category" dataKey="name" hide />
                                                <RechartsTooltip formatter={(value) => formatCurrency(value as number)} cursor={{fill: 'hsl(var(--muted))'}}/>
                                                <Legend />
                                                <Bar dataKey="NOI" name="Monthly NOI" fill="hsl(var(--chart-3))" radius={[4, 4, 4, 4]} />
                                                <Bar dataKey="DebtService" name="Monthly Debt Service" fill="hsl(var(--destructive))" radius={[4, 4, 4, 4]}/>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                        <div className="lg:col-span-3 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Property Contribution & Drag</CardTitle>
                                    <CardDescription>Which properties are driving value vs. hurting performance.</CardDescription>
                                </CardHeader>
                                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <h4 className="font-semibold text-sm mb-2 flex items-center gap-2"><TrendingUp className="text-green-500"/>Top 5 Value Creators</h4>
                                        <div className="space-y-2">
                                            {company.valueCreators.map(p => (
                                                <PropertyListItem key={p.id} property={p} value={formatCurrency(p.marketValue - p.purchasePrice)} />
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-sm mb-2 flex items-center gap-2"><TrendingDown className="text-destructive"/>Top 5 Cash Destroyers</h4>
                                        <div className="space-y-2">
                                            {company.cashDestroyers.map(p => {
                                                const cashFlow = p.noi - p.annualDebtService;
                                                return (
                                                    <PropertyListItem key={p.id} property={p} value={formatCurrency(cashFlow)} valueColor={cashFlow < 0 ? "text-destructive" : ""} />
                                                )
                                            })}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                             <Card>
                                <CardHeader>
                                    <CardTitle>Company Level Loans</CardTitle>
                                    <CardDescription>Unsecured debt or loans not tied to a specific property.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {company.companyLevelLoans && company.companyLevelLoans.length > 0 ? (
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Loan Name</TableHead>
                                                    <TableHead className="text-right">Outstanding Amount</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {company.companyLevelLoans.map(loan => (
                                                    <TableRow key={loan.id}>
                                                        <TableCell>{loan.name}</TableCell>
                                                        <TableCell className="text-right">{formatCurrency(loan.outstandingLoan)}</TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    ) : (
                                        <p className="text-sm text-muted-foreground text-center py-4">No company-level loans reported.</p>
                                    )}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle>Company Action Center</CardTitle>
                                    <CardDescription>AI-assisted actions based on company health and risk profiles.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <ul className="space-y-3">
                                        {company.actions.map((action, i) => (
                                            <li key={i} className="flex gap-3">
                                                <AlertCircle className={`h-5 w-5 mt-0.5 ${
                                                    action.priority === 'High' ? 'text-amber-500' :
                                                    action.priority === 'Medium' ? 'text-blue-500' :
                                                    'text-green-500'
                                                }`} />
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <span className={`text-sm ${action.formula ? 'cursor-help' : ''}`}>{action.text}</span>
                                                    </TooltipTrigger>
                                                    {action.formula &&
                                                        <TooltipContent>
                                                            <p>{action.formula}</p>
                                                        </TooltipContent>
                                                    }
                                                </Tooltip>
                                            </TooltipProvider>
                                            </li>
                                        ))}
                                    </ul>
                                </CardContent>
                            </Card>
                        </div>
                    </div>

                    {/* Group-Level Funding View - displays only for Group Level */}
                    {company.id === 'group-level' && company.lenderExposureData && (
                        <Card className="w-full mt-6">
                            <CardHeader>
                                <CardTitle>Group-Level Funding View</CardTitle>
                                <CardDescription>
                                    Properties and facilities grouped by lender. Aggregate metrics (Rate, DSCR, ICR) are debt-weighted. Cushion and capacity are calculated based on a 75.0% maximum LTV covenant limit.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Lender / Asset</TableHead>
                                                <TableHead className="text-right">Market Value</TableHead>
                                                <TableHead className="text-right">Debt</TableHead>
                                                <TableHead className="text-right">LTV</TableHead>
                                                <TableHead className="text-right">W. Avg Rate</TableHead>
                                                <TableHead className="text-right">DSCR</TableHead>
                                                <TableHead className="text-right">ICR</TableHead>
                                                <TableHead className="text-right">LTV Headroom</TableHead>
                                                <TableHead className="text-right">Headroom %</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {company.lenderExposureData.length > 0 ? (
                                                company.lenderExposureData.map(lender => {
                                                    const isExpanded = expandedLenders[lender.name];
                                                    return (
                                                        <React.Fragment key={lender.name}>
                                                            <TableRow 
                                                                className="cursor-pointer hover:bg-muted/50 transition-colors"
                                                                onClick={() => toggleLender(lender.name)}
                                                            >
                                                                <TableCell>
                                                                    <div className="flex items-center gap-2">
                                                                        {isExpanded ? (
                                                                            <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                                                                        ) : (
                                                                            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                                                                        )}
                                                                        <div>
                                                                            <div className="font-medium text-sm">{lender.name}</div>
                                                                            <div className="text-xs text-muted-foreground">{lender.propertyCount} {lender.propertyCount > 1 ? 'items' : 'item'}</div>
                                                                        </div>
                                                                    </div>
                                                                </TableCell>
                                                                <TableCell className="text-right font-semibold text-sm">{formatCurrency(lender.marketValue)}</TableCell>
                                                                <TableCell className="text-right font-semibold text-sm">{formatCurrency(lender.debt)}</TableCell>
                                                                <TableCell className="text-right text-sm">{lender.lvr.toFixed(2)}%</TableCell>
                                                                <TableCell className="text-right text-sm">{lender.weightedAvgInterestRate.toFixed(2)}%</TableCell>
                                                                <TableCell className="text-right text-sm">{isFinite(lender.dscr) ? lender.dscr.toFixed(2) : 'N/A'}</TableCell>
                                                                <TableCell className="text-right text-sm">{isFinite(lender.icr) ? lender.icr.toFixed(2) : 'N/A'}</TableCell>
                                                                <TableCell className={`text-right font-semibold text-sm ${lender.headroom < 0 ? 'text-destructive' : 'text-green-600'}`}>
                                                                    {formatCurrency(lender.headroom)}
                                                                </TableCell>
                                                                <TableCell className={`text-right font-semibold text-sm ${lender.headroomPercentage < 0 ? 'text-destructive' : 'text-green-600'}`}>
                                                                    {lender.headroomPercentage.toFixed(1)}%
                                                                </TableCell>
                                                            </TableRow>
                                                            {isExpanded && lender.items.map((item: any) => {
                                                                // Compute property level headroom based on 75% LTV covenant
                                                                const pMaxLoan = (item.marketValue || 0) * 0.75;
                                                                const pHeadroom = pMaxLoan - (item.outstandingLoan || 0);
                                                                const pHeadroomPct = pMaxLoan > 0 ? (pHeadroom / pMaxLoan) * 100 : 0;
                                                                
                                                                return (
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
                                                                        <TableCell className={`text-right ${pHeadroom < 0 ? 'text-destructive' : 'text-green-600'}`}>
                                                                            {formatCurrency(pHeadroom)}
                                                                        </TableCell>
                                                                        <TableCell className={`text-right ${pHeadroomPct < 0 ? 'text-destructive' : 'text-green-600'}`}>
                                                                            {pHeadroomPct.toFixed(1)}%
                                                                        </TableCell>
                                                                    </TableRow>
                                                                );
                                                            })}
                                                        </React.Fragment>
                                                    );
                                                })
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan={9} className="h-24 text-center">
                                                        No debt data to display funding view.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                  </TabsContent>
                  <TabsContent value="forecast" className="mt-6">
                      <CompanyCashForecast company={company} />
                  </TabsContent>
                 </Tabs>
                </TabsContent>
            ))}
        </Tabs>
    </div>
  );
}


const KpiTile = ({ icon: Icon, title, value, isRiskMetric, formula }: { icon: React.ElementType, title: string, value: string, isRiskMetric?: boolean, formula?: string }) => (
    <TooltipProvider>
        <Tooltip>
            <TooltipTrigger asChild>
                <div className={`rounded-lg p-3 ${isRiskMetric ? 'bg-amber-500/10' : 'bg-card'} ${formula ? 'cursor-help' : ''}`}>
                    <div className="flex items-center gap-2 mb-1">
                        <Icon className={`h-4 w-4 ${isRiskMetric ? 'text-amber-500' : 'text-primary'}`} />
                        <h4 className="text-xs font-medium text-muted-foreground">{title}</h4>
                    </div>
                    <p className={`text-xl font-bold ${isRiskMetric ? 'text-amber-500' : 'text-foreground'}`}>{value}</p>
                </div>
            </TooltipTrigger>
            {formula && (
                <TooltipContent>
                    <p>Formula: {formula}</p>
                </TooltipContent>
            )}
        </Tooltip>
    </TooltipProvider>
)

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border bg-background/90 p-2 shadow-sm backdrop-blur-sm">
        <p className="font-bold">{`${label}`}</p>
        <p className="text-sm">
          {`Value: ${payload[0].value.toFixed(1)}%`}
        </p>
      </div>
    );
  }
  return null;
};

const PropertyListItem = ({property, value, valueColor}: {property: PropertyForList, value: string, valueColor?: string}) => (
    <div className="flex justify-between items-center text-sm p-2 rounded-md bg-secondary/50">
        <Link href={`/properties/${property.id}`} className="hover:underline font-medium truncate pr-4">{property.name}</Link>
        <span className={`font-bold whitespace-nowrap ${valueColor}`}>{value}</span>
    </div>
)