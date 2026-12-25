// The record's own shift times define the assigned duty.
// Only time worked before or after that window can be an extra duty.

// Used only to NAME extra duties. Match this to your shift master.
const SHIFT_NAMES: Record<number, string> = {
  [6 * 60]: "SHIFT-A",
  [14 * 60]: "SHIFT-B",
  [22 * 60]: "SHIFT-C",
};
const BLOCK = 8 * 60; // length of one extra duty
const MIN_DUTY = 4 * 60; // less than this is overtime, not another duty

export interface Duty {
  shift: string;
  assigned: boolean;
  nextDay: boolean;
  start: number;
  end: number;
  from: number;
  to: number;
  minutes: number;
}

interface DayInput {
  attendanceDate: string;
  shiftStartTime: string | null;
  shiftEndTime: string | null;
  shiftName: string | null;
  actualInTime: string | null;
  actualOutTime: string | null;
  punches?: { time: string; duplicate?: boolean }[];
  otInTime?: string | null;
  otOutTime?: string | null;
}

const clockMin = (v?: string | null) => {
  const m = v?.match(/(?:T|^)(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

// Turns punches into worked periods (in/out pairs). Returns null if they cannot be paired.
function punchPeriods(day: DayInput, inM: number): [number, number][] | null {
  const list = (day.punches ?? []).filter((p) => !p.duplicate);
  if (list.length < 4 || list.length % 2 !== 0) return null;

  const times: number[] = [];
  for (const p of list) {
    let t = clockMin(p.time);
    if (t == null) return null;
    if (p.time.includes("T")) {
      const diff = Date.parse(p.time.slice(0, 10)) - Date.parse(day.attendanceDate.slice(0, 10));
      t += Math.round(diff / 86_400_000) * 1440;
    } else {
      const prev = times.length ? times[times.length - 1] : inM - 60;
      while (t < prev) t += 1440;
    }
    times.push(t);
  }

  const periods: [number, number][] = [];
  for (let i = 0; i < times.length; i += 2) periods.push([times[i], times[i + 1]]);
  return periods;
}

// Joins the in/out period with the OT period, without counting any minute twice.
function withOt(day: DayInput, inM: number, outM: number): [number, number][] {
  let from = clockMin(day.otInTime);
  let to = clockMin(day.otOutTime);
  if (from == null || to == null) return [[inM, outM]];

  // OT times have no date: an OT in clearly earlier than the duty in belongs to the next day
  if (from < inM - 60) from += 1440;
  while (to <= from) to += 1440;

  const merged: [number, number][] = [];
  const all: [number, number][] = [[inM, outM], [from, to]];
  for (const [a, b] of all.sort((x, y) => x[0] - y[0])) {
    const last = merged[merged.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else merged.push([a, b]);
  }
  return merged;
}

export function getDuties(day: DayInput, edit?: { inTime: string | null; outTime: string | null }): Duty[] {
  const rawOut = edit ? edit.outTime : day.actualOutTime;
  let inM = clockMin(edit ? edit.inTime : day.actualInTime);
  let outM = clockMin(rawOut);
  const start = clockMin(day.shiftStartTime);
  let end = clockMin(day.shiftEndTime);
  if (inM == null || outM == null || start == null || end == null) return [];

  if (end <= start) end += 1440; // shift crosses midnight
  if (inM < start - 16 * 60) inM += 1440; // night shift, punched in after midnight

  if (!edit && rawOut?.includes("T")) {
    const diff = Date.parse(rawOut.slice(0, 10)) - Date.parse(day.attendanceDate.slice(0, 10));
    outM += Math.round(diff / 86_400_000) * 1440;
  } else if (outM <= inM) {
    outM += 1440;
  }

  // Punches are used if complete; otherwise in/out plus OT in/out
  const periods: [number, number][] = (!edit && punchPeriods(day, inM)) || withOt(day, inM, outM);

  const make = (s: number, e: number, assigned: boolean): Duty => {
    const parts = periods
      .map(([a, b]) => [Math.max(s, a), Math.min(e, b)])
      .filter(([a, b]) => b > a);
    return {
      shift: assigned
        ? day.shiftName ?? "Assigned shift"
        : SHIFT_NAMES[((s % 1440) + 1440) % 1440] ?? "Extra hours",
      assigned,
      nextDay: s >= 1440,
      start: s,
      end: e,
      from: parts.length ? parts[0][0] : s,
      to: parts.length ? parts[parts.length - 1][1] : s,
      minutes: parts.reduce((sum, [a, b]) => sum + b - a, 0),
    };
  };

  const duties = [make(start, end, true)];
  for (let e = start; e - periods[0][0] >= MIN_DUTY; e -= BLOCK) duties.unshift(make(e - BLOCK, e, false));
  for (let s = end; periods[periods.length - 1][1] - s >= MIN_DUTY; s += BLOCK) duties.push(make(s, s + BLOCK, false));

  // Drop an assigned shift that was barely worked (for example a swapped shift)
  const worked = duties.filter((d) => d.minutes >= MIN_DUTY);
  if (!worked.length) return [];

  // Show real punch times and minutes, including time outside the shift window
  for (const [a, b] of periods) {
    const hit = worked.filter((d) => a < d.end && b > d.start);
    if (!hit.length) continue;
    const first = hit[0];
    const last = hit[hit.length - 1];
    if (a < first.start) {
      first.minutes += first.start - a;
      first.from = a;
    }
    if (b > last.end) {
      last.minutes += b - last.end;
      last.to = b;
    }
  }
  return worked;
}

export const shiftText = (duties: Duty[], fallback: string | null) =>
  duties.length > 1 ? duties.map((d) => d.shift).join(" + ") : fallback ?? "—";

const time = (m: number) => {
  const t = ((m % 1440) + 1440) % 1440;
  const h = Math.floor(t / 60);
  return `${h % 12 || 12}:${String(t % 60).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
const hours = (m: number) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;

// `assigned` is still accepted so the page does not need any change.
export function DutyPanel({ duties }: { duties: Duty[]; assigned?: string | null }) {
  if (duties.length < 2) {
    return <p className="text-sm text-[#5d6b76] dark:text-[#93a4b0]">No double duty on this day.</p>;
  }
  return (
    <div>
      <p className="mb-2 text-sm font-bold">{duties.length === 2 ? "Double duty" : `${duties.length} duties`}</p>
      <div className="flex flex-wrap gap-3">
        {duties.map((d, i) => (
          <div
            key={d.start}
            className="min-w-[240px] rounded-md border border-[#d9e0e5] border-l-[3px] border-l-[#0f5c6e] bg-white px-3 py-2 text-[13px] dark:border-[#27404d] dark:border-l-[#4cc2d8] dark:bg-[#16252e]"
          >
            <b className="block text-[15px]">
              Duty {i + 1}: {d.shift}
              {d.nextDay ? " (next day)" : ""}
              <span className="ml-2 text-xs font-medium text-[#6d28d9] dark:text-[#b79cff]">
                {d.assigned ? "Assigned" : "Extra"}
              </span>
            </b>
            <span className="block">Shift time: {time(d.start)} to {time(d.end)}</span>
            <span className="block">Worked: {time(d.from)} to {time(d.to)}</span>
            <span className="block">Worked hours: {hours(d.minutes)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
