// JPEG XL (.jxl) support for album covers. The server cannot decode JPEG XL, so the
// browser decodes it and uploads a JPEG. The decoder loads only when a .jxl file is chosen.

export function isJpegXl(file) {
  return /\.jxl$/i.test(file.name) || file.type === 'image/jxl';
}

export async function jxlToJpegFile(file) {
  const { default: decode } = await import('@jsquash/jxl/decode');
  const imageData = await decode(await file.arrayBuffer());
  const bitmap = await createImageBitmap(imageData);

  // Paint on white first so transparent areas do not become black in the JPEG.
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close?.();

  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not convert the JPEG XL image.'))),
      'image/jpeg',
      0.92,
    ),
  );

  return new File([blob], file.name.replace(/\.jxl$/i, '') + '.jpg', { type: 'image/jpeg' });
}
