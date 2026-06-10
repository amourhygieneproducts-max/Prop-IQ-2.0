import type { Company } from './types';

const generateMonthlyFinancials = (baseRent: number) => {
  const financials = [];
  const date = new Date();
  date.setMonth(date.getMonth() - 5);

  for (let i = 0; i < 6; i++) {
    const month = date.toLocaleString('default', { month: 'short' });
    const rentInvoiced = baseRent * (1 + Math.random() * 0.05);
    const rentCollected = rentInvoiced * (0.85 + Math.random() * 0.15); // 85% to 100% collection
    const operatingExpenses = rentInvoiced * (0.3 + Math.random() * 0.1);
    const interest = rentInvoiced * (0.2 + Math.random() * 0.05);
    const principal = rentInvoiced * (0.15 + Math.random() * 0.05);
    
    financials.push({
      month,
      rentInvoiced: Math.round(rentInvoiced),
      rentCollected: Math.round(rentCollected),
      operatingExpenses: Math.round(operatingExpenses),
      interest: Math.round(interest),
      principal: Math.round(principal),
    });

    date.setMonth(date.getMonth() + 1);
  }
  return financials;
};


export const MOCK_PROPERTIES_RAW: any[] = [
  {
    id: 'prop1',
    name: 'Azure Heights',
    companyId: 'comp1',
    city: 'Metropolis',
    location: 'Downtown',
    purchasePrice: 9000000,
    marketValue: 12000000,
    outstandingLoan: 8000000,
    cashBalance: 150000,
    rentalOverdueDays: 15,
    monthlyFinancials: generateMonthlyFinancials(100000),
    reviewDate: '2025-06-30',
    isInterestOnly: false,
  },
  {
    id: 'prop2',
    name: 'Emerald Towers',
    companyId: 'comp1',
    city: 'Metropolis',
    location: 'Financial District',
    purchasePrice: 20000000,
    marketValue: 25000000,
    outstandingLoan: 18000000,
    cashBalance: 80000,
    rentalOverdueDays: 75,
    monthlyFinancials: generateMonthlyFinancials(200000),
    reviewDate: '2024-11-01',
    isInterestOnly: true,
  },
  {
    id: 'prop3',
    name: 'Sapphire Lofts',
    companyId: 'comp2',
    city: 'Gotham',
    location: 'Uptown',
    purchasePrice: 6500000,
    marketValue: 8000000,
    outstandingLoan: 6000000,
    cashBalance: 120000,
    rentalOverdueDays: 5,
    monthlyFinancials: generateMonthlyFinancials(70000),
    reviewDate: '2025-01-15',
    isInterestOnly: false,
  },
  {
    id: 'prop4',
    name: 'Crimson Court',
    companyId: 'comp2',
    city: 'Gotham',
    location: 'Midtown',
    purchasePrice: 12000000,
    marketValue: 15000000,
    outstandingLoan: 11000000,
    cashBalance: 20000,
    rentalOverdueDays: 45,
    monthlyFinancials: generateMonthlyFinancials(120000),
    reviewDate: '2024-09-20',
    isInterestOnly: true,
  },
   {
    id: 'prop5',
    name: 'Golden Gateway',
    companyId: 'comp3',
    city: 'Star City',
    location: 'Bay Area',
    purchasePrice: 22000000,
    marketValue: 30000000,
    outstandingLoan: 15000000,
    cashBalance: 500000,
    rentalOverdueDays: 2,
    monthlyFinancials: generateMonthlyFinancials(250000),
    reviewDate: '2026-03-01',
    isInterestOnly: false,
  },
   {
    id: 'prop6',
    name: 'Silver Suites',
    companyId: 'comp3',
    city: 'Star City',
    location: 'Tech Park',
    purchasePrice: 15000000,
    marketValue: 18000000,
    outstandingLoan: 13500000,
    cashBalance: 90000,
    rentalOverdueDays: 90,
    monthlyFinancials: generateMonthlyFinancials(140000),
    reviewDate: '2024-08-01',
    isInterestOnly: true,
  },
];

export const MOCK_COMPANIES: Company[] = [
  { id: 'comp1', name: 'Starlight Holdings', propertyIds: ['prop1', 'prop2'] },
  { id: 'comp2', name: 'Nexus Investments', propertyIds: ['prop3', 'prop4'] },
  { id: 'comp3', name: 'Quantum Real Estate', propertyIds: ['prop5', 'prop6'] },
];
