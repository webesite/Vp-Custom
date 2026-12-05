"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Crown, Eye, EyeOff, KeyRound, Loader2, LogOut, Monitor, Plus, ShieldCheck, Smartphone, Trash2, UserRound, X } from "lucide-react";
import { Field, Toggle, inputCls } from "../_components/kit";
import { deleteStaffAction, endSessionAction, logoutEverywhereAction, removeDeviceAction, saveStaffAction } from "./actions";
import type { StaffDetailRow } from "./data";

type PermDef = { key: string; group: string; label: string; desc: string };
type Preset = { key: string; label: string; desc: string; perms: string[] };

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dubai", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "never";

export function StaffManager({ staff, permissions, presets }: { staff: StaffDetailRow[]; permissions: PermDef[]; presets: Preset[] }) {
  const router = useRouter();
  const [edit, setEdit] = useState<StaffDetailRow | "new" | null>(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function run(key: string, fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) {
    setBusy(key);
    setMsg(null);
    const r = await fn();
    setBusy("");
    setMsg({ ok: r.ok, text: (r.ok ? r.message : r.error) || "" });
    if (r.ok) router.refresh();
  }

  const label = (k: string) => permissions.find((p) => p.key === k)?.label || k;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setEdit("new")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus size={16} /> Add staff
        </button>
        {msg && <span className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{msg.text}</span>}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {staff.map((u) => {
          const owner = u.role === "owner";
          return (
            <section key={u.id} className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${u.active ? "border-slate-100" : "border-slate-200 opacity-70"}`}>
              <div className="vm-sechead flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-4">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white ${owner ? "bg-gradient-to-br from-amber-400 to-orange-500" : "bg-gradient-to-br from-emerald-500 to-teal-600"}`}>
                  {owner ? <Crown size={20} /> : <UserRound size={20} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">
                    {u.name} {owner && <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">Owner</span>}
                    {!u.active && <span className="ml-1 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">Turned off</span>}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {owner ? "Logs in with the panel password · full access" : u.email} · last login {when(u.lastLoginAt)}
                  </p>
                </div>
                {!owner && (
                  <button type="button" onClick={() => setEdit(u)} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50">
                    Edit
                  </button>
                )}
              </div>

              <div className="space-y-4 p-5">
                {!owner && (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Can</p>
                    {u.permissions.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {u.permissions.map((k) => (
                          <span key={k} className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-800 ring-1 ring-emerald-100">
                            {label(k)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-rose-600">Nothing yet: choose permissions with Edit.</p>
                    )}
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Logged in on ({u.sessions.length})</p>
                    {u.sessions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => run(`all:${u.id}`, () => logoutEverywhereAction(u.id))}
                        className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-rose-600 hover:underline"
                      >
                        {busy === `all:${u.id}` ? <Loader2 size={12} className="animate-spin" /> : <LogOut size={12} />} Log out everywhere
                      </button>
                    )}
                  </div>
                  {u.sessions.length === 0 ? (
                    <p className="text-xs text-slate-400">Not logged in anywhere{owner ? " (or only with the old login, from before accounts)" : ""}.</p>
                  ) : (
                    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                      {u.sessions.map((s) => (
                        <li key={s.hash} className="flex items-center gap-2 px-3 py-2 text-xs">
                          <Monitor size={14} className="shrink-0 text-slate-400" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-slate-700">{s.device}</span>
                            <span className="block truncate text-slate-400">
                              active {when(s.lastSeen)} · since {when(s.created)}
                              {s.ip ? ` · ${s.ip}` : ""}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => run(s.hash, () => endSessionAction(s.hash))}
                            title="Log out this login"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            {busy === s.hash ? <Loader2 size={13} className="animate-spin" /> : <LogOut size={13} />}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Devices with order alerts ({u.devices.length})</p>
                  {u.devices.length === 0 ? (
                    <p className="text-xs text-slate-400">None.</p>
                  ) : (
                    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                      {u.devices.map((d) => (
                        <li key={d.endpoint} className="flex items-center gap-2 px-3 py-2 text-xs">
                          <Smartphone size={14} className={`shrink-0 ${d.lastError ? "text-rose-500" : "text-emerald-500"}`} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-slate-700">{d.device}</span>
                            <span className="block truncate text-slate-400">{d.lastError ? "not reachable" : d.lastOk ? `registered ${when(d.lastOk)}` : "no alert yet"}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => run(d.endpoint, () => removeDeviceAction(d.endpoint))}
                            title="Remove device"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            {busy === d.endpoint ? <Loader2 size={13} className="animate-spin" /> : <X size={13} />}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <section className="rounded-2xl border border-slate-100 bg-white p-5 text-sm text-slate-600 shadow-sm">
        <p className="flex items-center gap-2 font-semibold text-slate-800">
          <ShieldCheck size={16} className="text-emerald-600" /> How access works
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px]">
          <li>Staff only see the menu items they are allowed; the server also blocks every page, button and download they are not allowed.</li>
          <li>Turning an account off, deleting it or changing its password logs it out everywhere and removes its alert devices.</li>
          <li>Only the owner manages staff and this page.</li>
          <li>Every change keeps a record of who made it.</li>
        </ul>
      </section>

      {edit && (
        <StaffForm
          row={edit === "new" ? null : edit}
          permissions={permissions}
          presets={presets}
          onClose={() => setEdit(null)}
          onSaved={(t) => {
            setEdit(null);
            setMsg({ ok: true, text: t });
            router.refresh();
          }}
          onDeleted={(t) => {
            setEdit(null);
            setMsg({ ok: true, text: t });
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function StaffForm({
  row,
  permissions,
  presets,
  onClose,
  onSaved,
  onDeleted,
}: {
  row: StaffDetailRow | null;
  permissions: PermDef[];
  presets: Preset[];
  onClose: () => void;
  onSaved: (msg: string) => void;
  onDeleted: (msg: string) => void;
}) {
  const [name, setName] = useState(row?.name || "");
  const [email, setEmail] = useState(row?.email || "");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [active, setActive] = useState(row ? row.active : true);
  const [perms, setPerms] = useState<string[]>(row ? [...row.permissions] : presets[0]?.perms || []);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [askDel, setAskDel] = useState(false);
  const groups = [...new Set(permissions.map((p) => p.group))];
  const preset = presets.find((p) => p.perms.length === perms.length && p.perms.every((x) => perms.includes(x)));

  function makePassword() {
    const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    const v = Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => a[n % a.length]).join("");
    setPassword(v);
    setShow(true);
  }

  async function save() {
    setBusy(true);
    setErr("");
    const r = await saveStaffAction({ id: row?.id, name, email, password: password || undefined, permissions: perms, active });
    setBusy(false);
    if (!r.ok) return setErr(r.error || "Could not save.");
    onSaved(r.message || "Saved.");
  }

  async function remove() {
    if (!row) return;
    setBusy(true);
    const r = await deleteStaffAction(row.id);
    setBusy(false);
    if (!r.ok) return setErr(r.error || "Could not delete.");
    onDeleted(r.message || "Deleted.");
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-900/40 p-3 sm:items-center" onClick={onClose}>
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="vm-hero flex items-center justify-between rounded-none px-5 py-4">
          <p className="text-base font-semibold text-white">{row ? `Edit ${row.name}` : "Add staff"}</p>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg text-white/80 hover:bg-white/10">
            <X size={16} />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Name">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahim" className={inputCls} />
            </Field>
            <Field label="Email (to log in)">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className={inputCls} />
            </Field>
            <Field
              label={row ? "New password (leave empty to keep)" : "Password"}
              hint="At least 8 characters. Give it to them; they can change it on My account."
              className="sm:col-span-2"
            >
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    className={`${inputCls} pr-10 font-mono`}
                  />
                  <button type="button" onClick={() => setShow((x) => !x)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Show password">
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={makePassword}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                >
                  <KeyRound size={14} /> Make one
                </button>
              </div>
            </Field>
            <div className="sm:col-span-2">
              <Toggle checked={active} onChange={setActive} label={active ? "Account on (can log in)" : "Account off (cannot log in)"} />
            </div>
          </div>

          <div>
            <p className="mb-2 text-[13px] font-medium text-slate-700">Quick choice</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {presets.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPerms([...p.perms])}
                  className={`rounded-xl border p-3 text-left ${preset?.key === p.key ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20" : "border-slate-200 hover:bg-slate-50"}`}
                >
                  <span className="block text-sm font-semibold text-slate-800">{p.label}</span>
                  <span className="block text-xs text-slate-500">{p.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[13px] font-medium text-slate-700">
              Or choose exactly {preset ? "" : <span className="ml-1 rounded bg-sky-50 px-1.5 text-[11px] text-sky-700">custom</span>}
            </p>
            <div className="space-y-3">
              {groups.map((g) => (
                <div key={g} className="rounded-xl border border-slate-200">
                  <p className="border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">{g}</p>
                  {permissions
                    .filter((p) => p.group === g)
                    .map((p) => (
                      <label key={p.key} className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-slate-50">
                        <input
                          type="checkbox"
                          checked={perms.includes(p.key)}
                          onChange={(e) => {
                            let next = e.target.checked ? [...perms, p.key] : perms.filter((x) => x !== p.key);
                            if (e.target.checked && p.key.startsWith("orders.") && p.key !== "orders.view") next = [...new Set([...next, "orders.view"])];
                            if (e.target.checked && p.key === "customers.manage") next = [...new Set([...next, "customers.view"])];
                            if (!e.target.checked && p.key === "orders.view") next = next.filter((x) => !x.startsWith("orders."));
                            if (!e.target.checked && p.key === "customers.view") next = next.filter((x) => x !== "customers.manage");
                            setPerms(next);
                          }}
                          className="mt-0.5 h-4 w-4 accent-emerald-600"
                        />
                        <span>
                          <span className="block text-sm font-medium text-slate-800">{p.label}</span>
                          <span className="block text-xs text-slate-500">{p.desc}</span>
                        </span>
                      </label>
                    ))}
                </div>
              ))}
            </div>
          </div>
          {err && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{err}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-5 py-3">
          {row &&
            (askDel ? (
              <span className="flex items-center gap-2 text-sm text-rose-700">
                Delete {row.name}?
                <button type="button" onClick={remove} disabled={busy} className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white">
                  Yes, delete
                </button>
                <button type="button" onClick={() => setAskDel(false)} className="rounded-lg px-2 py-1.5 text-xs">
                  No
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setAskDel(true)} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50">
                <Trash2 size={14} /> Delete
              </button>
            ))}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-sm text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">
              Cancel
            </button>
            <button
              type="button"
              onClick={save}
              disabled={busy || !name.trim() || !email.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {busy && <Loader2 size={15} className="animate-spin" />} {row ? "Save" : "Create account"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
