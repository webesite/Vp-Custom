export function isAdminDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true" || process.env.ADMIN_DEMO_MODE === "true";
}

export const isAdminDemo = isAdminDemoMode();

export const ADMIN_BRAND = {
  name: isAdminDemo ? "Webestone" : "Vape Pods",
  fullName: isAdminDemo ? "Webestone" : "Vape Pods UAE",
  adminTitle: isAdminDemo ? "Webestone Admin" : "Vape Pods Admin",
  shortTitle: isAdminDemo ? "Webestone" : "VP Admin",
  logoSrc: "/media/logo.png",
  collapsedLogoSrc: "/media/icon.png",
  printLogoSrc: "/media/logo.png",
} as const;
