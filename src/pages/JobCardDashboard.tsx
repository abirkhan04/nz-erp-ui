import { Fragment, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";

import type { Option } from "../components/CommonInputFields";
import CommonInputField from "../components/CommonInputFields";
import { api } from "../api/client";
import { API_ROUTES } from "../api/routes";
import { useGet } from "../hooks/useGet";
import { EmployeeCategory, EmployeeNature } from "./EmployeeInformation/types";
import { DutyPanel, getDuties, shiftText } from "./DoubleDuty";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

// Used by both the search dropdown and the advanced filter result list
interface Employee {
  employeeId: string;
  employeeName: string;
  employeeCode: string; // <- the "Employee ID" the user sees
  designationName?: string;
  departmentName?: string;
}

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

interface Punch {
  time: string;
  device?: string;
  kind?: string;
  note?: string;
  duplicate?: boolean;
}

interface JobCardDay {
  attendanceDate: string;
  dayLabel: string;
  status: string;
  actualInTime: string | null;
  shiftStartTime: string | null;
  shiftEndTime: string | null;
  shiftName: string | null;
  actualOutTime: string | null;
  duration: string | null;
  otPayableHours: number;
  remarks?: string | null;
  logic?: string | null;
  punches?: Punch[];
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

interface Edit {
  inTime: string | null; // "HH:mm"
  outTime: string | null;
  otHours: number | null; // null = keep auto
  reason: string;
}

interface Row {
  key: string;
  day: JobCardDay;
  date: string; // yyyy-MM-dd
}

interface SearchForm {
  employeeId: string; // only used by the search dropdown
}

/* Advanced filters (used only to find employees) */
interface AdvFilters {
  departmentId: string;
  sectionId: string;
  employeeNature: string; // "Employee type"
  designationId: string;
  salaryScheme: string; // paymentMethod: BANK | MOBILE_BANKING | CASH
  shiftId: string;
  employeeCategory: string;
  employeeStatus: string;
  attendanceStatus: string;
  otFilter: string;
  joiningFrom: string;
  joiningTo: string;
}

const EMPTY_ADV: AdvFilters = {
  departmentId: "",
  sectionId: "",
  employeeNature: "",
  designationId: "",
  salaryScheme: "",
  shiftId: "",
  employeeCategory: "",
  employeeStatus: "",
  attendanceStatus: "",
  otFilter: "",
  joiningFrom: "",
  joiningTo: "",
};

// state key -> query param name of EmployeeReports/master-list (rename to match your API)
const ADV_PARAM_MAP: Record<keyof AdvFilters, string> = {
  departmentId: "departmentId",
  sectionId: "sectionId",
  employeeNature: "employeeNature",
  designationId: "designationId",
  salaryScheme: "paymentMethod",
  shiftId: "shiftId",
  employeeCategory: "employeeTypeId", // HR page sends category as employeeTypeId
  employeeStatus: "employeeStatus",
  attendanceStatus: "attendanceStatus",
  otFilter: "overtime",
  joiningFrom: "joiningDateFrom",
  joiningTo: "joiningDateTo",
};

const SALARY_SCHEMES: Option[] = [
  { label: "Bank", value: "BANK" },
  { label: "Mobile Banking", value: "MOBILE_BANKING" },
  { label: "Cash", value: "CASH" },
];

// The HR page has no employee status list, so adjust these to your backend values
const EMPLOYEE_STATUSES: Option[] = [
  { label: "Active", value: "Active" },
  { label: "Inactive", value: "Inactive" },
  { label: "Resigned", value: "Resigned" },
  { label: "Terminated", value: "Terminated" },
];

const OT_OPTIONS: Option[] = [
  { label: "With OT only (> 0h)", value: "yes" },
  { label: "No OT (0h)", value: "no" },
  { label: "8h OT (≥ 8h)", value: "8h" },
  { label: "Partial OT (< 8h)", value: "part" },
];

const ATTENDANCE_STATUSES: Option[] = [
  "Absent",
  "Exception",
  "Holiday",
  "Leave",
  "Missing Punch",
  "Present",
  "Weekly Off",
].map((s) => ({ label: s, value: s }));

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

// Accepts a plain array or the common wrapped / paged response shapes
const toEmployees = (body: any): Employee[] => {
  const list = Array.isArray(body) ? body : body?.items ?? body?.data?.items ?? body?.data;
  if (!Array.isArray(list)) throw new Error("The employee list API returned an unexpected response.");

  const employees: Employee[] = list.map((e: any) => ({
    employeeId: String(e.employeeId ?? e.id ?? ""),
    employeeCode: String(e.employeeCode ?? e.code ?? ""),
    employeeName: String(e.employeeName ?? e.fullName ?? e.name ?? ""),
    designationName: e.designationName,
    departmentName: e.departmentName,
  }));

  if (employees.some((e) => !e.employeeId)) {
    throw new Error("The employee list response has no employeeId field.");
  }
  return employees;
};

const isCanceled = (err: unknown) => {
  const name = (err as Error)?.name;
  return name === "AbortError" || name === "CanceledError";
};

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

const toMin = (v?: string | null): number | null => {
  if (!v) return null;
  if (/^\d{4}-\d{2}-\d{2}T/.test(v)) {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d.getUTCHours() * 60 + d.getUTCMinutes(); // stored clock time
  }
  const m = v.match(/^(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

const hhmm = (m: number | null) => (m == null ? "" : `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`);

const fmt12 = (m: number | null) => {
  if (m == null) return "—";
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 || 12}:${pad(m % 60)} ${h >= 12 ? "PM" : "AM"}`;
};

const hrs = (m: number) => (m <= 0 ? "—" : `${Math.floor(m / 60)}h ${pad(m % 60)}m`);

const durationMin = (v?: string | null) => {
  if (!v) return 0;
  const m = v.match(/(\d+)\s*(?:h|:)\s*(\d+)/i);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const n = Number(v);
  return Number.isNaN(n) ? 0 : Math.round(n * 60);
};

const dateOnly = (v: string) => v.slice(0, 10);

const dlabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short", day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
  });

const formatDate = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const monthStart = () => {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-01`;
};
const monthEnd = () => {
  const n = new Date();
  const last = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(last)}`;
};

const statusStyle = (status: string) => {
  const s = (status || "").toLowerCase();
  if (s.includes("missing") || s.includes("exception"))
    return "bg-[#f3e8ff] text-[#6d28d9] dark:bg-[#2e1a47] dark:text-[#c4b5fd]";
  if (s.includes("absent") || s === "a")
    return "bg-[#fde7e4] text-[#b42318] dark:bg-[#3b1613] dark:text-[#ff9a8f]";
  if (s.includes("weekly off") && !s.includes("attendance"))
    return "bg-[#e8edf1] text-[#475569] dark:bg-[#22343e] dark:text-[#a9b8c3]";
  if (s.includes("holiday") && !s.includes("attendance"))
    return "bg-[#ffedd5] text-[#9a3412] dark:bg-[#3b2110] dark:text-[#fdba74]";
  if (s.includes("present") || s.includes("attendance") || s.startsWith("p"))
    return "bg-[#e2f4e8] text-[#166534] dark:bg-[#12301f] dark:text-[#6fd49a]";
  return "bg-[#fdf1dd] text-[#b45309] dark:bg-[#3a2a10] dark:text-[#f5b861]";
};

const isWorked = (s: string) => /present|attendance|official/i.test(s);

/* Shared class names */
const panel = "rounded-[10px] border border-[#d9e0e5] bg-white p-4 dark:border-[#27404d] dark:bg-[#16252e]";
const field =
  "w-full rounded-md border border-[#d9e0e5] bg-[#f2f5f7] px-2.5 py-2 text-[15px] text-[#14212b] focus:outline-2 focus:outline-offset-1 focus:outline-[#0f5c6e] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#27404d] dark:bg-[#0e1a21] dark:text-[#e6edf1] dark:focus:outline-[#4cc2d8]";
const labelCls = "mb-1 block text-[13px] text-[#5d6b76] dark:text-[#93a4b0]";
const btn =
  "rounded-md border border-[#d9e0e5] bg-white px-3.5 py-2 text-[15px] text-[#14212b] hover:bg-[#f2f5f7] focus-visible:outline-2 focus-visible:outline-[#0f5c6e] dark:border-[#27404d] dark:bg-[#16252e] dark:text-[#e6edf1] dark:hover:bg-[#1b3641]";
const btnPrimary =
  "rounded-md border border-[#0f5c6e] bg-[#0f5c6e] px-3.5 py-2 text-[15px] font-bold text-white hover:bg-[#0c4a59] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c6e] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#4cc2d8] dark:bg-[#4cc2d8] dark:text-[#06222a] dark:hover:bg-[#6fd0e2]";
const linkBtn = "px-1.5 py-1 text-[15px] text-[#0f5c6e] underline dark:text-[#4cc2d8]";
const muted = "text-[#5d6b76] dark:text-[#93a4b0]";
const td = "whitespace-nowrap border-b border-[#d9e0e5] px-3 py-2 dark:border-[#27404d]";

/* ------------------------------------------------------------------ */
/* Small components                                                    */
/* ------------------------------------------------------------------ */

const Th = ({ children }: { children: React.ReactNode }) => (
  <th className="whitespace-nowrap border-b border-[#d9e0e5] bg-[#f2f5f7] px-3 py-2.5 text-left text-[13px] font-medium text-[#5d6b76] dark:border-[#27404d] dark:bg-[#0e1a21] dark:text-[#93a4b0]">
    {children}
  </th>
);

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <div className={`${panel} min-w-[128px] !px-3.5 !py-2`}>
    <b className="block text-xl font-bold tabular-nums">{value}</b>
    <span className={`text-[13px] ${muted}`}>{label}</span>
  </div>
);

const Detail = ({ label, value }: { label: string; value: string }) => (
  <div>
    <span className={`mb-0.5 block text-[13px] ${muted}`}>{label}</span>
    <b className="text-[15px] font-semibold">{value || "—"}</b>
  </div>
);

const SelectField = ({
  id, label, value, onChange, options, allLabel = "All", disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  allLabel?: string;
  disabled?: boolean;
}) => (
  <div>
    <label className={labelCls} htmlFor={id}>{label}</label>
    <select
      id={id}
      className={field}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{allLabel}</option>
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)}>{o.label}</option>
      ))}
    </select>
  </div>
);

const EmployeeList = ({
  employees, selectedId, onSelect,
}: {
  employees: Employee[];
  selectedId?: string;
  onSelect: (e: Employee) => void;
}) => (
  <div className="mt-3.5 overflow-hidden rounded-md border border-[#d9e0e5] dark:border-[#27404d]">
    <div className={`grid grid-cols-[140px_1fr] gap-3 border-b border-[#d9e0e5] bg-[#f2f5f7] px-3 py-2 text-[13px] dark:border-[#27404d] dark:bg-[#0e1a21] ${muted}`}>
      <span>Employee code</span>
      <span>Employee name ({employees.length} found)</span>
    </div>
    {employees.length === 0 ? (
      <p className={`p-4 text-center text-sm ${muted}`}>No employees match these filters. Change a filter and search again.</p>
    ) : (
      <ul className="max-h-64 overflow-y-auto">
        {employees.map((e) => {
          const active = e.employeeId === selectedId;
          return (
            <li key={e.employeeId} className="border-b border-[#d9e0e5] last:border-0 dark:border-[#27404d]">
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(e)}
                className={`grid w-full grid-cols-[140px_1fr] gap-3 px-3 py-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0f5c6e] ${
                  active
                    ? "bg-[#e3f1f4] font-semibold dark:bg-[#1b3641]"
                    : "hover:bg-[#f2f5f7] dark:hover:bg-[#1b3641]/50"
                }`}
              >
                <span className="tabular-nums">{e.employeeCode}</span>
                <span>{e.employeeName}</span>
              </button>
            </li>
          );
        })}
      </ul>
    )}
  </div>
);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function JobCardDashboard() {
  /* ---- employee search (same pattern as ForwardLeaveRequest) ---- */
  const [employeeOptions, setEmployeeOptions] = useState<Option[]>([]);
  const [searchedEmployees, setSearchedEmployees] = useState<Employee[]>([]);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [searchKey, setSearchKey] = useState(0); // remounts the dropdown to clear it

  const { control, register, setValue, formState: { errors } } = useForm<SearchForm>({
    defaultValues: { employeeId: "" },
  });

  /* ---- filters ---- */
  const [fromDate, setFromDate] = useState(monthStart);
  const [toDate, setToDate] = useState(monthEnd);
  const [showAdv, setShowAdv] = useState(false);
  const [adv, setAdv] = useState<AdvFilters>(EMPTY_ADV);

  /* ---- advanced filter result list ---- */
  const [employeeList, setEmployeeList] = useState<Employee[] | null>(null); // null = not searched yet
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const listAbortRef = useRef<AbortController | null>(null);

  /* ---- job card data ---- */
  const [cards, setCards] = useState<JobCard[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  /* ---- ui state ---- */
  const [dark, setDark] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [openRows, setOpenRows] = useState<Record<string, boolean>>({});

  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<Edit | null>(null);
  const [draftError, setDraftError] = useState("");
  const [preview, setPreview] = useState(false);

  const clearEmployeeList = () => {
    listAbortRef.current?.abort();
    listAbortRef.current = null;
    setEmployeeList(null);
    setListError(null);
    setListLoading(false);
  };

  const setAdvField = (k: keyof AdvFilters, v: string) => {
    clearEmployeeList(); // old results no longer match the filters
    setAdv((p) => ({
      ...p,
      [k]: v,
      ...(k === "departmentId" ? { sectionId: "" } : {}), // section depends on department
    }));
  };

  // Switch the page to another employee and drop everything tied to the previous one
  const selectEmployee = (next: Employee) => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setError(null);
    setEmployee(next);
    setCards(null);
    setSelectedKey(null);
    setOpenRows({});
    setExpanded({});
    setOpenKey(null);
    setDraft(null);
  };

  const handleEmployeeSearch = async (searchText: string) => {
    if (!searchText.trim()) {
      setEmployeeOptions([]);
      setSearchedEmployees([]);
      return;
    }
    try {
      const response = await api.get<Employee[]>(
        `${API_ROUTES.EMPLOYEE_MASTERS}/basic-information?searchText=${encodeURIComponent(searchText.trim())}`
      );
      const data = response.data ?? [];
      setSearchedEmployees(data);
      setEmployeeOptions(
        data.map((e) => ({ label: `${e.employeeCode} - ${e.employeeName}`, value: e.employeeId }))
      );
    } catch (err) {
      console.error("Failed to search employees:", err);
      setEmployeeOptions([]);
      setSearchedEmployees([]);
    }
  };

  const handleEmployeeSelect = (option: Option) => {
    const found = searchedEmployees.find((e) => String(e.employeeId) === String(option.value));
    if (!found) {
      console.error("Employee not found:", option);
      return;
    }
    selectEmployee(found);
    setValue("employeeId", "");
    setEmployeeOptions([]);
    setSearchedEmployees([]);
    setSearchKey((k) => k + 1);
  };

  /* ---- advanced filter lookups (same endpoints as HRExecutiveEntryDetails) ---- */
  const { data: departments = [] } = useGet<any[]>({
    key: ["departments"],
    url: API_ROUTES.DEPARTMENT,
    enabled: showAdv,
  });
  const { data: sections = [] } = useGet<any[]>({
    key: ["sections", adv.departmentId],
    url: `${API_ROUTES.SECTION}/by-department/${adv.departmentId}?includeInactive=false`,
    enabled: showAdv && !!adv.departmentId,
  });
  const { data: designations = [] } = useGet<any[]>({
    key: ["designations-all"],
    url: API_ROUTES.DESIGNATION,
    enabled: showAdv,
  });
  const { data: shifts = [] } = useGet<any[]>({
    key: ["shifts"],
    url: API_ROUTES.SHIFT,
    enabled: showAdv,
  });

  const departmentOptions: Option[] = departments.map((d) => ({ label: d.departmentName, value: d.departmentId }));
  const sectionOptions: Option[] = sections.map((s) => ({ label: s.sectionName, value: s.id }));
  const designationOptions: Option[] = designations.map((d) => ({ label: d.designationName, value: d.id }));
  const shiftOptions: Option[] = shifts.map((s) => ({ label: s.shiftName, value: s.id }));
  const employeeTypeOptions: Option[] = Object.entries(EmployeeNature).map(([label, value]) => ({
    label,
    value: String(value),
  }));
  const employeeCategoryOptions: Option[] = Object.entries(EmployeeCategory).map(([label, value]) => ({
    label,
    value: String(value),
  }));

  const header = cards?.[0]?.header ?? null;

  /* ---- API calls ---- */
  const searchByFilters = async () => {
    listAbortRef.current?.abort();
    const controller = new AbortController();
    listAbortRef.current = controller;

    setListLoading(true);
    setListError(null);
    try {
      const params = new URLSearchParams();
      params.set("startDate", fromDate); // attendance status / OT apply to this range
      params.set("endDate", toDate);
      (Object.keys(adv) as (keyof AdvFilters)[]).forEach((k) => {
        if (adv[k]) params.set(ADV_PARAM_MAP[k], adv[k]);
      });

      const res = await api.get(`EmployeeReports/master-list?${params.toString()}`, { signal: controller.signal });
      if (listAbortRef.current === controller) setEmployeeList(toEmployees(res.data.employees));
    } catch (err) {
      if (isCanceled(err)) return;
      setEmployeeList(null);
      setListError((err as Error).message || "Couldn’t load the employee list. Try again.");
    } finally {
      if (listAbortRef.current === controller) setListLoading(false);
    }
  };

  // `target` is passed explicitly when called right after selecting, before state has updated
  const fetchJobCards = async (target: Employee | null = employee) => {
    setOpenRows({});
    if (!fromDate || !toDate || fromDate > toDate) {
      setError("Choose a valid date range (From date must not be after To date).");
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setSelectedKey(null);
    setOpenKey(null);
    try {
      const params = new URLSearchParams();
      if (target?.employeeId) params.append("employeeIds", String(target.employeeId));
      params.set("startDate", fromDate);
      params.set("endDate", toDate);

      const res = await api.get<JobCard[]>(`/job-card?${params.toString()}`, { signal: controller.signal });
      if (abortRef.current === controller) setCards(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      if (isCanceled(err)) return;
      setCards(null);
      setError((err as Error).message || "Something went wrong while loading the job card.");
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  };

  const pickFromList = (next: Employee) => {
    selectEmployee(next);
    void fetchJobCards(next);
  };

  const resetAll = () => {
    setFromDate(monthStart());
    setToDate(monthEnd());
    setAdv(EMPTY_ADV);
    clearEmployeeList();
    setOpenKey(null);
    setDraft(null);
  };

  /* ---- derived rows ---- */
  const rows: Row[] = useMemo(
    () =>
      (cards ?? [])
        .flatMap((c) =>
          c.days.map((day, i) => ({
            // employee id in the key keeps one person's corrections off another's rows
            key: `${c.header?.employeeId}|${dateOnly(day.attendanceDate)}#${i}`,
            day,
            date: dateOnly(day.attendanceDate),
          }))
        )
        .filter((r) => r.date >= fromDate && r.date <= toDate)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [cards, fromDate, toDate]
  );

  const eff = (r: Row) => {
    const e = edits[r.key];
    const inM = e ? toMin(e.inTime) : toMin(r.day.actualInTime);
    const outM = e ? toMin(e.outTime) : toMin(r.day.actualOutTime);
    let duty = durationMin(r.day.duration);
    let ot = r.day.otPayableHours;
    if (e) {
      duty = inM != null && outM != null ? (outM >= inM ? outM - inM : outM + 1440 - inM) : 0;
      if (e.otHours != null) ot = e.otHours;
    }
    return { inM, outM, duty, otMin: Math.round(ot * 60), edited: !!e, otManual: !!e && e.otHours != null };
  };

  const groups = useMemo(() => {
    const map = new Map<string, Row[]>();
    rows.forEach((r) => map.set(r.date, [...(map.get(r.date) ?? []), r]));
    return Array.from(map.values());
  }, [rows]);

  const stats = useMemo(() => {
    let present = 0, off = 0, abs = 0, missing = 0, exc = 0, work = 0, ot = 0;
    rows.forEach((r) => {
      const s = r.day.status;
      if (isWorked(s)) present++;
      if (/^weekly off$/i.test(s)) off++;
      if (/absent/i.test(s)) abs++;
      if (/missing/i.test(s)) missing++;
      if (/exception/i.test(s)) exc++;
      const e = eff(r);
      work += e.duty;
      ot += e.otMin;
    });
    return { days: groups.length, present, off, abs, missing, exc, work, ot };
  }, [rows, groups, edits]); // eslint-disable-line react-hooks/exhaustive-deps

  const selected = rows.find((r) => r.key === selectedKey) ?? null;
  const code = employee?.employeeCode ?? header?.employeeId ?? "";
  const name = employee?.employeeName ?? header?.employeeName ?? "";

  /* ---- corrections ---- */
  const openCorrection = (r: Row) => {
    const e = edits[r.key];
    setOpenKey(r.key);
    setDraftError("");
    setDraft(
      e ?? {
        inTime: hhmm(toMin(r.day.actualInTime)) || null,
        outTime: hhmm(toMin(r.day.actualOutTime)) || null,
        otHours: null,
        reason: "",
      }
    );
  };

  const saveCorrection = (r: Row) => {
    if (!draft) return;
    if (!draft.reason.trim()) {
      setDraftError("Add a reason so the correction can be audited.");
      return;
    }
    // TODO: persist to your API here, then update local state on success.
    setEdits((prev) => ({ ...prev, [r.key]: { ...draft, reason: draft.reason.trim() } }));
    setOpenKey(null);
    setDraft(null);
    toast.success("Correction saved");
  };

  /* ---- render helpers ---- */
  const timeCell = (r: Row, m: number | null, raw: string | null) =>
    !raw && !m && /missing/i.test(r.day.status) ? (
      <span className="font-bold text-[#b42318] dark:text-[#ff9a8f]"> — </span>
    ) : (
      fmt12(m)
    );

  const renderRow = (r: Row, k: number, g: Row[]) => {
    const e = eff(r);
    const isOpen = !!openRows[r.key];
    const isDouble = getDuties(r.day, edits[r.key]).length > 1;
    const isHead = k === 0 && g.length > 1;
    const sel = r.key === selectedKey;
    const total = isHead ? g.reduce((a, x) => a + eff(x).duty + eff(x).otMin, 0) : 0;
    const otTotal = isHead ? g.reduce((a, x) => a + eff(x).otMin, 0) : 0;
    const open = openKey === r.key && draft;
    const duties = getDuties(r.day, edits[r.key]);

    let dateCell: React.ReactNode = r.day.dayLabel || dlabel(r.date);
    if (isHead)
      dateCell = (
        <span className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={!!expanded[r.date]}
            onClick={(ev) => ev.stopPropagation()}
            onChange={(ev) => setExpanded((p) => ({ ...p, [r.date]: ev.target.checked }))}
            aria-label={`Show all duties on ${dlabel(r.date)}`}
            className="h-[18px] w-[18px] cursor-pointer accent-[#0f5c6e]"
          />
          <span>{dateCell}</span>
          <span className="rounded-full border border-[#0f5c6e] bg-[#e3f1f4] px-2.5 py-px text-xs text-[#0f5c6e] dark:border-[#4cc2d8] dark:bg-[#1b3641] dark:text-[#4cc2d8]">
            {g.length === 2 ? "Double shift" : `${g.length} duties`}
          </span>
        </span>
      );
    else if (k > 0)
      dateCell = <span className={`pl-6 text-[13px] ${muted}`}>Duty {k + 1} · {dateCell}</span>;

    const bg = sel
      ? "bg-[#e3f1f4] dark:bg-[#1b3641]"
      : k > 0
        ? "bg-[#f2f5f7] dark:bg-[#0e1a21]"
        : "hover:bg-[#f2f5f7] dark:hover:bg-[#1b3641]/50";

    return (
      <Fragment key={r.key}>
        <tr
          onClick={() => {
            setSelectedKey(r.key);
            setOpenRows((p) => ({ ...p, [r.key]: !p[r.key] }));
          }}
          className={`cursor-pointer ${bg} ${k > 0 ? "shadow-[inset_3px_0_0_#0f5c6e]" : ""}`}
        >
          <td className={td}>{code}</td>
          <td className={td}>{name}</td>
          <td className={td}>
            <button type="button" aria-expanded={isOpen} aria-label="Show duty detail" className="mr-2">
              {isOpen ? "▾" : "▸"}
            </button>
            {dateCell}
            {isDouble && (
              <span className="ml-2 rounded-full bg-[#e3f1f4] px-2 py-px text-xs text-[#0f5c6e] dark:bg-[#1b3641] dark:text-[#4cc2d8]">
                Double duty
              </span>
            )}
          </td>
          <td className={`${td} tabular-nums`}>{timeCell(r, e.inM, r.day.actualInTime)}</td>
          <td className={`${td} tabular-nums`}>{timeCell(r, e.outM, r.day.actualOutTime)}</td>
          <td className={`${td} tabular-nums`}>{fmt12(toMin(r.day.shiftStartTime))}</td>
          <td className={`${td} tabular-nums`}>
            {isHead ? hrs(total) : hrs(e.duty)}
            {isHead && <span className="ml-1.5 text-xs text-[#6d28d9] dark:text-[#b79cff]">total</span>}
          </td>
          <td className={td}>{shiftText(duties, r.day.shiftName)}</td>
          <td className={td}>
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[12.5px] font-medium ${statusStyle(r.day.status)}`}>
              {r.day.status || "—"}
            </span>
            {e.edited && <span className="ml-1.5 text-xs text-[#6d28d9] dark:text-[#b79cff]">edited</span>}
          </td>
          <td className={`${td} tabular-nums`}>
            {isHead ? hrs(otTotal) : hrs(e.otMin)}
            {e.otManual && <span className="ml-1.5 text-xs text-[#6d28d9] dark:text-[#b79cff]">manual</span>}
          </td>
          <td className={td}>
            <button
              type="button"
              className={linkBtn}
              onClick={(ev) => {
                ev.stopPropagation();
                setSelectedKey(r.key);
                if (openKey === r.key) { setOpenKey(null); setDraft(null); } else openCorrection(r);
              }}
            >
              {openKey === r.key ? "Close" : "Correct"}
            </button>
          </td>
        </tr>

        {open && draft && (
          <tr>
            <td colSpan={11} className="bg-[#e3f1f4] px-4 py-3.5 dark:bg-[#1b3641]">
              <div className="grid gap-5 md:grid-cols-3">
                <div>
                  <label className={labelCls} htmlFor="c-in">In time</label>
                  <input id="c-in" type="time" className={field} value={draft.inTime ?? ""}
                    onChange={(ev) => setDraft({ ...draft, inTime: ev.target.value || null })} />
                </div>
                <div>
                  <label className={labelCls} htmlFor="c-out">Out time</label>
                  <input id="c-out" type="time" className={field} value={draft.outTime ?? ""}
                    onChange={(ev) => setDraft({ ...draft, outTime: ev.target.value || null })} />
                </div>
                <div>
                  <label className={labelCls} htmlFor="c-ot">Give OT manually in hours (empty keeps auto)</label>
                  <input id="c-ot" type="number" min={0} max={16} step={0.25} className={field}
                    value={draft.otHours ?? ""}
                    onChange={(ev) => setDraft({ ...draft, otHours: ev.target.value === "" ? null : Number(ev.target.value) })} />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-end gap-2.5">
                <div className="min-w-[220px] flex-1">
                  <label className={labelCls} htmlFor="c-reason">Reason for correction</label>
                  <input id="c-reason" className={field} value={draft.reason}
                    placeholder="Required, e.g. supervisor verified exit time"
                    onChange={(ev) => setDraft({ ...draft, reason: ev.target.value })} />
                </div>
                {draftError && <p className="text-sm text-[#b42318] dark:text-[#ff9a8f]">{draftError}</p>}
                <button type="button" className={btn} onClick={() => { setOpenKey(null); setDraft(null); }}>Cancel</button>
                <button type="button" className={btnPrimary} onClick={() => saveCorrection(r)}>Save correction</button>
              </div>
            </td>
          </tr>
        )}
        {isOpen && (
          <tr>
            <td colSpan={11} className="border-b border-[#d9e0e5] bg-[#f2f5f7] px-4 py-3 dark:border-[#27404d] dark:bg-[#0e1a21]">
              <DutyPanel duties={duties} assigned={r.day.shiftName} />
            </td>
          </tr>
        )}
      </Fragment>
    );
  };

  /* ---- print preview ---- */
  if (preview) {
    const cell = "border border-[#bbb] px-1.5 py-1 text-left align-top text-[11px] text-[#111]";
    const info: [string, string][] = [
      ["Employee ID", code],
      ["Name", name],
      ["Designation", header?.designation ?? ""],
      ["Department", header?.department ?? ""],
      ["Grade", header?.grade ?? ""],
      ["Shift", header?.shiftName ?? ""],
      ["Dimension", header?.dimension ?? ""],
      ["Joined", formatDate(header?.joiningDate)],
    ];
    const pstats: [string | number, string][] = [
      [stats.days, "Days shown"], [stats.present, "Worked days"], [stats.off, "Weekly off"], [stats.abs, "Absent"],
      [stats.missing, "Missing punch"], [stats.exc, "Exception"], [hrs(stats.work), "Total duty hours"], [hrs(stats.ot), "Total OT"],
    ];
    return (
      <div className="fixed inset-0 z-50 overflow-auto bg-gray-500 pb-8 print:static print:overflow-visible print:bg-white print:pb-0">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-gray-800 px-4 py-2.5 text-white print:hidden">
          <b>Print preview</b>
          <span className="flex gap-2">
            <button type="button" onClick={() => window.print()} className="rounded-md bg-blue-600 px-3.5 py-2 text-sm font-bold">Print</button>
            <button type="button" onClick={() => setPreview(false)} className="rounded-md bg-white px-3.5 py-2 text-sm text-gray-900">Close</button>
          </span>
        </div>
        <div className="mx-auto my-5 box-border w-[210mm] max-w-full bg-white p-[12mm] text-xs leading-snug text-[#111] shadow-xl print:m-0 print:w-auto print:max-w-none print:p-0 print:shadow-none">
          <div className="mb-2.5 flex items-end justify-between border-b-2 border-[#111] pb-2">
            <div>
              <div className="text-[13px] text-[#444]">{header?.department}</div>
              <h1 className="text-xl font-bold">Job Card</h1>
            </div>
            <b className="text-xs text-[#333]">{formatDate(fromDate)} – {formatDate(toDate)}</b>
          </div>
          <div className="mb-3 grid grid-cols-4 gap-x-3.5 gap-y-2 border border-[#bbb] p-2.5">
            {info.map(([k, v]) => (
              <div key={k}><span className="block text-[10px] text-[#666]">{k}</span><b className="text-[12.5px]">{v || "—"}</b></div>
            ))}
          </div>
          <table className="w-full border-collapse">
            <thead className="table-header-group">
              <tr>
                {["Date", "In", "Out", "Shift login time", "Duty hours", "Shift", "Status", "OT"].map((h) => (
                  <th key={h} className={`${cell} bg-[#eee] text-[10.5px] font-bold`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={8} className={`${cell} py-4 text-center`}>No job card rows in this date range.</td></tr>
              )}
              {rows.map((r) => {
                const e = eff(r);
                return (
                  <tr key={r.key} className="break-inside-avoid">
                    <td className={cell}>{r.day.dayLabel || dlabel(r.date)}</td>
                    <td className={cell}>{timeCell(r, e.inM, r.day.actualInTime)}</td>
                    <td className={cell}>{timeCell(r, e.outM, r.day.actualOutTime)}</td>
                    <td className={cell}>{fmt12(toMin(r.day.shiftStartTime))}</td>
                    <td className={cell}>{hrs(e.duty)}</td>
                    <td className={cell}>{r.day.shiftName}</td>
                    <td className={cell}>{r.day.status}{e.edited ? " (edited)" : ""}</td>
                    <td className={cell}>{hrs(e.otMin)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {pstats.map(([v, k]) => (
              <div key={k} className="border border-[#bbb] px-2 py-1.5"><b className="block text-[15px]">{v}</b><span className="text-[10.5px] text-[#555]">{k}</span></div>
            ))}
          </div>
          <div className="mt-12 grid grid-cols-3 gap-8 text-center text-[11px]">
            {["Employee", "Department Head", "HR & Admin"].map((s) => (
              <div key={s} className="border-t border-[#111] pt-1">{s}</div>
            ))}
          </div>
          <p className="mt-3.5 text-[10px] text-[#666]">Printed on {formatDate(new Date().toISOString())}</p>
        </div>
      </div>
    );
  }

  /* ---- main render ---- */
  const logBox = "mb-2.5 rounded-md border-l-[3px] border-[#0f5c6e] bg-[#f2f5f7] px-2.5 py-2 text-[13px] leading-snug dark:border-[#4cc2d8] dark:bg-[#0e1a21]";
  const logRow = "grid grid-cols-[72px_1fr_auto] items-center gap-2 border-b border-[#d9e0e5] py-1.5 last:border-0 dark:border-[#27404d]";
  const alertBox = "rounded-lg border border-[#b42318]/30 bg-[#fde7e4] p-4 text-sm text-[#b42318] dark:bg-[#3b1613] dark:text-[#ff9a8f]";

  return (
    <div className={dark ? "dark" : ""}>
      <main className="min-h-screen bg-[#f2f5f7] font-['Hanken_Grotesk',system-ui,-apple-system,'Segoe_UI',sans-serif] text-[15px] leading-normal text-[#14212b] dark:bg-[#0e1a21] dark:text-[#e6edf1]">
        <div className="mx-auto max-w-[1340px] px-4 pb-12 pt-5">
          <header className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h1 className="text-[26px] font-bold tracking-tight">
                Job Card{employee ? ` — ${code} (${name})` : ""}
              </h1>
              {header && (
                <p className={`text-sm ${muted}`}>
                  {header.department} · {header.designation} (Grade {header.grade})
                </p>
              )}
            </div>
            <button type="button" onClick={() => setDark((d) => !d)} className={btn}>
              {dark ? "Light mode" : "Dark mode"}
            </button>
          </header>

          <div className="grid items-start gap-4 lg:grid-cols-[1fr_380px]">
            <div>
              <form
                className={panel}
                onSubmit={(e) => {
                  e.preventDefault();
                  void fetchJobCards();
                }}
              >
                <div className="mb-3 max-w-[420px]">
                  {/* Same searchable dropdown as ForwardLeaveRequest */}
                  <CommonInputField
                    key={searchKey}
                    label="Search Employee"
                    name="employeeId"
                    register={register}
                    control={control}
                    errors={errors}
                    type="searchable-dropdown"
                    options={employeeOptions}
                    placeholder="Search by Employee ID or Name"
                    onSearchChange={handleEmployeeSearch}
                    onOptionSelect={handleEmployeeSelect}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelCls} htmlFor="jc-from">From date</label>
                    <input id="jc-from" type="date" className={field} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="jc-to">To date</label>
                    <input id="jc-to" type="date" className={field} value={toDate} onChange={(e) => setToDate(e.target.value)} />
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  <button type="submit" disabled={loading} className={btnPrimary}>
                    {loading ? "Loading…" : "Filter"}
                  </button>
                  <button type="button" className={btn} onClick={resetAll}>Reset</button>
                  <button type="button" className={linkBtn} aria-expanded={showAdv} onClick={() => setShowAdv((v) => !v)}>
                    {showAdv ? "Hide advanced filter" : "Advanced filter"}
                  </button>
                  <button type="button" className={btn} disabled={!cards} onClick={() => setPreview(true)}>
                    Print preview
                  </button>
                </div>

                {showAdv && (
                  <div className="mt-3.5 border-t border-dashed border-[#d9e0e5] pt-3.5 dark:border-[#27404d]">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <SelectField id="a-dept" label="Department" value={adv.departmentId} options={departmentOptions}
                        onChange={(v) => setAdvField("departmentId", v)} />
                      <SelectField id="a-section" label="Section" value={adv.sectionId} options={sectionOptions}
                        disabled={!adv.departmentId} onChange={(v) => setAdvField("sectionId", v)} />
                      <SelectField id="a-type" label="Employee type" value={adv.employeeNature} options={employeeTypeOptions}
                        onChange={(v) => setAdvField("employeeNature", v)} />

                      <SelectField id="a-desig" label="Employee designation" value={adv.designationId} options={designationOptions}
                        onChange={(v) => setAdvField("designationId", v)} />
                      <SelectField id="a-salary" label="Salary scheme" value={adv.salaryScheme} options={SALARY_SCHEMES}
                        onChange={(v) => setAdvField("salaryScheme", v)} />
                      <SelectField id="a-shift" label="Assigned shift" value={adv.shiftId} options={shiftOptions}
                        onChange={(v) => setAdvField("shiftId", v)} />

                      <SelectField id="a-cat" label="Employee category" value={adv.employeeCategory} options={employeeCategoryOptions}
                        onChange={(v) => setAdvField("employeeCategory", v)} />
                      <SelectField id="a-estatus" label="Employee status" value={adv.employeeStatus} options={EMPLOYEE_STATUSES}
                        onChange={(v) => setAdvField("employeeStatus", v)} />
                      <SelectField id="a-status" label="Attendance status" value={adv.attendanceStatus} options={ATTENDANCE_STATUSES}
                        onChange={(v) => setAdvField("attendanceStatus", v)} />

                      <SelectField id="a-ot" label="Overtime (OT)" value={adv.otFilter} options={OT_OPTIONS} allLabel="All days"
                        onChange={(v) => setAdvField("otFilter", v)} />
                      <div>
                        <label className={labelCls} htmlFor="a-jfrom">Joining date (from)</label>
                        <input id="a-jfrom" type="date" className={field} value={adv.joiningFrom}
                          onChange={(e) => setAdvField("joiningFrom", e.target.value)} />
                      </div>
                      <div>
                        <label className={labelCls} htmlFor="a-jto">Joining date (to)</label>
                        <input id="a-jto" type="date" className={field} value={adv.joiningTo}
                          onChange={(e) => setAdvField("joiningTo", e.target.value)} />
                      </div>
                    </div>

                    <button type="button" className={`${btnPrimary} mt-3`} disabled={listLoading} onClick={() => void searchByFilters()}>
                      {listLoading ? "Searching…" : "Search employees"}
                    </button>

                    {listError && <div role="alert" className={`${alertBox} mt-3.5`}>{listError}</div>}
                    {employeeList && (
                      <EmployeeList employees={employeeList} selectedId={employee?.employeeId} onSelect={pickFromList} />
                    )}
                  </div>
                )}
              </form>

              <dl className={`${panel} mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3`}>
                <Detail label="Designation" value={header?.designation ?? employee?.designationName ?? ""} />
                <Detail label="Department" value={header?.department ?? employee?.departmentName ?? ""} />
                <Detail label="Grade" value={header?.grade ?? ""} />
                <Detail label="Shift" value={header?.shiftName ?? ""} />
                <Detail label="Dimension" value={header?.dimension ?? ""} />
                <Detail label="Joined" value={formatDate(header?.joiningDate)} />
              </dl>
            </div>

            {/* Punch log */}
            <aside className={panel} aria-live="polite">
              <h2 className="mb-0.5 text-base font-bold">Punch log</h2>
              {!selected ? (
                <p className={`py-2 text-sm ${muted}`}>Select a job card row to see the punches and remarks for that day.</p>
              ) : (
                <>
                  <p className={`mb-2.5 text-[13.5px] ${muted}`}>
                    {name} ({code})
                    <br />
                    {dlabel(selected.date)} · {header?.shiftName}
                  </p>
                  {selected.day.logic && (
                    <div className={logBox}><b className={`mb-0.5 block text-xs ${muted}`}>Why this punch happened</b>{selected.day.logic}</div>
                  )}
                  {selected.day.remarks && (
                    <div className={logBox}><b className={`mb-0.5 block text-xs ${muted}`}>Remarks</b>{selected.day.remarks}</div>
                  )}
                  {edits[selected.key] && (
                    <p className={`py-1 text-sm ${muted}`}>Manual correction: {edits[selected.key].reason}</p>
                  )}
                  <ul>
                    {selected.day.punches?.length
                      ? selected.day.punches.map((p, i) => (
                        <li key={i} className={logRow}>
                          <span className="font-bold tabular-nums">{fmt12(toMin(p.time))}</span>
                          <span className={`text-[12.5px] ${muted}`}>{[p.device, p.note].filter(Boolean).join(" · ")}</span>
                          <span className={`text-[12.5px] ${muted}`}>{p.duplicate ? "Duplicate" : p.kind ?? "Punch"}</span>
                        </li>
                      ))
                      : [["In punch", selected.day.actualInTime], ["Out punch", selected.day.actualOutTime]].map(([k, v]) => (
                        <li key={k} className={logRow}>
                          <span className="font-bold tabular-nums">{fmt12(toMin(v))}</span>
                          <span className={`text-[12.5px] ${muted}`}>{k}</span>
                          <span />
                        </li>
                      ))}
                  </ul>
                </>
              )}
            </aside>
          </div>

          {error && (
            <div role="alert" className={`${alertBox} mt-4`}>
              <p className="font-medium">Couldn’t load the job card</p>
              <p className="mt-0.5">{error}</p>
            </div>
          )}

          {/* Table */}
          <div className="mt-4 overflow-x-auto rounded-[10px] border border-[#d9e0e5] bg-white dark:border-[#27404d] dark:bg-[#16252e]">
            <table className="w-full min-w-[1120px] border-collapse text-[15px]">
              <thead>
                <tr>
                  {["Employee ID", "Name", "Date", "In", "Out", "Shift login time", "Duty hours", "Shift", "Status", "OT", "Correction"].map((h) => (
                    <Th key={h}>{h}</Th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={11} className={`p-9 text-center ${muted}`}>Loading job card…</td></tr>
                ) : cards === null ? (
                  <tr><td colSpan={11} className={`p-9 text-center ${muted}`}>Search for an employee, choose a date range and select “Filter”.</td></tr>
                ) : rows.length === 0 ? (
                  <tr><td colSpan={11} className={`p-9 text-center ${muted}`}>No job card rows in this date range.</td></tr>
                ) : (
                  groups.flatMap((g) =>
                    g.map((r, k) => (k > 0 && !expanded[r.date] ? null : renderRow(r, k, g)))
                  )
                )}
              </tbody>
            </table>
          </div>

          {/* Summary */}
          <section className="mt-4">
            <h2 className="mb-2.5 text-base font-bold">Job card summary</h2>
            <div className="flex flex-wrap gap-2.5">
              <Stat label="Days shown" value={stats.days} />
              <Stat label="Worked days" value={stats.present} />
              <Stat label="Weekly off" value={stats.off} />
              <Stat label="Absent" value={stats.abs} />
              <Stat label="Missing punch" value={stats.missing} />
              <Stat label="Exception" value={stats.exc} />
              <Stat label="Total duty hours" value={hrs(stats.work)} />
              <Stat label="Total OT" value={hrs(stats.ot)} />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
