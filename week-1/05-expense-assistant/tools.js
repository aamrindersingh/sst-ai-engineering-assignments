import { tool } from '@langchain/core/tools';
import { z } from 'zod';

import { budgetStatus, categoryExpenses, expenseBreakdown, totalExpenses } from './data.js';

const log = (name, input) => console.log(`[tool] ${name} ${JSON.stringify(input)}`);

export const getTotalExpenses = tool(
  async (input) => {
    log('get_total_expenses', input);
    return JSON.stringify({ total: totalExpenses(), currency: 'INR' });
  },
  {
    name: 'get_total_expenses',
    description: 'Total amount spent this month in INR.',
    schema: z.object({}),
  },
);

export const getCategoryExpenses = tool(
  async (input) => {
    log('get_category_expenses', input);
    return JSON.stringify(categoryExpenses(input.category));
  },
  {
    name: 'get_category_expenses',
    description: 'Amount spent in one category such as food, travel, shopping, entertainment or utilities.',
    schema: z.object({ category: z.string().describe('the spending category name') }),
  },
);

export const getExpenseBreakdown = tool(
  async (input) => {
    log('get_expense_breakdown', input);
    return JSON.stringify(expenseBreakdown());
  },
  {
    name: 'get_expense_breakdown',
    description: 'Spending grouped by category, highest first, with the top category named.',
    schema: z.object({}),
  },
);

export const getBudgetStatus = tool(
  async (input) => {
    log('get_budget_status', input);
    return JSON.stringify(budgetStatus(input.plannedExtraSpend ?? 0));
  },
  {
    name: 'get_budget_status',
    description:
      'Monthly budget, total spent and remaining balance in INR. Pass plannedExtraSpend when the user asks whether they can spend more, and the tool does the arithmetic.',
    schema: z.object({
      plannedExtraSpend: z.number().positive().optional().describe('an extra amount the user wants to spend'),
    }),
  },
);

export const expenseTools = [getTotalExpenses, getCategoryExpenses, getExpenseBreakdown, getBudgetStatus];
