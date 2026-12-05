"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, BellOff, BellRing, Download, Loader2, X } from "lucide-react";
import { latestOrderAction, pushDevicesAction, pushKeyAction, subscribePushAction, testPushAction, unsubscribePushAction, type DeviceRow } from "./app-actions";

/* ------------------------------------------------------------------ */
/*  Admin app tools in the top bar:                                    */
/*  • Install the admin panel as an app (Android / desktop prompt,     */
/*    iPhone: Share → Add to Home Screen hint).                        */
/*  • New-order notifications (Web Push) — work when the app is closed.*/
/*  • While the panel is open: checks every 20 s and plays a cash-     */
/*    order sound (public/sounds/new-order.mp3) + a pop-up per order.  */
/* ------------------------------------------------------------------ */

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/* The owner's order sound (public/sounds/new-order.mp3). Browsers only allow sound after the
   page was touched/clicked once, so the first click "unlocks" it. Only this sound is used. */
let orderAudio: HTMLAudioElement | null = null;
function audio() {
  if (typeof window === "undefined") return null;
  if (!orderAudio) {
    orderAudio = new Audio("/sounds/new-order.mp3");
    orderAudio.preload = "auto";
  }
  return orderAudio;
}
export function unlockOrderSound() {
  const a = audio();
  if (!a) return;
  a.muted = true;
  a.play()
    .then(() => {
      a.pause();
      a.currentTime = 0;
      a.muted = false;
    })
    .catch(() => {
      a.muted = false;
    });
}
/* One sound per order: the push message and the 20-second check can both notice the same
   order, so each key (order number / "test") plays only once, and never twice within 4 s. */
const played = new Map<string, number>();
let lastPlay = 0;
/** Plays the order sound once per key. Resolves true when a sound was (or just had been) heard. */
export async function playOrderSound(key: string): Promise<boolean> {
  const now = Date.now();
  if (played.has(key) || now - lastPlay < 4000) return true;
  if (document.hidden) return false; // background: the phone's notification sound is used
  const ok = await playChaChing();
  if (ok) {
    played.set(key, now);
    lastPlay = now;
    if (played.size > 200) played.delete(played.keys().next().value as string);
  }
  return ok;
}

async function playChaChing(): Promise<boolean> {
  const a = audio();
  if (!a) return false;
  try {
    a.currentTime = 0;
    a.volume = 1;
    await a.play();
    return true;
  } catch {
    return false; // blocked until the page is touched once — the phone's sound is used instead
  }
}

function urlB64ToUint8Array(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + pad).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

/** Subscribe this device to new-order pushes (permission must already be granted). */
async function subscribeThisDevice(reg?: ServiceWorkerRegistration | null): Promise<boolean> {
  const r = reg || (await navigator.serviceWorker.ready);
  const { key } = await pushKeyAction();
  if (!key) return false;
  const opts = { userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(key) };
  let sub = await r.pushManager.getSubscription();
  if (!sub) {
    try {
      sub = await r.pushManager.subscribe(opts);
    } catch (e) {
      // One retry after a short pause (the phone's push service sometimes fails the first time).
      await new Promise((res) => setTimeout(res, 1500));
      try {
        sub = await r.pushManager.subscribe(opts);
      } catch {
        throw new Error(pushHelp(e));
      }
    }
  }
  const res = await subscribePushAction(sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } });
  return res.ok;
}

/** Plain-language help when the phone's push service refuses. */
function pushHelp(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  const ua = navigator.userAgent;
  const brave = (navigator as unknown as { brave?: unknown }).brave !== undefined;
  if (brave) return "Brave blocks this: open brave://settings/privacy and turn on “Use Google services for push messaging”, then try again — or use Google Chrome.";
  if (/huawei|honor/i.test(ua)) return "This phone has no Google push service. Please use the order emails, or a phone with Google Play.";
  if (/samsungbrowser|miuibrowser|opr\/|ucbrowser/i.test(ua)) return "This browser cannot get alerts. Please open vapmart.ae/admin in Google Chrome and install the app from there.";
  if (/push service/i.test(msg))
    return "The phone's push service did not answer. Please: 1) use Google Chrome, 2) update Chrome and “Google Play services” in the Play Store, 3) Settings → Apps → Chrome → Battery: Unrestricted, then try again.";
  return msg || "Could not turn on alerts.";
}

