import { APP_CONFIG } from '../config/app.config.js';
import { validateFile } from '../utils/validators.js';
import { uid } from '../utils/id.js';
import { DataService, getLiveFirebase, isDemoMode } from './db-service.js';
import { currentActorId } from './demo-data-service.js';

/** StorageService contract implementation. */
export const StorageService = {
  async uploadDocument(file, { organizationId, linkedType, linkedId, documentType }) {
    const error = validateFile(file);
    if (error) { const err = new Error(error); err.code = 'FILE_VALIDATION_FAILED'; throw err; }
    const docId = uid('doc');
    let storagePath = '';
    if (isDemoMode()) {
      storagePath = ''; // demo mode stores metadata with a sample reference only
    } else {
      const { storage, storageSdk } = await getLiveFirebase();
      storagePath = `organizations/${organizationId}/${linkedType}/${linkedId}/${docId}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const ref = storageSdk.ref(storage, storagePath);
      await storageSdk.uploadBytes(ref, file, { contentType: file.type });
    }
    const record = await DataService.create('documents', {
      id: docId, organizationId,
      ownerUserId: currentActorId(),
      linkedType, linkedId, documentType,
      fileName: file.name, fileType: file.type, fileSize: file.size,
      storagePath, demoDataRef: isDemoMode() ? 'local-demo-upload' : '',
      status: 'uploaded', reviewNote: ''
    });
    return record;
  },
  async getDownloadUrl(doc) {
    if (!doc) return '';
    if (isDemoMode() || !doc.storagePath) return '';
    const { storage, storageSdk } = await getLiveFirebase();
    return storageSdk.getDownloadURL(storageSdk.ref(storage, doc.storagePath));
  },
  async deleteDocument(doc) {
    if (!isDemoMode() && doc.storagePath) {
      const { storage, storageSdk } = await getLiveFirebase();
      await storageSdk.deleteObject(storageSdk.ref(storage, doc.storagePath));
    }
    await DataService.delete('documents', doc.id);
  },
  allowedTypes() { return APP_CONFIG.allowedFileTypes; },
  maxBytes() { return APP_CONFIG.maxUploadBytes; }
};
