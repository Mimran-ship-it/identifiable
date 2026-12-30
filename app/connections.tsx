import { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Network,
  FileText,
  CheckCheck,
  Target,
  ClipboardCheck,
  ChevronRight,
} from "lucide-react";
import { visible, openTasks } from "./model";
import { Avatar, Mark, Badge, useApp, Empty } from "./ui";

export function Connections() {
  const { db, go, modal } = useApp();
  const [selected, select] = useState(
    db.projects.find((p) => !p.closed)?.id || db.projects[0].id,
  );
  const p = db.projects.find((a) => a.id === selected)!;
  const docs = visible(db).filter((d) => d.p === p.id);
  const work = openTasks(db).filter((t) => t.p === p.id);
  const team = [
    ...new Set([
      ...p.team,
      ...docs.map((d) => d.owner),
      ...work.map((t) => t.owner),
    ]),
  ];
  const decisions = db.reviews.filter((r) =>
    db.tasks.some((t) => t.p === p.id && t.id === r.task),
  );
  const sets = [
    {
      label: "Source material",
      icon: FileText,
      tone: "purple",
      tab: "Memory",
      rows: docs
        .filter((d) => ["Brief", "Note"].includes(d.kind))
        .map((d) => ({
          name: d.name,
          meta: d.source,
          open: () => modal("Document", d.id),
        })),
    },
    {
      label: "Open work",
      icon: CheckCheck,
      tone: "blue",
      tab: "Tasks",
      rows: work.map((t) => ({
        name: t.name,
        meta: db.people[t.owner].name,
        open: () => modal("Task", t.id),
      })),
    },
    {
      label: "Review trail",
      icon: ClipboardCheck,
      tone: "orange",
      tab: "Approvals",
      rows: decisions.map((d) => ({
        name: db.tasks.find((t) => t.id === d.task)!.name,
        meta: d.decision,
        open: () => modal("Review", d.id),
      })),
    },
    {
      label: "Measured outcomes",
      icon: Target,
      tone: "green",
      tab: "Outcomes",
      rows: db.outcomes
        .filter((o) => o.p === p.id)
        .map((o) => ({
          name: o.name,
          meta: o.value + o.unit + " of " + o.target + o.unit,
          open: () => modal("Outcome", o.id),
        })),
    },
  ];
  return (
    <div className="flow">
      <div className="split">
        <div className="row">
          <Network size={18} />
          <h2>Project connections</h2>
        </div>
        <select
          aria-label="Choose project"
          value={selected}
          onChange={(e) => select(e.target.value)}
        >
          {db.projects.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>
      <div className="panel card">
        <div className="split">
          <button className="row" onClick={() => go("Projects", p.id)}>
            <Mark p={p} size={44} />
            <span>
              <h2>{p.name}</h2>
              <small>
                {p.client} · {p.stakeholder || "No stakeholder"}
              </small>
            </span>
            <ArrowUpRight size={16} />
          </button>
          <Badge text={p.closed ? "Archived" : p.health} />
        </div>
        <p>{p.note}</p>
        <h4>Team and contributors</h4>
        <div className="choices">
          {team.map((i) => (
            <button
              className="secondary"
              key={i}
              onClick={() => modal("Person", String(i))}
            >
              <Avatar i={i} size={22} />
              {db.people[i].name}
              {i === p.owner ? " · Lead" : ""}
            </button>
          ))}
        </div>
      </div>
      <div className="gridcards">
        {sets.map(({ icon: Icon, label, tone, tab, rows }) => (
          <section key={label} className="panel">
            <div className="paneltitle">
              <div className="row">
                <span className={"tile " + tone}>
                  <Icon size={17} />
                </span>
                <h3>{label}</h3>
                <em>{rows.length}</em>
              </div>
              <button
                className="square"
                aria-label={"Open " + label}
                onClick={() => go("Projects", p.id, tab)}
              >
                <ArrowRight size={17} />
              </button>
            </div>
            {rows.length ? (
              rows.slice(0, 4).map((row, i) => (
                <button className="listrow" key={i} onClick={row.open}>
                  <span className="lines">
                    <b>{row.name}</b>
                    <small>{row.meta}</small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              ))
            ) : (
              <Empty>No linked records yet</Empty>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
