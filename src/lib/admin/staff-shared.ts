export const PERMISSIONS = [
  { key: "reports", group: "Overview", label: "Dashboard & sales reports", desc: "Sales numbers, charts, download reports" },
  { key: "orders.view", group: "Orders", label: "See orders", desc: "Order list, order details, new-order alerts" },
  { key: "orders.manage", group: "Orders", label: "Handle orders", desc: "Confirm / ship / deliver / cancel, notes, slips, returns" },
  { key: "orders.delete", group: "Orders", label: "Delete orders", desc: "Remove orders permanently" },
  { key: "catalog", group: "Catalog", label: "Products, categories & stock", desc: "Add and edit products, prices, stock, categories" },
  { key: "customers.view", group: "Customers", label: "See customers & messages", desc: "Customer list, details, contact messages" },
  { key: "customers.manage", group: "Customers", label: "Manage customers", desc: "Notes, delete, export customer list" },
  { key: "marketing", group: "Customers", label: "Email marketing", desc: "Campaigns and subscribers" },
  { key: "website", group: "Website", label: "Website & theme content", desc: "Theme, homepage, menu, blog, pages, media, metaobjects, SEO" },
  { key: "settings", group: "Settings", label: "Settings", desc: "Store, checkout, emails, tracking, redirects" },
] as const;

export type Perm = (typeof PERMISSIONS)[number]["key"];
export const ALL_PERMS: Perm[] = PERMISSIONS.map((p) => p.key);

export const ROLE_PRESETS: { key: string; label: string; desc: string; perms: Perm[] }[] = [
  { key: "orders", label: "Order handler", desc: "Takes and handles orders", perms: ["orders.view", "orders.manage", "customers.view"] },
  { key: "catalog", label: "Catalog editor", desc: "Products, stock and website content", perms: ["catalog", "website"] },
  { key: "marketing", label: "Marketing", desc: "Campaigns, website content, reports", perms: ["marketing", "website", "reports", "customers.view"] },
  {
    key: "manager",
    label: "Store manager",
    desc: "Everything except settings and deleting orders",
    perms: ["reports", "orders.view", "orders.manage", "catalog", "customers.view", "customers.manage", "marketing", "website"],
  },
  { key: "full", label: "Full access", desc: "Everything except managing staff", perms: [...ALL_PERMS] },
];

export interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: Perm[];
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  sessions: number;
}
