import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';
import { printAsync, printToFileAsync } from 'expo-print';
import { Platform } from 'react-native';

import { djbcEmblem, kualaNamuLogo, kualaNamuOfficeQr } from '@/constants/branding';

import { type Employee, mediaUrl } from './api';
import { cardPhotoPlacement, type CardPhotoCrop, defaultCardPhotoCrop } from './card-photo';
import { initials } from './format';
import { readImageDataUri } from './image-data';

export const cardOffice = 'KPPBC TMP B Kuala Namu';
export const cardEmployeeType = 'Pegawai PPNPN';
export const cardDirectorate = 'Direktorat Jenderal Bea dan Cukai';
export const cardMinistry = 'Kementerian Keuangan RI';
export const cardReturnMessage = 'Jika ditemukan, mohon kembalikan kartu ini ke KPPBC TMP B Kuala Namu.';
export const cardOfficeSite = 'kualanamu.beacukai.go.id';
export const cardWidth = 54;
export const cardHeight = 85.6;
export const cardColors = {
  paper: '#FFFFFF',
  ink: '#0C2541',
  muted: '#46617C',
  line: '#CEDDEA',
  portrait: '#E7F1FB',
  blue: '#07568E',
  blueText: '#E2F3FF',
  blueLine: '#65AADD',
  gold: '#F8C94A',
};

const htmlCharacters: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (character) => htmlCharacters[character]);
}

