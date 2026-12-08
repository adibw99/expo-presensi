import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';
import { printAsync, printToFileAsync } from 'expo-print';
import { Platform } from 'react-native';

import { kualaNamuLogo } from '@/constants/branding';

import { type Employee, mediaUrl } from './api';
import { initials } from './format';
import { readImageDataUri } from './image-data';

export const cardOffice = 'KPPBC TMP B Kuala Namu';
export const cardEmployeeType = 'Pegawai PPNPN';

const htmlCharacters: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (character) => htmlCharacters[character]);
}

function cardHtml(employee: Employee, logoUri: string, photoUri?: string) {
  const portrait = photoUri
    ? `<img class="portrait" src="${escapeHtml(photoUri)}" alt="Foto profil" />`
    : `<div class="portrait initials">${escapeHtml(initials(employee.name))}</div>`;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Kartu Pegawai PPNPN</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Arial, sans-serif; color: #0C2541; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    .card { width: 54mm; height: 85.6mm; border: 1px solid #B6C5D2; border-radius: 3mm; overflow: hidden; text-align: center; break-inside: avoid; }
    header { height: 25mm; padding: 3mm 3mm 16mm; display: flex; align-items: center; gap: 1.5mm; text-align: left; }
    header img { display: block; flex: 0 0 12mm; width: 12mm; height: 6mm; object-fit: contain; }
    header p { margin: 0; font-size: 7pt; line-height: 1.2; font-weight: bold; }
    .portrait { display: block; margin: 0 auto 4mm; width: 25mm; height: 31mm; object-fit: cover; border-radius: 2mm; }
    .initials { display: grid; place-items: center; background: #EAF3FE; color: #135BA9; font-weight: bold; font-size: 21pt; }
    footer { height: 25.6mm; padding: 3mm 3mm 2mm; border-top: 1.2mm solid #F8C94A; color: white; background: #0C2541; }
    footer strong { display: block; font-size: 11pt; line-height: 1.12; overflow-wrap: anywhere; }
    footer p { margin: 1.5mm 0 0; font-size: 8pt; color: #D9E4F0; }
  </style>
</head>
<body>
  <article class="card">
    <header><img src="${escapeHtml(logoUri)}" alt="Logo Bea Cukai Kuala Namu" /><p>${cardOffice}</p></header>
    ${portrait}
    <footer><strong>${escapeHtml(employee.name)}</strong><p>${cardEmployeeType}</p></footer>
  </article>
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

export async function printEmployeeCard(employee: Employee) {
  const asset = Asset.fromModule(kualaNamuLogo);
  const photoUrl = mediaUrl(employee.avatar_url);
  if (Platform.OS === 'web') {
    await printInBrowser(cardHtml(employee, new URL(asset.uri, window.location.href).href, photoUrl));
    return;
  }

  const { localUri } = await asset.downloadAsync();
  if (!localUri) throw new Error('Logo belum dapat dimuat untuk dicetak.');
  // Expo can return a drawable resource name for a bundled Android image.
  const logoBase64 = Platform.OS === 'android' && !localUri.includes(':')
    ? await readAsStringAsync(localUri, { encoding: EncodingType.Base64 })
    : await new File(localUri).base64();
  const logoUri = `data:image/png;base64,${logoBase64}`;
  let photoUri: string | undefined;
  if (photoUrl) {
    const response = await fetch(photoUrl);
    if (!response.ok) throw new Error('Foto profil belum dapat dimuat untuk dicetak.');
    photoUri = await readImageDataUri(response);
  }
  const html = cardHtml(employee, logoUri, photoUri);
  if (Platform.OS === 'android') {
    const { uri } = await printToFileAsync({ html, width: 595, height: 842 });
    await printAsync({ uri });
    return;
  }
  await printAsync({ html });
}
