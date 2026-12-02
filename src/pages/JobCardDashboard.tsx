import { useMemo, useRef, useState, type KeyboardEvent, type ClipboardEvent } from "react";
import { api } from "../api/client";

/* ------------------------------------------------------------------ */
/* Types (mirror the API response)                                     */
/* ------------------------------------------------------------------ */

interface JobCardHeader {
  employeeId: string;
  employeeName: string;
  dimension: string;
  designation: string;
  joiningDate: string;
  department: string;
  grade: string;
  shiftName: string;
  year: number;
  month: number;
}

interface JobCardDay {
  attendanceDate: string;
  dayLabel: string;
  status: string;
  actualInTime: string | null;
  shiftStartTime: string | null;
  shiftEndTime: string | null;
  actualOutTime: string | null;
  duration: string | null;
  otPayableHours: number;
}

interface JobCardTotals {
  presentDays: number;
  absentDays: number;
  leaveDays: number;
  gazetteHolidayDays: number;
  weeklyHolidayDays: number;
  totalWorkedHours: number;
  totalOtHours: number;
}

interface JobCard {
  header: JobCardHeader;
  days: JobCardDay[];
  totals: JobCardTotals;
}

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */

// Change to your API base URL, or leave empty to use a same-origin proxy.

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

// actualOutTime arrives as an ISO date-time; the other times are plain strings.
const formatTime = (value?: string | null) => {
  if (!value) return "—";
  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "UTC", // show the stored clock time, no local conversion
      });
    }
  }
  return value;
};

const statusStyle = (status: string) => {
  const s = status.toLowerCase();
  if (s.startsWith("p") || s.includes("present")) return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
  if (s.startsWith("a") || s.includes("absent")) return "bg-rose-50 text-rose-700 ring-rose-600/20";
  if (s.includes("leave") || s === "l") return "bg-amber-50 text-amber-800 ring-amber-600/20";
  if (s.includes("holiday") || s.includes("gazette") || s.includes("weekly") || s === "w" || s === "h")
    return "bg-sky-50 text-sky-700 ring-sky-600/20";
  return "bg-stone-100 text-stone-700 ring-stone-500/20";
};

/* ------------------------------------------------------------------ */
/* Multi-value employee ID input                                       */
/* ------------------------------------------------------------------ */

interface EmployeeIdInputProps {
  value: string[];
  onChange: (ids: string[]) => void;
}

function EmployeeIdInput({ value, onChange }: EmployeeIdInputProps) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const addIds = (raw: string) => {
    const incoming = raw
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!incoming.length) return;
    onChange(Array.from(new Set([...value, ...incoming])));
    setDraft("");
  };

  const removeId = (id: string) => onChange(value.filter((v) => v !== id));

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === "," || e.key === " ") {
      if (draft.trim()) {
        e.preventDefault();
        addIds(draft);
      }
    } else if (e.key === "Backspace" && !draft && value.length) {
      removeId(value[value.length - 1]);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text");
    if (/[\s,;]/.test(text)) {
      e.preventDefault();
      addIds(text);
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="flex min-h-[42px] w-full cursor-text flex-wrap items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2 py-1.5 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/20"
    >
      {value.map((id) => (
        <span
          key={id}
          className="inline-flex items-center gap-1 rounded-md bg-teal-50 py-0.5 pl-2 pr-1 text-sm font-medium text-teal-800 ring-1 ring-inset ring-teal-600/20"
        >
          {id}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              removeId(id);
            }}
            aria-label={`Remove employee ${id}`}
            className="rounded p-0.5 text-teal-700 hover:bg-teal-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </span>
      ))}
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onBlur={() => draft.trim() && addIds(draft)}
        placeholder={value.length ? "Add another ID" : "Type an employee ID, press Enter"}
        className="min-w-[160px] flex-1 border-0 bg-transparent px-1 py-1 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none"
        aria-label="Employee IDs"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Job card display                                                    */
/* ------------------------------------------------------------------ */

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-stone-50 px-3 py-2.5">
      <dd className="text-xl font-semibold tabular-nums text-stone-900">{value}</dd>
      <dt className="text-xs text-stone-500">{label}</dt>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-stone-500">{label}</dt>
      <dd className="text-sm font-medium text-stone-900">{value || "—"}</dd>
    </div>
  );
}

