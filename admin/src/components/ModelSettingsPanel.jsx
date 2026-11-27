import React, { useEffect, useMemo, useState } from "react";
import { Cpu, Brain, Sliders } from "lucide-react";
import { adminControlApi } from "../services/adminApiClient";

const defaultFlags = {
  accidentModelEnabled: true,
  rlModelEnabled: true,
};

const modelItems = [
  {
    key: "accidentModelEnabled",
    title: "Accident Detection",
    description: "Enable the accident_best model with motion verification.",
    model: "accident_best.pt",
    icon: Cpu,
  },
  {
    key: "rlModelEnabled",
    title: "Dynamic Signal RL",
    description: "Enable adaptive signal timing from the RL model.",
    model: "DQN_RL Dynamic traffic.zip",
    icon: Brain,
  },
];

function TogglePill({ enabled }) {
  return (
    <span
      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
        enabled
          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/40"
          : "bg-gray-500/10 text-gray-400 border-gray-500/40"
      }`}
    >
      {enabled ? "Enabled" : "Disabled"}
    </span>
  );
}

function ToggleSwitch({ enabled, busy, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={busy}
      aria-pressed={enabled}
      className={`relative w-14 h-8 rounded-full border transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${
        enabled
          ? "bg-emerald-500/20 border-emerald-500/40"
          : "bg-gray-500/10 border-gray-700"
      } ${busy ? "opacity-60 cursor-wait" : ""}`}
    >
      <span
        className={`absolute top-1 left-1 w-6 h-6 rounded-full shadow-md transition-all duration-200 ${
          enabled ? "translate-x-6 bg-emerald-400" : "translate-x-0 bg-gray-400"
        }`}
      />
      <span className="sr-only">Toggle model</span>
    </button>
  );
}

export default function ModelSettingsPanel() {
  const [modelFlags, setModelFlags] = useState(defaultFlags);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    adminControlApi
      .getControl()
      .then((data) => {
        if (!active) return;
        if (data?.modelFlags) {
          setModelFlags((prev) => ({ ...prev, ...data.modelFlags }));
        }
      })
      .catch(() => {
        if (active) {
          setError("Unable to load model settings.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const items = useMemo(
    () =>
      modelItems.map((item) => ({
        ...item,
        enabled: Boolean(modelFlags[item.key]),
        busy: savingKey === item.key,
      })),
    [modelFlags, savingKey]
  );

  const handleToggle = async (key) => {
    if (loading) return;

    const nextValue = !modelFlags[key];
    setModelFlags((prev) => ({ ...prev, [key]: nextValue }));
    setSavingKey(key);
    setError("");

    try {
      const response = await adminControlApi.updateControl({
        modelFlags: { [key]: nextValue },
      });
      if (response?.modelFlags) {
        setModelFlags((prev) => ({ ...prev, ...response.modelFlags }));
      }
    } catch (_error) {
      setModelFlags((prev) => ({ ...prev, [key]: !nextValue }));
      setError("Unable to update model settings.");
    } finally {
      setSavingKey("");
    }
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold font-mono">Model Settings</h3>
            <p className="text-xs text-gray-500">Control AI modules without restarting the engine.</p>
          </div>
        </div>
        {loading && (
          <span className="text-[10px] text-gray-500 font-mono uppercase tracking-widest">
            Syncing...
          </span>
        )}
      </div>

      {error && (
        <div className="mb-4 text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {items.map((item) => (
          <div key={item.key} className="bg-black/60 border border-gray-800 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
                  <item.icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-gray-100">{item.title}</p>
                    <TogglePill enabled={item.enabled} />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{item.description}</p>
                  <p className="text-[10px] text-gray-600 font-mono uppercase tracking-widest mt-3">
                    Model: {item.model}
                  </p>
                </div>
              </div>
              <ToggleSwitch
                enabled={item.enabled}
                busy={item.busy}
                onToggle={() => handleToggle(item.key)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
