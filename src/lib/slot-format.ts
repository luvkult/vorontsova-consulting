// Slot date/time formatting helpers — Russian locale, default Vladivostok TZ
// (host of school is in Vladivostok). Browser-side renders use the user's own
// timezone via Intl when available; server pre-renders use VLAD as a stable default.

const RU_TZ = "Asia/Vladivostok";
const RU_OPTS_FULL: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: RU_TZ,
};
const RU_OPTS_DATE: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "long",
  timeZone: RU_TZ,
};
const RU_OPTS_TIME: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: RU_TZ,
};

export function formatSlotDateTime(d: Date): string {
  return new Intl.DateTimeFormat("ru-RU", RU_OPTS_FULL).format(d) + " (Влад.)";
}

export function formatSlotDate(d: Date): string {
  return new Intl.DateTimeFormat("ru-RU", RU_OPTS_DATE).format(d);
}

export function formatSlotTime(d: Date): string {
  return new Intl.DateTimeFormat("ru-RU", RU_OPTS_TIME).format(d);
}

export function formatSlotRange(start: Date, durationMin: number): string {
  const end = new Date(start.getTime() + durationMin * 60_000);
  return `${formatSlotDate(start)} · ${formatSlotTime(start)}–${formatSlotTime(end)} (Влад.)`;
}

export function isSlotInPast(start: Date, durationMin: number): boolean {
  return start.getTime() + durationMin * 60_000 < Date.now();
}

// Time window during which the meeting is "live" (15 min before → end).
export function isSlotLive(start: Date, durationMin: number): boolean {
  const now = Date.now();
  const liveFrom = start.getTime() - 15 * 60_000;
  const liveTo = start.getTime() + durationMin * 60_000;
  return now >= liveFrom && now <= liveTo;
}
