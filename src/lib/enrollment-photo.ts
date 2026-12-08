export function enrollmentPhotoPath(url: string | null) {
  const id = url?.match(/(?:^|\/)face-enrollment\/([\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})\/photo$/i)?.[1];
  return id ? `/face-enrollment/${id}/photo` : undefined;
}
