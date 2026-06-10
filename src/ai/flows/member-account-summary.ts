'use server';
/**
 * @fileOverview This file implements a Genkit flow for summarizing a member's financial account.
 *
 * - memberAccountSummary - A function that generates a concise financial summary for a given member.
 * - MemberAccountSummaryInput - The input type for the memberAccountSummary function.
 * - MemberAccountSummaryOutput - The return type for the memberAccountSummary function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const MemberAccountSummaryInputSchema = z.object({
  memberId: z.string().describe('The unique identifier for the member.'),
  transactions: z.array(
    z.object({
      type: z.enum(['consumption', 'payment']).describe('Type of transaction: consumption or payment.'),
      date: z.string().describe('Date of the transaction (e.g., "YYYY-MM-DD").'),
      description: z.string().optional().describe('Optional description of the transaction.'),
      amount: z.number().describe('Monetary value of the transaction.'),
      milkQuantityLiters: z.number().optional().describe('Quantity of milk in liters (for consumption transactions).'),
      ratePerLiter: z.number().optional().describe('Rate per liter of milk (for consumption transactions).'),
    })
  ).describe("An array of the member's financial transactions."),
});
export type MemberAccountSummaryInput = z.infer<typeof MemberAccountSummaryInputSchema>;

const MemberAccountSummaryOutputSchema = z.object({
  memberId: z.string().describe('The unique identifier for the member.'),
  totalConsumptionAmount: z.number().describe('The total monetary value of all consumption transactions.'),
  totalPaymentsMade: z.number().describe('The total monetary value of all payment transactions.'),
  outstandingBalance: z.number().describe('The outstanding balance (positive for amount due, negative for credit).'),
  summaryText: z.string().describe('A concise AI-generated summary of the member\'s financial status.'),
});
export type MemberAccountSummaryOutput = z.infer<typeof MemberAccountSummaryOutputSchema>;

const PromptInputSchema = z.object({
  memberId: z.string().describe('The unique identifier for the member.'),
  totalConsumptionAmount: z.number().describe('The total monetary value of all consumption transactions.'),
  totalPaymentsMade: z.number().describe('The total monetary value of all payment transactions.'),
  outstandingBalance: z.number().describe('The outstanding balance (positive for amount due, negative for credit).'),
});

const memberAccountSummaryPrompt = ai.definePrompt({
  name: 'memberAccountSummaryPrompt',
  input: { schema: PromptInputSchema },
  output: { schema: z.object({ summaryText: z.string() }) },
  prompt: `You are an AI assistant that summarizes a dairy member's financial account.
Given the following financial details for member '{{{memberId}}}':
- Total Consumption Amount: {{{totalConsumptionAmount}}}
- Total Payments Made: {{{totalPaymentsMade}}}
- Outstanding Balance/Credit: {{{outstandingBalance}}}

Please provide a concise summary of this member's financial status.
If the outstanding balance is positive, state that the member owes money.
If the outstanding balance is negative, state that the member has a credit.
Focus on clarity and conciseness.
`,
});

const memberAccountSummaryFlow = ai.defineFlow(
  {
    name: 'memberAccountSummaryFlow',
    inputSchema: MemberAccountSummaryInputSchema,
    outputSchema: MemberAccountSummaryOutputSchema,
  },
  async (input) => {
    let totalConsumptionAmount = 0;
    let totalPaymentsMade = 0;

    for (const transaction of input.transactions) {
      if (transaction.type === 'consumption') {
        totalConsumptionAmount += transaction.amount;
      } else if (transaction.type === 'payment') {
        totalPaymentsMade += transaction.amount;
      }
    }

    const outstandingBalance = totalConsumptionAmount - totalPaymentsMade;

    const { output } = await memberAccountSummaryPrompt({
      memberId: input.memberId,
      totalConsumptionAmount,
      totalPaymentsMade,
      outstandingBalance,
    });

    return {
      memberId: input.memberId,
      totalConsumptionAmount,
      totalPaymentsMade,
      outstandingBalance,
      summaryText: output?.summaryText || 'Could not generate summary.',
    };
  }
);

export async function memberAccountSummary(input: MemberAccountSummaryInput): Promise<MemberAccountSummaryOutput> {
  return memberAccountSummaryFlow(input);
}
