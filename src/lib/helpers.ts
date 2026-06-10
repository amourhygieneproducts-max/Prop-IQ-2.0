
import { differenceInYears, parseISO, isAfter, isValid } from 'date-fns';
import type { PropertyIntelligenceData, SubScoreItem } from './types';

export const getRiskStatusFromHealthScore = (score: number): 'Low' | 'Medium' | 'High' => {
    if (score < 60) return 'High';
    if (score < 70) return 'Medium';
    return 'Low';
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatNumber = (num: number) => {
  return new Intl.NumberFormat('en-US').format(num);
};

export const calculateHealthScore = (property: PropertyIntelligenceData): {
    totalScore: number;
    pillarScores: {
        capital: number;
        income: number;
        leverage: number;
        cashFlow: number;
        ops: number;
    },
    pillarSubScores: {
      capital: SubScoreItem[],
      income: SubScoreItem[],
      leverage: SubScoreItem[],
      cashFlow: SubScoreItem[],
      ops: SubScoreItem[],
    }
} => {
    // Sanitize numeric inputs to prevent type errors from bad data
    const p = {
        ...property,
        marketValue: Number(property.marketValue) || 0,
        purchasePrice: Number(property.purchasePrice) || 0,
        outstandingLoan: Number(property.outstandingLoan) || 0,
        yieldMv: Number(property.yieldMv) || 0,
        opMargin: Number(property.opMargin) || 0,
        ltv: Number(property.ltv) || 0,
        dscr: Number(property.dscr) || 0,
        icr: Number(property.icr) || 0,
        cagr: Number(property.cagr) || 0,
        annualRent: Number(property.annualRent) || 0,
        annualDebtService: Number(property.annualDebtService) || 0,
        annualInterest: Number(property.annualInterest) || 0,
        noi: Number(property.noi) || 0,
        expenses: {
            ...property.expenses,
            rates: Number(property.expenses?.rates) || 0,
            insurance: Number(property.expenses?.insurance) || 0,
            maintenance: Number(property.expenses?.maintenance) || 0,
            management: Number(property.expenses?.management) || 0,
            bodyCorp: Number(property.expenses?.bodyCorp) || 0,
            recovered: Number(property.expenses?.recovered) || 0,
            total: Number(property.expenses?.total) || 0,
        }
    };

    if (!p) return { 
        totalScore: 0, 
        pillarScores: { capital: 0, income: 0, leverage: 0, cashFlow: 0, ops: 0 },
        pillarSubScores: { capital: [], income: [], leverage: [], cashFlow: [], ops: [] }
    };

    // Pillar 1: Capital & Value Creation (25 points)
    const capitalSubScores: SubScoreItem[] = [];
    
    // A. Value Growth CAGR % (18 pts) - Sourced from data
    let cagrScore = 0;
    const cagr = p.cagr;
    if (cagr > 12) { cagrScore = 18; }
    else if (cagr > 8) { cagrScore = 13; }
    else if (cagr > 5) { cagrScore = 7; }
    else { cagrScore = 4; }
    capitalSubScores.push({ name: 'Value Growth CAGR %', score: cagrScore, max: 18, value: `${cagr.toFixed(2)}%` });
    
    // B. Brightline / Tax Status (7 pts)
    let taxStatusScore = 0;
    if (p.brightline === 'Over') { taxStatusScore = 7; } 
    else { taxStatusScore = 3; } // 'Active' or 'Near Expiry'
    capitalSubScores.push({ name: 'Brightline Status', score: taxStatusScore, max: 7, value: p.brightline });
    
    const capitalScore = capitalSubScores.reduce((acc, i) => acc + i.score, 0);

    // Pillar 2: Income & Returns (25 points)
    const incomeSubScores: SubScoreItem[] = [];

    // A. Yield on Market Value (12 pts)
    let yieldMvScore = 0;
    if (p.yieldMv > 7) { yieldMvScore = 12; } 
    else if (p.yieldMv > 5) { yieldMvScore = 9; } 
    else if (p.yieldMv > 3) { yieldMvScore = 6; } 
    else { yieldMvScore = 3; }
    incomeSubScores.push({ name: 'Yield on MV', score: yieldMvScore, max: 12, value: `${p.yieldMv.toFixed(1)}%` });
    
    // B. Operating Margin (13 pts)
    let opMarginScore = 0;
    if (p.opMargin > 75) { opMarginScore = 13; } 
    else if (p.opMargin > 60) { opMarginScore = 10; } 
    else if (p.opMargin > 40) { opMarginScore = 7; } 
    else { opMarginScore = 4; }
    incomeSubScores.push({ name: 'Op. Margin', score: opMarginScore, max: 13, value: `${p.opMargin.toFixed(0)}%` });

    const incomeScore = incomeSubScores.reduce((acc, i) => acc + i.score, 0);

    // Pillar 3: Leverage & Risk (20 points)
    const leverageSubScores: SubScoreItem[] = [];
    let ltvScore = 0, headroomScore = 0, interestStructureScore = 0;

    if (p.outstandingLoan === 0) {
        ltvScore = 12;
        headroomScore = 5;
        interestStructureScore = 3;
        leverageSubScores.push({ name: 'LTV', score: 12, max: 12, value: 'No Debt' });
        leverageSubScores.push({ name: 'Headroom %', score: 5, max: 5, value: 'No Debt' });
        leverageSubScores.push({ name: 'Interest Structure', score: 3, max: 3, value: 'No Debt' });
    } else {
        // A. LTV (12 pts)
        if (p.ltv < 35) { ltvScore = 12; } 
        else if (p.ltv < 50) { ltvScore = 9; } 
        else if (p.ltv < 65) { ltvScore = 6; } 
        else { ltvScore = 3; }
        leverageSubScores.push({ name: 'LTV', score: ltvScore, max: 12, value: `${p.ltv.toFixed(0)}%` });

        // B. Equity Headroom % (5 pts)
        const headroomPercent = p.marketValue > 0 ? ((p.marketValue * 0.65 - p.outstandingLoan) / p.marketValue) * 100 : 0;
        if (headroomPercent > 45) { headroomScore = 5; } 
        else if (headroomPercent > 30) { headroomScore = 4; } 
        else if (headroomPercent > 15) { headroomScore = 3; } 
        else { headroomScore = 1; }
        leverageSubScores.push({ name: 'Headroom %', score: headroomScore, max: 5, value: `${headroomPercent.toFixed(1)}%` });

        // C. Interest Structure (3 pts)
        if (p.rateType === 'Fixed' && p.rateReviewExpiryDate) {
            try {
                const expiryDate = parseISO(p.rateReviewExpiryDate);
                const oneYearFromNow = new Date();
                oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
                if (isValid(expiryDate) && isAfter(expiryDate, oneYearFromNow)) {
                    interestStructureScore = 3;
                } else {
                    interestStructureScore = 2;
                }
            } catch (e) { 
                console.error("Error parsing rateReviewExpiryDate:", e);
                interestStructureScore = 1; 
            }
        } else { // Floating or no data
             interestStructureScore = 1; 
        }
        leverageSubScores.push({ name: 'Interest Structure', score: interestStructureScore, max: 3, value: p.rateType });
    }
    const leverageScore = ltvScore + headroomScore + interestStructureScore;
    
    // Pillar 4: Cash Flow & Coverage (20 points)
    const cashFlowSubScores: SubScoreItem[] = [];
    let dscrScore = 0, icrScore = 0, cashBufferScore = 0;
    
    if (p.outstandingLoan === 0 || p.annualDebtService === 0) {
        dscrScore = 10;
        icrScore = 5;
        cashBufferScore = 5;
        cashFlowSubScores.push({ name: 'DSCR', score: 10, max: 10, value: 'No Debt' });
        cashFlowSubScores.push({ name: 'ICR', score: 5, max: 5, value: 'No Debt' });
        cashFlowSubScores.push({ name: 'Cash Buffer', score: 5, max: 5, value: 'No Debt' });
    } else {
        // A. DSCR (10 pts)
        if (p.dscr > 2.5) { dscrScore = 10; } 
        else if (p.dscr > 1.5) { dscrScore = 8; } 
        else if (p.dscr > 1.2) { dscrScore = 5; } 
        else { dscrScore = 3; }
        cashFlowSubScores.push({ name: 'DSCR', score: dscrScore, max: 10, value: p.dscr.toFixed(2) });

        // B. ICR (5 pts)
        if (p.icr > 3) { icrScore = 5; } 
        else if (p.icr > 1.75) { icrScore = 4; } 
        else { icrScore = 2; }
        cashFlowSubScores.push({ name: 'ICR', score: icrScore, max: 5, value: p.icr.toFixed(2) });

        // C. Cash Buffer (5 pts)
        const cashBuffer = p.annualDebtService > 0 ? p.noi / p.annualDebtService : Infinity;
        if (cashBuffer > 3) { cashBufferScore = 5; } 
        else if (cashBuffer > 1.5) { cashBufferScore = 4; } 
        else { cashBufferScore = 2; }
        cashFlowSubScores.push({ name: 'Cash Buffer', score: cashBufferScore, max: 5, value: isFinite(cashBuffer) ? `${cashBuffer.toFixed(1)}x` : 'N/A' });
    }
    const cashFlowScore = dscrScore + icrScore + cashBufferScore;

    // Pillar 5: Operations & Tenant Quality (10 points)
    const opsSubScores: SubScoreItem[] = [];
    
    // A. Expense Ratio (4 pts)
    const netExpenses = (p.expenses?.total || 0) - (p.expenses?.recovered || 0);
    const expenseRatio = p.annualRent > 0 && netExpenses > 0 ? (netExpenses / p.annualRent) * 100 : 0;
    let expenseRatioScore = 0;
    if (expenseRatio < 15) { expenseRatioScore = 4; } 
    else if (expenseRatio < 25) { expenseRatioScore = 3; } 
    else if (expenseRatio < 35) { expenseRatioScore = 2; } 
    else { expenseRatioScore = 1; }
    opsSubScores.push({ name: 'Expense Ratio', score: expenseRatioScore, max: 4, value: `${expenseRatio.toFixed(0)}%` });

    // B. Tenant Quality (3 pts)
    let tenantQualityScore = 0;
    const lesseeLower = p.lessee?.toLowerCase() || '';
    if (lesseeLower.includes('trust') || lesseeLower.includes('ltd') || lesseeLower.includes('limited') || lesseeLower.includes('government')) { tenantQualityScore = 3; } 
    else if (p.lessee) { tenantQualityScore = 2; } 
    else { tenantQualityScore = 1; }
    opsSubScores.push({ name: 'Tenant Quality', score: tenantQualityScore, max: 3, value: tenantQualityScore === 3 ? 'Institutional / Govt' : (tenantQualityScore === 2 ? 'Private Stable' : 'Unrated') });

    // C. Lease Stability (3 pts)
    let leaseStabilityScore = 0;
    // Simplification: formal lease if lessee exists. No data for long-term indexed lease.
    if (tenantQualityScore === 3) { // Assume Institutional tenants have long-term indexed leases
        leaseStabilityScore = 3;
    } else if (p.lessee) {
        leaseStabilityScore = 2;
    } else {
        leaseStabilityScore = 1;
    }
    opsSubScores.push({ name: 'Lease Stability', score: leaseStabilityScore, max: 3, value: leaseStabilityScore === 3 ? 'Long-term Indexed' : (leaseStabilityScore === 2 ? 'Formal' : 'Informal') });

    const opsScore = opsSubScores.reduce((acc, i) => acc + i.score, 0);

    const totalScore = capitalScore + incomeScore + leverageScore + cashFlowScore + opsScore;

    return {
        totalScore: Math.round(totalScore),
        pillarScores: {
            capital: Math.round(capitalScore),
            income: Math.round(incomeScore),
            leverage: Math.round(leverageScore),
            cashFlow: Math.round(cashFlowScore),
            ops: Math.round(opsScore)
        },
        pillarSubScores: {
            capital: capitalSubScores,
            income: incomeSubScores,
            leverage: leverageSubScores,
            cashFlow: cashFlowSubScores,
            ops: opsSubScores
        }
    };
};
