import { DateTime, IANAZone } from "luxon";

export function isValidIanaTimeZone(
  timeZone: string | null | undefined
): timeZone is string {
  if (!timeZone) {
    return false;
  }

  return IANAZone.isValidZone(timeZone);
}

export function resolveTimeZone(timeZone: string | null | undefined): string {
  if (isValidIanaTimeZone(timeZone)) {
    return timeZone;
  }

  return "UTC";
}

export function getTodayInTimeZone(timeZone: string) {
  return DateTime.now().setZone(resolveTimeZone(timeZone));
}

export function getLocalDateIso(timeZone: string) {
  return getTodayInTimeZone(timeZone).toISODate()!;
}

export function formatTodayDisplay(timeZone: string) {
  return getTodayInTimeZone(timeZone).toLocaleString(DateTime.DATE_HUGE);
}

export function diffLocalDays(
  lastEntryDateIso: string,
  currentDateIso: string,
  timeZone: string
) {
  const zone = resolveTimeZone(timeZone);

  const last = DateTime.fromISO(lastEntryDateIso, { zone }).startOf("day");
  const current = DateTime.fromISO(currentDateIso, { zone }).startOf("day");

  return Math.floor(current.diff(last, "days").days);
}