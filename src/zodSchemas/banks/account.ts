import { z } from 'zod';

export const AccountSchema = z.object({
  id: z
    .string({
      error: (issue) => (issue.input === undefined ? 'AccountId is required' : undefined),
    })
    .trim()
    .min(1, 'AccountId cannot be empty'),
  openedDate: z.string().trim().min(1, 'OpenedDate cannot be empty').optional(),
  closedDate: z.string().trim().min(1, 'ClosedDate cannot be empty').optional(),
  name: z.string().trim().min(1, 'Name cannot be empty').optional(),
});
