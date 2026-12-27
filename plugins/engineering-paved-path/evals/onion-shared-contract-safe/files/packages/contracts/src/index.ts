import { z } from 'zod';

/** Wire contracts shared by the API and the web client. */
export const OrderAttachmentDto = z.object({
  path: z.string(),
  status: z.enum(['read', 'missing', 'too-large']),
});
export type OrderAttachmentDto = z.infer<typeof OrderAttachmentDto>;
