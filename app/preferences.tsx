import { useLayoutEffect, useState, useEffect } from "react";
import {
  Check,
  Monitor,
  Moon,
  Sun,
  RotateCcw,
  Minus,
  Plus,
  Rows3,
  Rows4,
  ListChecks,
  FolderKanban,
  Activity,
  Sparkles,
  ChartColumn,
} from "lucide-react";

export const sections = [
  ["stats", "Key metrics", ChartColumn],
  ["projects", "Project overview", FolderKanban],
  ["focus", "My focus", ListChecks],
  ["events", "Recent activity", Activity],
  ["runs", "AI activity", Sparkles],
] as const;
type Section = (typeof sections)[number][0];
export type Prefs = {
  mode: "Light" | "Dark" | "System";
  size: number;
  dense: boolean;
  mini: boolean;
  width: number;
  motion: boolean;
  banner: boolean;
  focusFirst: boolean;
  hidden: Section[];
};
export const defaults: Prefs = {
  mode: "Light",
  size: 100,
  dense: false,
  mini: false,
  width: 0,
  motion: true,
  banner: true,
  focusFirst: false,
  hidden: [],
};
type Update = (patch: Partial<Prefs>) => void;
export function usePreferences(profile?: number) {
  const [settings, setSettings] = useState<Record<number, Prefs>>({});
  const [unavailable, setUnavailable] = useState(false);
  const [dark, setDark] = useState(false);
  const prefs = (profile !== undefined && settings[profile]) || defaults;
  const ready = profile !== undefined && !!settings[profile];
  const storageKey = "identifiable:appearance:" + profile;
  useLayoutEffect(() => {
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      setDark(system.matches);
    }
    sync();
    system.addEventListener("change", sync);
    return () => system.removeEventListener("change", sync);
  }, []);
  useLayoutEffect(() => {
    if (profile === undefined || ready) return;
    let saved: Partial<Prefs> = {};
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || "null") ?? {
        mini: localStorage.getItem("compact") === "yes",
      };
    } catch {
      setUnavailable(true);
    }
    setSettings((old) => ({ ...old, [profile]: { ...defaults, ...saved } }));
  }, [profile, ready, storageKey]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(prefs));
      setUnavailable(false);
    } catch {
      setUnavailable(true);
    }
  }, [prefs, ready, storageKey]);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme =
      prefs.mode === "Dark" || (prefs.mode === "System" && dark)
        ? "dark"
        : "light";
    root.dataset.density = prefs.dense ? "compact" : "comfortable";
    root.dataset.motion = prefs.motion ? "normal" : "reduced";
    root.dataset.size = String(prefs.size);
    root.style.fontSize = prefs.size + "%";
  }, [prefs, dark]);
  const update: Update = (patch) => {
    if (profile !== undefined)
      setSettings((old) => ({
        ...old,
        [profile]: { ...old[profile], ...patch },
      }));
  };
  return { prefs, update, unavailable };
}
function Toggle({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      className="switch"
      role="switch"
      aria-checked={value}
      aria-label={label}
      onClick={onChange}
    >
      <span />
    </button>
  );
}
export function Appearance({
  prefs,
  update,
  close,
}: {
  prefs: Prefs;
  update: Update;
  close: () => void;
}) {
  return (
    <div className="appearance">
      <p>Changes apply to your profile on this device.</p>
      <div className="prefgroup">
        <h3>Theme</h3>
        <div className="themes">
          {(
            [
              ["Light", Sun],
              ["Dark", Moon],
              ["System", Monitor],
            ] as const
          ).map(([mode, Icon]) => (
            <button
              key={mode}
              onClick={() => update({ mode })}
              aria-pressed={prefs.mode === mode}
            >
              <span className={"sample " + mode.toLowerCase()}>
                <span />
                <span />
                <span />
                {prefs.mode === mode && <Check size={17} />}
              </span>
              <span className="row">
                <Icon size={15} />
                {mode}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="prefgroup">
        <h3>Reading and layout</h3>
        <div className="prefline">
          Text size
          <div className="stepper">
            <button
              aria-label="Smaller text"
              disabled={prefs.size <= 95}
              onClick={() => update({ size: prefs.size - 5 })}
            >
              <Minus size={15} />
            </button>
            <output>{prefs.size}%</output>
            <button
              aria-label="Larger text"
              disabled={prefs.size >= 120}
              onClick={() => update({ size: prefs.size + 5 })}
            >
              <Plus size={15} />
            </button>
          </div>
        </div>
        <div className="segments">
          {(
            [
              ["Comfortable", Rows3],
              ["Compact", Rows4],
            ] as const
          ).map(([label, Icon], i) => (
            <button
              key={label}
              aria-pressed={prefs.dense === !!i}
              onClick={() => update({ dense: !!i })}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
        <div className="prefline sidebaroption">
          Collapse sidebar
          <Toggle
            label="Collapse sidebar"
            value={prefs.mini}
            onChange={() => update({ mini: !prefs.mini })}
          />
        </div>
        <div className="prefline">
          Reduce motion
          <Toggle
            label="Reduce motion"
            value={!prefs.motion}
            onChange={() => update({ motion: !prefs.motion })}
          />
        </div>
      </div>
      <div className="prefgroup">
        <h3>Overview</h3>
        <div className="prefline">
          Landscape banner
          <Toggle
            label="Landscape banner"
            value={prefs.banner}
            onChange={() => update({ banner: !prefs.banner })}
          />
        </div>
        {sections.map(([key, label, Icon]) => (
          <div key={key} className="prefline">
            <span className="row">
              <Icon size={16} />
              {label}
            </span>
            <Toggle
              value={!prefs.hidden.includes(key)}
              label={label}
              onChange={() =>
                update({
                  hidden: prefs.hidden.includes(key)
                    ? prefs.hidden.filter((k) => k !== key)
                    : [...prefs.hidden, key],
                })
              }
            />
          </div>
        ))}
        {!prefs.hidden.includes("focus") &&
          !prefs.hidden.includes("projects") && (
            <div className="prefline">
              Show My focus first
              <Toggle
                label="Show My focus first"
                value={prefs.focusFirst}
                onChange={() => update({ focusFirst: !prefs.focusFirst })}
              />
            </div>
          )}
      </div>
      <div className="split preffoot">
        <button className="text" onClick={() => update(defaults)}>
          <RotateCcw size={15} />
          Reset appearance
        </button>
        <button onClick={close} className="primary">
          Done
        </button>
      </div>
    </div>
  );
}
export function SidebarGrip({
  prefs,
  update,
}: {
  prefs: Prefs;
  update: Update;
}) {
  const [drag, setDrag] = useState(false);
  const [auto, setAuto] = useState(238);
  useLayoutEffect(() => {
    function measure() {
      setAuto(
        window.innerWidth <= 1350 ? 214 : window.innerWidth >= 1700 ? 260 : 238,
      );
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const width = prefs.width || auto;
  function resize(value: number) {
    update({ width: Math.round(Math.min(304, Math.max(210, value))) });
  }
  return (
    <div
      className={"grip" + (drag ? " dragging" : "")}
      role="separator"
      aria-label="Sidebar width"
      aria-orientation="vertical"
      aria-valuemin={210}
      aria-valuemax={304}
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize · Double-click to reset"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag(true);
      }}
      onPointerMove={(e) => {
        if (drag && e.currentTarget.hasPointerCapture(e.pointerId))
          resize(e.clientX);
      }}
      onLostPointerCapture={() => setDrag(false)}
      onDoubleClick={() => update({ width: 0 })}
      onKeyDown={(e) => {
        if (
          ["ArrowRight", "ArrowLeft", "Home", "End", "Enter"].includes(e.key)
        ) {
          e.preventDefault();
          if (e.key === "Enter") update({ width: 0 });
          else
            resize(
              e.key === "Home"
                ? 210
                : e.key === "End"
                  ? 304
                  : width + (e.key === "ArrowLeft" ? -8 : 8),
            );
        }
      }}
    />
  );
}