function JobCardView({ card }: { card: JobCard }) {
  const { header, days, totals } = card;

  return (
    <article className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
      <header className="border-b border-stone-200 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-stone-900">
            {header.employeeName}
            <span className="ml-2 text-sm font-normal text-stone-500">ID {header.employeeId}</span>
          </h2>
          <p className="text-sm text-stone-500">
            {MONTHS[header.month - 1] ?? header.month} {header.year}
          </p>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
          <Detail label="Designation" value={header.designation} />
          <Detail label="Department" value={header.department} />
          <Detail label="Grade" value={header.grade} />
          <Detail label="Shift" value={header.shiftName} />
          <Detail label="Dimension" value={header.dimension} />
          <Detail label="Joined" value={formatDate(header.joiningDate)} />
        </dl>
      </header>

      <dl className="grid grid-cols-2 gap-2 border-b border-stone-200 p-5 sm:grid-cols-4 lg:grid-cols-7">
        <Stat label="Present" value={totals.presentDays} />
        <Stat label="Absent" value={totals.absentDays} />
        <Stat label="Leave" value={totals.leaveDays} />
        <Stat label="Gazette holidays" value={totals.gazetteHolidayDays} />
        <Stat label="Weekly holidays" value={totals.weeklyHolidayDays} />
        <Stat label="Hours worked" value={totals.totalWorkedHours.toFixed(2)} />
        <Stat label="OT hours" value={totals.totalOtHours} />
      </dl>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-stone-50 text-xs text-stone-500">
            <tr>
              <th className="px-5 py-2.5 font-medium">Date</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
              <th className="px-3 py-2.5 font-medium">Shift</th>
              <th className="px-3 py-2.5 font-medium">In</th>
              <th className="px-3 py-2.5 font-medium">Out</th>
              <th className="px-3 py-2.5 font-medium">Duration</th>
              <th className="px-5 py-2.5 text-right font-medium">OT hours</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {days.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-stone-500">
                  No attendance records for this month.
                </td>
              </tr>
            )}
            {days.map((d) => (
              <tr key={d.attendanceDate} className="hover:bg-stone-50/70">
                <td className="whitespace-nowrap px-5 py-2.5 text-stone-900">
                  {/* {formatDate(d.attendanceDate)} */}
                  <span className="ml-2 text-stone-500">{d.dayLabel}</span>
                </td>
                <td className="px-3 py-2.5">
                  <span
                    className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${statusStyle(
                      d.status ?? ""
                    )}`}
                  >
                    {d.status || "—"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-stone-600">
                  {formatTime(d.shiftStartTime)} – {formatTime(d.shiftEndTime)}
                </td>
                <td className="px-3 py-2.5 tabular-nums text-stone-900">{formatTime(d.actualInTime)}</td>
                <td className="px-3 py-2.5 tabular-nums text-stone-900">{formatTime(d.actualOutTime)}</td>
                <td className="px-3 py-2.5 tabular-nums text-stone-600">{d.duration || "—"}</td>
                <td className="px-5 py-2.5 text-right tabular-nums text-stone-900">
                  {d.otPayableHours > 0 ? d.otPayableHours : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function JobCardDashboard() {
  const now = new Date();
  const [employeeIds, setEmployeeIds] = useState<string[]>([]);
  const [year, setYear] = useState<number>(now.getFullYear());
  const [month, setMonth] = useState<number>(now.getMonth() + 1);

  const [cards, setCards] = useState<JobCard[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const years = useMemo(() => {
    const y = new Date().getFullYear();
    return Array.from({ length: 8 }, (_, i) => y + 1 - i);
  }, []);

  const canSearch = employeeIds.length > 0 && !loading;

  const fetchJobCards = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    // employeeIds is an array query param -> employeeIds=1&employeeIds=2
    const params = new URLSearchParams();
    employeeIds.forEach((id) => params.append("employeeIds", id));
    params.set("year", String(year));
    params.set("month", String(month));

    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/job-card?${params.toString()}`);
      const data: JobCard[] = res.data;
      setCards(Array.isArray(data) ? data : []);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setCards(null);
      setError((err as Error).message || "Something went wrong while loading job cards.");
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-stone-100 text-stone-900">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold">Job cards</h1>
        <p className="mt-1 text-sm text-stone-600">
          Monthly attendance, working hours and overtime for one or more employees.
        </p>

        {/* Filters */}
        <section className="mt-6 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canSearch) void fetchJobCards();
            }}
            className="grid gap-4 md:grid-cols-[1fr_140px_170px_auto] md:items-end"
          >
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">Employee IDs</label>
              <EmployeeIdInput value={employeeIds} onChange={setEmployeeIds} />
              <p className="mt-1 text-xs text-stone-500">
                Separate IDs with Enter, comma or space. You can also paste a list.
              </p>
            </div>

            <div>
              <label htmlFor="jc-year" className="mb-1.5 block text-sm font-medium text-stone-700">
                Year
              </label>
              <select
                id="jc-year"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="h-[42px] w-full rounded-lg border border-stone-300 bg-white px-3 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="jc-month" className="mb-1.5 block text-sm font-medium text-stone-700">
                Month
              </label>
              <select
                id="jc-month"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="h-[42px] w-full rounded-lg border border-stone-300 bg-white px-3 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              >
                {MONTHS.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={!canSearch}
                className="h-[42px] rounded-lg bg-teal-700 px-5 text-sm font-medium text-white hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                {loading ? "Loading…" : "Load job cards"}
              </button>
              {employeeIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setEmployeeIds([]);
                    setCards(null);
                    setError(null);
                  }}
                  className="h-[42px] rounded-lg border border-stone-300 px-4 text-sm font-medium text-stone-700 hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  Clear
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Results */}
        <section className="mt-6 space-y-6" aria-live="polite">
          {error && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <p className="font-medium">Couldn’t load job cards</p>
              <p className="mt-0.5">{error}</p>
            </div>
          )}

          {loading && (
            <div className="space-y-3">
              {[0, 1].map((i) => (
                <div key={i} className="h-40 animate-pulse rounded-xl bg-stone-200" />
              ))}
            </div>
          )}

          {!loading && !error && cards === null && (
            <div className="rounded-xl border border-dashed border-stone-300 bg-white/60 p-10 text-center text-sm text-stone-500">
              Add at least one employee ID, choose a month and select “Load job cards”.
            </div>
          )}

          {!loading && cards !== null && cards.length === 0 && (
            <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-600">
              No job cards found for the selected employees in {MONTHS[month - 1]} {year}.
            </div>
          )}

          {!loading &&
            cards?.map((card) => (
              <JobCardView key={`${card.header.employeeId}-${card.header.year}-${card.header.month}`} card={card} />
            ))}
        </section>
      </div>
    </main>
  );
}