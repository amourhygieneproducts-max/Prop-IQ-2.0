'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PropertyDataSchema = z.object({
  id: z.string().or(z.number()),
  name: z.string(),
  companyName: z.string(),
  city: z.string(),
  marketValue: z.number(),
  outstandingLoan: z.number(),
  dscr: z.number(),
  ltv: z.number(),
  noi: z.number(),
  healthScore: z.number().optional(),
  riskStatus: z.string().optional(),
});

const PortfolioAnalysisInputSchema = z.object({
  properties: z.array(PropertyDataSchema).describe('The list of properties to analyze.'),
});

export type PortfolioAnalysisInput = z.infer<typeof PortfolioAnalysisInputSchema>;

const PortfolioAnalysisOutputSchema = z.object({
  summary: z.string().describe('A high-level summary of the portfolio\'s financial health.'),
  keyTrends: z.array(z.string()).describe('Key trends identified across the portfolio.'),
  outliers: z.array(z.string()).describe('Properties that are outliers (either overperforming or underperforming) and why.'),
  underperformingProperties: z.array(z.object({
    id: z.string().or(z.number()),
    name: z.string(),
    reason: z.string()
  })).describe('A list of underperforming properties that need attention.'),
});

export type PortfolioAnalysisOutput = z.infer<typeof PortfolioAnalysisOutputSchema>;

export async function analyzePortfolio(
  input: PortfolioAnalysisInput
): Promise<PortfolioAnalysisOutput> {
  return portfolioAnalysisFlow(input);
}

const prompt = ai.definePrompt({
  name: 'portfolioAnalysisPrompt',
  input: {schema: PortfolioAnalysisInputSchema},
  output: {schema: PortfolioAnalysisOutputSchema},
  prompt: `You are a senior real estate portfolio manager. Analyze the following portfolio of properties and provide insights.

  Properties:
  {{#each properties}}
  - ID: {{this.id}}, Name: {{this.name}}, Company: {{this.companyName}}, City: {{this.city}}, Market Value: {{this.marketValue}}, Loan: {{this.outstandingLoan}}, DSCR: {{this.dscr}}, LTV: {{this.ltv}}, NOI: {{this.noi}}, Health Score: {{this.healthScore}}, Risk Status: {{this.riskStatus}}
  {{/each}}

  Identify key trends, outliers, and summarize the overall financial health. Specifically identify underperforming properties that need immediate attention.
  `,
});

const portfolioAnalysisFlow = ai.defineFlow(
  {
    name: 'portfolioAnalysisFlow',
    inputSchema: PortfolioAnalysisInputSchema,
    outputSchema: PortfolioAnalysisOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
