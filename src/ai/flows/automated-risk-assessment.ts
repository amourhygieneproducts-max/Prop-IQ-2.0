'use server';

/**
 * @fileOverview A flow for automated risk assessment of properties.
 *
 * - automatedRiskAssessment - A function that performs the risk assessment.
 * - AutomatedRiskAssessmentInput - The input type for the automatedRiskAssessment function.
 * - AutomatedRiskAssessmentOutput - The return type for the automatedRiskAssessment function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AutomatedRiskAssessmentInputSchema = z.object({
  propertyName: z.string().describe('The name of the property.'),
  company: z.string().describe('The company that owns the property.'),
  city: z.string().describe('The city where the property is located.'),
  marketValue: z.number().describe('The current market value of the property.'),
  outstandingLoan: z.number().describe('The outstanding loan amount for the property.'),
  rentalYield: z.number().describe('The rental yield of the property.'),
  dscr: z.number().describe('The Debt Service Coverage Ratio (DSCR) of the property.'),
  collectionPercentage: z.number().describe('The rent collection percentage for the property.'),
  rentalOverdueDays: z.number().describe('The number of days rent is overdue for the property.'),
  operatingMargin: z.number().describe('The operating margin of the property.'),
  cashRunway: z.number().describe('The cash runway in months for the property.'),
  interestCoverageRatio: z.number().describe('The interest coverage ratio of the property.'),
});
export type AutomatedRiskAssessmentInput = z.infer<typeof AutomatedRiskAssessmentInputSchema>;

const AutomatedRiskAssessmentOutputSchema = z.object({
  riskFactors: z
    .array(z.string())
    .describe(
      'A list of potential risk factors identified for the property, such as rent escalation needs, property management issues, refinance candidates, and exit/sell opportunities.'
    ),
});
export type AutomatedRiskAssessmentOutput = z.infer<typeof AutomatedRiskAssessmentOutputSchema>;

export async function automatedRiskAssessment(
  input: AutomatedRiskAssessmentInput
): Promise<AutomatedRiskAssessmentOutput> {
  return automatedRiskAssessmentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'automatedRiskAssessmentPrompt',
  input: {schema: AutomatedRiskAssessmentInputSchema},
  output: {schema: AutomatedRiskAssessmentOutputSchema},
  prompt: `You are a real estate investment analyst tasked with identifying potential risks and opportunities for a given property.

  Analyze the following property data and identify any risk factors or opportunities, such as:
  - Rent escalation needed
  - Property management issues
  - Refinance candidate
  - Exit/sell candidate

  Property Name: {{{propertyName}}}
  Company: {{{company}}}
  City: {{{city}}}
  Market Value: {{{marketValue}}}
  Outstanding Loan: {{{outstandingLoan}}}
  Rental Yield: {{{rentalYield}}}
  DSCR: {{{dscr}}}
  Collection Percentage: {{{collectionPercentage}}}
  Rental Overdue Days: {{{rentalOverdueDays}}}
  Operating Margin: {{{operatingMargin}}}
  Cash Runway: {{{cashRunway}}} months
  Interest Coverage Ratio: {{{interestCoverageRatio}}}

  Provide a list of risk factors or opportunities identified.  If no risks are identified, return an empty array.
  Do not describe the logic used to determine the risk factors. Just list them.
  `,
});

const automatedRiskAssessmentFlow = ai.defineFlow(
  {
    name: 'automatedRiskAssessmentFlow',
    inputSchema: AutomatedRiskAssessmentInputSchema,
    outputSchema: AutomatedRiskAssessmentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