function cardHtml(employee: Employee, emblemUri: string, officeLogoUri: string, qrUri: string, photoUri: string | undefined, crop: CardPhotoCrop) {
  const { size, left, top, positionX, positionY } = cardPhotoPlacement(crop);
  const portrait = photoUri
    ? `<img src="${escapeHtml(photoUri)}" alt="Foto profil" style="width:${size};height:${size};left:${left};top:${top};object-position:${positionX} ${positionY}" />`
    : `<span>${escapeHtml(initials(employee.name))}</span>`;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Kartu Pegawai PPNPN</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Arial, sans-serif; color: ${cardColors.ink}; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    main { display: flex; flex-wrap: wrap; gap: 6mm; }
    .card { position: relative; flex: 0 0 ${cardWidth}mm; width: ${cardWidth}mm; height: ${cardHeight}mm; display: flex; flex-direction: column; gap: 2.5mm; padding: 3mm; border: 1px solid ${cardColors.line}; border-radius: 3mm; overflow: hidden; break-inside: avoid; background: ${cardColors.paper}; }
    header { display: flex; align-items: center; gap: 2mm; }
    header img { flex: 0 0 10mm; width: 10mm; height: 5.5mm; object-fit: contain; }
    .emblem { height: 9mm; }
    header strong { display: block; font-size: 6.3pt; line-height: 1.12; text-transform: uppercase; }
    header p { margin: 0.8mm 0 0; font-size: 5.1pt; line-height: 1.15; text-transform: uppercase; color: ${cardColors.muted}; }
    .portrait { position: relative; display: grid; place-items: center; flex: 1; min-height: 0; overflow: hidden; border-radius: 1.8mm; background: ${cardColors.portrait}; color: ${cardColors.blue}; font-size: 25pt; font-weight: bold; }
    .portrait img { position: absolute; object-fit: cover; }
    .identity { border-top: 0.65mm solid ${cardColors.gold}; padding-top: 1.5mm; }
    .identity strong { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 12pt; line-height: 1.12; overflow-wrap: anywhere; }
    .identity p, .identity small { display: block; margin: 0.8mm 0 0; color: ${cardColors.muted}; font-size: 6.5pt; }
    .back { color: white; background: ${cardColors.blue}; border-color: ${cardColors.blue}; justify-content: space-between; }
    .back::before, .back::after { content: ''; position: absolute; top: 14mm; right: -24mm; width: 64mm; height: 64mm; border: 0.25mm solid ${cardColors.blueLine}; opacity: 0.45; border-radius: 50%; }
    .back::after { top: 19mm; right: -19mm; width: 54mm; height: 54mm; }
    .back header, .back footer { position: relative; z-index: 1; }
    .back header img { height: 7.5mm; background: white; padding: 0.8mm; border-radius: 1mm; }
    .back header strong { font-size: 8pt; text-transform: none; }
    .back footer { display: flex; align-items: center; gap: 2mm; padding-top: 2mm; border-top: 0.25mm solid ${cardColors.blueLine}; }
    .back footer img { flex: 0 0 13mm; width: 13mm; height: 13mm; border-radius: 0.8mm; }
    .back footer p { margin: 0; font-size: 6.5pt; line-height: 1.2; }
    .back footer small { display: block; margin-top: 1mm; color: ${cardColors.blueText}; font-size: 5.5pt; }
  </style>
</head>
<body>
  <main>
    <article class="card" aria-label="Sisi depan">
      <header><img class="emblem" src="${escapeHtml(emblemUri)}" alt="Lambang Direktorat Jenderal Bea dan Cukai" /><div><strong>${cardDirectorate}</strong><p>${cardMinistry}</p></div></header>
      <div class="portrait">${portrait}</div>
      <footer class="identity"><strong>${escapeHtml(employee.name)}</strong><p>${cardEmployeeType}</p><small>${cardOffice}</small></footer>
    </article>
    <article class="card back" aria-label="Sisi belakang">
      <header><img src="${escapeHtml(officeLogoUri)}" alt="Logo Bea Cukai Kuala Namu" /><strong>${cardOffice}</strong></header>
      <footer><img src="${escapeHtml(qrUri)}" alt="Kode QR situs resmi kantor" /><div><p>${cardReturnMessage}</p><small>${cardOfficeSite}</small></div></footer>
    </article>
  </main>
</body>
</html>`;
}

function printInBrowser(html: string) {
  const frameId = 'ppnpn-print-frame';
  document.getElementById(frameId)?.remove();
  return new Promise<void>((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.id = frameId;
    frame.title = 'Cetak kartu pegawai';
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;left:-10000px;width:1px;height:1px;border:0';
    frame.onload = () => {
      const printWindow = frame.contentWindow;
      try {
        if (!printWindow || !frame.contentDocument) throw new Error('Jendela cetak tidak tersedia.');
        if (Array.from(frame.contentDocument.images).some((image) => !image.naturalWidth)) {
          throw new Error('Logo atau foto profil gagal dimuat. Coba cetak kembali.');
        }
        printWindow.addEventListener('afterprint', () => frame.remove(), { once: true });
        printWindow.print();
        resolve();
      } catch (error) {
        frame.remove();
        reject(error);
      }
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
}

async function printAsset(module: number) {
  const asset = Asset.fromModule(module);
  if (Platform.OS === 'web') {
    return new URL(asset.uri, window.location.href).href;
  }

  const { localUri } = await asset.downloadAsync();
  if (!localUri) throw new Error('Gambar kartu belum dapat dimuat untuk dicetak.');
  // Expo can return a drawable resource name for a bundled Android image.
  const base64 = Platform.OS === 'android' && !localUri.includes(':')
    ? await readAsStringAsync(localUri, { encoding: EncodingType.Base64 })
    : await new File(localUri).base64();
  return `data:image/png;base64,${base64}`;
}

export async function printEmployeeCard(employee: Employee, crop = defaultCardPhotoCrop) {
  const [emblemUri, officeLogoUri, qrUri] = await Promise.all([
    printAsset(djbcEmblem),
    printAsset(kualaNamuLogo),
    printAsset(kualaNamuOfficeQr),
  ]);
  const photoUrl = mediaUrl(employee.avatar_url);
  if (Platform.OS === 'web') {
    await printInBrowser(cardHtml(employee, emblemUri, officeLogoUri, qrUri, photoUrl, crop));
    return;
  }

  let photoUri: string | undefined;
  if (photoUrl) {
    const response = await fetch(photoUrl);
    if (!response.ok) throw new Error('Foto profil belum dapat dimuat untuk dicetak.');
    photoUri = await readImageDataUri(response);
  }
  const html = cardHtml(employee, emblemUri, officeLogoUri, qrUri, photoUri, crop);
  if (Platform.OS === 'android') {
    const { uri } = await printToFileAsync({ html, width: 595, height: 842 });
    await printAsync({ uri });
    return;
  }
  await printAsync({ html });
}
