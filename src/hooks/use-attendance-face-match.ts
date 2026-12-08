import { requireOptionalNativeModule } from 'expo';
import { File } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import type { Envelope, FaceEnrollment } from '@/lib/api';
import { enrollmentPhotoPath } from '@/lib/enrollment-photo';
import { useSession } from '@/lib/session';

type Result = 'match' | 'mismatch' | 'invalid_photo' | 'invalid_reference';
type FaceMatchModule = { compare(reference: Uint8Array, selfie: Uint8Array): Promise<Result> };
const matcher = Platform.OS === 'android' ? requireOptionalNativeModule<FaceMatchModule>('PresensiFaceMatch') : null;

export function useAttendanceFaceMatch(required: boolean, photoUri: string | undefined, employeeId: string | undefined) {
  const { api, authorized } = useSession();
  const uri = required && matcher && employeeId ? photoUri : undefined;
  const [check, setCheck] = useState<{ uri: string; employeeId: string; result: Result | 'unavailable' }>();

  useEffect(() => {
    if (!uri || !employeeId || !matcher) return;
    const controller = new AbortController();
    const { signal } = controller;
    function finish(result: Result | 'unavailable') {
      if (!signal.aborted && uri && employeeId) setCheck({ uri, employeeId, result });
    }

    void (async () => {
      const { data } = await api<Envelope<FaceEnrollment>>('/face-enrollment', { signal });
      const path = data.status === 'approved' ? enrollmentPhotoPath(data.photo_url) : undefined;
      if (!path) return finish('invalid_reference');

      const response = await authorized(path, { signal });
      const reference = new Uint8Array(await response.arrayBuffer());
      const selfie = await new File(uri).bytes();
      if (!signal.aborted) finish(await matcher.compare(reference, selfie));
    })().catch(() => finish('unavailable'));

    return () => controller.abort();
  }, [api, authorized, employeeId, uri]);

  if (!uri) return undefined;
  return check?.uri === uri && check.employeeId === employeeId ? check.result : 'checking';
}
