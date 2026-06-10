
export interface Company {
  id: string;
  name: string;
  propertyIds: string[];
}

export interface PropertyIntelligenceData {
  id: string;
  name: string;
  companyName: string;
  city: string;
  acquisitionDate: string;
  purchasePrice: number;
  marketValue: number;
  outstandingLoan: number;
  brightline: string;
  icr: number;
  dscr: number;
  ltv: number;
  yieldMv: number;
  yieldAc: number;
  opMargin: number;
  cagr: number;
  lessee: string;
  isInterestOnly: boolean;
  rentFrequency: string;
  annualRent: number;
  annualInterest: number;
  annualDebtService: number;
  noi: number;
  expenses: {
    rates: number;
    insurance: number;
    management: number;
    bodyCorp: number;
    maintenance: number;
    recovered: number;
    total: number;
  };
  
  // Financing Structure
  lender: string;
  facilityName: string;
  interestRate: number;
  rateType: 'Fixed' | 'Floating';
  rateReviewExpiryDate: string;

  // The following fields are not in the new data source but are kept for potential future use in RiskAnalysis
  rentalYield: number;
  collectionPercentage: number;
  rentalOverdueDays: number;
  cashRunway: number;
}

export type SubScoreItem = { name: string; score: number; max: number; value: string };

export interface PropertyCalculated extends PropertyIntelligenceData {
  healthScore: number;
  healthScoreBreakdown: {
      capital: number;
      income: number;
      leverage: number;
      cashFlow: number;
      ops: number;
  };
   pillarSubScores: {
      capital: SubScoreItem[],
      income: SubScoreItem[],
      leverage: SubScoreItem[],
      cashFlow: SubScoreItem[],
      ops: SubScoreItem[],
  };
  netProfit: number;
  riskStatus: 'Low' | 'Medium' | 'High';
}
