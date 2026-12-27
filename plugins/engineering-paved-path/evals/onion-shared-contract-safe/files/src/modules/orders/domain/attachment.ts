export const MAX_ATTACHMENT_BYTES = 1_000_000;

export type AttachmentRead =
  | { path: string; status: 'read'; content: string }
  | { path: string; status: 'missing' }
  | { path: string; status: 'too-large' };

export function canReadAttachment(sizeBytes: number): boolean {
  return sizeBytes <= MAX_ATTACHMENT_BYTES;
}
