export const MESSAGES_PAGE_SIZE = 50;
export const SYNC_MAX_MESSAGES = 200;
export const MAX_GROUP_NAME_LENGTH = 100;
export const MAX_MESSAGE_LENGTH = 5000;
export const MAX_GROUP_MEMBERS = 100;
export const TYPING_TIMEOUT_MS = 3000;
export const ONLINE_CHECK_INTERVAL_MS = 30000;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
export const ALLOWED_FILE_TYPES = [
  ...['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'application/zip',
  'application/x-rar-compressed',
];
