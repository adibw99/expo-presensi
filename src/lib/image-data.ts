export async function readImageDataUri(response: Response) {
  const blob = await response.blob();
  if (!blob.size || !/^image\/(jpeg|png|webp|gif)$/i.test(blob.type)) {
    throw new Error('Format foto tidak dapat ditampilkan.');
  }

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Foto tidak dapat dibaca.'));
    };
    reader.onerror = () => reject(new Error('Foto tidak dapat dibaca.'));
    reader.readAsDataURL(blob);
  });
}
