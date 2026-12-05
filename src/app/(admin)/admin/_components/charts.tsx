/* Charts for the admin dashboard. The chart components live in charts-client.tsx
   (they show values on hover); this file keeps the shared helpers server-safe. */

export { AreaLine, Bars, Donut, Legend, StackedBars } from "./charts-client";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const monthLabel = (m: number) => MONTHS[m - 1] || "";
