import { manualPhotoCredit, type ManualPhotoExport, manualPhotoHeight, manualPhotoScale, manualPhotoStampStyle, manualPhotoWidth } from './manual-photo';

function wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function saveManualPhoto({ uri, name, stamp }: ManualPhotoExport) {
  const photo = new Image();
  photo.src = uri;
  await photo.decode();
  const canvas = document.createElement('canvas');
  canvas.width = manualPhotoWidth * manualPhotoScale;
  canvas.height = manualPhotoHeight * manualPhotoScale;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Foto belum dapat disimpan dari browser ini.');

  context.scale(manualPhotoScale, manualPhotoScale);
  const fit = Math.max(manualPhotoWidth / photo.naturalWidth, manualPhotoHeight / photo.naturalHeight);
  const photoWidth = photo.naturalWidth * fit;
  const photoHeight = photo.naturalHeight * fit;
  context.drawImage(photo, (manualPhotoWidth - photoWidth) / 2, (manualPhotoHeight - photoHeight) / 2, photoWidth, photoHeight);

  const { panel, address, metadata, credit } = manualPhotoStampStyle;
  const maxWidth = manualPhotoWidth - panel.borderLeftWidth - panel.paddingHorizontal * 2;
  const fields = [
    { text: stamp.address, style: address },
    { text: stamp.coordinates, style: metadata },
    { text: stamp.dateTime, style: metadata },
    { text: manualPhotoCredit, style: credit },
  ].flatMap(({ text, style }) => {
    if (!text) return [];
    const font = `${style.fontWeight} ${style.fontSize}px system-ui, sans-serif`;
    context.font = font;
    return [{ font, style, lines: wrapText(context, text, maxWidth) }];
  });
  const stampHeight = panel.paddingVertical * 2 + fields.reduce((height, field) => height + field.lines.length * field.style.lineHeight, 0)
    + (fields.length - 1) * panel.gap;
  const stampTop = manualPhotoHeight - stampHeight;
  context.fillStyle = panel.backgroundColor;
  context.fillRect(0, stampTop, manualPhotoWidth, stampHeight);
  context.fillStyle = panel.borderLeftColor;
  context.fillRect(0, stampTop, panel.borderLeftWidth, stampHeight);

  context.textBaseline = 'middle';
  let y = stampTop + panel.paddingVertical;
  for (const { font, style, lines } of fields) {
    context.font = font;
    context.fillStyle = style.color;
    for (const line of lines) {
      context.fillText(line, panel.paddingHorizontal + panel.borderLeftWidth, y + style.lineHeight / 2, maxWidth);
      y += style.lineHeight;
    }
    y += panel.gap;
  }

  const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.94));
  if (!jpeg) throw new Error('Browser gagal membuat file JPEG.');
  const url = URL.createObjectURL(jpeg);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}.jpg`;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return 'Unduhan foto dimulai.';
}
