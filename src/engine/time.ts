/**
 * Local wall-clock time in an IANA zone to UTC, using that zone's historical offsets.
 *
 * A time repeated when clocks go back resolves to the first occurrence. A time
 * skipped when clocks go forward resolves to the same time an hour later.
 */
export function toUTC(date: string, time: string, timeZone: string): Date {
  const [year = NaN, month = NaN, day = NaN] = date.split('-').map(Number);
  const [hour = NaN, minute = NaN] = time.split(':').map(Number);
  const wanted = Date.UTC(year, month - 1, day, hour, minute);
  if (Number.isNaN(wanted)) throw new RangeError('Invalid birth date or time');
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  });
  let utc = wanted;
  for (let i = 0; i < 3; i++) {
    const p: Record<string, number> = {};
    for (const part of format.formatToParts(new Date(utc))) p[part.type] = Number(part.value);
    utc += wanted - Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute, p.second);
  }
  return new Date(utc);
}
