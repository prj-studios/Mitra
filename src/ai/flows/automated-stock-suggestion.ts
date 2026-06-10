'use server';
/**
 * @fileOverview An AI agent that analyzes historical consumption data
 * and suggests optimal stock quantities for dairy products for the upcoming week.
 *
 * - automatedStockSuggestion - A function that handles the stock suggestion process.
 * - AutomatedStockSuggestionInput - The input type for the automatedStockSuggestion function.
 * - AutomatedStockSuggestionOutput - The return type for the automatedStockSuggestion function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AutomatedStockSuggestionInputSchema = z.object({
  historicalConsumption: z.array(
    z.object({
      productName: z.string().describe('The name of the dairy product (e.g., "Dudh", "Paneer").'),
      consumption: z.array(z.number()).describe('An array of daily consumption quantities for the product over a historical period.'),
      unit: z.string().describe('The unit of measurement for the consumption (e.g., "Liters", "Kilograms").'),
    })
  ).describe('Historical daily consumption data for various dairy products.'),
});
export type AutomatedStockSuggestionInput = z.infer<typeof AutomatedStockSuggestionInputSchema>;

const AutomatedStockSuggestionOutputSchema = z.object({
  suggestedStock: z.array(
    z.object({
      productName: z.string().describe('The name of the dairy product.'),
      suggestedQuantity: z.number().describe('The optimal total stock quantity suggested for the upcoming week (7 days).'),
      unit: z.string().describe('The unit of measurement for the suggested quantity.'),
      reasoning: z.string().optional().describe('A brief explanation for the stock suggestion.'),
    })
  ).describe('An array of suggested stock quantities for each product for the upcoming week.'),
});
export type AutomatedStockSuggestionOutput = z.infer<typeof AutomatedStockSuggestionOutputSchema>;

export async function automatedStockSuggestion(input: AutomatedStockSuggestionInput): Promise<AutomatedStockSuggestionOutput> {
  return automatedStockSuggestionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'automatedStockSuggestionPrompt',
  input: { schema: AutomatedStockSuggestionInputSchema },
  output: { schema: AutomatedStockSuggestionOutputSchema },
  prompt: `You are an expert inventory manager for a dairy business. Your task is to analyze the provided historical daily consumption data for various dairy products and recommend an optimal total stock quantity for each product for the upcoming week (7 days). Consider the trends and variations in the consumption data.
For each product, provide the recommended total quantity for the entire week and a concise explanation for your suggestion.

Historical Consumption Data:
{{#each historicalConsumption}}
Product: {{{productName}}} (Unit: {{{unit}}})
Daily Consumption over the last {{consumption.length}} days: {{#each consumption}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}
{{/each}}

Please provide your recommendations in the following JSON format:`,
});

const automatedStockSuggestionFlow = ai.defineFlow(
  {
    name: 'automatedStockSuggestionFlow',
    inputSchema: AutomatedStockSuggestionInputSchema,
    outputSchema: AutomatedStockSuggestionOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
