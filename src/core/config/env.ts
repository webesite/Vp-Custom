import "server-only";

export const env = {
  REVALIDATE_SECRET: process.env.REVALIDATE_SECRET || "",
  ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET || "",
  ADMIN_SETUP_CODE: process.env.ADMIN_SETUP_CODE || "",
  SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || "https://vappods.ae",
  isProduction: process.env.NODE_ENV === "production",
} as const;
