const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_SOURCE_BYTES = 12 * 1024 * 1024;
const MAX_STORED_BYTES = 1500 * 1024;

function canvasBlob(canvas, type, quality) {
  return new Promise(resolve => canvas.toBlob(resolve, type, quality));
}

function hasTransparency(context, width, height) {
  const sampleW = Math.min(width, 80);
  const sampleH = Math.min(height, 80);
  const data = context.getImageData(0, 0, sampleW, sampleH).data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) return true;
  }
  return false;
}

export async function prepareListingImage(file, kind) {
  if (!file) throw new Error('Choose an image first.');
  const type = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
  if (!ACCEPTED.includes(type)) {
    throw new Error('Use a JPG, PNG, or WebP image. SVG files are not accepted.');
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error('That file is larger than 12 MB. Export a smaller JPG, PNG, or WebP and try again.');
  }
  const bitmap = await createImageBitmap(file);
  const maxW = kind === 'logo' ? 512 : 1600;
  const maxH = kind === 'logo' ? 512 : 1200;
  const scale = Math.min(1, maxW / bitmap.width, maxH / bitmap.height);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0, width, height);
  if (bitmap.close) bitmap.close();
  const keepPng = kind === 'logo' && type === 'image/png' && hasTransparency(context, width, height);
  let mime = keepPng ? 'image/png' : 'image/webp';
  let blob = await canvasBlob(canvas, mime, 0.82);
  if (!blob) {
    mime = 'image/jpeg';
    blob = await canvasBlob(canvas, mime, 0.82);
  }
  if (!blob) throw new Error('This browser could not prepare that image. Try a JPG.');
  if (blob.size > MAX_STORED_BYTES) {
    throw new Error('That image is still too large after resizing. Try a simpler photo.');
  }
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('Could not read the prepared image.'));
    reader.readAsDataURL(blob);
  });
  return { base64, mime, width, height };
}
