import {
  createContext,
  useContext,
  ReactNode,
  useState,
  useLayoutEffect,
  useRef,
} from "react";
import {
  ArrowRight,
  Box,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  CircleDashed,
  Flower,
  Layers3,
  LockKeyhole,
  Orbit,
  Plus,
  Search,
  Sun,
  Triangle,
  CalendarDays,
  ArrowUp,
  Sparkles,
  Shapes,
  FileText,
} from "lucide-react";
import {
  DB,
  Project,
  Task,
  Log,
  Run,
  Doc,
  palette,
  day,
  fmt,
  ago,
  progress,
  blocked,
  agents,
} from "./model";
export type Dialog = { kind: string; id?: string; info?: string };
export type State = {
  db: DB;
  page: string;
  sub: string;
  tab: string;
  go: (page: string, sub?: string, tab?: string) => void;
  modal: (kind: string, id?: string, info?: string) => void;
  close: () => void;
  save: (
    patch: Partial<DB>,
    action: string,
    p?: string,
    kind?: string,
    ref?: string,
  ) => void;
  toast: (s: string) => void;
  allowUndo: (id: string, previous: string, next: string) => void;
  reset: () => void;
  admin: boolean;
};
export const Context = createContext<State>(null!);
export const useApp = () => useContext(Context);
export function Avatar({ i, size = 30 }: { i: number; size?: number }) {
  const person = useApp().db.people[i];
  return (
    <span
      className="avatar"
      style={{ width: size, height: size }}
      title={person.name}
    >
      {person.photo === undefined ? (
        person.name.slice(0, 2).toUpperCase()
      ) : (
        <img alt={person.name} src={"/" + person.photo + ".jpg"} />
      )}
    </span>
  );
}
export function Mark({ p, size = 36 }: { p: Project; size?: number }) {
  const Icon = [
    Layers3,
    Orbit,
    Sun,
    Box,
    Flower,
    Shapes,
    Triangle,
    ChartNoAxesColumn,
  ][p.color];
  return (
    <span
      className="mark"
      style={{ width: size, height: size, background: palette[p.color] }}
    >
      <Icon size={size * 0.61} strokeWidth={2.1} />
    </span>
  );
}
export function Badge({ text }: { text: string }) {
  const good = [
    "On track",
    "Done",
    "Approved",
    "Connected",
    "Active",
    "Achieved",
  ].includes(text);
  const red = [
    "Off track",
    "Rejected",
    "Overdue",
    "High",
    "Needs attention",
  ].includes(text);
  return (
    <span
      className={
        "badge " +
        (good
          ? "green"
          : red
            ? "red"
            : [
                  "At risk",
                  "Pending",
                  "In review",
                  "Changes requested",
                  "Medium",
                ].includes(text)
              ? "orange"
              : ["Disconnected", "To do", "Archived", "Paused"].includes(text)
                ? "gray"
                : "purple")
      }
    >
      <i />
      {text}
    </span>
  );
}
export function Team({ p }: { p: Project }) {
  return (
    <span className="stack">
      {p.team.slice(0, 3).map((i) => (
        <Avatar key={i} i={i} size={26} />
      ))}
      {p.team.length > 3 && <span>+{p.team.length - 3}</span>}
    </span>
  );
}
export function Bar({ value }: { value: number }) {
  return (
    <span className="bar">
      <span style={{ width: Math.max(0, Math.min(100, value)) + "%" }} />
    </span>
  );
}
export function Head({
  title,
  desc,
  children,
}: {
  title: string;
  desc?: string;
  children?: ReactNode;
}) {
  return (
    <div className="head">
      <div>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      <div className="row">{children}</div>
    </div>
  );
}
export function LinkButton({
  onClick,
  text = "View all",
}: {
  onClick: () => void;
  text?: string;
}) {
  return (
    <button className="link" onClick={onClick}>
      {text}
      <ArrowRight size={15} />
    </button>
  );
}
export function Add({ label, action }: { label: string; action: () => void }) {
  return (
    <button className="primary" onClick={action}>
      <Plus size={17} />
      {label}
    </button>
  );
}
export function Empty({
  children = "Nothing here yet.",
}: {
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <CircleDashed size={23} />
      {children}
    </div>
  );
}
export function Tabs({
  items,
  value,
  set,
}: {
  items: string[];
  value: string;
  set: (s: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const tabs = ref.current,
      selected = tabs?.querySelector<HTMLElement>(".selected");
    if (!tabs || !selected) return;
    const bounds = tabs.getBoundingClientRect(),
      rect = selected.getBoundingClientRect();
    if (rect.left < bounds.left || rect.right > bounds.right)
      tabs.scrollLeft +=
        rect.left - bounds.left - (bounds.width - rect.width) / 2;
  }, [value]);
  return (
    <div className="tabs" ref={ref}>
      {items.map((i) => (
        <button
          key={i}
          className={i === value ? "selected" : ""}
          aria-pressed={i === value}
          onClick={() => set(i)}
        >
          {i}
        </button>
      ))}
    </div>
  );
}
export function Filter({
  q,
  set,
  hint = "Search…",
}: {
  q: string;
  set: (s: string) => void;
  hint?: string;
}) {
  return (
    <label className="filter">
      <Search size={16} />
      <input
        type="search"
        placeholder={hint}
        aria-label={hint}
        value={q}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
export function ProjectsTable({ items }: { items: Project[] }) {
  const { db, go } = useApp();
  return (
    <div className="ptable">
      <div className="prow labels">
        <span>Project</span>
        <span>Status</span>
        <span>Progress</span>
        <span>Team</span>
      </div>
      {items.map((p) => {
        const n = progress(db, p.id);
        return (
          <button
            className="prow"
            key={p.id}
            onClick={() => go("Projects", p.id)}
          >
            <span className="row">
              <Mark p={p} />
              <span className="lines">
                <b>{p.name}</b>
                <small>{p.client}</small>
              </span>
            </span>
            <span>
              <Badge text={p.closed ? "Archived" : p.health} />
            </span>
            <span className="percent">
              <Bar value={n} />
              {n}%
            </span>
            <Team p={p} />
          </button>
        );
      })}
      {!items.length && <Empty>No matching projects</Empty>}
    </div>
  );
}
export function Due({ date, done = false }: { date: string; done?: boolean }) {
  return (
    <span className={"due " + (!done && date <= day() ? "soon" : "")}>
      <CalendarDays size={13} />
      {date === day() ? "Today" : date === day(1) ? "Tomorrow" : fmt(date)}
    </span>
  );
}
export function TaskRow({
  t,
  compact = false,
}: {
  t: Task;
  compact?: boolean;
}) {
  const { db, modal, save, toast, allowUndo } = useApp();
  const p = db.projects.find((p) => p.id === t.p)!,
    done = t.status === "Done",
    wait = blocked(db, t);
  function toggle() {
    if (t.ticket) {
      modal("Task", t.id);
      return;
    }
    if (p.closed) {
      toast("Restore the project before editing tasks");
      return;
    }
    if (wait) {
      toast("Complete “" + wait.name + "” first");
      return;
    }
    if (t.required || t.status === "In review") {
      modal("Task", t.id);
      return;
    }
    if (
      done &&
      db.tasks.some(
        (a) =>
          a.dependency === t.id && ["Done", "In review"].includes(a.status),
      )
    ) {
      toast("A reviewed or completed task depends on this one");
      return;
    }
    save(
      {
        tasks: db.tasks.map((a) =>
          a === t ? { ...a, status: done ? "To do" : "Done" } : a,
        ),
      },
      (done ? "reopened " : "completed ") + t.name,
      p.id,
      "Task",
      t.id,
    );
    allowUndo(t.id, t.status, done ? "To do" : "Done");
  }
  return (
    <div
      className={
        "taskrow " + (compact ? "compact" : "") + (done ? " done" : "")
      }
    >
      <button
        title={
          wait
            ? "Waiting for " + wait.name
            : done
              ? "Reopen task"
              : t.required
                ? "Review required"
                : "Complete task"
        }
        aria-label={"Toggle " + t.name}
        aria-pressed={done}
        className="checkbox"
        onClick={toggle}
      >
        {done ? <Check size={14} /> : wait ? <LockKeyhole size={12} /> : null}
      </button>
      <button className="tasklink" onClick={() => modal("Task", t.id)}>
        <span className="lines">
          <b>{t.name}</b>
          <small>
            <i style={{ background: palette[p.color] }} />
            {p.name}
            {wait && " · Blocked"}
          </small>
        </span>
        {!compact && (
          <>
            <span className="priority">{t.priority}</span>
            <Badge text={t.status} />
            <Avatar i={t.owner} size={26} />
          </>
        )}
        <Due date={t.due} done={done} />
      </button>
    </div>
  );
}
export function TasksList({
  tasks,
  compact = false,
}: {
  tasks: Task[];
  compact?: boolean;
}) {
  return tasks.length ? (
    tasks.map((t) => <TaskRow key={t.id} compact={compact} t={t} />)
  ) : (
    <Empty>No tasks in this view</Empty>
  );
}
export function ReviewList({
  items,
  compact = false,
}: {
  items: DB["reviews"];
  compact?: boolean;
}) {
  const { db, modal } = useApp();
  return (
    <>
      {items.map((r) => {
        const t = db.tasks.find((t) => t.id === r.task)!;
        return (
          <button
            key={r.id}
            className="listrow"
            onClick={() => modal("Review", r.id)}
          >
            <Avatar i={r.author} />
            <span className="lines">
              <b>{t.name}</b>
              <small>
                {db.people[r.author].name} · {ago(r.date)}
              </small>
            </span>
            {!compact && <Badge text={r.decision} />}
            <ChevronRight size={16} />
          </button>
        );
      })}
      {!items.length && <Empty>No requests in this view</Empty>}
    </>
  );
}
export function DocList({ docs }: { docs: Doc[] }) {
  const { db, modal } = useApp();
  return (
    <>
      {docs.map((d) => (
        <button
          key={d.id}
          className="listrow"
          onClick={() => modal("Document", d.id)}
        >
          <span className="tile purple">
            <FileText size={19} />
          </span>
          <span className="lines">
            <b>
              {d.name} {d.private && <LockKeyhole size={12} />}
            </b>
            <small>
              {d.kind} · {d.source} ·{" "}
              {db.projects.find((p) => p.id === d.p)?.name}
            </small>
          </span>
          <small>{fmt(d.date)}</small>
          <Avatar i={d.owner} size={26} />
        </button>
      ))}
      {!docs.length && <Empty>No documents found</Empty>}
    </>
  );
}
export function RunList({ runs }: { runs: Run[] }) {
  const { modal } = useApp();
  return (
    <>
      {runs.map((r) => (
        <button
          key={r.id}
          className="listrow"
          onClick={() => modal("AI run", r.id)}
        >
          <span className="tile purple">
            <Sparkles size={18} />
          </span>
          <span className="lines">
            <b>{r.prompt}</b>
            <small>
              {agents[r.agent][0]} · {ago(r.date)}
            </small>
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
      {!runs.length && <Empty>No runs yet</Empty>}
    </>
  );
}
export function Events({ events }: { events: Log[] }) {
  const { db, modal } = useApp();
  return (
    <>
      {events.map((e) => (
        <button
          key={e.id}
          className="listrow event"
          onClick={() => modal("Activity", e.id)}
        >
          <Avatar i={e.actor} />
          <span>
            <b>{db.people[e.actor].name}</b> {e.name}
          </span>
          <small>{ago(e.date)}</small>
        </button>
      ))}
      {!events.length && <Empty>No activity yet</Empty>}
    </>
  );
}
export function Ask({ ask }: { ask: (q: string) => void }) {
  const [q, set] = useState("");
  return (
    <form
      className="ask"
      onSubmit={(e) => {
        e.preventDefault();
        ask(q.trim());
        set("");
      }}
    >
      <Sparkles size={21} fill="#8157ef" color="#8157ef" />
      <input
        value={q}
        onChange={(e) => set(e.target.value)}
        aria-label="Ask Insighto"
        placeholder="Ask Insighto about your workspace…"
      />
      <button aria-label="Ask Insighto" className="primary">
        <ArrowUp size={20} />
      </button>
    </form>
  );
}
export function PanelTitle({
  name,
  children,
}: {
  name: string;
  children?: ReactNode;
}) {
  return (
    <div className="paneltitle">
      <h2>{name}</h2>
      {children}
    </div>
  );
}
export function Download({ value, name }: { value: unknown; name: string }) {
  return (
    <button
      className="secondary"
      onClick={() => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify(value, null, 2)], {
            type: "application/json",
          }),
        );
        a.download = name + ".json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }}
    >
      Export JSON
    </button>
  );
}
