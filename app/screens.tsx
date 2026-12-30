import { Connections } from "./connections";
import { InboxScreen } from "./inbox";
import { useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Sparkles,
  ArrowDownWideNarrow,
} from "lucide-react";
import {
  DB,
  Project,
  agents,
  progress,
  day,
  fmt,
  ago,
  blocked,
  openTasks,
  visible,
  palette,
} from "./model";
import {
  Head,
  Empty,
  PanelTitle,
  ProjectsTable,
  TasksList,
  ReviewList,
  DocList,
  RunList,
  Events,
  Filter,
  Add,
  Team,
  Mark,
  Badge,
  Bar,
  Avatar,
  Tabs,
  Download,
  useApp,
} from "./ui";
export function Screens() {
  const { db, page, go, sub, modal, save, admin } = useApp();
  const [q, set] = useState(""),
    [sort, sortBy] = useState("Due date"),
    [filter, pick] = useState(""),
    [owner, setOwner] = useState(""),
    [status, setStatus] = useState("");
  const matches = (s: string) =>
    s.toLowerCase().includes(q.trim().toLowerCase());
  const search = (
    <>
      <Filter q={q} set={set} hint={"Search " + page.toLowerCase() + "…"} />
      {(q || filter || owner || status) && (
        <button
          className="text clearfilters"
          onClick={() => {
            set("");
            pick("");
            setStatus("");
            setOwner("");
          }}
        >
          Clear filters
        </button>
      )}
    </>
  );
  const projectFilter = (
    <select
      value={filter}
      onChange={(e) => pick(e.target.value)}
      aria-label="Choose project"
    >
      <option value="">All projects</option>
      {db.projects.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
  const scope = (x: { p: string }) => !filter || x.p === filter;
  const tabs = (items: string[]) => (
    <Tabs items={items} value={sub || items[0]} set={(s) => go(page, s)} />
  );
  const title = (desc: string, action?: string) => (
    <Head title={page} desc={desc}>
      {action && (
        <Add label={action} action={() => modal(action, filter || undefined)} />
      )}
    </Head>
  );
  const active = db.projects.filter((p) => !p.closed);
  const project = db.projects.find((p) => p.id === sub);
  const tasks = openTasks(db);
  const users = db.people;
  let body;
  switch (page) {
    case "Inbox":
      return <InboxScreen key={sub} />;
    case "Projects":
      if (project) return <ProjectDetail p={project} />;
      body = (
        <>
          {title(
            "Track delivery, ownership and project health.",
            "New project",
          )}
          {tabs(["Active", "At risk", "Archived"])}
          <div className="toolrow">
            {search}
            <select
              aria-label="Project lead"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
            >
              <option value="">All leads</option>
              {users.map((u, i) => (
                <option key={i} value={i}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div className="panel">
            <ProjectsTable
              items={db.projects.filter(
                (p) =>
                  Boolean(p.closed) === (sub === "Archived") &&
                  (sub !== "At risk" || p.health !== "On track") &&
                  (!owner || p.owner === +owner) &&
                  matches(p.name + p.client + p.stakeholder),
              )}
            />
          </div>
        </>
      );
      break;
    case "Tasks": {
      const list = (
        sub === "Completed"
          ? db.tasks.filter((t) => t.status === "Done")
          : tasks
      ).filter(
        (t) =>
          scope(t) &&
          matches(t.name + " " + t.notes) &&
          (!status || sub === "Completed" || t.status === status) &&
          (!owner || sub === "Mine" || t.owner === +owner) &&
          (sub !== "Mine" || t.owner === db.me) &&
          (sub !== "Blocked" || blocked(db, t)) &&
          (sub !== "Overdue" || t.due < day()),
      );
      body = (
        <>
          {title(
            "Manage assignments, dependencies and deliverables.",
            "New task",
          )}
          {tabs(["Open", "Mine", "Blocked", "Overdue", "Completed"])}
          <div className="toolrow">
            {search}
            {projectFilter}
            {sub !== "Mine" && (
              <select
                aria-label="Assignee"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
              >
                <option value="">All assignees</option>
                {users.map((u, i) => (
                  <option key={i} value={i}>
                    {u.name}
                  </option>
                ))}
              </select>
            )}
            {sub !== "Completed" && (
              <select
                aria-label="Task status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All statuses</option>
                {[
                  "To do",
                  "In progress",
                  "In review",
                  "Changes requested",
                  "Rejected",
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
          </div>
          <div className="panel">
            <PanelTitle
              name={list.length + " task" + (list.length === 1 ? "" : "s")}
            >
              <label className="sortControl">
                <ArrowDownWideNarrow size={16} />
                <select
                  aria-label="Sort tasks"
                  value={sort}
                  onChange={(e) => sortBy(e.target.value)}
                >
                  {[
                    "Due date",
                    "Priority",
                    "Task name",
                    "Assignee",
                    "Project",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </PanelTitle>
            <TasksList
              tasks={list.sort((a, b) => {
                if (sort === "Priority") {
                  const order = ["High", "Medium", "Low"];
                  return (
                    order.indexOf(a.priority) - order.indexOf(b.priority) ||
                    a.due.localeCompare(b.due)
                  );
                }
                if (sort === "Assignee")
                  return users[a.owner].name.localeCompare(users[b.owner].name);
                if (sort === "Project")
                  return db.projects
                    .find((x) => x.id === a.p)!
                    .name.localeCompare(
                      db.projects.find((x) => x.id === b.p)!.name,
                    );
                if (sort === "Task name") return a.name.localeCompare(b.name);
                return a.due.localeCompare(b.due);
              })}
            />
          </div>
        </>
      );
      break;
    }
    case "Approvals":
      body = (
        <>
          {title("Review submitted outputs and trace previous decisions.")}
          {tabs([
            "Pending",
            "Approved",
            "Changes requested",
            "Rejected",
            "All",
          ])}
          <div className="toolrow">
            {search}
            {projectFilter}
          </div>
          <div className="panel">
            <ReviewList
              items={db.reviews.filter((r) => {
                const t = db.tasks.find((t) => t.id === r.task)!;
                return (
                  (sub === "All" || r.decision === (sub || "Pending")) &&
                  scope(t) &&
                  matches(t.name + r.output + users[r.author].name)
                );
              })}
            />
          </div>
        </>
      );
      break;
    case "Knowledge": {
      const docs = db.docs
        .filter((d) => !d.private || d.owner === db.me)
        .filter(
          (d) =>
            scope(d) &&
            Boolean(d.archived) === (sub === "Archived") &&
            (!sub || ["All", "Archived"].includes(sub) || d.kind === sub) &&
            matches(d.name + d.body + d.source),
        );
      body = (
        <>
          <Head
            title={page}
            desc="Find briefs, notes and decisions across your workspace."
          >
            <button
              className="secondary"
              onClick={() => modal("New brief", filter)}
            >
              New brief
            </button>
            <Add
              label="New document"
              action={() => modal("New document", filter)}
            />
          </Head>
          {tabs([
            "All",
            "Brief",
            "Note",
            "Decision",
            "Learning",
            "Connections",
            "Archived",
          ])}
          {sub === "Connections" ? (
            <Connections />
          ) : (
            <>
              <div className="toolrow">
                {search}
                {projectFilter}
              </div>
              <div className="panel">
                <DocList docs={docs.sort((a, b) => b.date - a.date)} />
              </div>
            </>
          )}
        </>
      );
      break;
    }
    case "AI workforce":
      body = (
        <>
          <Head
            title={page}
            desc="Simulated assistants use local records. Every output stays in this browser."
          >
            <button className="primary" onClick={() => modal("Insighto")}>
              <Sparkles size={17} />
              Ask Insighto
            </button>
          </Head>
          {tabs(["Agents", "Run history"])}
          {sub === "Run history" ? (
            <>
              <div className="toolrow">
                {search}
                {projectFilter}
                <select
                  aria-label="Agent"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                >
                  <option value="">All agents</option>
                  {agents.map(([n], i) => (
                    <option key={i} value={i}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <div className="panel">
                <RunList
                  runs={db.runs.filter(
                    (r) =>
                      scope(r) &&
                      (!owner || r.agent === +owner) &&
                      matches(r.prompt + r.text),
                  )}
                />
              </div>
            </>
          ) : (
            <div className="gridcards">
              {agents.map(([name, desc, policy], i) => (
                <button
                  className="panel card"
                  key={name}
                  onClick={() => modal("Agent", String(i))}
                >
                  <div className="split">
                    <span className="tile purple">
                      <Sparkles size={19} />
                    </span>
                    <Badge text={db.paused.includes(i) ? "Paused" : "Active"} />
                  </div>
                  <h2>{name}</h2>
                  <p>{desc}</p>
                  <div className="split">
                    <small>{policy}</small>
                    <b>{db.runs.filter((r) => r.agent === i).length} runs</b>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      );
      break;
    case "Insights":
      body = (
        <>
          <Head
            title="Insights"
            desc="Compare results with the baseline and capture what worked."
          >
            <button
              className="secondary"
              onClick={() =>
                modal("Insighto", undefined, "What projects are at risk?")
              }
            >
              Check risks
            </button>
            <Add
              label="Record outcome"
              action={() => modal("Record outcome", filter)}
            />
          </Head>
          <div className="gridcards summary">
            {[
              [
                "Completed tasks",
                db.tasks.filter((t) => t.status === "Done").length,
              ],
              [
                "Projects at risk",
                active.filter((p) => p.health !== "On track").length,
              ],
              ["Blocked tasks", tasks.filter((t) => blocked(db, t)).length],
              [
                "Approved outputs",
                db.reviews.filter((r) => r.decision === "Approved").length,
              ],
            ].map(([n, v], i) => (
              <button
                className="panel card"
                key={n}
                onClick={() =>
                  go(
                    ["Tasks", "Projects", "Tasks", "Approvals"][i],
                    ["Completed", "At risk", "Blocked", "Approved"][i],
                  )
                }
              >
                <p>{n}</p>
                <h1>{v}</h1>
              </button>
            ))}
          </div>
          <div className="split">
            <h2>Latest outcomes</h2>
            {projectFilter}
          </div>
          <Outcomes items={db.outcomes.filter(scope)} />
          <section className="panel">
            <PanelTitle name="AI feedback" />
            {agents.map(([n], i) => {
              const rated = db.runs.filter((r) => r.agent === i && r.rating);
              return (
                <button
                  className="listrow"
                  key={n}
                  onClick={() => modal("Agent", String(i))}
                >
                  <b>{n}</b>
                  <small style={{ marginLeft: "auto" }}>
                    {rated.length
                      ? rated.filter((r) => r.rating === 1).length +
                        " helpful out of " +
                        rated.length +
                        " ratings"
                      : "No ratings"}
                  </small>
                </button>
              );
            })}
          </section>
        </>
      );
      break;
    case "People":
      body = (
        <>
          {title(
            "Find a teammate and see their responsibilities.",
            admin ? "Add person" : undefined,
          )}
          <div className="toolrow">{search}</div>
          <div className="gridcards people">
            {users.map(
              (u, i) =>
                matches(u.name + u.email + u.role) && (
                  <button
                    key={i}
                    className="panel card"
                    onClick={() => modal("Person", String(i))}
                  >
                    <Avatar i={i} size={50} />
                    <div>
                      <h2>{u.name}</h2>
                      <p>{u.role}</p>
                    </div>
                    <small>{u.email}</small>
                    <div className="split">
                      <b>
                        {tasks.filter((t) => t.owner === i).length} open tasks
                      </b>
                      <ChevronRight size={17} />
                    </div>
                  </button>
                ),
            )}
          </div>
          {!users.some((u) => matches(u.name + u.email + u.role)) && (
            <Empty>No people found</Empty>
          )}
        </>
      );
      break;
    case "Integrations":
      body = (
        <>
          {title(
            "Simulate connections, check data scope and retry failed syncs. No external services are contacted.",
          )}
          <div className="gridcards people">
            {db.connections.map((c, i) => (
              <button
                className="panel card"
                key={c.name}
                onClick={() => modal("Integration", String(i))}
              >
                <div className="split">
                  <span
                    className="mark"
                    style={{
                      background: palette[i],
                      height: 36,
                      width: 36,
                      fontWeight: 750,
                    }}
                  >
                    {c.name[0]}
                  </span>
                  <Badge text={c.status} />
                </div>
                <div>
                  <h2>{c.name}</h2>
                  <p>{c.scope}</p>
                </div>
                <div className="split">
                  <small>
                    {c.last ? "Last sync " + ago(c.last) : "No previous sync"}
                  </small>
                  <Avatar i={c.owner} />
                </div>
              </button>
            ))}
          </div>
        </>
      );
      break;
    case "Activity log": {
      const list = db.events.filter(
        (e) => scope(e) && matches(e.name + users[e.actor].name + e.id),
      );
      body = (
        <>
          <Head
            title={page}
            desc="Inspect changes and follow links to related records."
          >
            {admin && <Download value={list} name="activity" />}
          </Head>
          <div className="toolrow">
            {search}
            {projectFilter}
          </div>
          <div className="panel">
            <Events events={list} />
          </div>
        </>
      );
      break;
    }
    case "Settings":
      body = (
        <>
          {title("Manage your profile, workspace and demo data.")}
          <section className="panel">
            {(
              [
                [
                  "Customise workspace",
                  "Theme, text size, spacing and overview",
                ],
                ["Edit profile", users[db.me].email],
                [
                  "Switch profile",
                  "Explore the workspace as an admin or member",
                ],
                ["Workspace", db.org],
                ["Access policy", "Roles, private notes and AI authority"],
                [
                  "Notifications",
                  db.alerts
                    ? "Notification indicator enabled"
                    : "Notification indicator disabled",
                ],
              ] as const
            ).map(([n, d]) => (
              <button
                key={n}
                className="listrow"
                onClick={() =>
                  n === "Notifications"
                    ? save(
                        { alerts: !db.alerts },
                        "updated notification settings",
                      )
                    : modal(n)
                }
              >
                <span className="lines">
                  <b>{n}</b>
                  <small>{d}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </section>
          <section className="panel card">
            <h2>Demo data</h2>
            <p>
              This frontend stores changes in this browser only. Profiles
              simulate access levels. Use fictional data only.
            </p>
            {admin && (
              <div className="row">
                <Download value={db} name="identifiable-workspace" />
                <button
                  className="danger"
                  onClick={() => modal("Reset workspace")}
                >
                  Reset demo
                </button>
              </div>
            )}
          </section>
        </>
      );
      break;
    default:
      body = <button onClick={() => go("Overview")}>Return to overview</button>;
  }
  return <div className="flow">{body}</div>;
}
function ProjectDetail({ p }: { p: Project }) {
  const { db, go, modal, tab, admin } = useApp();
  const view = tab || "Tasks",
    tasks = db.tasks
      .filter((t) => t.p === p.id)
      .sort(
        (a, b) =>
          Number(a.status === "Done") - Number(b.status === "Done") ||
          a.due.localeCompare(b.due),
      );
  const docs = visible(db).filter((d) => d.p === p.id),
    n = progress(db, p.id);
  return (
    <div className="flow">
      <div>
        <button className="text" onClick={() => go("Projects")}>
          <ArrowLeft size={15} />
          All projects
        </button>
      </div>
      <section className="panel card">
        <div className="split wrap">
          <div className="row">
            <Mark p={p} size={48} />
            <div>
              <h1>{p.name}</h1>
              <p>{p.client}</p>
            </div>
          </div>
          <div className="row">
            <Badge text={p.closed ? "Archived" : p.health} />
            {(admin || p.owner === db.me) && (
              <button
                className="secondary"
                onClick={() => modal("Edit project", p.id)}
              >
                Edit project
              </button>
            )}
          </div>
        </div>
        <p>{p.note}</p>
        <div className="details">
          <div>
            <small>Lead</small>
            <button onClick={() => modal("Person", String(p.owner))}>
              <Avatar i={p.owner} size={24} />
              {db.people[p.owner].name}
            </button>
          </div>
          <div>
            <small>Stakeholder</small>
            {p.stakeholder || "Unassigned"}
          </div>
          <div>
            <small>Due date</small>
            {fmt(p.due)}
          </div>
          <div>
            <small>Team</small>
            <Team p={p} />
          </div>
          <div>
            <small>Progress</small>
            <div className="percent">
              <Bar value={n} />
              {n}%
            </div>
          </div>
        </div>
      </section>
      <Tabs
        items={[
          "Tasks",
          "Briefs",
          "Approvals",
          "Memory",
          "Outcomes",
          "Activity",
        ]}
        value={view}
        set={(s) => go("Projects", p.id, s)}
      />
      {view === "Outcomes" ? (
        <>
          <div className="row">
            <Add
              label="Record outcome"
              action={() => modal("Record outcome", p.id)}
            />
          </div>
          <Outcomes items={db.outcomes.filter((o) => o.p === p.id)} />
        </>
      ) : (
        <section className="panel">
          <PanelTitle name={view === "Memory" ? "Project memory" : view}>
            {!p.closed && ["Tasks", "Briefs", "Memory"].includes(view) && (
              <Add
                label={
                  view === "Tasks"
                    ? "New task"
                    : view === "Briefs"
                      ? "New brief"
                      : "New document"
                }
                action={() =>
                  modal(
                    view === "Tasks"
                      ? "New task"
                      : view === "Briefs"
                        ? "New brief"
                        : "New document",
                    p.id,
                  )
                }
              />
            )}
          </PanelTitle>
          {view === "Tasks" ? (
            <TasksList tasks={tasks} />
          ) : view === "Activity" ? (
            <Events events={db.events.filter((e) => e.p === p.id)} />
          ) : view === "Approvals" ? (
            <ReviewList
              items={db.reviews.filter((r) =>
                tasks.some((t) => t.id === r.task),
              )}
            />
          ) : (
            <DocList
              docs={docs.filter((d) => view === "Memory" || d.kind === "Brief")}
            />
          )}
        </section>
      )}
    </div>
  );
}
function Outcomes({ items }: { items: DB["outcomes"] }) {
  const { db, modal } = useApp();
  if (!items.length) return <Empty>No outcomes recorded</Empty>;
  return (
    <div className="gridcards">
      {items
        .filter(
          (o, i) =>
            items.findIndex((a) => a.p === o.p && a.name === o.name) === i,
        )
        .map((o) => {
          const score = Math.round(
            ((o.value - o.base) / (o.target - o.base)) * 100,
          );
          const project = db.projects.find((p) => p.id === o.p)!;
          return (
            <button
              className="panel card"
              key={o.id}
              onClick={() => modal("Outcome", o.id)}
            >
              <div className="split">
                <div className="row">
                  <Mark p={project} size={30} />
                  <b>{project.name}</b>
                </div>
                <Badge text={score >= 100 ? "Achieved" : score + "% to goal"} />
              </div>
              <div>
                <h2>{o.name}</h2>
                <h1>
                  {o.value}
                  {o.unit}
                </h1>
              </div>
              <Bar value={score} />
              <div className="split">
                <small>
                  Baseline {o.base}
                  {o.unit}
                </small>
                <small>
                  Target {o.target}
                  {o.unit}
                </small>
              </div>
              <p>{o.lesson}</p>
            </button>
          );
        })}
    </div>
  );
}
