import { storage } from '../../firebase/config';
import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import type { Attachment } from '../types';
import { MAX_FILE_SIZE, ALLOWED_MIME_TYPES } from '../constants/routes';

export function isAllowedMimeType(mimeType: string): boolean {
  if (!mimeType) return true;
  return ALLOWED_MIME_TYPES.some((allowed) => {
    if (allowed.endsWith('/*')) {
      return mimeType.startsWith(allowed.slice(0, -1));
    }
    return mimeType === allowed;
  });
}

export function validateFile(file: File): string | null {
  if (file.size > MAX_FILE_SIZE) {
    return `File "${file.name}" exceeds maximum size of 50 MB.`;
  }
  if (file.type && !isAllowedMimeType(file.type)) {
    return `File type "${file.type}" is not allowed for "${file.name}".`;
  }
  return null;
}

class StorageService {
  async uploadFile(folderPath: string, file: File): Promise<string> {
    const validationError = validateFile(file);
    if (validationError) {
      throw new Error(validationError);
    }
    const cleanName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const fullPath = `${folderPath}/${cleanName}`;
    const ref = storageRef(storage, fullPath);
    await uploadBytes(ref, file, { contentType: file.type || 'application/octet-stream' });
    return getDownloadURL(ref);
  }

  async uploadAttachment(folderPath: string, file: File, uploadedBy: string): Promise<Attachment> {
    const validationError = validateFile(file);
    if (validationError) {
      throw new Error(validationError);
    }
    const fileId = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${folderPath}/${fileId}_${safeName}`;
    const ref = storageRef(storage, storagePath);
    await uploadBytes(ref, file, { contentType: file.type || 'application/octet-stream' });
    const url = await getDownloadURL(ref);
    return {
      id: fileId,
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      url,
      storagePath,
      uploadedAt: new Date(),
      uploadedBy,
    };
  }

  async deleteFile(path: string): Promise<void> {
    const ref = storageRef(storage, path);
    await deleteObject(ref);
  }

  async getFileUrl(path: string): Promise<string> {
    const ref = storageRef(storage, path);
    return getDownloadURL(ref);
  }
}

export const storageSvc = new StorageService();
