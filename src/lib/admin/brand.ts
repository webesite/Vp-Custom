export function isAdminDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true" || process.env.ADMIN_DEMO_MODE === "true";
}

export const isAdminDemo = isAdminDemoMode();

export const ADMIN_BRAND = {
  name: isAdminDemo ? "Webestone" : "Vape Pods",
  fullName: isAdminDemo ? "Webestone" : "Vape Pods UAE",
  adminTitle: isAdminDemo ? "Webestone Admin" : "Vape Pods Admin",
  shortTitle: isAdminDemo ? "Webestone" : "VP Admin",
  logoSrc: "/media/vape_pods_logo_90b1d9f8-c203-4ede-bc59-4746a4f1336a.png",
  whiteLogoSrc: "/media/vape_pods_logo_white.png",
  collapsedLogoSrc: "/media/vape_pods_white_favicon.png",
  printLogoSrc: "/media/vape_pods_logo_white.png",
} as const;
