/** UAE mobile → "5XXXXXXXX" (9 digits), or "" when it is not one. Accepts 050…, +97150…, 0097150… with any spacing. */
export function uaeMobile(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00971")) d = d.slice(5);
  else if (d.startsWith("971")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return /^5\d{8}$/.test(d) ? d : "";
}

export const prettyMobile = (d: string) => (d.length === 9 ? `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}` : d);
