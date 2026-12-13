import type { ObjectId } from "mongodb";
import type { Payment, PolicyLine, Status } from "@/lib/policy";
import type { Permission } from "@/lib/permissions";
import type { Business, Templates } from "@/lib/salon-template";

export type Lang = "en" | "bn";

export interface CustomerDoc {
  _id: ObjectId;
  phone: string;
  name: string;
  email: string;
  language: Lang;
  googleSub?: string;
  allergies: string;
  preferences: string;
  status: "active" | "suspended" | "deleted";
  createdAt: Date;
}

export interface AdminDoc {
  _id: ObjectId;
  email: string;
  name: string;
  roleKey: string;
  passwordHash: string;
  totpSecret: string | null; // encrypted
  totpEnabled: boolean;
  totpLastStep: number;
  status: "active" | "suspended";
  createdAt: Date;
  /** Cloudinary URL of the profile photo. */
  avatar?: string;
  /** Set for stylists who sign in: they then only see their own work. */
  stylistId?: ObjectId | null;
  /** True while the account still uses the auto-generated temporary credentials. */
  mustChangePassword?: boolean;
}

export interface RoleDoc {
  _id: ObjectId;
  key: string;
  name: string;
  permissions: Permission[];
  system: boolean;
}

export type Audience = "customer" | "admin";

export interface SessionDoc {
  _id: ObjectId;
  audience: Audience;
  userId: ObjectId;
  tokenHash: string;
  prevTokenHash: string | null;
  rotatedAt: Date | null;
  createdAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
  userAgent: string;
  ip: string;
}

export interface LoginDoc {
  _id: ObjectId;
  audience: Audience;
  userId: ObjectId | null;
  identifier: string;
  success: boolean;
  detail: string;
  ip: string;
  userAgent: string;
  at: Date;
}

export interface CategoryDoc { _id: ObjectId; name: string; nameBn?: string; order: number }

export interface ServiceDoc extends PolicyLine {
  _id: ObjectId;
  categoryId: ObjectId;
  name: string;
  nameBn?: string;
  description: string;
  durationMin: number;
  bufferMin: number;
  active: boolean;
}

export interface DayHours { off: boolean; start: number; end: number; breaks: { start: number; end: number }[] }

export interface StylistDoc {
  _id: ObjectId;
  name: string;
  phone: string;
  serviceIds: ObjectId[];
  week: DayHours[]; // index 0 = Sunday
  daysOff: string[];
  active: boolean;
  avatar?: string;
}

export interface LineDoc extends PolicyLine {
  serviceId: ObjectId;
  name: string;
  nameBn?: string;
  durationMin: number;
  bufferMin: number;
}

export interface PaymentDoc extends Payment {
  id: string;
  key: string;
  method: "cash" | "bkash" | "nagad" | "";
  trxId: string;
  note: string;
  at: Date;
  paidAt: Date | null;
  by: string;
}

export interface AppointmentDoc {
  _id: ObjectId;
  code: string;
  customerId: ObjectId;
  customerName: string;
  phone: string;
  stylistId: ObjectId;
  stylistName: string;
  startAt: Date;
  endAt: Date;
  busyUntil: Date;
  lines: LineDoc[];
  status: Status;
  source: "online" | "walkin" | "phone";
  notes: string;
  trxClaim: string;
  discount: number;
  taxPercent: number;
  tip: number;
  payments: PaymentDoc[];
  rescheduleCount: number;
  history: { status: string; at: Date; by: string; note: string }[];
  version: number;
  idempotencyKey: string;
  createdAt: Date;
  updatedAt: Date;
}

/** One document per occupied 5-minute unit of a stylist. The unique _id IS the double-booking guard. */
export interface LockDoc {
  _id: string; // "<stylistId>|<epoch minute>"
  ownerId: ObjectId;
  stylistId: ObjectId;
  at: Date;
  expiresAt?: Date; // holds only
}

export interface HoldDoc {
  _id: ObjectId;
  stylistId: ObjectId;
  serviceIds: ObjectId[];
  startAt: Date;
  secretHash: string;
  expiresAt: Date;
}

export interface BlockDoc { _id: ObjectId; stylistId: ObjectId; startAt: Date; endAt: Date; reason: string; createdBy: string }

export interface NotificationDoc {
  _id: ObjectId;
  appointmentId: ObjectId | null;
  type: keyof Templates | "otp";
  to: string;
  body: string;
  sendAt: Date;
  startAt: Date | null; // appointment time this was written for
  status: "queued" | "sending" | "sent" | "failed" | "cancelled";
  attempts: number;
  lastError: string;
  dedupeKey: string;
  lockedUntil: Date | null;
}

export interface ProviderConfig {
  whatsapp: { enabled: boolean; phoneNumberId: string; token: string; otpTemplate: string };
  sms: { enabled: boolean; url: string; apiKey: string; senderId: string };
}

export type SettingDoc =
  | { _id: "business"; value: Business }
  | { _id: "templates"; value: Templates }
  | { _id: "providers"; value: ProviderConfig }
  | { _id: "setup"; value: { email: string; password: string } };

export interface OtpDoc { _id: string; codeHash: string; attempts: number; expiresAt: Date }
export interface RateDoc { _id: string; count: number; expiresAt: Date }
export interface AuditDoc { _id: ObjectId; action: string; actor: string; target: string; detail: string; at: Date }
