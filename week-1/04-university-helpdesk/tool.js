import { tool } from '@langchain/core/tools';
import { z } from 'zod';

import { lookupTopic } from './data.js';

export const getUniversityInformation = tool(
  async ({ topic }) => {
    console.log(`[tool] get_university_information topic="${topic}"`);
    return JSON.stringify(lookupTopic(topic));
  },
  {
    name: 'get_university_information',
    description:
      'Look up an official university policy by topic. Topics: attendance, examination, fees, library, assignments, scholarship. Call it once per topic.',
    schema: z.object({
      topic: z.string().describe('one topic keyword such as attendance, fees or library'),
    }),
  },
);
