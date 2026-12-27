import type { StoredFileRef } from '@shop/contracts/adapters';
import { canReadAttachment, type AttachmentRead } from '../domain/attachment.js';

export interface ReadAttachmentsInput {
  workspaceId: string;
  orderId: string;
  files: StoredFileRef[];
}

/** Reads the content of one stored file, or returns null when it no longer exists. */
export interface AttachmentStore {
  read(workspaceId: string, file: StoredFileRef): Promise<string | null>;
}

export async function readAttachments(
  input: ReadAttachmentsInput,
  store: AttachmentStore,
): Promise<AttachmentRead[]> {
  return Promise.all(
    input.files.map(async (file): Promise<AttachmentRead> => {
      if (!canReadAttachment(file.sizeBytes)) return { path: file.path, status: 'too-large' };
      const content = await store.read(input.workspaceId, file);
      return content === null ? { path: file.path, status: 'missing' } : { path: file.path, status: 'read', content };
    }),
  );
}