/** Logging out: this device stops getting order alerts. */
export async function disableAlertsOnThisDevice() {
  try {
    if (!("serviceWorker" in navigator)) return;
    const r = await navigator.serviceWorker.getRegistration("/admin");
    const s = await r?.pushManager?.getSubscription();
    if (s) {
      await unsubscribePushAction(s.endpoint).catch(() => {});
      await s.unsubscribe().catch(() => {});
    }
  } catch {
    /* ignore */
  }
}

export function AppTools({ isOwner = false }: { isOwner?: boolean }) {
  const router = useRouter();
  const [installEvt, setInstallEvt] = useState<BIP | null>(null);
  const [standalone, setStandalone] = useState(true);
  const [iosHint, setIosHint] = useState(false);
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("default");
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ name: string; total: string; id: string } | null>(null);
  const [menu, setMenu] = useState(false);
  const [devices, setDevices] = useState<DeviceRow[] | null>(null);
  const [myEndpoint, setMyEndpoint] = useState("");
  const [soundHelp, setSoundHelp] = useState(false);
  const [removing, setRemoving] = useState("");
  useEffect(() => {
    if (!menu || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready
      .then((r) => r.pushManager?.getSubscription())
      .then((sub) => setMyEndpoint(sub?.endpoint || ""))
      .catch(() => {});
  }, [menu, subscribed]);
  async function removeDevice(endpoint: string) {
    setRemoving(endpoint);
    const r = await unsubscribePushAction(endpoint);
    setRemoving("");
    if (!r.ok) return alert(r.error || "Could not remove.");
    if (endpoint === myEndpoint) {
      const sub = await (reg.current || (await navigator.serviceWorker.ready)).pushManager.getSubscription();
      await sub?.unsubscribe().catch(() => {});
      setSubscribed(false);
    }
    pushDevicesAction().then(setDevices).catch(() => {});
  }
  const [testMsg, setTestMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    if (menu) pushDevicesAction().then(setDevices).catch(() => setDevices([]));
  }, [menu, subscribed]);
  async function runTest() {
    playOrderSound(`test-${Date.now()}`);
    setTestMsg(null);
    const r = await testPushAction();
    setTestMsg(
      r.sent > 0 && r.failed === 0
        ? { ok: true, text: `Sent to ${r.sent} device${r.sent === 1 ? "" : "s"}. Lock the phone or close the app and test again — it should still arrive.` }
        : r.sent === 0 && r.failed === 0
          ? { ok: false, text: "No device has alerts on yet. Press “Turn on for this device”." }
          : { ok: false, text: `Sent ${r.sent}, failed ${r.failed}: ${r.errors[0] || ""}` }
    );
    pushDevicesAction().then(setDevices).catch(() => {});
  }
  const lastSeen = useRef<string | null>(null);
  const reg = useRef<ServiceWorkerRegistration | null>(null);

  // First touch / click on the page unlocks the order sound (browser rule).
  useEffect(() => {
    const once = () => {
      unlockOrderSound();
      window.removeEventListener("pointerdown", once);
      window.removeEventListener("keydown", once);
    };
    window.addEventListener("pointerdown", once);
    window.addEventListener("keydown", once);
    return () => {
      window.removeEventListener("pointerdown", once);
      window.removeEventListener("keydown", once);
    };
  }, []);

  // Register the admin service worker + read the current state.
  useEffect(() => {
    setStandalone(window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
    const onBip = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BIP);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    if (!("Notification" in window) || !("serviceWorker" in navigator)) setPerm("unsupported");
    else setPerm(Notification.permission);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/admin-sw.js", { scope: "/admin" })
        .then(async (r) => {
          reg.current = r;
          // Every logged-in device gets alerts: if notifications are already allowed, (re)subscribe
          // automatically; otherwise a banner asks once (a tap is needed for the permission).
          if ("Notification" in window && Notification.permission === "granted" && r.pushManager) {
            const ok = await subscribeThisDevice(r).catch(() => false);
            setSubscribed(ok);
          } else {
            setSubscribed(!!(await r.pushManager?.getSubscription()));
          }
        })
        .catch(() => {});
      const onMsg = async (e: MessageEvent) => {
        if (e.data?.type === "vm-new-order") {
          const ok = await playOrderSound(String(e.data?.payload?.tag || "push"));
          e.ports?.[0]?.postMessage({ played: ok }); // tells the worker whether the phone must sound
          router.refresh();
        }
      };
      navigator.serviceWorker.addEventListener("message", onMsg);
      return () => {
        window.removeEventListener("beforeinstallprompt", onBip);
        navigator.serviceWorker.removeEventListener("message", onMsg);
      };
    }
    return () => window.removeEventListener("beforeinstallprompt", onBip);
  }, [router]);

  // While open: check for a new order every 20 s → sound + pop-up.
  // lastSeen holds the newest order's time; a newer one means a new order arrived.
  const check = useCallback(async () => {
    const o = await latestOrderAction().catch(() => null);
    if (!o) return;
    if (lastSeen.current && o.at > lastSeen.current) {
      playOrderSound(`order-${o.name}`);
      setToast({ name: o.name, total: o.total, id: o.id });
      router.refresh();
    }
    lastSeen.current = o.at;
  }, [router]);
  useEffect(() => {
    check();
    const t = setInterval(check, 20_000);
    return () => clearInterval(t);
  }, [check]);

  async function turnOn() {
    setBusy(true);
    try {
      const p = await Notification.requestPermission();
      setPerm(p);
      if (p !== "granted") return;
      const ok = await subscribeThisDevice(reg.current);
      if (!ok) throw new Error("Could not turn on alerts. Please try again.");
      setSubscribed(true);
      playOrderSound(`test-${Date.now()}`);
      await testPushAction();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not turn on notifications.");
    } finally {
      setBusy(false);
    }
  }
  async function turnOff() {
    setBusy(true);
    const r = reg.current || (await navigator.serviceWorker.ready);
    const s = await r.pushManager.getSubscription();
    if (s) {
      await unsubscribePushAction(s.endpoint);
      await s.unsubscribe().catch(() => {});
    }
    setSubscribed(false);
    setBusy(false);
  }
  async function install() {
    if (installEvt) {
      await installEvt.prompt();
      setInstallEvt(null);
    } else setIosHint(true);
  }

  const isIos = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const iconBtn = "relative grid h-9 w-9 place-items-center rounded-xl text-slate-500 transition hover:bg-violet-50 hover:text-violet-700";

  const [bannerOff, setBannerOff] = useState(false);
  const showBanner = !bannerOff && !subscribed && perm === "default";
  return (
    <>
      {showBanner && (
        <div className="fixed inset-x-3 bottom-3 z-[75] mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-violet-200 bg-white p-3 shadow-2xl sm:bottom-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-700">
            <BellRing size={18} />
          </span>
          <p className="min-w-0 flex-1 text-sm text-slate-700">
            <b>Turn on new-order alerts</b> on this device — a notification with sound for every order, even when the app is closed.
          </p>
          <button onClick={turnOn} disabled={busy} className="shrink-0 rounded-xl bg-violet-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? <Loader2 size={15} className="animate-spin" /> : "Turn on"}
          </button>
          <button onClick={() => setBannerOff(true)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Later">
            <X size={15} />
          </button>
        </div>
      )}
      {!standalone && (installEvt || isIos) && (
        <button onClick={install} className="hidden items-center gap-1.5 rounded-xl bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-100 sm:inline-flex" title="Install the admin panel as an app">
          <Download size={14} /> Install app
        </button>
      )}
      <div className="relative">
        <button onClick={() => setMenu((m) => !m)} className={iconBtn} aria-label="Order notifications" title="Order notifications">
          {subscribed ? <BellRing size={18} className="text-violet-600" /> : perm === "denied" ? <BellOff size={18} /> : <Bell size={18} />}
          {!subscribed && perm !== "unsupported" && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-400" />}
        </button>
        {menu && (
          <div className="absolute right-0 top-11 z-50 w-72 rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-xl">
            <p className="font-semibold text-slate-800">New-order alerts</p>
            <p className="mt-1 text-xs text-slate-500">A notification on this device for every new order — even when the app is closed. While the panel is open you also hear the order sound.</p>
            {perm === "unsupported" ? (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {isIos ? "On iPhone: first install the app (Share → Add to Home Screen), open it from the home screen, then turn this on." : "This browser does not support notifications."}
              </p>
            ) : perm === "denied" ? (
              <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">Notifications are blocked for this site. Allow them in the browser / phone settings, then try again.</p>
            ) : subscribed ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700">
                  <BellRing size={13} /> On for this device
                </span>
                <button onClick={runTest} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50">
                  Test
                </button>
                <button onClick={turnOff} disabled={busy} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50">
                  Turn off
                </button>
              </div>
            ) : (
              <button onClick={turnOn} disabled={busy} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">
                {busy ? <Loader2 size={15} className="animate-spin" /> : <BellRing size={15} />} Turn on for this device
              </button>
            )}
            {subscribed && (
              <div className="mt-2">
                <button onClick={() => setSoundHelp((x) => !x)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">
                  🔊 Order sound on the phone {soundHelp ? "▴" : "▾"}
                </button>
                {soundHelp && (
                  <p className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] leading-relaxed text-slate-600">
                    <a href="/sounds/new-order.mp3" download="vapemart-order.mp3" className="font-semibold text-violet-700 underline">Download</a>, then Android
                    Settings → Apps → Chrome → Notifications → vapmart.ae → Sound → “vapemart-order”.
                  </p>
                )}
              </div>
            )}
            {testMsg && <p className={`mt-3 rounded-lg px-3 py-2 text-xs ${testMsg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{testMsg.text}</p>}
            {devices && (
              <div className="mt-3 border-t border-slate-100 pt-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    {isOwner ? "All devices with alerts" : "My devices"} ({devices.length})
                  </p>
                  {isOwner && <a href="/admin/staff" className="text-[11px] font-semibold text-violet-700 hover:underline">Manage</a>}
                </div>
                <ul className="mt-1 max-h-48 list-none overflow-y-auto">
                  {devices.map((d) => {
                    const here = d.endpoint === myEndpoint;
                    return (
                      <li key={d.endpoint} className="flex items-center gap-2 py-1.5 text-xs text-slate-600">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${d.lastError ? "bg-rose-500" : "bg-emerald-500"}`} title={d.lastError || "working"} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-slate-700">
                            {d.device} {here && <span className="rounded bg-emerald-50 px-1 text-[10px] font-semibold text-emerald-700">this device</span>}
                          </span>
                          <span className="block truncate text-[10.5px] text-slate-400">
                            {isOwner && d.person ? `${d.person} · ` : ""}
                            {d.lastError ? "not reachable" : d.lastOk ? `last alert ${new Date(d.lastOk).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}` : "no alert yet"}
                          </span>
                        </span>
                        <button
                          onClick={() => removeDevice(d.endpoint)}
                          disabled={removing === d.endpoint}
                          title="Remove: this device stops getting order alerts"
                          aria-label="Remove device"
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          {removing === d.endpoint ? <Loader2 size={13} className="animate-spin" /> : <X size={14} />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-1 text-[10.5px] text-slate-400">Logging out removes a device automatically.</p>
              </div>
            )}
            {!standalone && (installEvt || isIos) && (
              <button onClick={install} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50">
                <Download size={15} /> Install admin app
              </button>
            )}
          </div>
        )}
      </div>

      {iosHint && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-900/40 p-4 sm:items-center" onClick={() => setIosHint(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="font-semibold text-slate-800">Install on iPhone</p>
              <button onClick={() => setIosHint(false)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-slate-600">
              <li>Open this page in <b>Safari</b>.</li>
              <li>Tap the <b>Share</b> button (square with an arrow).</li>
              <li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>
              <li>Open “VM Admin” from the home screen and turn on order alerts (bell).</li>
            </ol>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-[80] w-80 rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xl">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-xl">🛒</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-800">New order {toast.name}</p>
              <p className="text-sm text-slate-500">AED {Number(toast.total).toFixed(2)} · Cash on delivery</p>
              <a href={`/admin/orders/${toast.id.split("/").pop()}`} className="mt-2 inline-block text-sm font-semibold text-violet-700 hover:underline">
                Open order →
              </a>
            </div>
            <button onClick={() => setToast(null)} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Close">
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
