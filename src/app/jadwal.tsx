import { QueryStatus, Screen } from '@/components/ppnpn-ui';
import { ScheduleCard } from '@/components/schedule-card';
import { useApiQuery } from '@/hooks/use-api-query';
import type { Envelope, Schedule } from '@/lib/api';

export default function ScheduleScreen() {
  const query = useApiQuery<Envelope<Schedule | null>>('/schedule');
  return <Screen title="Jadwal kerja" refresh={query.refresh} refreshing={query.pending && Boolean(query.data)}>
    <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(query.data)} retry={query.refresh} />
    {query.data && <ScheduleCard schedule={query.data.data} showAll />}
  </Screen>;
}
