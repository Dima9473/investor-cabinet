import { z } from 'zod';

import { OperationSchema } from './operation';

export const OperationsSchema = z.object({
  accountId: z
    .string({
      error: (issue) => (issue.input === undefined ? 'AccountId is required' : undefined),
    })
    .trim()
    .min(1, 'AccountId cannot be empty'),
  operations: z.array(OperationSchema),
});
