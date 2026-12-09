/** Modules × actions. Enforced on the server (requireAdmin); the client only uses it to hide UI. */
export const ACTIONS = ["view", "create", "edit", "delete", "export", "approve"] as const;
export type Action = (typeof ACTIONS)[number];

export const MODULES = {
  dashboard: "Dashboard",
  appointments: "Appointments & calendar",
  payments: "Invoices & payments",
  clients: "Clients",
  services: "Services & categories",
  stylists: "Stylists",
  reports: "Reports",
  settings: "Business & booking settings",
  rule_cancellation: "Cancellation window setting",
  rule_refund: "Late-cancellation refund setting",
  rule_deposit: "Deposit setting",
  rule_reschedule: "Reschedule setting",
  providers: "WhatsApp / SMS credentials",
  users: "Staff & customer accounts",
  roles: "Roles & permissions",
} as const;
export type Module = keyof typeof MODULES;
export type Permission = `${Module}.${Action}`;

export const ALL_PERMISSIONS = (Object.keys(MODULES) as Module[]).flatMap((m) => ACTIONS.map((a) => `${m}.${a}` as Permission));
export const SUPER_ADMIN = "super_admin";

const grant = (module: Module, ...actions: Action[]) => actions.map((a) => `${module}.${a}` as Permission);

/** Seeded, editable roles. "Late refund" is deliberately granted to nobody: owner-only by default. */
export const DEFAULT_ROLES: { key: string; name: string; permissions: Permission[] }[] = [
  { key: SUPER_ADMIN, name: "Super-Admin", permissions: ALL_PERMISSIONS },
  {
    key: "manager",
    name: "Manager",
    permissions: [
      ...grant("dashboard", "view"),
      ...grant("appointments", "view", "create", "edit", "delete", "export", "approve"),
      ...grant("payments", "view", "create", "edit", "export", "approve"),
      ...grant("clients", "view", "create", "edit", "export"),
      ...grant("services", "view", "create", "edit", "delete"),
      ...grant("stylists", "view", "create", "edit", "delete"),
      ...grant("reports", "view", "export"),
      ...grant("settings", "view", "edit"),
      ...grant("rule_cancellation", "edit"),
      ...grant("rule_deposit", "edit"),
      ...grant("rule_reschedule", "edit"),
    ],
  },
  {
    // For stylists who sign in: they only ever see their own bookings (enforced on the server).
    key: "stylist",
    name: "Stylist",
    permissions: [...grant("dashboard", "view"), ...grant("appointments", "view", "edit")],
  },
  {
    key: "reception",
    name: "Receptionist",
    permissions: [
      ...grant("dashboard", "view"),
      ...grant("appointments", "view", "create", "edit"),
      ...grant("payments", "view", "create"),
      ...grant("clients", "view", "create", "edit"),
      ...grant("services", "view"),
      ...grant("stylists", "view"),
    ],
  },
];
