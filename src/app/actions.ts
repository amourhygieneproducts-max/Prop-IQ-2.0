'use server';

import { automatedRiskAssessment, type AutomatedRiskAssessmentInput } from '@/ai/flows/automated-risk-assessment';
import { analyzePortfolio, type PortfolioAnalysisInput } from '@/ai/flows/property-portfolio-analysis';

export async function performPortfolioAnalysis(data: PortfolioAnalysisInput) {
  try {
    const result = await analyzePortfolio(data);
    return { success: true, data: result };
  } catch (error) {
    console.error("Portfolio analysis failed:", error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
    return { success: false, error: errorMessage };
  }
}

export async function performRiskAnalysis(propertyData: AutomatedRiskAssessmentInput) {
  try {
    const result = await automatedRiskAssessment(propertyData);
    return { success: true, data: result.riskFactors };
  } catch (error) {
    console.error("Risk analysis failed:", error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
    return { success: false, error: errorMessage };
  }
}

export async function fetchSheet(url: string) {
  try {
    // The cache-busting parameter is useful here as well, to bypass Next.js's fetch cache if needed.
    const response = await fetch(`${url}&_=${new Date().getTime()}`, { cache: 'no-store' });
    if (!response.ok) {
      return { success: false, error: `Failed to fetch the sheet. Status: ${response.status}` };
    }
    const text = await response.text();
    return { success: true, data: text };
  } catch (error: any) {
    console.error("Failed to fetch sheet from server action:", error);
    return { success: false, error: error.message || 'Could not fetch from URL.' };
  }
}
