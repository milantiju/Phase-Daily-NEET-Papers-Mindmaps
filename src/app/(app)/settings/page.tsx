"use client";

import { useEffect, useState } from "react";

export default function SettingsPage() {
  const [memeOptOut, setMemeOptOut] = useState(false);
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [rotation, setRotation] = useState<"PHYSICS" | "CHEMISTRY" | "BIOLOGY">(
    "PHYSICS",
  );
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.user) return;
        setMemeOptOut(Boolean(data.user.memeOptOut));
        if (data.user.timezone) setTimezone(data.user.timezone);
        if (data.user.preferredRotationStart) {
          setRotation(data.user.preferredRotationStart);
        }
      })
      .catch(() => {});
  }, []);

  const save = async () => {
    setSavedMsg(null);
    const res = await fetch("/api/me/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        memeOptOut,
        timezone,
        preferredRotationStart: rotation,
      }),
    });
    setSavedMsg(res.ok ? "Settings saved." : "Could not save settings (sign in required).");
  };

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-xl font-bold text-slate-900">Settings</h1>
        <p className="text-xs text-slate-500">
          Customize your daily subject rotation, timezone, and break preferences.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4">
        <label className="flex min-h-[44px] items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">Hide memes</p>
            <p className="text-xs text-slate-500">
              Disable break &amp; review calm-down memes completely.
            </p>
          </div>
          <input
            type="checkbox"
            checked={memeOptOut}
            onChange={(e) => setMemeOptOut(e.target.checked)}
            className="h-5 w-5 accent-emerald-600"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-slate-700">
            Preferred Rotation Start
          </span>
          <select
            value={rotation}
            onChange={(e) =>
              setRotation(e.target.value as "PHYSICS" | "CHEMISTRY" | "BIOLOGY")
            }
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="PHYSICS">Physics</option>
            <option value="CHEMISTRY">Chemistry</option>
            <option value="BIOLOGY">Biology</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-slate-700">Timezone</span>
          <input
            type="text"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm"
          />
        </label>

        <button
          type="button"
          onClick={save}
          className="min-h-[48px] rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white"
        >
          Save Preferences
        </button>

        {savedMsg && <p className="text-xs font-medium text-slate-700">{savedMsg}</p>}
      </section>
    </div>
  );
}
