export const FREE_PHOTO_LIMIT = 3;
export const MAX_STORED_BYTES = 1500 * 1024;

export function imageTypeFromBytes(bytes) {
  if (!bytes || bytes.length < 12) return '';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff === 'RIFF' && webp === 'WEBP') return 'image/webp';
  return '';
}

export function extensionForType(type) {
  if (type === 'image/png') return 'png';
  if (type === 'image/webp') return 'webp';
  if (type === 'image/jpeg') return 'jpg';
  return '';
}

export function canAddPhoto({ count, limit, isAdmin }) {
  if (isAdmin) return true;
  const cap = Number.isInteger(limit) ? limit : FREE_PHOTO_LIMIT;
  return count < cap;
}

// Each logo gets its own object name so a replacement is a new public URL.
// Older rows that still point at "<listing id>/logo.<ext>" keep working.
export function listingImageStoragePath(listingId, kind, ext, objectId) {
  if (kind === 'logo') return listingId + '/logo-' + objectId + '.' + ext;
  return listingId + '/' + objectId + '.' + ext;
}
