import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity, Archive, ArrowDownToLine, ArrowLeftRight, ArrowRight, BarChart3, Bell, BriefcaseBusiness,
  History, Landmark,
  Check, CheckCircle2, ChevronDown, ChevronRight, ClipboardCheck, Clock3, Mail,
  FileCheck2, FilePlus2, FileText, Filter, Flag, FolderOpen, Info, LayoutDashboard, LogOut,
  ListChecks, LockKeyhole, Menu, Plus, Search, Settings2, ShieldCheck, Sparkles, Users,
  TrendingUp, Upload, X, XCircle,
} from "lucide-react";

type Role = "Public" | "Design Submitter" | "Admin Reviewer" | "Super Admin";
type PortalRole = Exclude<Role, "Public">;
type Status = "Approved" | "Pending Review" | "Returned for Correction" | "Rejected";
type DesignType = string;
type Page = "Public Landing" | "Overview" | "My submissions" | "Submit design" | "Variance requests" | "Revision History" | "Review queue" | "Variance triage" | "Descriptive analytics" | "Approved archive" | "Decision support" | "Reference data" | "Backup & archive" | "Audit trail" | "Needs review" | "Reports" | "Submitters" | "Checklist guide" | "Design checklists" | "Variance categories" | "Database backups";
type DesignRecord = {
  id: string;
  title: string;
  type: DesignType;
  status: Status;
  owner: string;
  submitted: string;
  district: string;
  budget: number;
  objective: string;
  schedule: string;
  outcomes: string;
  attachments: string[];
  reviewerNote: string;
  original: { budget: number; schedule: string; objective: string; outcomes?: string };
  checklist?: Record<string, boolean>;
  version?: number;
};
type Variance = {
  id: string;
  designId: string;
  designTitle: string;
  owner: string;
  allotted: number;
  expenses: number;
  timeframe: string;
  justification: string;
  category: string;
  status: Status;
  submitted: string;
  reviewerNote: string;
};
type Requirement = { id: string; label: string; enabled: boolean };
type ReferenceData = {
  designTypes: { name: DesignType; enabled: boolean }[];
  requirements: Record<DesignType, Requirement[]>;
  varianceCategories: { name: string; enabled: boolean }[];
};
type AuditEntry = { id: string; time: string; role: Role; action: string; target: string };
type Snapshot = { id: string; created: string; records: DesignRecord[]; variances: Variance[] };
type AppData = {
  records: DesignRecord[];
  variances: Variance[];
  archived: DesignRecord[];
  references: ReferenceData;
  audit: AuditEntry[];
  snapshots: Snapshot[];
};

const STORAGE_KEY = "ppdo-design-desk-session-v3";
const ROLE_STORAGE_KEY = "ppdo-design-desk-role-session-v3";
const designTypes: DesignType[] = ["Project Design", "Activity Design", "Training Design"];
const seedRecords: DesignRecord[] = [
  {
    id: "PPDO-2026-014", title: "Davao del Sur Provincial Road Network Improvement", type: "Project Design",
    status: "Approved", owner: "Maria L. Santos", submitted: "2026-07-14", district: "Digos City",
    budget: 4850000, objective: "Improve all-weather access to priority farm-to-market routes across three municipalities.",
    schedule: "Jun–Dec 2026", outcomes: "18 km of provincial road improved; year-round access for 2,400 households.",
    attachments: ["Project brief.pdf", "Cost estimates.xlsx", "Site photos.zip"], reviewerNote: "",
    original: { budget: 4850000, schedule: "Jun–Dec 2026", objective: "Improve all-weather access to priority farm-to-market routes across three municipalities." },
  },
  {
    id: "PPDO-2026-013", title: "Barangay Development Planning Workshop Series", type: "Activity Design",
    status: "Pending Review", owner: "Ramon C. Villanueva", submitted: "2026-08-17", district: "Bansalan",
    budget: 368000, objective: "Facilitate participatory planning workshops for barangay development councils.",
    schedule: "May 12–16, 2026", outcomes: "12 barangay plans reviewed and aligned with provincial priorities.",
    attachments: ["Activity design.docx", "Participant list.xlsx"], reviewerNote: "",
    original: { budget: 368000, schedule: "May 12–16, 2026", objective: "Facilitate participatory planning workshops for barangay development councils." },
  },
  {
    id: "PPDO-2026-012", title: "Local Project Monitoring and Evaluation Training", type: "Training Design",
    status: "Returned for Correction", owner: "Maria L. Santos", submitted: "2026-08-11", district: "Matan-ao",
    budget: 245000, objective: "Build practical monitoring and evaluation skills for municipal project focal persons.",
    schedule: "May 4–6, 2026", outcomes: "30 focal persons complete a project monitoring plan and reporting exercise.",
    attachments: ["Training design.pdf", "Draft program.pdf"], reviewerNote: "Please add a measurable post-training assessment and clarify the participant selection criteria.",
    original: { budget: 220000, schedule: "May 4–5, 2026", objective: "Build practical monitoring skills for municipal focal persons.", outcomes: "Thirty focal persons complete a monitoring plan and a learning reflection." },
  },
  {
    id: "PPDO-2026-011", title: "Community-Based Flood Resilience Orientation", type: "Activity Design",
    status: "Rejected", owner: "Joel P. Mendoza", submitted: "2026-09-09", district: "Hagonoy",
    budget: 192000, objective: "Orient community leaders on flood preparedness and local response coordination.",
    schedule: "Apr 21–22, 2026", outcomes: "Community response roles documented for five flood-prone barangays.",
    attachments: ["Concept note.pdf"], reviewerNote: "The proposed activity duplicates an existing provincial DRRM program and does not identify a distinct target group.",
    original: { budget: 192000, schedule: "Apr 21–22, 2026", objective: "Orient community leaders on flood preparedness and local response coordination." },
  },
  {
    id: "PPDO-2026-010", title: "Provincial Data and GIS Capacity Enhancement", type: "Project Design",
    status: "Pending Review", owner: "Ana M. Cordero", submitted: "2026-10-18", district: "Provincial-wide",
    budget: 1275000, objective: "Equip planning teams with updated geospatial tools and a shared provincial data workflow.",
    schedule: "Jun–Nov 2026", outcomes: "Six municipal planning units publish baseline maps and a shared data inventory.",
    attachments: ["Project design.pdf", "Equipment list.xlsx", "Work plan.pdf"], reviewerNote: "",
    original: { budget: 1275000, schedule: "Jun–Nov 2026", objective: "Equip planning teams with updated geospatial tools and a shared provincial data workflow." },
  },
  {
    id: "PPDO-2026-009", title: "Youth Leadership and Civic Participation Camp", type: "Training Design",
    status: "Approved", owner: "Ramon C. Villanueva", submitted: "2026-11-08", district: "Padada",
    budget: 315000, objective: "Strengthen youth leaders' capacity to participate in local governance and community action.",
    schedule: "Apr 28–30, 2026", outcomes: "40 youth leaders develop a community action plan with local partners.",
    attachments: ["Camp design.pdf", "Facilitator profiles.pdf"], reviewerNote: "",
    original: { budget: 315000, schedule: "Apr 28–30, 2026", objective: "Strengthen youth leaders' capacity to participate in local governance and community action." },
  },
  {
    id: "PPDO-2026-008", title: "Agricultural Value Chain Consultation", type: "Activity Design",
    status: "Approved", owner: "Joel P. Mendoza", submitted: "2026-11-05", district: "Malalag",
    budget: 426000, objective: "Bring farmers, processors, and local government partners together to identify market bottlenecks.",
    schedule: "Apr 15–17, 2026", outcomes: "One provincial value-chain action matrix validated by 60 participants.",
    attachments: ["Consultation plan.pdf", "Budget detail.xlsx"], reviewerNote: "",
    original: { budget: 426000, schedule: "Apr 15–17, 2026", objective: "Bring farmers, processors, and local government partners together to identify market bottlenecks." },
  },
  {
    id: "PPDO-2026-007", title: "Municipal Climate Risk Mapping and Adaptation Plan", type: "Project Design",
    status: "Pending Review", owner: "Ana M. Cordero", submitted: "2026-12-20", district: "Santa Cruz",
    budget: 795000, objective: "Map climate exposure for priority communities and prepare practical municipal adaptation actions.",
    schedule: "Jun–Oct 2026", outcomes: "Three municipal risk maps and a prioritized adaptation investment plan.",
    attachments: ["Climate risk concept.pdf", "Municipal data inventory.xlsx"], reviewerNote: "",
    original: { budget: 795000, schedule: "Jun–Oct 2026", objective: "Map climate exposure for priority communities and prepare practical municipal adaptation actions." },
  },
];

const defaultReferences: ReferenceData = {
  designTypes: designTypes.map((name) => ({ name, enabled: true })),
  requirements: {
    "Project Design": [
      { id: "project-brief", label: "Project rationale and target beneficiaries are defined", enabled: true },
      { id: "project-cost", label: "Itemized cost estimates are attached", enabled: true },
      { id: "project-workplan", label: "Implementation schedule and milestones are included", enabled: true },
    ],
    "Activity Design": [
      { id: "activity-objectives", label: "Activity objectives and participant profile are clear", enabled: true },
      { id: "activity-program", label: "Session program or activity flow is attached", enabled: true },
      { id: "activity-budget", label: "Budget breakdown is provided", enabled: true },
    ],
    "Training Design": [
      { id: "training-need", label: "Training needs and learning outcomes are specified", enabled: true },
      { id: "training-method", label: "Facilitation methods and assessment are described", enabled: true },
      { id: "training-profile", label: "Trainer and participant profiles are identified", enabled: true },
    ],
  },
  varianceCategories: [
    { name: "Cost escalation", enabled: true }, { name: "Scope adjustment", enabled: true },
    { name: "Schedule extension", enabled: true }, { name: "Unforeseen condition", enabled: true },
  ],
};

function seedData(): AppData {
  return {
    records: seedRecords,
    variances: [{
      id: "VAR-2026-003", designId: "PPDO-2026-014", designTitle: seedRecords[0].title,
      owner: "Maria L. Santos", allotted: 4850000, expenses: 5092500, timeframe: "2-week extension",
      justification: "Unexpected rainfall delayed site preparation. Additional hauling and drainage work are required to maintain the approved quality standard.",
      category: "Unforeseen condition", status: "Pending Review", submitted: "2026-12-19", reviewerNote: "",
    }],
    archived: [],
    references: defaultReferences,
    audit: [
      { id: "log-1", time: "2026-04-19T08:42:00.000Z", role: "Design Submitter", action: "Submitted variance request", target: "VAR-2026-003" },
      { id: "log-2", time: "2026-04-18T14:15:00.000Z", role: "Design Submitter", action: "Submitted design for review", target: "PPDO-2026-010" },
      { id: "log-3", time: "2026-04-17T09:30:00.000Z", role: "Admin Reviewer", action: "Approved design", target: "PPDO-2026-009" },
      { id: "log-4", time: "2026-04-16T16:05:00.000Z", role: "Admin Reviewer", action: "Returned design for correction", target: "PPDO-2026-012" },
    ],
    snapshots: [],
  };
}

function loadData(): AppData {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return seedData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!Array.isArray(parsed.records) || !parsed.references || !Array.isArray(parsed.audit)) {
      console.error("Saved PPDO demo data has an invalid shape; loading the sample records instead.");
      return seedData();
    }
    return { ...seedData(), ...parsed };
  } catch (error) {
    console.error("Unable to read saved PPDO demo data from this browser session; loading the sample records instead.", error);
    return seedData();
  }
}

function loadRole(): Role {
  try {
    const saved = sessionStorage.getItem(ROLE_STORAGE_KEY);
    if (saved === "Public" || saved === "Design Submitter" || saved === "Admin Reviewer" || saved === "Super Admin") return saved;
  } catch (error) {
    console.error("Unable to read the saved PPDO demo role.", error);
  }
  return "Public";
}

const money = (amount: number) => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 }).format(amount);
const shortDate = (date: string) => new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", year: "numeric" }).format(new Date(date));
const initial = (name: string) => name.split(" ").map((part) => part[0]).slice(0, 2).join("");

const navByRole: Record<PortalRole, { label: Page; title: string; icon: typeof LayoutDashboard; badge?: "pendingDesigns" | "pendingVariances" }[]> = {
  "Design Submitter": [
    { label: "Overview", title: "My Dashboard", icon: LayoutDashboard },
    { label: "My submissions", title: "My Submissions", icon: FileText },
    { label: "Submit design", title: "Submit New Design", icon: FilePlus2 },
    { label: "Variance requests", title: "File Variance Request", icon: ArrowLeftRight },
    { label: "Revision History", title: "Revision History", icon: History },
    { label: "Checklist guide", title: "Checklist Guide", icon: ListChecks },
  ],
  "Admin Reviewer": [
    { label: "Overview", title: "Dashboard", icon: LayoutDashboard },
    { label: "Descriptive analytics", title: "Analytics", icon: BarChart3 },
    { label: "Review queue", title: "Designs", icon: FileText },
    { label: "Variance triage", title: "Variance Triage", icon: ArrowLeftRight, badge: "pendingVariances" },
    { label: "Needs review", title: "Needs Review", icon: ClipboardCheck, badge: "pendingDesigns" },
    { label: "Reports", title: "Reports", icon: Activity },
    { label: "Submitters", title: "Submitters", icon: Users },
    { label: "Approved archive", title: "Approved Archive", icon: Archive },
  ],
  "Super Admin": [
    { label: "Overview", title: "System Overview", icon: LayoutDashboard },
    { label: "Reference data", title: "Reference Data", icon: Settings2 },
    { label: "Design checklists", title: "Design Checklists", icon: ListChecks },
    { label: "Variance categories", title: "Variance Categories", icon: ArrowLeftRight },
    { label: "Database backups", title: "Database Backups", icon: Archive },
    { label: "Audit trail", title: "Audit Trail", icon: ShieldCheck },
  ],
};

const roleDisplay: Record<Role, string> = {
  Public: "Public Landing Portal",
  "Design Submitter": "Design Submitter Portal",
  "Admin Reviewer": "PPDO Admin Reviewer Portal",
  "Super Admin": "Super Admin Portal",
};
const portalRoles: PortalRole[] = ["Design Submitter", "Admin Reviewer", "Super Admin"];
const firstPageByRole: Record<Role, Page> = {
  Public: "Public Landing",
  "Design Submitter": "Overview",
  "Admin Reviewer": "Overview",
  "Super Admin": "Overview",
};
const pageLabels: Record<Page, string> = {
  "Public Landing": "Public Landing Portal",
  Overview: "Overview",
  "My submissions": "My Submissions",
  "Submit design": "New Design Submission",
  "Variance requests": "File Variance Request",
  "Revision History": "Revision History",
  "Review queue": "Review Queue",
  "Variance triage": "Variance Triage",
  "Descriptive analytics": "Descriptive Analytics",
  "Approved archive": "Approved Archive",
  "Decision support": "Decision Support",
  "Reference data": "Reference Data Configuration",
  "Backup & archive": "Backup and Archive",
  "Audit trail": "System Audit Trail",
  "Needs review": "Needs Review",
  Reports: "Reports",
  Submitters: "Submitters",
  "Checklist guide": "Checklist Guide",
  "Design checklists": "Design Checklists",
  "Variance categories": "Variance Categories",
  "Database backups": "Database Backups",
};

