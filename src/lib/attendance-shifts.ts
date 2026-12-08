import type { Attendance, Schedule, ScheduleShift, ShiftSnapshot } from './api';

export function assignedShifts(schedule: Schedule) {
  return schedule.shifts ?? (schedule.shift ? [schedule.shift] : []);
}

export function workingShifts(schedule: Schedule): ScheduleShift[] {
  const assigned = assignedShifts(schedule);
  const ids = schedule.working_shift_ids;
  if (ids) return assigned.filter((shift) => ids.includes(shift.id));
  return assigned.filter((shift) => shift.is_working_today ?? shift.id === schedule.shift?.id);
}

export function recordedShift(attendance: Attendance): ShiftSnapshot | undefined {
  if (attendance.shift) return attendance.shift;
  if (attendance.shift === null || attendance.is_overtime || attendance.status.check_in === 'not_present') return undefined;
  const { start_time, end_time } = attendance.schedule;
  if (!start_time && !end_time) return undefined;
  return { id: null, name: null, start_time, end_time, crosses_midnight: Boolean(start_time && end_time && end_time < start_time) };
}
