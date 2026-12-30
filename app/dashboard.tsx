import { useState } from "react";
import {
  FolderKanban,
  ListChecks,
  ClipboardCheck,
  Sparkles,
  Plus,
  Sun,
  ArrowUpRight,
  ArrowDownRight,
  SlidersHorizontal,
} from "lucide-react";
import type { Prefs } from "./preferences";
import {
  useApp,
  Ask,
  ProjectsTable,
  TasksList,
  ReviewList,
  PanelTitle,
  LinkButton,
  Events,
  RunList,
} from "./ui";
import { fmt, day, openTasks, pending } from "./model";
const trends = [
  "M0 33 Q8 32 14 22 T28 20 T41 24 T55 15 T69 12 T82 12 T97 4 T110 3",
  "M0 29 Q8 30 15 19 T29 17 T44 22 T59 13 T73 10 T86 15 T100 10 L110 2",
  "M0 23 Q7 24 14 15 T29 16 T43 16 T58 12 T70 20 T86 17 T100 21 L110 28",
  "M0 34 Q7 35 16 25 T29 23 T44 19 T59 16 T73 18 T88 11 T100 8 L110 1",
];
export function Dashboard({ prefs }: { prefs: Prefs }) {
  const hidden = prefs.hidden;
  const { db, go, modal } = useApp(),
    [focus, set] = useState(0);
  const projects = db.projects.filter((p) => !p.closed),
    tasks = openTasks(db),
    mine = tasks.filter((t) => t.owner === db.me && t.status !== "In review"),
    reviews = pending(db);
  const stats = [
    {
      name: "Active projects",
      icon: FolderKanban,
      n: projects.length,
      key: "Projects",
      color: "#7953ed",
      tone: "purple",
    },
    {
      name: "Open tasks",
      icon: ListChecks,
      n: tasks.length,
      key: "Tasks",
      color: "#3688f7",
      tone: "blue",
    },
    {
      name: "Pending approvals",
      icon: ClipboardCheck,
      n: reviews.length,
      key: "Approvals",
      color: "#f29a31",
      tone: "orange",
    },
    {
      name: "AI runs",
      icon: Sparkles,
      n: db.runs.length,
      key: "AI workforce",
      color: "#12b093",
      tone: "green",
    },
  ];
  const hour = new Date().getHours();
  return (
    <div className="dash">
      <section className={prefs.banner ? "hero" : "minimalhero"}>
        <div className="date">
          <Sun size={16} />
          {fmt(day(), true)}
        </div>
        <h1>
          Good {hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"},{" "}
          {db.people[db.me].name.split(" ")[0]}
        </h1>
        <Ask ask={(q) => modal("Insighto", undefined, q)} />
      </section>
      {!hidden.includes("stats") && (
        <div className="stats">
          {stats.map(({ name, icon: Icon, n, key, color, tone }, i) => {
            const delta = n - [6, 23, 6, 24][i];
            return (
              <button
                className="panel stat"
                key={name}
                onClick={() => go(key, i === 3 ? "Run history" : "")}
                title={name + " · " + delta + " vs. last week"}
              >
                <span className="row">
                  <span className={"tile " + tone}>
                    <Icon size={18} />
                  </span>
                  {name}
                </span>
                <span className="statvalue">
                  <strong>{n}</strong>
                  <span
                    className={
                      "trend " +
                      (delta === 0
                        ? "gray"
                        : (i === 2 ? delta < 0 : delta > 0)
                          ? "positive"
                          : "negative")
                    }
                  >
                    {delta !== 0 &&
                      (delta > 0 ? (
                        <ArrowUpRight size={14} />
                      ) : (
                        <ArrowDownRight size={14} />
                      ))}
                    {Math.abs(delta)}
                  </span>
                </span>
                <svg
                  aria-hidden="true"
                  className="spark"
                  viewBox="0 0 110 44"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient id={"s" + i} x1="0" x2="0" y1="0" y2="1">
                      <stop stopColor={color} stopOpacity=".25" />
                      <stop offset="1" stopColor={color} stopOpacity=".015" />
                    </linearGradient>
                  </defs>
                  <path d={trends[i] + "V44 H0Z"} fill={"url(#s" + i + ")"} />
                  <path
                    d={trends[i]}
                    fill="none"
                    stroke={color}
                    strokeLinecap="round"
                    strokeWidth="2.1"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </button>
            );
          })}
        </div>
      )}
      {(!hidden.includes("projects") || !hidden.includes("focus")) && (
        <div
          className={
            "columns primaryPanels" + (prefs.focusFirst ? " focusFirst" : "")
          }
        >
          {!hidden.includes("projects") && (
            <section className="panel overviewProjects">
              <PanelTitle name="Project overview">
                <LinkButton onClick={() => go("Projects")} />
              </PanelTitle>
              <ProjectsTable items={projects.slice(0, 5)} />
            </section>
          )}
          {!hidden.includes("focus") && (
            <section className="panel focus">
              <PanelTitle name="My focus">
                <button
                  className="square bordered"
                  aria-label="Add task"
                  onClick={() => modal("New task")}
                >
                  <Plus size={17} />
                </button>
              </PanelTitle>
              <div className="tabs">
                {["My tasks", "Approvals"].map((t, i) => (
                  <button
                    key={t}
                    className={focus === i ? "selected" : ""}
                    aria-pressed={focus === i}
                    onClick={() => set(i)}
                  >
                    {t} <em>{i ? reviews.length : mine.length}</em>
                  </button>
                ))}
              </div>
              {focus ? (
                <ReviewList items={reviews.slice(0, 4)} compact />
              ) : (
                <TasksList tasks={mine.slice(0, 4)} compact />
              )}
              <div className="foot">
                <LinkButton
                  onClick={() =>
                    focus ? go("Approvals") : go("Tasks", "Mine")
                  }
                  text={focus ? "View all approvals" : "View all tasks"}
                />
              </div>
            </section>
          )}
        </div>
      )}
      {(!hidden.includes("events") || !hidden.includes("runs")) && (
        <div className="columns">
          {!hidden.includes("events") && (
            <section className="panel">
              <PanelTitle name="Recent activity">
                <LinkButton onClick={() => go("Activity log")} />
              </PanelTitle>
              <Events events={db.events.slice(0, 4)} />
            </section>
          )}
          {!hidden.includes("runs") && (
            <section className="panel">
              <PanelTitle name="AI activity">
                <LinkButton onClick={() => go("AI workforce", "Run history")} />
              </PanelTitle>
              <RunList runs={db.runs.slice(0, 4)} />
            </section>
          )}
        </div>
      )}
      <button
        className="text customise"
        onClick={() => modal("Customise workspace")}
      >
        <SlidersHorizontal size={15} />
        Customise overview
      </button>
    </div>
  );
}