function StatusBadge({ status }: { status: Status }) {
  const styles: Record<Status, string> = {
    Approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    "Pending Review": "bg-amber-50 text-amber-800 ring-amber-200",
    "Returned for Correction": "bg-orange-50 text-orange-800 ring-orange-200",
    Rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  };
  const Icon = status === "Approved" ? CheckCircle2 : status === "Rejected" ? XCircle : status === "Pending Review" ? Clock3 : Info;
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${styles[status]}`}><Icon size={12} />{status}</span>;
}

function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 3200);
    return () => window.clearTimeout(timer);
  }, [message, onClose]);
  return <div className="toast-enter fixed bottom-5 right-5 z-[80] flex max-w-sm items-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300"><Check size={16} /></span><span className="min-w-0 flex-1 break-words">{message}</span><button aria-label="Dismiss notification" onClick={onClose} className="shrink-0 text-slate-400 hover:text-white"><X size={15} /></button></div>;
}

function Modal({ title, subtitle, onClose, children, wide = false }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-2 backdrop-blur-[2px] sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className={`modal-enter max-h-[92vh] w-full overflow-y-auto rounded-2xl bg-white shadow-2xl ${wide ? "max-w-5xl" : "max-w-2xl"}`}>
      <header className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-6 py-5">
        <div><h2 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h2>{subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}</div>
        <button onClick={onClose} aria-label="Close dialog" className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
      </header>
      <div className="px-6 py-5">{children}</div>
    </section>
  </div>;
}

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">{label}</span>{children}{hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}</label>;
}

const inputClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function App() {
  const [data, setData] = useState<AppData>(loadData);
  const [role, setRole] = useState<Role>(loadRole);
  const [page, setPage] = useState<Page>(() => firstPageByRole[role]);
  const [toastMessage, setToastMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All statuses");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [readAuditCount, setReadAuditCount] = useState(() => data.audit.length);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [liveDemoActive, setLiveDemoActive] = useState(false);
  const [simulationCount, setSimulationCount] = useState(0);
  const [reviewTarget, setReviewTarget] = useState<{ kind: "design" | "variance"; id: string } | null>(null);
  const [showVarianceForm, setShowVarianceForm] = useState(false);
  const [showNewDesign, setShowNewDesign] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<DesignRecord | null>(null);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [newRequirement, setNewRequirement] = useState<Record<string, string>>({});
  const [newCategory, setNewCategory] = useState("");
  const [newType, setNewType] = useState("");
  const [formType, setFormType] = useState<DesignType>("Project Design");
  const [formChecks, setFormChecks] = useState<Record<string, boolean>>({});
  const [formFiles, setFormFiles] = useState<string[]>([]);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDistrict, setDraftDistrict] = useState("");
  const [draftBudget, setDraftBudget] = useState("");
  const [draftObjective, setDraftObjective] = useState("");
  const [draftSchedule, setDraftSchedule] = useState("");
  const [draftOutcomes, setDraftOutcomes] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [varianceDraft, setVarianceDraft] = useState({ designId: "", allotted: "", expenses: "", timeframe: "", justification: "", category: "" });

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error("Unable to save PPDO demo data to this browser session.", error);
      setToastMessage("Unable to persist this change in the browser session.");
    }
  }, [data]);
  useEffect(() => {
    try {
      sessionStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch (error) {
      console.error("Unable to save the active PPDO demo role to this browser session.", error);
      setToastMessage("Unable to save the active role in the browser session.");
    }
  }, [role]);
  const notify = (message: string) => setToastMessage(message);
  const logAction = (action: string, target: string, actor = role) => {
    setData((current) => ({ ...current, audit: [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, time: new Date().toISOString(), role: actor, action, target }, ...current.audit] }));
  };
  const changePage = (next: Page) => {
    setPage(next);
    setMobileMenuOpen(false);
    setSearch("");
    setFilterStatus(next === "Needs review" ? "Pending Review" : "All statuses");
    logAction("Opened workspace page", next);
    notify(`Opened ${next}`);
  };
  const changeRole = (next: Role) => {
    setRole(next);
    setPage(firstPageByRole[next]);
    setReviewTarget(null);
    setSelectedRecord(null);
    setShowNewDesign(false);
    setShowVarianceForm(false);
    resetDesignForm();
    logAction("Switched role portal", next, next);
    notify(`Switched to ${roleDisplay[next]}`);
  };
  const activeTypes = data.references.designTypes.filter((item) => item.enabled);
  const approvedRecords = data.records.filter((record) => record.status === "Approved");
  const pendingVariances = data.variances.filter((variance) => variance.status === "Pending Review");
  const pendingDesigns = data.records.filter((record) => record.status === "Pending Review");
  const unreadCount = Math.max(0, data.audit.length - readAuditCount);
  const simulateOneSubmission = () => {
    const addVariance = simulationCount % 2 === 1 && approvedRecords.length > 0;
    if (addVariance) {
      const baseline = approvedRecords[0];
      const nextNumber = Math.max(0, ...data.variances.map((item) => Number(item.id.split("-").pop()) || 0)) + 1;
      const variance: Variance = {
        id: `VAR-${new Date().getFullYear()}-${String(nextNumber).padStart(3, "0")}`,
        designId: baseline.id,
        designTitle: baseline.title,
        owner: baseline.owner,
        allotted: baseline.budget,
        expenses: Math.round(baseline.budget * 1.04),
        timeframe: "1-week extension",
        justification: "Seasonal rainfall affected the planned field schedule. The revised timeframe preserves the approved project outcomes.",
        category: data.references.varianceCategories.find((item) => item.enabled)?.name ?? "Schedule extension",
        status: "Pending Review",
        submitted: new Date().toISOString().slice(0, 10),
        reviewerNote: "",
      };
      setData((current) => ({ ...current, variances: [variance, ...current.variances] }));
      logAction("Simulated variance submission", variance.id);
      setSimulationCount((count) => count + 1);
      notify(`${variance.id} added to the live review queue`);
      return;
    }

    const nextNumber = Math.max(0, ...[...data.records, ...data.archived].map((item) => Number(item.id.split("-").pop()) || 0)) + 1;
    const record: DesignRecord = {
      id: `PPDO-${new Date().getFullYear()}-${String(nextNumber).padStart(3, "0")}`,
      title: "Barangay Access and Drainage Improvement Plan",
      type: "Project Design",
      status: "Pending Review",
      owner: "Demo Planning Office",
      submitted: new Date().toISOString().slice(0, 10),
      district: "Digos City",
      budget: 680000,
      objective: "Improve access and reduce localized flooding around priority community facilities.",
      schedule: "January to June 2027",
      outcomes: "Priority drainage improvements completed and community access maintained during heavy rainfall.",
      attachments: ["Project brief.pdf", "Cost estimates.xlsx"],
      reviewerNote: "",
      original: { budget: 680000, schedule: "January to June 2027", objective: "Improve access and reduce localized flooding around priority community facilities.", outcomes: "Priority drainage improvements completed and community access maintained during heavy rainfall." },
    };
    setData((current) => ({ ...current, records: [record, ...current.records] }));
    logAction("Simulated design submission", record.id);
    setSimulationCount((count) => count + 1);
    notify(`${record.id} added to the live review queue`);
  };
  const startLiveDemo = () => {
    if (liveDemoActive) {
      setLiveDemoActive(false);
      logAction("Paused live update demo", "Dashboard");
      notify("Live update demo paused");
      return;
    }
    setLiveDemoActive(true);
    simulateOneSubmission();
    logAction("Started live update demo", "Dashboard");
    notify("Live update demo started. New sample items arrive every 30 seconds.");
  };

  const resetDemo = () => {
    const resetActor = role;
    const base = seedData();
    const resetEvent: AuditEntry = {
      id: `reset-${Date.now()}`,
      time: new Date().toISOString(),
      role: resetActor,
      action: "Reset demo data",
      target: "All demo records",
    };
    setData({ ...base, audit: [resetEvent, ...base.audit] });
    setRole("Public");
    setPage("Public Landing");
    setSearch("");
    setFilterStatus("All statuses");
    setReviewTarget(null);
    setSelectedRecord(null);
    setShowNewDesign(false);
    setShowVarianceForm(false);
    setShowResetConfirm(false);
    setLiveDemoActive(false);
    resetDesignForm();
    notify("Demo data reset to the original sample records");
  };

  useEffect(() => {
    if (!liveDemoActive) return;
    const intervalId = window.setInterval(simulateOneSubmission, 30000);
    return () => window.clearInterval(intervalId);
  }, [liveDemoActive, data.records, data.variances, data.archived, data.references.varianceCategories, simulationCount]);

  const openNewDesign = () => {
    if (activeTypes.length === 0) { notify("No active design types are available. Ask the Super Admin to enable one."); return; }
    setEditingRecordId(null);
    resetDesignForm();
    setFormType(activeTypes[0].name);
    setShowNewDesign(true);
    setFormChecks({});
    setFormFiles([]);
    logAction("Opened new design form", "New submission");
    notify("New design form opened");
  };
  const openRevision = (record: DesignRecord) => {
    setEditingRecordId(record.id);
    setFormType(record.type);
    setDraftTitle(record.title);
    setDraftDistrict(record.district);
    setDraftBudget(String(record.budget));
    setDraftObjective(record.objective);
    setDraftSchedule(record.schedule);
    setDraftOutcomes(record.outcomes);
    setFormFiles(record.attachments);
    setFormChecks(Object.fromEntries((data.references.requirements[record.type] ?? []).filter((item) => item.enabled).map((item) => [item.id, record.checklist?.[item.id] ?? true])));
    setShowNewDesign(true);
    logAction("Opened revision editor", record.id);
    notify(`Editing revision for ${record.id}`);
  };
  const resetDesignForm = () => {
    setEditingRecordId(null); setDraftTitle(""); setDraftDistrict(""); setDraftBudget(""); setDraftObjective(""); setDraftSchedule(""); setDraftOutcomes(""); setFormChecks({}); setFormFiles([]);
  };
  const requirements = (data.references.requirements[formType] ?? []).filter((item) => item.enabled);
  const missingItems = [
    !draftTitle.trim() && "Design title",
    !draftDistrict.trim() && "Location / district",
    (!draftBudget || Number(draftBudget) <= 0) && "Valid proposed budget",
    !draftObjective.trim() && "Project objective",
    !draftSchedule.trim() && "Implementation timeframe",
    !draftOutcomes.trim() && "Expected outcomes",
    formFiles.length === 0 && "At least one mock attachment",
    ...requirements.filter((requirement) => !formChecks[requirement.id]).map((requirement) => requirement.label),
  ].filter(Boolean) as string[];

  const submitDesign = (event: FormEvent) => {
    event.preventDefault();
    if (missingItems.length) { notify(`Submission incomplete: ${missingItems[0]} is required`); return; }
    if (editingRecordId) {
      const current = data.records.find((record) => record.id === editingRecordId);
      if (!current) { notify("This design is no longer available for revision"); return; }
      const revised: DesignRecord = {
        ...current,
        title: draftTitle.trim(),
        type: formType,
        status: "Pending Review",
        submitted: new Date().toISOString().slice(0, 10),
        district: draftDistrict.trim(),
        budget: Number(draftBudget),
        objective: draftObjective.trim(),
        schedule: draftSchedule.trim(),
        outcomes: draftOutcomes.trim(),
        attachments: formFiles,
        reviewerNote: "",
        checklist: formChecks,
        version: (current.version ?? 1) + 1,
      };
      setData((state) => ({ ...state, records: state.records.map((record) => record.id === editingRecordId ? revised : record) }));
      logAction("Resubmitted revised design", editingRecordId);
      setShowNewDesign(false);
      resetDesignForm();
      setPage("Revision History");
      notify(`${editingRecordId} resubmitted for review`);
      return;
    }
    const nextDesignNumber = Math.max(0, ...[...data.records, ...data.archived].map((record) => Number(record.id.split("-").pop()) || 0)) + 1;
    const id = `PPDO-${new Date().getFullYear()}-${String(nextDesignNumber).padStart(3, "0")}`;
    const record: DesignRecord = {
      id, title: draftTitle.trim(), type: formType, status: "Pending Review", owner: "Maria L. Santos",
      submitted: new Date().toISOString().slice(0, 10), district: draftDistrict.trim(), budget: Number(draftBudget),
      objective: draftObjective.trim(), schedule: draftSchedule.trim(), outcomes: draftOutcomes.trim(),
      attachments: formFiles, reviewerNote: "", checklist: formChecks, version: 1,
      original: { budget: Number(draftBudget), schedule: draftSchedule.trim(), objective: draftObjective.trim(), outcomes: draftOutcomes.trim() },
    };
    setData((current) => ({ ...current, records: [record, ...current.records] }));
    logAction("Submitted design for review", id);
    setShowNewDesign(false); resetDesignForm(); setPage("My submissions");
    notify(`${id} submitted for review`);
  };

  const submitVariance = (event: FormEvent) => {
    event.preventDefault();
    const linked = data.records.find((record) => record.id === varianceDraft.designId && record.status === "Approved");
    if (!linked || !varianceDraft.allotted || !varianceDraft.expenses || Number(varianceDraft.allotted) <= 0 || Number(varianceDraft.expenses) <= 0 || !varianceDraft.timeframe.trim() || !varianceDraft.justification.trim() || !varianceDraft.category) {
      notify("Complete every variance field and select an approved design");
      return;
    }
    const nextVarianceNumber = Math.max(0, ...data.variances.map((item) => Number(item.id.split("-").pop()) || 0)) + 1;
    const variance: Variance = {
      id: `VAR-${new Date().getFullYear()}-${String(nextVarianceNumber).padStart(3, "0")}`,
      designId: linked.id, designTitle: linked.title, owner: "Maria L. Santos", allotted: Number(varianceDraft.allotted),
      expenses: Number(varianceDraft.expenses), timeframe: varianceDraft.timeframe.trim(), justification: varianceDraft.justification.trim(),
      category: varianceDraft.category, status: "Pending Review", submitted: new Date().toISOString().slice(0, 10), reviewerNote: "",
    };
    setData((current) => ({ ...current, variances: [variance, ...current.variances] }));
    logAction("Submitted variance request", variance.id);
    setShowVarianceForm(false);
    setVarianceDraft({ designId: "", allotted: "", expenses: "", timeframe: "", justification: "", category: "" });
    notify(`${variance.id} submitted for review`);
  };

  const performReview = (kind: "design" | "variance", id: string, status: Status) => {
    if ((status === "Returned for Correction" || status === "Rejected") && !reviewComment.trim()) {
      notify("Add a reviewer note before returning or rejecting");
      return;
    }
    if (kind === "design") {
      setData((current) => ({ ...current, records: current.records.map((record) => record.id === id ? { ...record, status, reviewerNote: reviewComment.trim() } : record) }));
    } else {
      setData((current) => ({ ...current, variances: current.variances.map((variance) => variance.id === id ? { ...variance, status, reviewerNote: reviewComment.trim() } : variance) }));
    }
    logAction(`${status === "Approved" ? "Approved" : status === "Rejected" ? "Rejected" : "Returned"} ${kind}`, id);
    setReviewTarget(null); setReviewComment("");
    notify(`${id} updated to ${status}`);
  };

  const makeBackup = () => {
    const snapshot: Snapshot = { id: `BKP-${Date.now()}`, created: new Date().toISOString(), records: data.records, variances: data.variances };
    setData((current) => ({ ...current, snapshots: [snapshot, ...current.snapshots] }));
    logAction("Created backup snapshot", snapshot.id);
    notify("Backup snapshot created successfully");
  };
  const restoreSnapshot = (snapshot: Snapshot) => {
    setData((current) => ({ ...current, records: snapshot.records, variances: snapshot.variances }));
    logAction("Restored backup snapshot", snapshot.id);
    notify(`Restored snapshot from ${shortDate(snapshot.created)}`);
  };
  const archiveRecord = (record: DesignRecord) => {
    setData((current) => ({ ...current, records: current.records.filter((item) => item.id !== record.id), archived: [record, ...current.archived] }));
    logAction("Archived design record", record.id);
    notify(`${record.id} moved to archive`);
  };
  const restoreArchived = (record: DesignRecord) => {
    setData((current) => ({ ...current, archived: current.archived.filter((item) => item.id !== record.id), records: [record, ...current.records] }));
    logAction("Restored archived design", record.id);
    notify(`${record.id} restored to active records`);
  };
  const filteredRecords = useMemo(() => data.records.filter((record) => {
    const matchesText = `${record.id} ${record.title} ${record.owner} ${record.district}`.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === "All statuses" || record.status === filterStatus;
    return matchesText && matchesStatus;
  }), [data.records, search, filterStatus]);
  const filteredVariances = useMemo(() => data.variances.filter((variance) =>
    `${variance.id} ${variance.designId} ${variance.designTitle} ${variance.owner} ${variance.category}`.toLowerCase().includes(search.toLowerCase()),
  ), [data.variances, search]);
  const globalSearchResults = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return [];
    const designs = data.records.filter((record) => `${record.id} ${record.title} ${record.owner} ${record.district}`.toLowerCase().includes(query))
      .map((record) => ({ kind: "design" as const, id: record.id, title: record.title, detail: `${record.id} · ${record.district}`, record }));
    const variances = data.variances.filter((item) => `${item.id} ${item.designId} ${item.designTitle} ${item.owner} ${item.category}`.toLowerCase().includes(query))
      .map((variance) => ({ kind: "variance" as const, id: variance.id, title: variance.designTitle, detail: `${variance.id} · ${variance.category}`, variance }));
    return [...designs, ...variances].slice(0, 6);
  }, [data.records, data.variances, search]);

  const pageTitle = pageLabels[page];
  const pageDescription: Record<Page, string> = {
    "Public Landing": "Select a portal to continue.",
    Overview: role === "Design Submitter" ? "Track your designs and next steps." : role === "Admin Reviewer" ? "Review provincial submissions and outstanding decisions." : "Manage references, data backups, and system history.",
    "My submissions": "Monitor the progress of your submitted designs.",
    "Submit design": "Prepare a complete design package for review.",
    "Variance requests": "Track requests linked to your approved designs.",
    "Revision History": "Review feedback and resubmit updated designs.",
    "Review queue": "Assess submitted designs and provide clear decisions.",
    "Variance triage": "Review requests for budget or timeframe changes.",
    "Descriptive analytics": "Explore live portfolio outcomes, design mix, and variance patterns.",
    "Approved archive": "Browse approved design baselines and their linked variance history.",
    "Decision support": "Human-in-the-loop signals for faster, more consistent review.",
    "Reference data": "Configure the options and requirements used across submissions.",
    "Backup & archive": "Create local snapshots and manage archived design records.",
    "Audit trail": "Append-only record of actions performed in this workspace.",
    "Needs review": "Prioritize submitted designs awaiting PPDO review.",
    Reports: "Review portfolio metrics and variance trends.",
    Submitters: "Browse the people and offices represented in this demo data.",
    "Checklist guide": "See the required documents for each design type.",
    "Design checklists": "Manage the documentary requirements used during submission.",
    "Variance categories": "Manage the reason categories available to submitters.",
    "Database backups": "Create snapshots and retrieve archived records.",
  };
  const navigation = role === "Public" ? [] : navByRole[role];
  const personalRecords = data.records.filter((record) => record.owner === "Maria L. Santos");

  return <div className="min-h-screen bg-[#F4F6FA] text-slate-800">
    {role === "Public" ? <RoleLanding onSelectRole={changeRole} onReset={() => { setShowResetConfirm(true); notify("Reset confirmation opened"); }} /> : <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] border-r border-slate-200 bg-white px-4 py-5 lg:flex lg:flex-col">
        <button onClick={() => { setPage(firstPageByRole[role]); logAction("Opened portal home", roleDisplay[role]); notify(`Opened ${roleDisplay[role]}`); }} className="mb-8 flex items-center gap-3 px-2 text-left">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-[#1D4ED8]"><Landmark size={19} /></span>
          <span><span className="block text-[14px] font-bold tracking-tight text-slate-900">PPDO</span><span className="mt-0.5 block text-[10px] text-slate-500">Design Management System</span></span>
        </button>
        <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.13em] text-slate-400">Workspace</div>
        <nav className="space-y-1">
          {navigation.map(({ label, title, icon: Icon, badge }) => {
            const badgeCount = badge === "pendingDesigns" ? pendingDesigns.length : badge === "pendingVariances" ? pendingVariances.length : 0;
            return <button key={label} onClick={() => changePage(label)} className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition ${page === label ? "bg-[#1D4ED8] text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}><Icon size={17} strokeWidth={page === label ? 2.2 : 1.8} /><span className="flex-1">{title}</span>{badge && badgeCount > 0 && <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${page === label ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"}`}>{badgeCount}</span>}</button>;
          })}
        </nav>
        <div className="mt-auto border-t border-slate-100 pt-4">
          <div className="mb-3 flex items-center gap-2.5 px-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-800">{initial(role === "Design Submitter" ? "Maria Santos" : role === "Admin Reviewer" ? "Lourdes Reyes" : "Paolo Dizon")}</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{role === "Design Submitter" ? "Maria L. Santos" : role === "Admin Reviewer" ? "Lourdes A. Reyes" : "Paolo R. Dizon"}</span><span className="block truncate text-[10px] text-slate-400">{role === "Admin Reviewer" ? "PPDO Evaluator · Admin" : roleDisplay[role]}</span></span>
          </div>
          <button onClick={() => { setRole("Public"); setPage("Public Landing"); setNotificationsOpen(false); logAction("Logged out to role selection", roleDisplay[role]); notify("Returned to role selection"); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"><LogOut size={15} />Log out</button>
          <p className="mt-3 px-3 text-[10px] text-slate-400">Capstone prototype · sample data</p>
        </div>
      </aside>

      {mobileMenuOpen && <div className="fixed inset-0 z-40 lg:hidden">
        <button aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} className="absolute inset-0 bg-slate-950/45 backdrop-blur-[1px]" />
        <aside className="mobile-drawer absolute inset-y-0 left-0 flex w-[min(86vw,300px)] flex-col border-r border-slate-200 bg-white px-4 py-5 shadow-2xl">
          <div className="mb-6 flex items-center justify-between">
            <button onClick={() => { setPage(firstPageByRole[role]); setMobileMenuOpen(false); }} className="flex items-center gap-3 text-left">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-[#1D4ED8]"><Landmark size={19} /></span>
              <span><span className="block text-[14px] font-bold tracking-tight text-slate-900">PPDO</span><span className="mt-0.5 block text-[10px] text-slate-500">Design Management System</span></span>
            </button>
            <button aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} className="touch-target rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
          </div>
          <nav className="space-y-1 overflow-y-auto">
            {navigation.map(({ label, title, icon: Icon, badge }) => {
              const badgeCount = badge === "pendingDesigns" ? pendingDesigns.length : badge === "pendingVariances" ? pendingVariances.length : 0;
              return <button key={label} onClick={() => changePage(label)} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium ${page === label ? "bg-[#1D4ED8] text-white" : "text-slate-600 hover:bg-slate-100"}`}><Icon size={17} /><span className="flex-1">{title}</span>{badge && badgeCount > 0 && <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${page === label ? "bg-white/20" : "bg-amber-100 text-amber-800"}`}>{badgeCount}</span>}</button>;
            })}
          </nav>
          <div className="mt-auto border-t border-slate-100 pt-4">
            <label className="mb-3 block"><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-slate-400">Switch portal</span><select aria-label="Switch portal" value={role} onChange={(event) => { const nextRole = portalRoles.find((item) => item === event.target.value); if (nextRole) changeRole(nextRole); setMobileMenuOpen(false); }} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700">{portalRoles.map((item) => <option key={item} value={item}>{roleDisplay[item]}</option>)}</select></label>
            <button onClick={() => { setShowResetConfirm(true); setMobileMenuOpen(false); notify("Reset confirmation opened"); }} className="touch-target flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"><Settings2 size={15} />Reset demo data</button>
            <button onClick={() => { setRole("Public"); setPage("Public Landing"); setMobileMenuOpen(false); setNotificationsOpen(false); logAction("Logged out to role selection", roleDisplay[role]); notify("Returned to role selection"); }} className="touch-target flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"><LogOut size={15} />Log out</button>
          </div>
        </aside>
      </div>}

      <main className="min-w-0 flex-1 lg:ml-[240px]">
        <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 md:gap-4 md:px-7">
          <button onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation" className="touch-target shrink-0 rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={20} /></button>
          <div className="hidden text-xs text-slate-400 sm:block">PPDO workspace <ChevronRight className="mx-1 inline" size={12} /> <span className="font-medium text-slate-700">{pageLabels[page]}</span></div>
          <div className="relative min-w-0 flex-1 sm:max-w-md"><label className="relative block"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search..." className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" /></label>
            {search.trim() && <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">{globalSearchResults.length ? globalSearchResults.map((item) => <button key={`${item.kind}-${item.id}`} onClick={() => { setSearch(""); if (item.kind === "design") { if (role === "Admin Reviewer") { setReviewTarget({ kind: "design", id: item.id }); setReviewComment(""); logAction("Opened design review from search", item.id); } else { setSelectedRecord(item.record); logAction("Opened design details from search", item.id); } } else { setReviewTarget({ kind: "variance", id: item.id }); setReviewComment(""); logAction("Opened variance details from search", item.id); } notify(`${item.id} opened`); }} className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-slate-50"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">{item.kind === "design" ? <FileText size={15} /> : <ArrowLeftRight size={15} />}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{item.title}</span><span className="mt-1 block text-[10px] text-slate-400">{item.detail}</span></span></button>) : <div className="px-4 py-3 text-xs text-slate-500">No matching records</div>}</div>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button onClick={() => { setNotificationsOpen((open) => !open); if (!notificationsOpen) setReadAuditCount(data.audit.length); }} aria-label="Notifications" className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100"><Bell size={17} />{unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white">{unreadCount}</span>}</button>
            {notificationsOpen && <div className="absolute right-3 top-[60px] z-40 w-[calc(100vw-24px)] max-w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl sm:right-52 sm:w-80"><div className="mb-2 flex items-center justify-between"><span className="text-xs font-semibold text-slate-800">Recent activity</span><button onClick={() => { setReadAuditCount(data.audit.length); notify("Notifications marked as read"); }} className="text-[10px] font-semibold text-blue-700">Mark read</button></div>{data.audit.slice(0, 4).map((entry) => <div key={entry.id} className="border-t border-slate-100 py-2"><div className="text-[11px] font-medium text-slate-700">{entry.action}</div><div className="mt-0.5 text-[10px] text-slate-400">{entry.target} · {new Date(entry.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div></div>)}</div>}
            <span className="hidden h-7 w-px bg-slate-200 md:block" />
            <select aria-label="Switch portal" value={role} onChange={(event) => { const nextRole = portalRoles.find((item) => item === event.target.value); if (nextRole) changeRole(nextRole); }} className="hidden max-w-[155px] rounded-full border border-slate-200 bg-white px-3 py-2 text-[10px] font-semibold text-slate-600 outline-none focus:border-blue-400 md:block">{portalRoles.map((item) => <option key={item} value={item}>{roleDisplay[item]}</option>)}</select>
            <button onClick={() => { setShowResetConfirm(true); notify("Reset confirmation opened"); }} className="hidden rounded-full border border-slate-200 px-2.5 py-2 text-[9px] font-semibold text-slate-600 hover:bg-slate-50 md:block sm:px-3 sm:text-[10px]"><span className="md:hidden">Reset</span><span className="hidden md:inline">Reset demo data</span></button>
            <span className="hidden max-w-[130px] text-right lg:block"><span className="block truncate text-[10px] font-semibold text-slate-700">{role === "Design Submitter" ? "Maria L. Santos" : role === "Admin Reviewer" ? "Lourdes A. Reyes" : "Paolo R. Dizon"}</span><span className="block truncate text-[9px] text-slate-400">{role === "Admin Reviewer" ? "PPDO Evaluator · Admin" : roleDisplay[role]}</span></span>
            <span className="hidden h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-800 sm:flex">{initial(role === "Design Submitter" ? "Maria Santos" : role === "Admin Reviewer" ? "Lourdes Reyes" : "Paolo Dizon")}</span>
          </div>
        </header>

        <div className="border-b border-slate-200/70 bg-white px-4 py-2 lg:hidden">
          <div className="flex gap-2 overflow-x-auto">{navigation.map(({ label, title }) => <button key={label} onClick={() => changePage(label)} className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium ${page === label ? "bg-[#1D4ED8] text-white" : "bg-slate-50 text-slate-500"}`}>{title}</button>)}<button onClick={() => { const previousRole = role; setRole("Public"); setPage("Public Landing"); logAction("Logged out to role selection", roleDisplay[previousRole]); notify("Returned to role selection"); }} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500"><LogOut size={13} />Log out</button></div>
        </div>

        <div className="mx-auto max-w-[1500px] px-3 py-5 sm:px-5 md:px-8 md:py-8">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.12em] text-[#254e79]"><span className="h-1.5 w-1.5 rounded-full bg-[#416a96]" />{roleDisplay[role]}</div>
              <h1 className="text-[25px] font-semibold tracking-[-.035em] text-slate-900">{pageTitle}</h1>
              <p className="mt-1 text-[13px] text-slate-500">{pageDescription[page]}</p>
            </div>
            {role === "Design Submitter" && (page === "My submissions" || page === "Submit design") && <button onClick={openNewDesign} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#16355c] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#102b4b]"><Plus size={16} />New design submission</button>}
            {role === "Design Submitter" && page === "Variance requests" && <button onClick={() => { setShowVarianceForm(true); logAction("Opened variance request form", "New variance"); notify("Variance request form opened"); }} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#16355c] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#102b4b]"><Plus size={16} />Submit variance request</button>}
            {role === "Super Admin" && page === "Backup & archive" && <button onClick={makeBackup} className="inline-flex items-center gap-2 rounded-lg bg-[#16355c] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#102b4b]"><Archive size={15} />Create backup</button>}
          </div>

          {page !== "Overview" && <PortalKpis role={role} records={data.records} variances={data.variances} references={data.references} snapshots={data.snapshots} auditCount={data.audit.length} />}
          {(page === "Overview" || page === "Decision support") && <Overview role={role} data={data} pendingVariances={pendingVariances} onNavigate={changePage} onSimulate={simulateOneSubmission} liveDemoActive={liveDemoActive} onToggleLiveDemo={startLiveDemo} />}
          {(page === "My submissions" || page === "Review queue" || page === "Needs review") && <DesignTable records={page === "Needs review" ? filteredRecords.filter((record) => record.status === "Pending Review") : role === "Design Submitter" ? personalRecords : filteredRecords} search={search} setSearch={setSearch} filterStatus={filterStatus} setFilterStatus={setFilterStatus} onOpen={(record) => { if (role === "Admin Reviewer") { setReviewTarget({ kind: "design", id: record.id }); setReviewComment(""); logAction("Opened design review", record.id); notify(`Reviewing ${record.id}`); } else { setSelectedRecord(record); logAction("Opened design details", record.id); notify(`${record.id} details opened`); } }} onReview={(record) => { setReviewTarget({ kind: "design", id: record.id }); setReviewComment(""); logAction("Opened design review", record.id); notify(`Reviewing ${record.id}`); }} role={role} />}
          {page === "Submit design" && <SubmissionLanding records={personalRecords} onCreate={openNewDesign} onOpen={(record) => { setSelectedRecord(record); logAction("Opened design details", record.id); notify(`${record.id} details opened`); }} />}
          {page === "Revision History" && <RevisionHistory records={personalRecords} onOpen={(record) => { setSelectedRecord(record); logAction("Opened revision details", record.id); notify(`${record.id} revision history opened`); }} onRevise={openRevision} />}
          {(page === "Variance requests" || page === "Variance triage") && <VarianceTable variances={role === "Design Submitter" ? filteredVariances.filter((item) => item.owner === "Maria L. Santos") : page === "Variance triage" ? filteredVariances.filter((item) => item.status === "Pending Review") : filteredVariances} onReview={(variance) => { setReviewTarget({ kind: "variance", id: variance.id }); setReviewComment(""); logAction("Opened variance review", variance.id); notify(`Reviewing ${variance.id}`); }} onNew={() => { setShowVarianceForm(true); logAction("Opened variance request form", "New variance"); notify("Variance request form opened"); }} role={role} />}
          {(page === "Descriptive analytics" || page === "Reports") && <AnalyticsPage records={data.records} variances={data.variances} />}
          {page === "Approved archive" && <ApprovedArchive records={data.records.filter((record) => record.status === "Approved")} variances={data.variances} onOpen={(record) => { setSelectedRecord(record); notify(`${record.id} archive record opened`); }} />}
          {(page === "Reference data" || page === "Design checklists" || page === "Variance categories") && <ReferenceManager references={data.references} setReferences={(references) => setData((current) => ({ ...current, references }))} newRequirement={newRequirement} setNewRequirement={setNewRequirement} newCategory={newCategory} setNewCategory={setNewCategory} newType={newType} setNewType={setNewType} onRenameType={(oldName, newName) => setData((current) => ({ ...current, records: current.records.map((record) => record.type === oldName ? { ...record, type: newName } : record) }))} onAction={(action, target) => { logAction(action, target); notify(action); }} />}
          {(page === "Backup & archive" || page === "Database backups") && <BackupManager data={data} onBackup={makeBackup} onRestore={restoreSnapshot} onArchive={archiveRecord} onRestoreArchived={restoreArchived} />}
          {page === "Audit trail" && <AuditTrail entries={data.audit} />}
          {page === "Checklist guide" && <ChecklistGuide references={data.references} />}
          {page === "Submitters" && <SubmittersPage records={data.records} />}
        </div>
      </main>
    </div>
    }

    {showNewDesign && <Modal title={editingRecordId ? "Revise design submission" : "New design submission"} subtitle="Complete each section before sending your design to the review queue." onClose={() => { setShowNewDesign(false); resetDesignForm(); notify("Submission form closed"); }} wide>
      <form onSubmit={submitDesign} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-[1.45fr_.9fr]">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Design title *"><input className={inputClass} value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} placeholder="e.g. Municipal land use planning support" /></Field>
              <Field label="Design type *"><select className={inputClass} value={formType} onChange={(event) => { setFormType(event.target.value as DesignType); setFormChecks({}); }} aria-label="Design type">{activeTypes.map((type) => <option key={type.name}>{type.name}</option>)}</select></Field>
              <Field label="Location / district *"><input className={inputClass} value={draftDistrict} onChange={(event) => setDraftDistrict(event.target.value)} placeholder="Municipality or provincial-wide" /></Field>
              <Field label="Proposed budget in PHP *"><input className={`${inputClass} tabular-nums`} type="number" min="1" value={draftBudget} onChange={(event) => setDraftBudget(event.target.value)} placeholder="0.00" /></Field>
            </div>
            <Field label="Project objective *"><textarea className={`${inputClass} min-h-[76px] resize-y`} value={draftObjective} onChange={(event) => setDraftObjective(event.target.value)} placeholder="What need will this design address?" /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Implementation timeframe *"><input className={inputClass} value={draftSchedule} onChange={(event) => setDraftSchedule(event.target.value)} placeholder="e.g. July–October 2026" /></Field>
              <Field label="Expected outcomes *"><textarea className={`${inputClass} min-h-[44px] resize-y`} value={draftOutcomes} onChange={(event) => setDraftOutcomes(event.target.value)} placeholder="Measurable results" /></Field>
            </div>
            <Field label="Mock file attachments *" hint="Local prototype only. Filenames are saved in this browser and no file is uploaded.">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-xs font-medium text-slate-600 transition hover:border-emerald-400 hover:bg-emerald-50/50"><Upload size={15} />Choose supporting files<input className="sr-only" type="file" multiple onChange={(event) => setFormFiles(Array.from(event.target.files ?? []).map((file) => file.name))} /></label>
            </Field>
            {formFiles.length > 0 && <div className="flex flex-wrap gap-2">{formFiles.map((name) => <span key={name} className="flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1.5 text-[11px] text-slate-600"><FileText size={12} />{name}<button type="button" aria-label={`Remove ${name}`} onClick={() => setFormFiles((current) => current.filter((file) => file !== name))} className="ml-1 text-slate-400 hover:text-rose-600"><X size={12} /></button></span>)}</div>}
          </div>
          <aside className="rounded-xl border border-slate-200 bg-[#f8faf8] p-4">
            <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-800"><ListChecks size={16} className="text-emerald-700" />Pre-submission checklist</div>
            <p className="mb-4 text-[11px] leading-relaxed text-slate-500">Confirm each requirement for a {formType.toLowerCase()} before submitting.</p>
            <div className="space-y-2.5">{requirements.map((item) => <label key={item.id} className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-600 hover:border-emerald-300"><input className="mt-0.5 accent-emerald-700" type="checkbox" checked={!!formChecks[item.id]} onChange={(event) => setFormChecks((current) => ({ ...current, [item.id]: event.target.checked }))} />{item.label}</label>)}</div>
            <div className={`mt-4 rounded-lg p-3 ${missingItems.length ? "bg-amber-50" : "bg-emerald-50"}`}>
              <div className={`flex items-center gap-2 text-xs font-semibold ${missingItems.length ? "text-amber-900" : "text-emerald-900"}`}><span className={`h-2 w-2 rounded-full ${missingItems.length ? "bg-amber-400" : "bg-emerald-500"}`} />{missingItems.length ? `${missingItems.length} item${missingItems.length === 1 ? "" : "s"} remaining` : "Ready to submit"}</div>
              {missingItems.length > 0 && <p className="mt-1.5 text-[10px] text-amber-800">First missing item: {missingItems[0]}</p>}
            </div>
          </aside>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => { setShowNewDesign(false); resetDesignForm(); notify("Submission cancelled"); }} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button><button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-[#16355c] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#102b4b]"><FileCheck2 size={15} />{editingRecordId ? "Update and resubmit" : "Submit for review"}</button></div>
      </form>
    </Modal>}

    {showVarianceForm && <Modal title="Submit variance request" subtitle="Request a change to the approved budget or implementation timeframe." onClose={() => { setShowVarianceForm(false); notify("Variance form closed"); }}>
      <form onSubmit={submitVariance} className="space-y-4">
        <Field label="Approved design *"><select className={inputClass} value={varianceDraft.designId} onChange={(event) => {
          const record = approvedRecords.find((item) => item.id === event.target.value);
          setVarianceDraft((current) => ({ ...current, designId: event.target.value, allotted: record ? String(record.budget) : current.allotted }));
        }}><option value="">Select an approved design</option>{approvedRecords.map((record) => <option key={record.id} value={record.id}>{record.id} · {record.title}</option>)}</select></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Allotted budget in PHP *"><input className={`${inputClass} tabular-nums`} type="number" min="1" value={varianceDraft.allotted} onChange={(event) => setVarianceDraft((current) => ({ ...current, allotted: event.target.value }))} placeholder="Approved amount" /></Field><Field label="Actual expenses in PHP *"><input className={`${inputClass} tabular-nums`} type="number" min="1" value={varianceDraft.expenses} onChange={(event) => setVarianceDraft((current) => ({ ...current, expenses: event.target.value }))} placeholder="Revised amount" /></Field></div>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Timeframe shift *"><input className={inputClass} value={varianceDraft.timeframe} onChange={(event) => setVarianceDraft((current) => ({ ...current, timeframe: event.target.value }))} placeholder="e.g. 2-week extension" /></Field><Field label="Variance category *"><select className={inputClass} value={varianceDraft.category} onChange={(event) => setVarianceDraft((current) => ({ ...current, category: event.target.value }))}><option value="">Select category</option>{data.references.varianceCategories.filter((item) => item.enabled).map((item) => <option key={item.name}>{item.name}</option>)}</select></Field></div>
        <Field label="Written justification *"><textarea className={`${inputClass} min-h-[105px] resize-y`} value={varianceDraft.justification} onChange={(event) => setVarianceDraft((current) => ({ ...current, justification: event.target.value }))} placeholder="Explain the cause, impact, and mitigation for this variance." /></Field>
        {varianceDraft.allotted && varianceDraft.expenses && Number(varianceDraft.allotted) > 0 && <div className="rounded-lg bg-blue-50 px-3 py-2.5 text-xs text-[#17385f]">Variance amount: <strong className="tabular-nums">{money(Number(varianceDraft.expenses) - Number(varianceDraft.allotted))}</strong><span className="mx-2 text-slate-300">|</span>Variance percentage: <strong className="tabular-nums">{((Number(varianceDraft.expenses) - Number(varianceDraft.allotted)) / Number(varianceDraft.allotted) * 100).toFixed(1)}%</strong></div>}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => { setShowVarianceForm(false); notify("Variance request cancelled"); }} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button><button type="submit" className="rounded-lg bg-[#16355c] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#102b4b]">Submit request</button></div>
      </form>
    </Modal>}

    {reviewTarget && <ReviewModal target={reviewTarget} records={data.records} variances={data.variances} references={data.references} comment={reviewComment} setComment={setReviewComment} readOnly={role !== "Admin Reviewer" || (reviewTarget.kind === "design" ? data.records.find((record) => record.id === reviewTarget.id)?.status !== "Pending Review" : data.variances.find((variance) => variance.id === reviewTarget.id)?.status !== "Pending Review")} onClose={() => { setReviewTarget(null); setReviewComment(""); }} onAction={(kind, id, status) => performReview(kind, id, status)} />}
    {selectedRecord && <Modal title={selectedRecord.title} subtitle={`${selectedRecord.id} · ${selectedRecord.type}`} onClose={() => setSelectedRecord(null)} wide>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><StatusBadge status={selectedRecord.status} /><div className="text-xs text-slate-500">Submitted {shortDate(selectedRecord.submitted)} · {selectedRecord.district}</div></div>
      <VersionComparison original={selectedRecord.original} revised={{ objective: selectedRecord.objective, schedule: selectedRecord.schedule, budget: selectedRecord.budget, outcomes: selectedRecord.outcomes }} />
      {selectedRecord.reviewerNote && <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-4"><div className="mb-1 flex items-center gap-2 text-xs font-semibold text-orange-900"><Info size={14} />Reviewer correction note</div><p className="text-sm leading-relaxed text-orange-900/80">{selectedRecord.reviewerNote}</p></div>}
      <div className="mt-4 rounded-xl border border-slate-200 p-4"><div className="text-xs font-semibold text-slate-700">Expected outcomes</div><p className="mt-1.5 text-sm leading-relaxed text-slate-600">{selectedRecord.outcomes}</p><div className="mt-4 flex flex-wrap gap-2">{selectedRecord.attachments.map((file) => <span key={file} className="flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1.5 text-[11px] text-slate-600"><FileText size={12} />{file}</span>)}</div></div>
      {role === "Design Submitter" && selectedRecord.status === "Approved" && <button onClick={() => { setVarianceDraft((current) => ({ ...current, designId: selectedRecord.id, allotted: String(selectedRecord.budget) })); setSelectedRecord(null); setShowVarianceForm(true); logAction("Opened variance request form", selectedRecord.id); notify("Variance request form opened"); }} className="mt-4 rounded-lg bg-[#16355c] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#102b4b]">File a variance request</button>}
      {role === "Design Submitter" && selectedRecord.status === "Returned for Correction" && <button onClick={() => { setSelectedRecord(null); openRevision(selectedRecord); }} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#16355c] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#102b4b]"><History size={15} />Revise and resubmit</button>}
    </Modal>}
    {showResetConfirm && <Modal title="Reset demo data" subtitle="Replace the current browser data with the original eight sample records." onClose={() => { setShowResetConfirm(false); notify("Reset cancelled"); }}>
      <p className="text-sm leading-relaxed text-slate-600">This clears your current prototype changes, including submissions, reviewer actions, reference updates, and backup snapshots.</p>
      <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4"><button onClick={() => { setShowResetConfirm(false); notify("Reset cancelled"); }} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600">Cancel</button><button onClick={resetDemo} className="rounded-lg bg-[#16355c] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#102b4b]">Reset demo data</button></div>
    </Modal>}
    {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage("")} />}
  </div>;
}

function KpiCard({ label, value, note, icon: Icon, tone = "green" }: { label: string; value: string | number; note: string; icon: typeof Activity; tone?: "green" | "amber" | "blue" | "rose" }) {
  const toneMap = { green: "bg-emerald-50 text-emerald-800", amber: "bg-amber-50 text-amber-800", blue: "bg-sky-50 text-sky-800", rose: "bg-rose-50 text-rose-800" };
  return <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,.02)] sm:p-5"><div className="flex items-start justify-between"><span className="text-[11px] font-semibold text-slate-500">{label}</span><span className={`flex h-8 w-8 items-center justify-center rounded-lg ${toneMap[tone]}`}><Icon size={16} /></span></div><div className="mt-3 flex items-end justify-between"><strong className="text-[25px] font-semibold tracking-tight text-slate-900">{value}</strong><span className="pb-1 text-[10px] text-slate-400">{note}</span></div></div>;
}

function Overview({ role, data, pendingVariances, onNavigate, onSimulate, liveDemoActive, onToggleLiveDemo }: {
  role: Role; data: AppData; pendingVariances: Variance[];
  onNavigate: (page: Page) => void; onSimulate: () => void; liveDemoActive: boolean; onToggleLiveDemo: () => void;
}) {
  const visibleRecords = role === "Design Submitter" ? data.records.filter((record) => record.owner === "Maria L. Santos") : data.records;
  const visibleVariances = role === "Design Submitter" ? data.variances.filter((item) => item.owner === "Maria L. Santos") : data.variances;
  const visiblePendingDesigns = visibleRecords.filter((record) => record.status === "Pending Review");
  const visiblePendingVariances = visibleVariances.filter((item) => item.status === "Pending Review");
  const total = visibleRecords.length;
  const offices = new Set(visibleRecords.map((record) => record.district)).size;
  const flagged = visibleVariances.filter((item) => item.expenses > item.allotted).length;
  const latestWeek = visibleRecords.filter((record) => Date.now() - new Date(record.submitted).getTime() < 7 * 86400000).length;
  const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthly = months.map((_, index) => visibleRecords.filter((record) => new Date(record.submitted).getMonth() === index + 6).length);
  const maxMonthly = Math.max(...monthly, 1);
  return <div className="space-y-5">
    <section className="flex flex-col gap-5 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between lg:px-6">
      <div className="max-w-2xl"><span className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-[9px] font-bold tracking-[.12em] text-blue-700">LIVE UPDATE DEMO</span><h2 className="mt-3 text-lg font-semibold text-slate-900">Incoming design and variance submissions</h2><p className="mt-1 text-xs leading-relaxed text-slate-500">Simulate new records in this browser session. All changes remain in the shared demo workspace.</p></div>
      <div className="flex shrink-0 flex-wrap gap-2"><button onClick={onSimulate} className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Simulate one submission</button><button onClick={onToggleLiveDemo} className="rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800">{liveDemoActive ? "Pause live demo" : "Start live demo"}</button></div>
    </section>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard label={role === "Design Submitter" ? "My submissions" : "Total designs managed"} value={total} note={`+${latestWeek} this week`} icon={FileText} tone="blue" />
      <KpiCard label={role === "Design Submitter" ? "Pending review" : "Pending variance triage"} value={role === "Design Submitter" ? visiblePendingDesigns.length : pendingVariances.length} note="pending" icon={Clock3} tone="amber" />
      <KpiCard label="Provincial offices covered" value={offices} note="of 14" icon={Landmark} tone="blue" />
      <KpiCard label="Budget flags" value={flagged} note="variance requests" icon={Flag} tone="rose" />
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.4fr_.8fr]">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-end justify-between"><div><h2 className="text-sm font-semibold text-slate-900">Monthly design submissions</h2><p className="mt-1 text-[11px] text-slate-500">Jul to Dec 2026</p></div><span className="text-2xl font-bold tabular-nums text-slate-900">{total}</span></div>
        <div className="mt-6 flex h-48 items-end justify-around gap-3 border-b border-slate-100 px-2">
          {months.map((month, index) => <div key={month} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <div className="relative flex w-full items-end justify-center" style={{ height: "84%" }}>
              {monthly[index] === Math.max(...monthly) && monthly[index] > 0 && <span className="absolute -top-7 rounded-full bg-slate-900 px-2 py-1 text-[9px] font-semibold text-white">{monthly[index]} designs</span>}
              <div className={`w-full max-w-12 rounded-t-lg transition-all ${monthly[index] === Math.max(...monthly) && monthly[index] > 0 ? "bg-[#1D4ED8]" : "bg-blue-100"}`} style={{ height: `${Math.max(monthly[index] / maxMonthly * 100, 4)}%` }} />
            </div><span className="pb-2 text-[10px] font-medium text-slate-500">{month}</span>
          </div>)}
        </div>
        <div className="mt-3 flex justify-between text-[10px] text-slate-400"><span>Source: current design records</span><span className="tabular-nums">{visiblePendingDesigns.length} pending review</span></div>
      </section>
      <section className="flex flex-col rounded-2xl bg-[#1D4ED8] p-5 text-white shadow-sm sm:p-6">
        <div className="inline-flex w-fit rounded-full bg-white/15 px-2.5 py-1 text-[9px] font-bold tracking-wider">NEW</div>
        <div className="mt-5 flex-1"><h2 className="text-xl font-semibold leading-snug">{role === "Design Submitter" ? `${visiblePendingVariances.length} of your variance requests are awaiting review` : `${pendingVariances.length} variance requests are waiting for your review`}</h2><p className="mt-2 text-xs leading-relaxed text-blue-100">{role === "Design Submitter" ? "Track requested budget and timeframe changes linked to your approved designs." : "New variance submissions require completeness checks and decision-support triage."}</p></div>
        <button onClick={() => onNavigate(role === "Design Submitter" ? "Variance requests" : "Variance triage")} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50">{role === "Design Submitter" ? "View my requests" : "Review now"} <ArrowRight size={15} /></button>
      </section>
    </div>
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between"><div><h2 className="text-sm font-semibold text-slate-900">Review pipeline</h2><p className="mt-1 text-[11px] text-slate-500">Live status across the shared portfolio</p></div><button onClick={() => onNavigate("Needs review")} className="text-xs font-semibold text-blue-700 hover:underline">Open needs review</button></div>
      <div className="grid gap-3 sm:grid-cols-4">{(["Approved", "Pending Review", "Returned for Correction", "Rejected"] as Status[]).map((status) => { const count = visibleRecords.filter((record) => record.status === status).length; return <div key={status} className="rounded-xl bg-slate-50 p-3"><StatusBadge status={status} /><div className="mt-3 text-2xl font-semibold tabular-nums text-slate-900">{count}</div></div>; })}</div>
    </section>
    {role === "Design Submitter" && <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-3 flex items-center justify-between"><div><h2 className="text-sm font-semibold text-slate-900">My recent submissions</h2><p className="mt-1 text-[11px] text-slate-500">Status and reviewer feedback across your designs</p></div><button onClick={() => onNavigate("Revision History")} className="text-xs font-semibold text-blue-700 hover:underline">Revision history</button></div><div className="divide-y divide-slate-100">{visibleRecords.slice(0, 4).map((record) => <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><div className="truncate text-xs font-semibold text-slate-800">{record.title}</div><div className="mt-1 text-[10px] text-slate-400">{record.id} · {record.type}</div></div><div className="flex items-center gap-2">{record.reviewerNote && <span className="text-[10px] text-orange-700">Feedback available</span>}<StatusBadge status={record.status} /></div></div>)}</div></section>}
  </div>;
}

function ChecklistGuide({ references }: { references: ReferenceData }) {
  const enabledTypes = references.designTypes.filter((item) => item.enabled);
  return <div className="grid gap-4 lg:grid-cols-3">{enabledTypes.map(({ name }) => <section key={name} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2"><ListChecks size={17} className="text-blue-700" /><h2 className="text-sm font-semibold text-slate-900">{name}</h2></div><p className="mt-1 text-[11px] text-slate-500">Documents and declarations to verify before submission</p><div className="mt-4 space-y-2">{(references.requirements[name] ?? []).filter((item) => item.enabled).map((item) => <div key={item.id} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" />{item.label}</div>)}</div></section>)}</div>;
}

function SubmittersPage({ records }: { records: DesignRecord[] }) {
  const submitters = [...new Set(records.map((record) => record.owner))];
  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <div className="border-b border-slate-100 p-5"><h2 className="text-sm font-semibold text-slate-900">Submitter directory</h2><p className="mt-1 text-[11px] text-slate-500">Offices represented in the shared demo portfolio</p></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400"><tr><th className="px-5 py-3">Submitter</th><th className="px-4 py-3">Designs</th><th className="px-4 py-3">Pending review</th><th className="px-5 py-3">Office locations</th></tr></thead><tbody className="divide-y divide-slate-100">{submitters.map((owner) => { const items = records.filter((record) => record.owner === owner); return <tr key={owner}><td className="px-5 py-3.5 text-xs font-semibold text-slate-800">{owner}</td><td className="px-4 py-3.5 text-xs tabular-nums text-slate-600">{items.length}</td><td className="px-4 py-3.5 text-xs tabular-nums text-slate-600">{items.filter((record) => record.status === "Pending Review").length}</td><td className="px-5 py-3.5 text-xs text-slate-600">{[...new Set(items.map((record) => record.district))].join(", ")}</td></tr>; })}</tbody></table></div>
  </section>;
}

export function RecentSubmissions({ records, onOpen, onViewAll }: { records: DesignRecord[]; onOpen: (record: DesignRecord) => void; onViewAll: () => void }) {
  return <div className="rounded-xl border border-slate-200/80 bg-white p-5">
    <div className="mb-3 flex items-center justify-between"><div><h2 className="text-sm font-semibold text-slate-900">Recent submissions</h2><p className="mt-1 text-[11px] text-slate-500">Your most recently updated designs</p></div><button onClick={onViewAll} className="text-xs font-semibold text-emerald-800 hover:underline">View all</button></div>
    {records.length ? <div className="divide-y divide-slate-100">{records.map((record) => <button key={record.id} onClick={() => onOpen(record)} className="flex w-full items-center gap-3 py-3 text-left hover:bg-slate-50/80">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f0f5f1] text-emerald-800"><FileText size={16} /></span>
      <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{record.title}</span><span className="mt-1 block text-[10px] text-slate-400">{record.id} · {shortDate(record.submitted)}</span></span>
      <span className="hidden sm:block"><StatusBadge status={record.status} /></span><ChevronRight size={15} className="text-slate-300" />
    </button>)}</div> : <EmptyState label="No submissions yet" />}
  </div>;
}

function EmptyState({ label }: { label: string }) {
  return <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400"><FolderOpen size={22} className="mx-auto mb-2 text-slate-300" />{label}</div>;
}

function DesignTable({ records, search, setSearch, filterStatus, setFilterStatus, onOpen, onReview, role }: {
  records: DesignRecord[]; search: string; setSearch: (value: string) => void; filterStatus: string; setFilterStatus: (value: string) => void;
  onOpen: (record: DesignRecord) => void; onReview: (record: DesignRecord) => void; role: Role;
}) {
  const displayedRecords = records.filter((record) =>
    `${record.id} ${record.title} ${record.owner} ${record.district}`.toLowerCase().includes(search.toLowerCase())
    && (filterStatus === "All statuses" || record.status === filterStatus),
  );
  return <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
    <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div><h2 className="text-sm font-semibold text-slate-900">{role === "Design Submitter" ? "My design submissions" : "Design review queue"}</h2><p className="mt-1 text-[11px] text-slate-500">{displayedRecords.length} {displayedRecords.length === 1 ? "record" : "records"} shown</p></div>
      <div className="flex flex-wrap gap-2">
        <label className="relative"><Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search designs..." className="w-full rounded-lg border border-slate-200 py-2 pl-8 pr-3 text-xs outline-none focus:border-emerald-400 sm:w-48" /></label>
        <label className="relative"><Filter size={13} className="absolute left-2.5 top-2.5 text-slate-400" /><select value={filterStatus} onChange={(event) => setFilterStatus(event.target.value)} className="appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-7 text-xs text-slate-600 outline-none focus:border-emerald-400"><option>All statuses</option>{(["Approved", "Pending Review", "Returned for Correction", "Rejected"] as Status[]).map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={12} className="pointer-events-none absolute right-2 top-2.5 text-slate-400" /></label>
      </div>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full min-w-[790px] text-left">
        <thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wide text-slate-400"><tr><th className="px-5 py-3">Design / reference</th><th className="px-4 py-3">Submitted by</th><th className="px-4 py-3">Design type</th><th className="px-4 py-3">Budget</th><th className="px-4 py-3">Status</th><th className="px-5 py-3 text-right">Action</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{displayedRecords.map((record) => <tr key={record.id} className="transition hover:bg-slate-50/70">
          <td className="px-5 py-3.5"><button onClick={() => onOpen(record)} className="max-w-[260px] text-left"><span className="block truncate text-xs font-semibold text-slate-800 hover:text-emerald-800">{record.title}</span><span className="mt-1 block text-[10px] text-slate-400">{record.id} · {record.district}</span></button>{record.reviewerNote && <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-orange-700"><Info size={11} />Note available</span>}</td>
          <td className="px-4 py-3.5"><div className="flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[8px] font-bold text-slate-600">{initial(record.owner)}</span><span className="text-[11px] text-slate-600">{record.owner}</span></div></td>
          <td className="px-4 py-3.5 text-[11px] text-slate-600">{record.type.replace(" Design", "")}</td><td className="px-4 py-3.5 text-[11px] font-medium text-slate-700">{money(record.budget)}</td><td className="px-4 py-3.5"><StatusBadge status={record.status} /></td>
          <td className="px-5 py-3.5 text-right">{role === "Admin Reviewer" && record.status === "Pending Review" ? <button onClick={() => onReview(record)} className="rounded-md border border-emerald-200 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-50">Review design</button> : <button onClick={() => onOpen(record)} className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-emerald-800">View details <ChevronRight size={12} /></button>}</td>
        </tr>)}</tbody>
      </table>
    </div>
    {!displayedRecords.length && <div className="p-8"><EmptyState label="No designs match these filters" /></div>}
  </section>;
}

function SubmissionLanding({ records, onCreate, onOpen }: { records: DesignRecord[]; onCreate: () => void; onOpen: (record: DesignRecord) => void }) {
  return <div className="grid gap-5 xl:grid-cols-[.8fr_1.4fr]">
    <div className="rounded-xl border border-[#dce9df] bg-gradient-to-br from-[#edf5ef] to-white p-6">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-800 shadow-sm"><FilePlus2 size={19} /></div><h2 className="mt-4 text-lg font-semibold text-slate-900">Start a new design</h2><p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-600">Choose a design type, work through its tailored pre-submission checklist, and attach your supporting documents.</p>
      <button onClick={onCreate} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#16355c] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#102b4b]"><Plus size={15} />Create design submission</button>
      <div className="mt-6 border-t border-emerald-100 pt-4"><div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Available design types</div><div className="mt-2 flex flex-wrap gap-2">{designTypes.map((type) => <span key={type} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] text-slate-600">{type}</span>)}</div></div>
    </div>
    <div className="rounded-xl border border-slate-200/80 bg-white p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="text-sm font-semibold text-slate-900">Submission history</h2><p className="mt-1 text-[11px] text-slate-500">Your submitted designs and reviewer notes</p></div><span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-500">{records.length} total</span></div>
      {records.length ? <div className="divide-y divide-slate-100">{records.map((record) => <button key={record.id} onClick={() => onOpen(record)} className="flex w-full items-center gap-3 py-3 text-left"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-500"><FileText size={15} /></span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{record.title}</span><span className="mt-1 block text-[10px] text-slate-400">{record.id} · {shortDate(record.submitted)}</span></span><StatusBadge status={record.status} /></button>)}</div> : <EmptyState label="No submissions yet" />}
    </div>
  </div>;
}

function VarianceTable({ variances, onReview, onNew, role }: { variances: Variance[]; onReview: (variance: Variance) => void; onNew: () => void; role: Role }) {
  return <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:px-5"><div><h2 className="text-sm font-semibold text-slate-900">{role === "Design Submitter" ? "My variance requests" : "Variance review queue"}</h2><p className="mt-1 text-[11px] text-slate-500">{variances.length} requests. All requests link to an approved design.</p></div>{role === "Design Submitter" && <button onClick={onNew} className="inline-flex items-center gap-1.5 rounded-lg bg-[#16355c] px-3 py-2 text-[11px] font-semibold text-white hover:bg-[#102b4b]"><Plus size={14} />New request</button>}</div>
    {variances.length ? <div className="overflow-x-auto"><table className="w-full min-w-[790px] text-left"><thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wide text-slate-400"><tr><th className="px-5 py-3">Linked design</th><th className="px-4 py-3">Variance category</th><th className="px-4 py-3">Budget change</th><th className="px-4 py-3">Submitted</th><th className="px-4 py-3">Status</th><th className="px-5 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{variances.map((variance) => { const ratio = (variance.expenses - variance.allotted) / variance.allotted * 100; return <tr key={variance.id} className="hover:bg-slate-50/70"><td className="px-5 py-3.5"><span className="block max-w-[260px] truncate text-xs font-semibold text-slate-800">{variance.designTitle}</span><span className="mt-1 block text-[10px] text-slate-400">{variance.id} · {variance.designId}</span></td><td className="px-4 py-3.5 text-[11px] text-slate-600">{variance.category}<div className="mt-1 text-[10px] text-slate-400">{variance.timeframe}</div></td><td className="px-4 py-3.5"><span className={`text-xs font-semibold ${ratio > 0 ? "text-rose-700" : "text-emerald-700"}`}>{ratio > 0 ? "+" : ""}{ratio.toFixed(1)}%</span><div className="mt-1 text-[10px] text-slate-400">{money(variance.expenses)} revised</div></td><td className="px-4 py-3.5 text-[11px] text-slate-500">{shortDate(variance.submitted)}</td><td className="px-4 py-3.5"><StatusBadge status={variance.status} /></td><td className="px-5 py-3.5 text-right"><button onClick={() => onReview(variance)} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50">{role === "Admin Reviewer" && variance.status === "Pending Review" ? "Triage request" : "View details"}</button></td></tr>; })}</tbody></table></div> : <div className="p-8"><EmptyState label="No variance requests yet" /></div>}
  </section>;
}

function ReviewModal({ target, records, variances, references, comment, setComment, readOnly = false, onClose, onAction }: {
  target: { kind: "design" | "variance"; id: string }; records: DesignRecord[]; variances: Variance[];
  references: ReferenceData;
  comment: string; setComment: (value: string) => void; readOnly?: boolean; onClose: () => void; onAction: (kind: "design" | "variance", id: string, status: Status) => void;
}) {
  const record = target.kind === "design" ? records.find((item) => item.id === target.id) : undefined;
  const variance = target.kind === "variance" ? variances.find((item) => item.id === target.id) : undefined;
  const prediction = useMemo(() => {
    const ratio = variance ? (variance.expenses - variance.allotted) / variance.allotted : record ? (record.budget - record.original.budget) / record.original.budget : 0;
    const text = variance?.justification ?? record?.objective ?? "";
    const lower = text.toLowerCase();
    let riskScore = ratio > .2 ? 68 : ratio > .05 ? 42 : ratio < 0 ? 20 : 10;
    const positive = ["evidence", "mitigation", "measurable", "benefit", "align", "sustain", "contingency", "quality", "safety"];
    const negative = ["delay", "unforeseen", "unplanned", "duplicate", "without", "overrun", "incomplete", "urgent"];
    const terms = [...positive.filter((word) => lower.includes(word)), ...negative.filter((word) => lower.includes(word))];
    riskScore = Math.max(5, Math.min(95, riskScore - positive.filter((word) => lower.includes(word)).length * 5 + negative.filter((word) => lower.includes(word)).length * 6));
    const outcome: Status = riskScore < 28 ? "Approved" : riskScore < 65 ? "Returned for Correction" : "Rejected";
    const distanceFromBoundary = outcome === "Approved" ? 28 - riskScore : outcome === "Rejected" ? riskScore - 65 : Math.min(riskScore - 28, 65 - riskScore);
    const score = Math.round(Math.max(55, Math.min(93, 58 + distanceFromBoundary * 1.1)));
    return { score, outcome, ratio, terms: terms.slice(0, 5) };
  }, [record, variance]);
  if (!record && !variance) return null;
  const title = record?.title ?? variance?.designTitle ?? "";
  const objective = record?.objective ?? variance?.justification ?? "";
  const updatedAt = record?.schedule ?? variance?.timeframe ?? "";
  return <Modal title={target.kind === "design" ? "Design review" : "Variance triage"} subtitle={`${target.id} · ${title}`} onClose={onClose} wide>
    {record && <div className="mb-4 flex items-center justify-between"><span className="text-xs text-slate-500">{record.type} · {record.district}</span><StatusBadge status={record.status} /></div>}
    {variance && <div className="mb-4 flex items-center justify-between"><span className="text-xs text-slate-500">Linked design: {variance.designId} · {variance.category}</span><StatusBadge status={variance.status} /></div>}
    {record && <div className="mb-4 grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
      <div className="rounded-lg border border-slate-200 bg-white p-4"><div className="mb-3 flex items-center justify-between"><div className="text-xs font-semibold text-slate-800">Completeness verification</div><span className="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-800">{record.attachments.length} files attached</span></div><div className="grid gap-2 sm:grid-cols-2">{(references.requirements[record.type] ?? []).filter((item) => item.enabled).map((item) => { const complete = record.checklist?.[item.id] ?? true; return <div key={item.id} className={`flex items-start gap-2 rounded-md p-2 text-[10px] ${complete ? "bg-emerald-50/70 text-slate-700" : "bg-rose-50 text-rose-800"}`}><CheckCircle2 size={13} className={complete ? "shrink-0 text-emerald-700" : "shrink-0 text-rose-600"} />{item.label}</div>; })}</div><div className="mt-3 border-t border-slate-100 pt-3"><div className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Attached documents</div><div className="flex flex-wrap gap-2">{record.attachments.map((file) => <span key={file} className="flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-600"><FileText size={11} />{file}</span>)}</div></div></div>
      <VersionComparison original={record.original} revised={{ objective: record.objective, schedule: record.schedule, budget: record.budget, outcomes: record.outcomes }} />
    </div>}
    {variance && <div className="grid gap-4 lg:grid-cols-2"><div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"><div className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-700"><FileText size={14} />Approved design</div><div className="text-xs font-semibold text-slate-800">{variance.designTitle}</div><div className="mt-1 text-[10px] text-slate-500">{variance.designId}</div><div className="mt-4 text-[10px] text-slate-400">Approved budget</div><div className="mt-1 text-sm font-semibold tabular-nums text-slate-800">{money(variance.allotted)}</div></div><div className="rounded-lg border border-orange-200 bg-orange-50/50 p-4"><div className="mb-3 flex items-center gap-2 text-xs font-semibold text-orange-900"><ArrowLeftRight size={14} />Requested variance</div><div className="grid gap-3 sm:grid-cols-3"><div><div className="text-[10px] text-slate-500">Actual expenses</div><div className="mt-1 text-sm font-semibold tabular-nums text-slate-800">{money(variance.expenses)}</div></div><div><div className="text-[10px] text-slate-500">Variance amount</div><div className="mt-1 text-sm font-semibold tabular-nums text-orange-800">{money(variance.expenses - variance.allotted)}</div></div><div><div className="text-[10px] text-slate-500">Budget variance</div><div className="mt-1 text-sm font-semibold tabular-nums text-orange-800">{(prediction.ratio * 100).toFixed(1)}%</div></div><div className="sm:col-span-3"><div className="text-[10px] text-slate-500">Timeframe shift</div><div className="mt-1 text-xs font-medium text-slate-800">{variance.timeframe}</div></div></div></div></div>}
    <div className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
      <div className="rounded-xl border border-slate-200 p-4"><div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{record ? "Design objective" : "Written justification"}</div><p className="mt-2 text-xs leading-relaxed text-slate-700">{objective}</p>{record && <div className="mt-4 border-t border-slate-100 pt-3"><div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Implementation timeframe</div><p className="mt-1 text-xs text-slate-700">{updatedAt}</p><div className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Expected outcomes</div><p className="mt-1 text-xs leading-relaxed text-slate-700">{record.outcomes}</p></div>}</div>
      <div className="rounded-xl border border-[#d9e8dd] bg-[#f2f7f3] p-4">
        <div className="flex items-start justify-between"><div className="flex items-center gap-2 text-xs font-semibold text-emerald-950"><Sparkles size={15} />Human-in-the-loop decision support</div><span className="rounded-full bg-white px-2 py-1 text-[9px] font-semibold text-emerald-800 ring-1 ring-emerald-100">HUMAN-IN-THE-LOOP AID</span></div>
        <p className="mt-1 text-[10px] leading-relaxed text-emerald-900/70">TF-IDF keyword signals and simulated XGBoost risk scoring. Advisory only. Final authority remains with PPDO personnel.</p>
        <div className="mt-4 flex items-end justify-between"><div><div className="text-[10px] text-slate-500">Predicted review outcome</div><div className="mt-1"><StatusBadge status={prediction.outcome} /></div></div><div className="text-right"><div className="text-[10px] text-slate-500">Confidence probability</div><div className="text-xl font-semibold text-slate-900">{prediction.score}%</div></div></div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${prediction.score}%` }} /></div>
        <div className="mt-3 text-[10px] text-slate-500">Budget variance: <strong className="text-slate-700">{(prediction.ratio * 100).toFixed(1)}%</strong> · Signals: <strong className="text-slate-700">{prediction.terms.length ? prediction.terms.join(", ") : "no strong keyword match"}</strong></div>
        {prediction.terms.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{prediction.terms.map((term) => <span key={term} className="rounded bg-white px-2 py-1 text-[9px] font-medium text-emerald-900 ring-1 ring-emerald-100">{term}</span>)}</div>}
      </div>
    </div>
    {(record?.reviewerNote || variance?.reviewerNote) && <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-3 text-xs text-orange-900"><strong>Previous reviewer note:</strong> {record?.reviewerNote || variance?.reviewerNote}</div>}
    {!readOnly && <div className="mt-4"><Field label="Reviewer comment / correction note"><textarea className={`${inputClass} min-h-[75px] resize-y`} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Add a reason or correction note. Required for return or rejection." /></Field></div>}
    <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-4"><div className="text-[10px] text-slate-400">{readOnly ? "Read-only request details." : "Your decision is recorded in the audit trail."}</div><div className="flex flex-wrap gap-2"><button onClick={onClose} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Close</button>{!readOnly && <><button onClick={() => onAction(target.kind, target.id, "Rejected")} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"><XCircle size={14} />Reject</button><button onClick={() => onAction(target.kind, target.id, "Returned for Correction")} className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 px-3 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-50"><ArrowDownToLine size={14} />Return</button><button onClick={() => onAction(target.kind, target.id, "Approved")} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"><Check size={14} />Approve</button></>}</div></div>
  </Modal>;
}

function VersionComparison({ original, revised }: {
  original: { objective: string; schedule: string; budget: number; outcomes?: string };
  revised: { objective: string; schedule: string; budget: number; outcomes?: string };
}) {
  const rows = [
    { label: "Objective", original: original.objective, revised: revised.objective },
    { label: "Budget", original: money(original.budget), revised: money(revised.budget) },
    { label: "Timeframe", original: original.schedule, revised: revised.schedule },
  ];
  if (original.outcomes !== undefined && revised.outcomes !== undefined) rows.push({ label: "Expected outcomes", original: original.outcomes, revised: revised.outcomes });
  return <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
    <div className="border-b border-slate-100 px-4 py-3"><h3 className="text-xs font-semibold text-slate-800">Version comparison</h3><p className="mt-1 text-[10px] text-slate-500">Changed parameters are highlighted for review.</p></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left"><thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wide text-slate-500"><tr><th className="w-24 px-3 py-2">Parameter</th><th className="px-3 py-2">Original</th><th className="px-3 py-2">Revised</th></tr></thead><tbody className="divide-y divide-slate-100">{rows.map((row) => { const changed = row.original !== row.revised; return <tr key={row.label} className={changed ? "bg-amber-50/50" : ""}><th className="px-3 py-3 align-top text-[10px] font-semibold text-slate-500">{row.label}</th><td className="px-3 py-3 align-top text-[11px] leading-relaxed text-slate-700">{row.original}</td><td className="px-3 py-3 align-top text-[11px] leading-relaxed text-slate-800">{row.revised}{changed && <span className="ml-2 inline-flex rounded bg-amber-100 px-1.5 py-0.5 text-[8px] font-bold uppercase text-amber-800">Changed</span>}</td></tr>; })}</tbody></table></div>
  </section>;
}

function ReferenceManager({ references, setReferences, newRequirement, setNewRequirement, newCategory, setNewCategory, newType, setNewType, onRenameType, onAction }: {
  references: ReferenceData; setReferences: (value: ReferenceData) => void;
  newRequirement: Record<string, string>; setNewRequirement: (value: Record<string, string>) => void; newCategory: string; setNewCategory: (value: string) => void;
  newType: string; setNewType: (value: string) => void; onRenameType: (oldName: string, newName: string) => void; onAction: (action: string, target: string) => void;
}) {
  const [editTarget, setEditTarget] = useState<{ kind: "type" | "requirement" | "category"; key: string; parent?: string } | null>(null);
  const [editValue, setEditValue] = useState("");
  const beginEdit = (kind: "type" | "requirement" | "category", key: string, parent?: string) => {
    setEditTarget({ kind, key, parent });
    setEditValue(kind === "requirement" ? references.requirements[parent ?? ""]?.find((item) => item.id === key)?.label ?? "" : key);
    onAction("Opened reference editor", key);
  };
  const saveEdit = () => {
    const clean = editValue.trim();
    if (!editTarget || !clean) { onAction("Reference not updated. Enter a value.", editTarget?.key ?? "Reference data"); return; }
    if (editTarget.kind === "type") {
      if (references.designTypes.some((item) => item.name !== editTarget.key && item.name.toLowerCase() === clean.toLowerCase())) { onAction("Design type not updated. Use a unique name.", clean); return; }
      const { [editTarget.key]: oldRequirements, ...otherRequirements } = references.requirements;
      setReferences({ ...references, designTypes: references.designTypes.map((item) => item.name === editTarget.key ? { ...item, name: clean } : item), requirements: { ...otherRequirements, [clean]: oldRequirements ?? [] } });
      onRenameType(editTarget.key, clean);
      onAction("Updated design type", clean);
    } else if (editTarget.kind === "requirement") {
      const parent = editTarget.parent ?? "";
      setReferences({ ...references, requirements: { ...references.requirements, [parent]: references.requirements[parent].map((item) => item.id === editTarget.key ? { ...item, label: clean } : item) } });
      onAction("Updated checklist requirement", parent);
    } else {
      if (references.varianceCategories.some((item) => item.name !== editTarget.key && item.name.toLowerCase() === clean.toLowerCase())) { onAction("Variance category not updated. Use a unique name.", clean); return; }
      setReferences({ ...references, varianceCategories: references.varianceCategories.map((item) => item.name === editTarget.key ? { ...item, name: clean } : item) });
      onAction("Updated variance category", clean);
    }
    setEditTarget(null);
  };
  const toggleType = (name: DesignType) => {
    const item = references.designTypes.find((type) => type.name === name);
    if (item?.enabled && references.designTypes.filter((type) => type.enabled).length === 1) { onAction("Cannot disable last active design type", name); return; }
    setReferences({ ...references, designTypes: references.designTypes.map((type) => type.name === name ? { ...type, enabled: !type.enabled } : type) });
    onAction(`${item?.enabled ? "Disabled" : "Enabled"} design type`, name);
  };
  const addDesignType = () => {
    const clean = newType.trim();
    if (!clean || references.designTypes.some((type) => type.name.toLowerCase() === clean.toLowerCase())) { onAction("Design type not added. Enter a unique name.", clean || "Design type"); return; }
    setReferences({
      ...references,
      designTypes: [...references.designTypes, { name: clean, enabled: true }],
      requirements: { ...references.requirements, [clean]: [] },
    });
    setNewType(""); onAction("Added design type", clean);
  };
  const addRequirement = (type: DesignType) => {
    const clean = newRequirement[type]?.trim() ?? "";
    if (!clean) { onAction("Requirement not added. Enter a checklist item.", type); return; }
    const item = { id: `req-${Date.now()}`, label: clean, enabled: true };
    setReferences({ ...references, requirements: { ...references.requirements, [type]: [...references.requirements[type], item] } });
    setNewRequirement({ ...newRequirement, [type]: "" }); onAction("Added checklist requirement", type);
  };
  const toggleRequirement = (type: DesignType, id: string) => {
    const requirement = references.requirements[type].find((item) => item.id === id);
    setReferences({ ...references, requirements: { ...references.requirements, [type]: references.requirements[type].map((item) => item.id === id ? { ...item, enabled: !item.enabled } : item) } });
    onAction(`${requirement?.enabled ? "Disabled" : "Enabled"} checklist requirement`, type);
  };
  const addCategory = () => {
    const clean = newCategory.trim();
    if (!clean || references.varianceCategories.some((item) => item.name.toLowerCase() === clean.toLowerCase())) { onAction("Variance category not added. Enter a unique name.", clean || "Variance category"); return; }
    setReferences({ ...references, varianceCategories: [...references.varianceCategories, { name: clean, enabled: true }] });
    setNewCategory(""); onAction("Added variance category", clean);
  };
  const toggleCategory = (name: string) => {
    const item = references.varianceCategories.find((category) => category.name === name);
    setReferences({ ...references, varianceCategories: references.varianceCategories.map((category) => category.name === name ? { ...category, enabled: !category.enabled } : category) });
    onAction(`${item?.enabled ? "Disabled" : "Enabled"} variance category`, name);
  };
  return <div className="grid gap-5 xl:grid-cols-2">
    <section className="rounded-xl border border-slate-200/80 bg-white p-5"><div className="mb-4 flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800"><BriefcaseBusiness size={16} /></span><div><h2 className="text-sm font-semibold text-slate-900">Design types</h2><p className="text-[10px] text-slate-500">Toggle available submission types</p></div></div>
      <div className="space-y-2">{references.designTypes.map((type) => <div key={type.name} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2.5"><span className="text-xs font-medium text-slate-700">{type.name}</span><div className="flex items-center gap-3"><button onClick={() => beginEdit("type", type.name)} className="text-[10px] font-semibold text-[#31577e] hover:underline">Edit</button><button onClick={() => toggleType(type.name)} aria-label={`${type.enabled ? "Disable" : "Enable"} ${type.name}`} className={`relative h-5 w-9 rounded-full transition ${type.enabled ? "bg-[#31577e]" : "bg-slate-300"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${type.enabled ? "left-[18px]" : "left-0.5"}`} /></button></div></div>)}</div>
      <div className="mt-3 flex gap-2"><input className={`${inputClass} py-2 text-xs`} value={newType} onChange={(event) => setNewType(event.target.value)} placeholder="Add a design type..." /><button onClick={addDesignType} className="rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Plus size={15} /></button></div><p className="mt-2 text-[10px] text-slate-400">New types are immediately available in the submission form.</p>
    </section>
    <section className="rounded-xl border border-slate-200/80 bg-white p-5"><div className="mb-4 flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-800"><ListChecks size={16} /></span><div><h2 className="text-sm font-semibold text-slate-900">Requirement checklists</h2><p className="text-[10px] text-slate-500">Tailor the pre-submission validation per design type</p></div></div>
      <div className="space-y-4">{references.designTypes.map(({ name: type }) => <div key={type}><div className="mb-1.5 text-[11px] font-semibold text-slate-700">{type}</div><div className="space-y-1">{references.requirements[type].map((item) => <div key={item.id} className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-slate-50"><button onClick={() => toggleRequirement(type, item.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left text-[10px] text-slate-600"><span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${item.enabled ? "border-[#31577e] bg-[#31577e] text-white" : "border-slate-300 text-transparent"}`}><Check size={10} /></span><span className={item.enabled ? "" : "text-slate-400 line-through"}>{item.label}</span></button><button onClick={() => beginEdit("requirement", item.id, type)} className="shrink-0 text-[9px] font-semibold text-[#31577e] hover:underline">Edit</button></div>)}</div><div className="mt-1 flex gap-2"><input className={`${inputClass} py-1.5 text-[10px]`} value={newRequirement[type] ?? ""} onChange={(event) => setNewRequirement({ ...newRequirement, [type]: event.target.value })} placeholder={`Add a ${type.toLowerCase()} requirement`} /><button onClick={() => addRequirement(type)} aria-label={`Add requirement for ${type}`} className="rounded-lg border border-slate-200 px-2 text-xs text-slate-500 hover:bg-slate-50"><Plus size={14} /></button></div></div>)}</div>
    </section>
    <section className="rounded-xl border border-slate-200/80 bg-white p-5 xl:col-span-2"><div className="mb-4 flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-800"><Flag size={16} /></span><div><h2 className="text-sm font-semibold text-slate-900">Variance categories</h2><p className="text-[10px] text-slate-500">Options available when submitters request a variance</p></div></div>
      <div className="flex flex-wrap gap-2">{references.varianceCategories.map((item) => <div key={item.name} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white pl-3 pr-1"><button onClick={() => toggleCategory(item.name)} className={`flex items-center gap-2 py-1.5 text-[11px] ${item.enabled ? "text-slate-700" : "text-slate-400 line-through"}`}><span className={`h-1.5 w-1.5 rounded-full ${item.enabled ? "bg-emerald-500" : "bg-slate-300"}`} />{item.name}</button><button onClick={() => beginEdit("category", item.name)} className="rounded-full px-2 py-1 text-[9px] font-semibold text-[#31577e] hover:bg-slate-100">Edit</button></div>)}</div>
      <div className="mt-4 flex max-w-md gap-2"><input className={`${inputClass} py-2 text-xs`} value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="Add a variance category" /><button onClick={addCategory} className="rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Plus size={15} /></button></div>
    </section>
    {editTarget && <Modal title="Edit reference item" subtitle="Changes apply to this browser-local prototype." onClose={() => setEditTarget(null)}>
      <Field label="Display name"><input className={inputClass} autoFocus value={editValue} onChange={(event) => setEditValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") saveEdit(); }} /></Field>
      <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4"><button onClick={() => { setEditTarget(null); onAction("Cancelled reference edit", editTarget.key); }} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button><button onClick={saveEdit} className="rounded-lg bg-[#16355c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102b4b]">Save changes</button></div>
    </Modal>}
  </div>;
}

function BackupManager({ data, onBackup, onRestore, onArchive, onRestoreArchived }: {
  data: AppData; onBackup: () => void; onRestore: (snapshot: Snapshot) => void;
  onArchive: (record: DesignRecord) => void; onRestoreArchived: (record: DesignRecord) => void;
}) {
  return <div className="space-y-5">
    <div className="grid gap-4 md:grid-cols-3">
      <div className="rounded-xl border border-slate-200/80 bg-white p-5"><div className="flex items-center gap-2 text-xs font-semibold text-slate-600"><FolderOpen size={15} />Active design records</div><div className="mt-3 text-2xl font-semibold text-slate-900">{data.records.length}</div><p className="mt-1 text-[10px] text-slate-400">Local browser state</p></div>
      <div className="rounded-xl border border-slate-200/80 bg-white p-5"><div className="flex items-center gap-2 text-xs font-semibold text-slate-600"><Archive size={15} />Archived records</div><div className="mt-3 text-2xl font-semibold text-slate-900">{data.archived.length}</div><p className="mt-1 text-[10px] text-slate-400">Restorable at any time</p></div>
      <div className="rounded-xl border border-slate-200/80 bg-white p-5"><div className="flex items-center gap-2 text-xs font-semibold text-slate-600"><ShieldCheck size={15} />Backup snapshots</div><div className="mt-3 text-2xl font-semibold text-slate-900">{data.snapshots.length}</div><p className="mt-1 text-[10px] text-slate-400">Saved in local storage</p></div>
    </div>
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="rounded-xl border border-slate-200/80 bg-white p-5"><div className="flex items-start justify-between"><div><h2 className="text-sm font-semibold text-slate-900">Backup snapshots</h2><p className="mt-1 text-[11px] text-slate-500">Create or restore a mock snapshot of designs and variance requests.</p></div><button onClick={onBackup} className="inline-flex items-center gap-1.5 rounded-lg bg-[#16355c] px-3 py-2 text-[10px] font-semibold text-white hover:bg-[#102b4b]"><Archive size={13} />Create snapshot</button></div>
        <div className="mt-4 divide-y divide-slate-100">{data.snapshots.length ? data.snapshots.map((snapshot) => <div key={snapshot.id} className="flex items-center justify-between gap-2 py-3"><div><div className="text-xs font-semibold text-slate-700">{shortDate(snapshot.created)} · {new Date(snapshot.created).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div><div className="mt-1 text-[10px] text-slate-400">{snapshot.id} · {snapshot.records.length} designs · {snapshot.variances.length} variances</div></div><button onClick={() => onRestore(snapshot)} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50">Restore</button></div>) : <div className="py-8 text-center text-[11px] text-slate-400">No snapshots yet. Create one to preserve current demo data.</div>}</div>
      </section>
      <section className="rounded-xl border border-slate-200/80 bg-white p-5"><div><h2 className="text-sm font-semibold text-slate-900">Archived designs</h2><p className="mt-1 text-[11px] text-slate-500">Archive approved or rejected records to keep the active list focused.</p></div>
        <div className="mt-4 space-y-2">{data.records.filter((record) => record.status === "Approved" || record.status === "Rejected").slice(0, 5).map((record) => <div key={record.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2"><div className="min-w-0"><div className="truncate text-[11px] font-semibold text-slate-700">{record.title}</div><div className="mt-1 text-[10px] text-slate-400">{record.id} · {record.status}</div></div><button onClick={() => onArchive(record)} className="rounded-md px-2 py-1.5 text-[10px] font-semibold text-slate-500 hover:bg-slate-100">Archive</button></div>)}{!data.records.some((record) => record.status === "Approved" || record.status === "Rejected") && <EmptyState label="No eligible records to archive" />}</div>
      </section>
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 xl:col-span-2"><div><h2 className="text-sm font-semibold text-slate-900">Archive restore</h2><p className="mt-1 text-[11px] text-slate-500">Restore archived records to the active design list.</p></div><div className="mt-3 divide-y divide-slate-100">{data.archived.length ? data.archived.map((record) => <div key={record.id} className="flex items-center justify-between gap-2 py-2.5"><div className="min-w-0"><div className="truncate text-xs font-medium text-slate-700">{record.title}</div><div className="mt-1 text-[10px] text-slate-400">{record.id} · {record.status}</div></div><button onClick={() => onRestoreArchived(record)} className="rounded-md border border-emerald-200 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-50">Restore record</button></div>) : <div className="py-5 text-center text-[11px] text-slate-400">The archive is empty.</div>}</div></section>
    </div>
    <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-[11px] leading-relaxed text-blue-900"><Info size={14} className="mr-1 inline" />Backup and archive actions are simulations persisted in this browser only. They do not connect to a server or external database.</div>
  </div>;
}

function AuditTrail({ entries }: { entries: AuditEntry[] }) {
  return <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-900">System audit trail</h2><p className="mt-1 text-[11px] text-slate-500">Append-only activity history · {entries.length} events</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-800"><ShieldCheck size={12} />Immutable log</span></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wide text-slate-400"><tr><th className="px-5 py-3">Timestamp</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Action</th><th className="px-5 py-3">Target record</th></tr></thead><tbody className="divide-y divide-slate-100">{entries.map((entry) => <tr key={entry.id} className="hover:bg-slate-50/60"><td className="px-5 py-3 text-[11px] text-slate-500">{new Date(entry.time).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}</td><td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">{roleDisplay[entry.role]}</span></td><td className="px-4 py-3 text-xs font-medium text-slate-700">{entry.action}</td><td className="px-5 py-3 font-mono text-[10px] text-emerald-800">{entry.target}</td></tr>)}</tbody></table></div>
    {!entries.length && <div className="p-8"><EmptyState label="No activity recorded yet" /></div>}
  </section>;
}

function PortalKpis({ role, records, variances, references, snapshots, auditCount }: {
  role: Role; records: DesignRecord[]; variances: Variance[]; references: ReferenceData; snapshots: Snapshot[]; auditCount: number;
}) {
  const personal = records.filter((record) => record.owner === "Maria L. Santos");
  const pending = records.filter((record) => record.status === "Pending Review").length;
  const pendingVariance = variances.filter((variance) => variance.status === "Pending Review").length;
  const approved = records.filter((record) => record.status === "Approved").length;
  const approvalRate = records.length ? `${Math.round(approved / records.length * 100)}%` : "0%";
  if (role === "Design Submitter") return <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <KpiCard label="My submissions" value={personal.length} note="all records" icon={FileText} tone="blue" />
    <KpiCard label="Pending review" value={personal.filter((item) => item.status === "Pending Review").length} note="awaiting decision" icon={Clock3} tone="amber" />
    <KpiCard label="Approved designs" value={personal.filter((item) => item.status === "Approved").length} note="approved baselines" icon={CheckCircle2} tone="green" />
    <KpiCard label="Revisions requested" value={personal.filter((item) => item.status === "Returned for Correction").length} note="feedback available" icon={History} tone="rose" />
  </div>;
  if (role === "Admin Reviewer") return <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <KpiCard label="Total submissions" value={records.length} note="shared portfolio" icon={FileText} tone="blue" />
    <KpiCard label="Pending reviews" value={pending} note="design queue" icon={Clock3} tone="amber" />
    <KpiCard label="Variance requests" value={variances.length} note={`${pendingVariance} awaiting triage`} icon={ArrowLeftRight} tone="rose" />
    <KpiCard label="Approval rate" value={approvalRate} note="current portfolio" icon={TrendingUp} tone="green" />
  </div>;
  return <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <KpiCard label="Active designs" value={records.length} note="shared portfolio" icon={FileText} tone="blue" />
    <KpiCard label="Enabled design types" value={references.designTypes.filter((item) => item.enabled).length} note="available to submitters" icon={Settings2} tone="green" />
    <KpiCard label="Backup snapshots" value={snapshots.length} note="local archive" icon={Archive} tone="amber" />
    <KpiCard label="Audit events" value={auditCount} note="append-only trail" icon={ShieldCheck} tone="rose" />
  </div>;
}

function RoleLanding({ onSelectRole, onReset }: { onSelectRole: (role: Role) => void; onReset: () => void }) {
  const roles: { role: PortalRole; title: string; detail: string; icon: typeof ClipboardCheck }[] = [
    { role: "Admin Reviewer", title: "Continue as Admin Reviewer", detail: "Review queues, side-by-side comparisons, analytics, and variance triage", icon: ClipboardCheck },
    { role: "Super Admin", title: "Continue as Super Admin", detail: "Reference checklists, design types, backups, and audit history", icon: Settings2 },
  ];
  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#07162B] px-4 py-10 text-white sm:px-8">
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_25%_20%,rgba(37,99,235,.28),transparent_42%),radial-gradient(ellipse_at_80%_85%,rgba(14,116,144,.18),transparent_38%)]" />
    <button onClick={onReset} className="absolute right-5 top-5 z-10 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-[10px] font-semibold text-slate-300 hover:bg-white/10">Reset demo data</button>
    <section className="relative grid w-full max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-white/[.07] shadow-[0_30px_100px_rgba(0,0,0,.35)] backdrop-blur-xl md:grid-cols-[1.05fr_.95fr]">
      <div className="flex flex-col justify-between p-7 sm:p-10 lg:p-12">
        <div>
          <div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/10"><Landmark size={21} /></span><span><span className="block text-sm font-bold tracking-wide">PPDO Davao del Sur</span><span className="mt-1 block text-[10px] text-blue-100/70">Design Management and Decision Support System</span></span></div>
          <div className="mt-12 inline-flex items-center gap-2 rounded-full border border-blue-200/20 bg-blue-200/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.14em] text-blue-100"><ShieldCheck size={12} />Provincial planning workspace</div>
          <h1 className="mt-5 max-w-lg text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Structured planning for every provincial design.</h1>
          <p className="mt-4 max-w-lg text-sm leading-7 text-slate-300">Centralize Project, Activity, and Training designs, verify documentary completeness, compare design versions, and support consistent variance reviews.</p>
        </div>
        <div className="mt-12 border-t border-white/10 pt-5 text-[10px] text-slate-400">Provincial Planning and Development Office · Design Management Portal</div>
      </div>
      <div className="border-t border-white/10 bg-white/[.035] p-7 sm:p-10 lg:p-12 md:border-l md:border-t-0">
        <div className="text-[10px] font-bold uppercase tracking-[.15em] text-blue-200">Demo role launcher</div>
        <h2 className="mt-2 text-2xl font-semibold">Welcome</h2>
        <p className="mt-1 text-xs text-slate-300">Choose your account type to continue.</p>
        <div className="mt-6 space-y-3">{roles.map(({ role, title, detail, icon: Icon }) => <button key={role} onClick={() => onSelectRole(role)} className="group flex w-full items-start gap-3 rounded-xl border border-white/15 bg-white/[.06] p-4 text-left transition hover:border-blue-200/50 hover:bg-white/[.11]"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-400/15 text-blue-100"><Icon size={18} /></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-white">{title}</span><span className="mt-1 block text-[11px] leading-relaxed text-slate-300">{detail}</span></span><ChevronRight size={16} className="mt-1 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-white" /></button>)}</div>
        <button onClick={() => onSelectRole("Design Submitter")} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-3.5 text-xs font-bold text-[#10243e] transition hover:bg-blue-50">Design Submitter? Enter the submission portal <ArrowRight size={14} /></button>
        <div className="mt-5 flex items-center justify-center gap-2 text-[10px] text-slate-400"><LockKeyhole size={12} />Capstone prototype with sample data. Demo sign-in, no password needed.</div>
      </div>
    </section>
  </main>;
}

export function PublicLanding({ data, onEnterSubmitter, onEnterReviewer, onPreview, onAction }: {
  data: AppData;
  onEnterSubmitter: () => void;
  onEnterReviewer: () => void;
  onPreview: (feature: string) => void;
  onAction: (message: string) => void;
}) {
  const [story, setStory] = useState("Service delivery");
  const approved = data.records.filter((record) => record.status === "Approved").length;
  const pending = data.records.filter((record) => record.status === "Pending Review").length;
  const returned = data.records.filter((record) => record.status === "Returned for Correction").length;
  const rejected = data.records.filter((record) => record.status === "Rejected").length;
  const varianceTotal = data.variances.reduce((sum, item) => sum + item.expenses - item.allotted, 0);
  const stages = [
    { title: "Pending review", count: pending, color: "bg-amber-500" },
    { title: "Approved", count: approved, color: "bg-emerald-600" },
    { title: "Returned for correction", count: returned, color: "bg-orange-500" },
    { title: "Rejected", count: rejected, color: "bg-rose-600" },
  ];
  const features = [
    { title: "Requirement Checklists", icon: ListChecks, detail: "Type-specific documentary requirements with a live submission completeness check." },
    { title: "Side-by-Side Version Comparison", icon: ArrowLeftRight, detail: "Reviewer and submitter views highlight changes between original and revised design parameters." },
    { title: "Descriptive Variance Analytics", icon: BarChart3, detail: "Budget and timeframe shifts remain linked to approved baselines for transparent triage." },
    { title: "Human-in-the-Loop Decision Support", icon: Sparkles, detail: "Simulated TF-IDF and XGBoost signals assist review. PPDO personnel retain final authority." },
  ];
  const stories: Record<string, { heading: string; copy: string; metric: string; label: string }> = {
    "Service delivery": { heading: "A clearer route from proposal to decision", copy: "Submitters see one consistent checklist, track review status, and respond to correction notes without losing the approved baseline.", metric: String(data.records.length), label: "design records in the shared demo portfolio" },
    "Review quality": { heading: "Review context stays with each design", copy: "Reviewers can inspect attachments, compare revisions, and record decisions in a role-aware audit trail.", metric: `${Math.round((approved / Math.max(data.records.length, 1)) * 100)}%`, label: "current approval share" },
    "Variance oversight": { heading: "Variance requests are linked to approved work", copy: "Budget changes and timeframe shifts remain visible alongside written justification and historical records.", metric: money(varianceTotal), label: "net requested budget variance" },
  };
  return <main className="bg-[#f4f6f9]">
    <section className="overflow-hidden bg-[#10243e] text-white">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-12 md:px-8 md:py-16 lg:grid-cols-[1.15fr_.85fr] lg:items-center">
        <div><div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.13em] text-blue-100"><Landmark size={13} />Davao del Sur Provincial Government</div>
          <h1 className="max-w-3xl text-3xl font-semibold leading-tight tracking-[-.035em] sm:text-4xl lg:text-[46px]">A unified workspace for provincial design management</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300">Centralized submission, review, and decision support for Project Designs, Activity Designs, and Training Designs, with clear variance triage from proposal to implementation.</p>
          <div className="mt-7 flex flex-wrap gap-3"><button onClick={onEnterSubmitter} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-3 text-xs font-bold text-[#10243e] shadow-sm hover:bg-blue-50">Enter Submitter Portal <ArrowRight size={15} /></button><button onClick={onEnterReviewer} className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-4 py-3 text-xs font-semibold text-white hover:bg-white/10"><ClipboardCheck size={15} />Launch Reviewer Workspace</button></div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[10px] text-slate-300"><span className="inline-flex items-center gap-1.5"><CheckCircle2 size={13} className="text-emerald-300" />Eight seeded demo records</span><span className="inline-flex items-center gap-1.5"><LockKeyhole size={13} className="text-blue-200" />Browser-local data</span><span className="inline-flex items-center gap-1.5"><Activity size={13} className="text-blue-200" />Live shared workflow</span></div>
        </div>
        <div className="relative"><div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-blue-400/10 blur-3xl" /><div className="relative rounded-lg border border-white/15 bg-white/[.07] p-5 shadow-2xl backdrop-blur-sm">
          <div className="flex items-start justify-between"><div><div className="text-[10px] font-semibold uppercase tracking-[.14em] text-blue-200">Live review pipeline</div><div className="mt-1 text-sm font-semibold">Current portfolio snapshot</div></div><span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-[9px] font-bold text-emerald-200">LIVE DEMO DATA</span></div>
          <div className="mt-5 grid grid-cols-2 gap-3">{stages.map((stage) => <div key={stage.title} className="rounded-lg border border-white/10 bg-[#0c1e34]/70 p-3"><div className="text-[10px] text-slate-300">{stage.title}</div><div className="mt-1 text-2xl font-semibold tabular-nums">{stage.count}</div><div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full ${stage.color}`} style={{ width: `${data.records.length ? stage.count / data.records.length * 100 : 0}%` }} /></div></div>)}</div>
          <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 text-[10px]"><span className="text-slate-300">Variance requests awaiting triage</span><span className="font-semibold tabular-nums text-white">{data.variances.filter((item) => item.status === "Pending Review").length}</span></div>
        </div></div>
      </div>
    </section>
    <div className="mx-auto max-w-[1440px] space-y-10 px-5 py-10 md:px-8 md:py-12">
      <section><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><div className="text-[10px] font-bold uppercase tracking-[.15em] text-[#31577e]">System capabilities</div><h2 className="mt-1 text-xl font-semibold text-slate-900">Built around a transparent review journey</h2></div><p className="max-w-lg text-xs leading-relaxed text-slate-500">Explore interactive examples of the shared tools used across submitter and reviewer workspaces.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{features.map(({ title, icon: Icon, detail }) => <button key={title} onClick={() => onPreview(title)} className="group rounded-lg border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#eaf0f6] text-[#1d4773]"><Icon size={17} /></span><span className="mt-4 block text-xs font-semibold text-slate-900">{title}</span><span className="mt-2 block min-h-12 text-[11px] leading-relaxed text-slate-500">{detail}</span><span className="mt-3 inline-flex items-center gap-1 text-[10px] font-semibold text-[#1d4773]">Open preview <ArrowRight size={12} className="transition group-hover:translate-x-0.5" /></span></button>)}</div>
      </section>
      <section className="grid gap-6 lg:grid-cols-[1fr_.95fr]">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="text-[10px] font-bold uppercase tracking-[.15em] text-[#31577e]">System architecture and standards</div><h2 className="mt-1 text-lg font-semibold text-slate-900">A structured civic technology workflow</h2><p className="mt-2 text-[11px] leading-relaxed text-slate-500">Standards and architecture references are presented for demonstration. This prototype runs entirely in the browser and does not connect to a database service.</p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{["Provincial Department Submissions", "Historical Variance Archive", "MySQL Records Store", "TF-IDF Vectorizer", "XGBoost Classifier", "ISO/IEC 25010 Quality Standards"].map((item) => <InlineStandardBadge key={item} label={item} />)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="text-[10px] font-bold uppercase tracking-[.15em] text-[#31577e]">Operational impact stories</div><h2 className="mt-1 text-lg font-semibold text-slate-900">Measure progress with shared records</h2>
          <div className="mt-4 flex flex-wrap gap-1 border-b border-slate-100">{Object.keys(stories).map((item) => <button key={item} onClick={() => { setStory(item); onAction(`Viewed ${item} impact story`); }} className={`rounded-t-lg px-3 py-2 text-[10px] font-semibold ${story === item ? "border-b-2 border-[#16355c] text-[#16355c]" : "text-slate-500 hover:text-slate-800"}`}>{item}</button>)}</div>
          <div className="grid gap-4 py-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><h3 className="text-sm font-semibold text-slate-800">{stories[story].heading}</h3><p className="mt-2 text-[11px] leading-relaxed text-slate-500">{stories[story].copy}</p></div><div className="rounded-lg bg-[#edf2f7] px-4 py-3 sm:min-w-36"><div className="text-xl font-semibold tabular-nums text-[#16355c]">{stories[story].metric}</div><div className="mt-1 text-[9px] leading-relaxed text-slate-500">{stories[story].label}</div></div></div>
        </div>
      </section>
      <section className="rounded-lg border border-slate-200 bg-white px-5 py-4"><div className="grid gap-4 sm:grid-cols-3 sm:items-center"><div><div className="text-[10px] font-bold uppercase tracking-[.13em] text-slate-400">Live system metrics</div><div className="mt-1 text-xs font-semibold text-slate-800">One portfolio, connected workflows</div></div><Metric value={String(data.records.length)} label="design submissions" /><Metric value={`${approved}`} label="approved designs" /><Metric value={money(varianceTotal)} label="net variance amount" /></div></section>
      <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-[10px] text-slate-500 sm:flex-row"><span>Provincial Planning and Development Office of Davao del Sur</span><span>PPDO Web-Based Design Management and Decision Support System</span></footer>
    </div>
  </main>;
}

function InlineStandardBadge({ label }: { label: string }) {
  return <div className="flex min-h-[65px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2"><svg viewBox="0 0 32 32" aria-hidden="true" className="h-7 w-7 shrink-0 text-[#31577e]" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="4" y="4" width="24" height="24" rx="6" /><path d="M10 12h12M10 16h8M10 20h10" /><circle cx="23" cy="21" r="2" fill="currentColor" stroke="none" /></svg><span className="text-[9px] font-semibold leading-snug text-slate-600">{label}</span></div>;
}

function Metric({ value, label }: { value: string; label: string }) {
  return <div className="border-l border-slate-100 pl-4"><div className="text-sm font-semibold tabular-nums text-[#16355c]">{value}</div><div className="mt-1 text-[9px] text-slate-500">{label}</div></div>;
}

export function LoginView({ data, onSignIn, onBack, onForgotPassword, onSelectRole, onInvalidSubmit }: {
  data: AppData;
  onSignIn: (role: PortalRole) => void;
  onBack: () => void;
  onForgotPassword: () => void;
  onSelectRole: (role: PortalRole) => void;
  onInvalidSubmit: (message: string) => void;
}) {
  const portalRoles: PortalRole[] = ["Design Submitter", "Admin Reviewer", "Super Admin"];
  const emailByRole: Record<PortalRole, string> = {
    "Design Submitter": "maria.santos@ppdo.gov.ph",
    "Admin Reviewer": "lourdes.reyes@ppdo.gov.ph",
    "Super Admin": "paolo.dizon@ppdo.gov.ph",
  };
  const [selectedRole, setSelectedRole] = useState<PortalRole>("Design Submitter");
  const [email, setEmail] = useState(emailByRole["Design Submitter"]);
  const [password, setPassword] = useState("ppdo-demo");
  const [formError, setFormError] = useState("");
  const approvedCount = data.records.filter((record) => record.status === "Approved").length;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError("Enter a valid email address to continue.");
      onInvalidSubmit("Enter a valid email address to continue.");
      return;
    }
    if (!password.trim()) {
      setFormError("Enter any non-empty demo password to continue.");
      onInvalidSubmit("Enter any non-empty demo password to continue.");
      return;
    }
    setFormError("");
    onSignIn(selectedRole);
  };

  return <main className="min-h-screen bg-[#f2f5f8]">
    <div className="mx-auto grid min-h-screen max-w-[1440px] md:grid-cols-[1.05fr_.95fr]">
      <section className="relative flex flex-col justify-between overflow-hidden bg-[#10243e] px-6 py-10 text-white sm:px-10 md:px-14 lg:px-16 lg:py-14">
        <div className="pointer-events-none absolute -right-24 -top-20 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-8 -top-4 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.13em] text-blue-100"><Landmark size={14} />Davao del Sur Provincial Government</div>
            <button type="button" onClick={onBack} className="rounded-md border border-white/20 px-3 py-2 text-[10px] font-semibold text-slate-100 transition hover:bg-white/10">Return to public portal</button>
          </div>
          <h1 className="mt-8 max-w-xl text-3xl font-semibold leading-tight tracking-[-.035em] sm:text-4xl">Your provincial design workspace starts here</h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-300">Sign in to prepare submissions, review project decisions, and manage trusted provincial records in one connected workspace.</p>
          <div className="mt-8 space-y-3">
            {[["Prepare with clarity", "Type-specific checklists guide every submission."], ["Review with context", "Compare versions and record clear decisions."], ["Keep a complete record", "Track changes and variance requests in one place."]].map(([title, detail]) => <div key={title} className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/[.04] p-3.5"><span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-400/15 text-emerald-200"><CheckCircle2 size={15} /></span><span><span className="block text-xs font-semibold">{title}</span><span className="mt-1 block text-[11px] leading-relaxed text-slate-300">{detail}</span></span></div>)}
          </div>
        </div>
        <div className="relative mt-8 grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-white/10 bg-white/[.05] p-4"><div className="text-2xl font-semibold tabular-nums">{data.records.length}</div><div className="mt-1 text-[10px] text-slate-300">shared design records</div></div>
          <div className="rounded-lg border border-white/10 bg-white/[.05] p-4"><div className="text-2xl font-semibold tabular-nums">{approvedCount}</div><div className="mt-1 text-[10px] text-slate-300">approved baselines</div></div>
        </div>
        <div className="relative mt-8 flex items-center gap-2 border-t border-white/10 pt-5 text-[10px] text-slate-400"><ShieldCheck size={14} className="text-emerald-300" />Local prototype access for PPDO workflow demonstration</div>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-8 lg:px-10">
        <div className="w-full max-w-[470px] rounded-lg border border-slate-200 bg-white p-6 shadow-[0_12px_40px_rgba(15,35,60,.08)] sm:p-8">
          <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-lg bg-[#eaf0f6] text-[#17385f]"><LockKeyhole size={20} /></div>
          <div className="text-[10px] font-bold uppercase tracking-[.15em] text-[#31577e]">PPDO demo login</div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Sign in to continue</h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">Choose a demo portal and continue with its prefilled account.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Field label="Portal">
              <select value={selectedRole} onChange={(event) => {
                const nextRole = portalRoles.find((item) => item === event.target.value);
                if (!nextRole) return;
                setSelectedRole(nextRole);
                setEmail(emailByRole[nextRole]);
                setFormError("");
                onSelectRole(nextRole);
              }} className={inputClass}>
                {portalRoles.map((item) => <option key={item} value={item}>{roleDisplay[item]}</option>)}
              </select>
            </Field>
            <Field label="Email address">
              <span className="relative block"><Mail size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input autoComplete="username" className={`${inputClass} pl-9`} type="email" value={email} onChange={(event) => { setEmail(event.target.value); setFormError(""); }} placeholder="name@ppdo.gov.ph" /></span>
            </Field>
            <Field label="Password">
              <span className="relative block"><LockKeyhole size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input autoComplete="current-password" className={`${inputClass} pl-9`} type="password" value={password} onChange={(event) => { setPassword(event.target.value); setFormError(""); }} placeholder="Enter your demo password" /></span>
            </Field>
            <div className="flex justify-end"><button type="button" onClick={onForgotPassword} className="text-[11px] font-semibold text-[#31577e] hover:text-[#10243e] hover:underline">Forgot password?</button></div>
            {formError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11px] font-medium text-rose-800">{formError}</p>}
            <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#16355c] px-4 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#102b4b]">Sign in to workspace <ArrowRight size={15} /></button>
          </form>

          <div className="mt-5 rounded-lg border border-blue-100 bg-[#f4f7fb] p-3.5 text-[10px] leading-relaxed text-slate-600"><span className="font-semibold text-[#17385f]">Demo credentials</span><div className="mt-1">Email {emailByRole[selectedRole]} · Password ppdo-demo</div><div className="mt-1">This local demo does not send credentials to a server.</div></div>
        </div>
      </section>
    </div>
  </main>;
}

export function FeaturePreview({ feature, data }: { feature: string; data: AppData }) {
  const returned = data.records.find((record) => record.status === "Returned for Correction") ?? data.records[0];
  if (feature === "Requirement Checklists") {
    const items = data.references.requirements[returned.type] ?? [];
    return <div className="grid gap-4 sm:grid-cols-2"><div><div className="mb-2 text-xs font-semibold text-slate-800">{returned.type} requirements</div><div className="space-y-2">{items.map((item) => <div key={item.id} className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-xs text-slate-700"><CheckCircle2 size={14} className={item.enabled ? "text-emerald-700" : "text-slate-300"} />{item.label}</div>)}</div></div><div className="rounded-lg bg-[#edf2f7] p-4"><div className="text-xs font-semibold text-[#16355c]">Completeness validator</div><p className="mt-2 text-[11px] leading-relaxed text-slate-600">Every enabled requirement, required field, and mock document must be verified before submission.</p><div className="mt-4 rounded-lg bg-white p-3 text-[10px] font-semibold text-emerald-800">Ready for review when all checks are complete</div></div></div>;
  }
  if (feature === "Side-by-Side Version Comparison") return <VersionComparison original={returned.original} revised={{ objective: returned.objective, schedule: returned.schedule, budget: returned.budget, outcomes: returned.outcomes }} />;
  if (feature === "Descriptive Variance Analytics") {
    const total = data.variances.reduce((sum, item) => sum + item.expenses - item.allotted, 0);
    return <div className="grid gap-4 sm:grid-cols-3"><Metric value={money(total)} label="net requested change" /><Metric value={String(data.variances.length)} label="linked requests" /><Metric value={String(data.variances.filter((item) => item.status === "Pending Review").length)} label="awaiting triage" /></div>;
  }
  return <div className="rounded-lg border border-[#d6e0ea] bg-[#edf2f7] p-4"><div className="flex items-center gap-2 text-sm font-semibold text-[#16355c]"><Sparkles size={16} />Advisory signal preview</div><p className="mt-2 text-xs leading-relaxed text-slate-600">Keyword extraction and budget variance signals can help reviewers prioritize questions. The system never replaces professional judgment or formal PPDO approval.</p><div className="mt-4 flex flex-wrap gap-2">{["evidence", "mitigation", "quality", "schedule"].map((term) => <span key={term} className="rounded-md bg-white px-2.5 py-1.5 text-[10px] font-semibold text-[#31577e]">{term}</span>)}</div></div>;
}

function RevisionHistory({ records, onOpen, onRevise }: {
  records: DesignRecord[]; onOpen: (record: DesignRecord) => void; onRevise: (record: DesignRecord) => void;
}) {
  const revisions = records.filter((record) => record.status === "Returned for Correction" || (record.version ?? 1) > 1 || record.reviewerNote);
  return <div className="space-y-4">{revisions.length ? revisions.map((record) => <article key={record.id} className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><div className="text-sm font-semibold text-slate-900">{record.title}</div><div className="mt-1 text-[10px] text-slate-500">{record.id} · Version {record.version ?? 1} · {shortDate(record.submitted)}</div></div><StatusBadge status={record.status} /></div>
    {record.reviewerNote && <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-3"><div className="text-[10px] font-semibold uppercase tracking-wide text-orange-800">Reviewer feedback</div><p className="mt-1 text-xs leading-relaxed text-orange-900">{record.reviewerNote}</p></div>}
    <div className="mt-4"><VersionComparison original={record.original} revised={{ objective: record.objective, schedule: record.schedule, budget: record.budget, outcomes: record.outcomes }} /></div>
    <div className="mt-4 flex flex-wrap justify-end gap-2"><button onClick={() => onOpen(record)} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50">Open version details</button>{record.status === "Returned for Correction" && <button onClick={() => onRevise(record)} className="rounded-lg bg-[#16355c] px-3 py-2 text-[10px] font-semibold text-white hover:bg-[#102b4b]">Edit and resubmit</button>}</div>
  </article>) : <EmptyState label="No revisions or reviewer feedback yet" />}</div>;
}

function AnalyticsPage({ records, variances }: { records: DesignRecord[]; variances: Variance[] }) {
  const types = [...new Set([...designTypes, ...records.map((item) => item.type)])].map((type) => ({ label: type, count: records.filter((record) => record.type === type).length }));
  const outcomes: { label: Status; color: string }[] = [
    { label: "Approved", color: "bg-emerald-600" }, { label: "Pending Review", color: "bg-amber-500" },
    { label: "Returned for Correction", color: "bg-orange-500" }, { label: "Rejected", color: "bg-rose-600" },
  ];
  const maxType = Math.max(1, ...types.map((item) => item.count));
  const maxVariance = Math.max(1, ...variances.map((item) => Math.abs(item.expenses - item.allotted)));
  const totalVariance = variances.reduce((sum, item) => sum + item.expenses - item.allotted, 0);
  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-3"><KpiCard label="Designs in portfolio" value={records.length} note="all design types" icon={FileText} tone="blue" /><KpiCard label="Approved share" value={`${Math.round(records.filter((item) => item.status === "Approved").length / Math.max(records.length, 1) * 100)}%`} note="current outcomes" icon={TrendingUp} tone="green" /><KpiCard label="Net budget variance" value={money(totalVariance)} note="all requests combined" icon={ArrowLeftRight} tone={totalVariance > 0 ? "rose" : "green"} /></div>
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="rounded-lg border border-slate-200 bg-white p-5"><h2 className="text-sm font-semibold text-slate-900">Submissions by design type</h2><p className="mt-1 text-[10px] text-slate-500">Share of current records by type</p><div className="mt-5 space-y-4">{types.map((item) => <div key={item.label}><div className="mb-1.5 flex justify-between text-[11px]"><span className="text-slate-600">{item.label}</span><span className="font-semibold tabular-nums text-slate-800">{item.count}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#31577e]" style={{ width: `${item.count / maxType * 100}%` }} /></div></div>)}</div></section>
      <section className="rounded-lg border border-slate-200 bg-white p-5"><h2 className="text-sm font-semibold text-slate-900">Review outcome trends</h2><p className="mt-1 text-[10px] text-slate-500">Current stage distribution across the portfolio</p><div className="mt-5 space-y-4">{outcomes.map((item) => { const count = records.filter((record) => record.status === item.label).length; return <div key={item.label}><div className="mb-1.5 flex justify-between text-[11px]"><span className="text-slate-600">{item.label}</span><span className="font-semibold tabular-nums text-slate-800">{count}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${item.color}`} style={{ width: `${records.length ? count / records.length * 100 : 0}%` }} /></div></div>; })}</div></section>
      <section className="rounded-lg border border-slate-200 bg-white p-5 xl:col-span-2"><div className="flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-sm font-semibold text-slate-900">Variance exposure by request</h2><p className="mt-1 text-[10px] text-slate-500">Difference between actual expenses and the approved allotment</p></div><div className="text-right"><div className="text-[9px] text-slate-400">NET VARIANCE</div><div className="text-lg font-semibold tabular-nums text-[#16355c]">{money(totalVariance)}</div></div></div><div className="mt-5 space-y-3">{variances.map((item) => { const amount = item.expenses - item.allotted; return <div key={item.id} className="grid gap-1 sm:grid-cols-[1fr_auto] sm:items-center"><div className="min-w-0"><div className="truncate text-[11px] font-medium text-slate-700">{item.designTitle}</div><div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${amount > 0 ? "bg-orange-500" : "bg-emerald-600"}`} style={{ width: `${Math.max(Math.abs(amount) / maxVariance * 100, 4)}%` }} /></div></div><div className={`text-xs font-semibold tabular-nums ${amount > 0 ? "text-orange-800" : "text-emerald-800"}`}>{amount > 0 ? "+" : ""}{money(amount)}</div></div>; })}{!variances.length && <EmptyState label="No variance requests in the portfolio" />}</div></section>
    </div>
  </div>;
}

function ApprovedArchive({ records, variances, onOpen }: { records: DesignRecord[]; variances: Variance[]; onOpen: (record: DesignRecord) => void }) {
  return <section className="overflow-hidden rounded-lg border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-900">Approved design archive</h2><p className="mt-1 text-[10px] text-slate-500">Approved baselines with related variance requests</p></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-800">{records.length} approved</span></div>
    {records.length ? <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Approved design</th><th className="px-4 py-3">Design type</th><th className="px-4 py-3">Approved budget</th><th className="px-4 py-3">Variance history</th><th className="px-5 py-3 text-right">Record</th></tr></thead><tbody className="divide-y divide-slate-100">{records.map((record) => { const related = variances.filter((item) => item.designId === record.id); return <tr key={record.id} className="hover:bg-slate-50"><td className="px-5 py-3"><div className="text-xs font-semibold text-slate-800">{record.title}</div><div className="mt-1 text-[10px] text-slate-400">{record.id} · {record.district}</div></td><td className="px-4 py-3 text-[11px] text-slate-600">{record.type}</td><td className="px-4 py-3 text-xs font-semibold tabular-nums text-slate-800">{money(record.budget)}</td><td className="px-4 py-3 text-[11px] text-slate-600">{related.length} requests</td><td className="px-5 py-3 text-right"><button onClick={() => onOpen(record)} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50">View baseline</button></td></tr>; })}</tbody></table></div> : <div className="p-8"><EmptyState label="No approved designs yet" /></div>}</section>;
}

export default App;
