import type { PolicyLine, Status } from "@/lib/policy";
import type { Permission } from "@/lib/permissions";
import type { Business, Templates } from "@/lib/salon-template";

export interface ServiceView extends PolicyLine {
  id: string; categoryId: string; name: string; nameBn?: string; description: string; durationMin: number; bufferMin: number; active: boolean;
}
export interface CategoryView { id: string; name: string; nameBn?: string; order: number }
export interface DayHoursView { off: boolean; start: number; end: number; breaks: { start: number; end: number }[] }
export interface StylistView { id: string; name: string; phone: string; serviceIds: string[]; week: DayHoursView[]; daysOff: string[]; active: boolean; avatar?: string }

export interface PublicData {
  business: Business;
  categories: CategoryView[];
  services: ServiceView[];
  stylists: { id: string; name: string; avatar?: string; serviceIds: string[] }[];
  googleEnabled: boolean;
}

export interface AppointmentView {
  id: string; code: string; token: string; customerId: string; customerName: string; phone: string;
  stylistId: string; stylistName: string; startAt: string; endAt: string; status: Status;
  source: "online" | "walkin" | "phone"; notes: string; trxClaim: string;
  lines: (PolicyLine & { serviceId: string; name: string; nameBn?: string; durationMin: number; bufferMin: number })[];
  deposit: number; taxPercent: number; tip: number;
  totals: { subtotal: number; discount: number; tax: number; total: number; paid: number; refunded: number; refundDue: number; balance: number };
  payments: { id: string; kind: "payment" | "refund"; amount: number; status: "done" | "due"; method: string; trxId: string; note: string; at: string }[];
  history: { status: string; at: string; by: string; note: string }[];
  cancel: { paid: number; refund: number; withheld: number; late: boolean; windowHours: number } | null;
  reschedule: { ok: boolean; reason: string; left: number } | null;
}

export interface CustomerView { id: string; phone: string; name: string; email: string; language: "en" | "bn" }
export interface AdminMe {
  id: string; name: string; email: string; avatar: string; roleName: string; permissions: Permission[];
  /** Set when the account belongs to a stylist; everything they see is limited to that stylist. */
  stylist: { id: string; name: string } | null;
}

export interface ClientView extends CustomerView { allergies: string; preferences: string; status: string; visits: number; lastVisit: string | null }
export interface BlockView { id: string; stylistId: string; startAt: string; endAt: string; reason: string }
export interface DashboardData {
  date: string; counts: Partial<Record<Status, number>>; collected: number; refunded: number; completedValue: number;
  expected: number; failedMessages: number; appointments: AppointmentView[];
  /** True for a stylist's own view: money collected is not shown. */
  scoped: boolean;
}
export interface ReportData {
  date: string;
  counts: Partial<Record<Status, number>>;
  byService: { name: string; count: number; value: number }[];
  byStylist: { name: string; count: number; value: number }[];
  cash: { method: string; received: number; refunded: number; net: number }[];
  entries: { code: string; customer: string; kind: "payment" | "refund"; method: string; trxId: string; amount: number; at: string; by: string }[];
  billed: number;
}
export interface RoleView { id: string; key: string; name: string; permissions: Permission[]; system: boolean; users: number }
export interface AccountView { id: string; name: string; email: string; roleKey: string; status: "active" | "suspended"; totpEnabled: boolean; avatar: string; stylistId: string }
export interface LoginView { id: string; audience: string; identifier: string; success: boolean; detail: string; ip: string; userAgent: string; at: string }
export interface ProvidersView {
  whatsapp: { enabled: boolean; phoneNumberId: string; token: string; otpTemplate: string };
  sms: { enabled: boolean; url: string; apiKey: string; senderId: string };
}
export interface SettingsData { business: Business; templates: Templates }
