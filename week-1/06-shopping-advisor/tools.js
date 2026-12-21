import { tool } from '@langchain/core/tools';
import { z } from 'zod';

import { checkStock, filterProducts, searchProduct } from './data.js';

const log = (name, input) => console.log(`[tool] ${name} ${JSON.stringify(input)}`);

export const searchProductTool = tool(
  async (input) => {
    log('search_product', input);
    return JSON.stringify(searchProduct(input.productName));
  },
  {
    name: 'search_product',
    description: 'Find a product in the store catalogue by name and return its price, RAM and stock.',
    schema: z.object({ productName: z.string().describe('full or partial product name') }),
  },
);

export const filterProductsTool = tool(
  async (input) => {
    log('filter_products', input);
    return JSON.stringify(filterProducts(input));
  },
  {
    name: 'filter_products',
    description:
      'List store products in a category, optionally under a maximum price (inclusive) and with a minimum RAM in GB. Results include stock.',
    schema: z.object({
      category: z.string().describe('category such as laptop or accessories'),
      maxPrice: z.number().positive().optional().describe('highest allowed price in INR, inclusive'),
      minRamGB: z.number().positive().optional().describe('smallest allowed RAM in GB'),
    }),
  },
);

export const checkStockTool = tool(
  async (input) => {
    log('check_stock', input);
    return JSON.stringify(checkStock(input.productName));
  },
  {
    name: 'check_stock',
    description: 'Check whether a store product is available and how many units are in stock.',
    schema: z.object({ productName: z.string() }),
  },
);

export const shoppingTools = [searchProductTool, filterProductsTool, checkStockTool];
