import { useState } from "react";
import { DemoButton, DemoPlayer } from "./player";
import { Check, ArrowRight, ChevronRight } from "lucide-react";
import { uid, visible, openTasks, Doc } from "./model";
import {
  Dialog,
  useApp,
  Avatar,
  Badge,
  Filter,
  Empty,
  TasksList,
  Events,
} from "./ui";
import { Form, Field, read, ProjectForm, TaskForm, Review } from "./work";
import { Analyse, DocumentForm, OutcomeForm } from "./knowledge";
import { Agent, Insighto, RunDetail } from "./intelligence";
import { TicketForm } from "./inbox";
export function Dialogs(props: Dialog) {
  const { db, go, modal, close, admin, save, toast, reset } = useApp(),
    { kind, id } = props;
  const [q, set] = useState("");
  const [cursor, highlight] = useState(0);
  const i = Number(id ?? db.me),
    u = db.people[i];
  const active = db.projects.filter((p) => !p.closed);
  if (
    ["New task", "New brief", "New document", "Record outcome"].includes(
      kind,
    ) &&
    !active.length &&
    !id
  )
    return (
      <Empty>
        Create an active project first.
        <button className="primary" onClick={() => modal("New project")}>
          New project
        </button>
      </Empty>
    );
  switch (kind) {
    case "Product demo":
      return <DemoPlayer />;
    case "Create Jira ticket":
      return <TicketForm id={id!} />;
    case "New project":
    case "Edit project":
      return (
        <ProjectForm {...props} id={kind === "New project" ? undefined : id} />
      );
    case "New task":
    case "Task":
      return <TaskForm {...props} />;
    case "Review":
      return <Review {...props} />;
    case "New document":
    case "Document":
    case "New brief":
      return <DocumentForm {...props} />;
    case "Analyse brief":
      return <Analyse {...props} />;
    case "Record outcome":
    case "Outcome":
      return <OutcomeForm {...props} />;
    case "Insighto":
      return <Insighto {...props} />;
    case "Agent":
      return <Agent {...props} />;
    case "AI run":
      return <RunDetail {...props} />;
    case "Search": {
      const match = (s: string) =>
        s.toLowerCase().includes(q.toLowerCase().trim());
      const results = [
        ...[
          "Overview",
          "Inbox",
          "Projects",
          "Tasks",
          "Approvals",
          "Knowledge",
          "AI workforce",
          "Insights",
          "People",
          "Integrations",
          "Activity log",
          "Settings",
        ].map((name) => ({ name, type: "Page", action: () => go(name) })),
        ...db.projects.map((p) => ({
          name: p.name,
          type: "Project · " + p.client,
          action: () => go("Projects", p.id),
        })),
        ...db.tasks.map((t) => ({
          name: t.name,
          type: "Task · " + t.status,
          action: () => modal("Task", t.id),
        })),
        ...visible(db).map((d) => ({
          name: d.name,
          type: d.kind,
          body: d.body,
          action: () => modal("Document", d.id),
        })),
        ...db.people.map((a, j) => ({
          name: a.name,
          type: a.role,
          action: () => modal("Person", String(j)),
        })),
        ...db.outcomes.map((o) => ({
          name: o.name,
          type: "Outcome",
          action: () => modal("Outcome", o.id),
        })),
      ]
        .filter((r) =>
          match(r.name + " " + r.type + ("body" in r ? r.body : "")),
        )
        .slice(0, 30);
      const selected = Math.min(cursor, results.length - 1);
      return (
        <div
          className="flow"
          onKeyDown={(e) => {
            if (!["ArrowDown", "ArrowUp"].includes(e.key) || !results.length)
              return;
            e.preventDefault();
            const next =
              (selected + (e.key === "ArrowDown" ? 1 : -1) + results.length) %
              results.length;
            highlight(next);
            e.currentTarget
              .querySelector<HTMLInputElement>("input")
              ?.focus({ preventScroll: true });
            e.currentTarget
              .querySelectorAll(".results button")
              [next]?.scrollIntoView({ block: "nearest" });
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              results[selected]?.action();
            }}
          >
            <Filter
              q={q}
              set={(v) => {
                set(v);
                highlight(0);
              }}
              hint="Search projects, tasks, documents or people…"
            />
          </form>
          <div className="results">
            {results.map((r, j) => (
              <button
                className={"listrow " + (selected === j ? "selected" : "")}
                key={j}
                onFocus={() => highlight(j)}
                onClick={r.action}
              >
                <span className="lines">
                  <b>{r.name}</b>
                  <small>{r.type}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
            {!results.length && <Empty>No matching records</Empty>}
          </div>
          <div className="searchHelp">
            <span>
              <kbd>↑ ↓</kbd> Navigate
            </span>
            <span>
              <kbd>Enter</kbd> Open
            </span>
            <span>
              <kbd>Esc</kbd> Close
            </span>
          </div>
        </div>
      );
    }
    case "Notifications": {
      const list = db.events.filter(
        (e) => e.actor !== db.me && e.date > (db.read[db.me] || 0),
      );
      return (
        <div className="flow">
          <div className="split">
            <h3>{list.length} unread</h3>
            <button
              className="text"
              disabled={!list.length}
              onClick={() =>
                save({ read: { ...db.read, [db.me]: Date.now() } }, "")
              }
            >
              Mark all as read
            </button>
          </div>
          <div className="panel">
            <Events events={list} />
          </div>
          <button className="text" onClick={() => go("Activity log")}>
            Open activity log <ArrowRight size={15} />
          </button>
        </div>
      );
    }
    case "Activity": {
      const e = db.events.find((e) => e.id === id)!;
      return (
        <div className="flow">
          <div className="row">
            <Avatar i={e.actor} />
            <b>{db.people[e.actor].name}</b>
          </div>
          <div className="copy">{e.name}</div>
          <small>
            {new Date(e.date).toLocaleString()} · Event {e.id}
          </small>
          {e.kind && (
            <button
              className="primary"
              onClick={() =>
                e.kind === "Project"
                  ? go("Projects", e.ref)
                  : modal(e.kind!, e.ref)
              }
            >
              Open {e.kind.toLowerCase()}
            </button>
          )}
        </div>
      );
    }
    case "Person":
      return (
        <div className="flow">
          <div className="row">
            <Avatar i={i} size={50} />
            <div>
              <h2>{u.name}</h2>
              <p>
                {u.role} · {u.admin ? "Admin" : "Member"}
              </p>
            </div>
          </div>
          <small>{u.email}</small>
          <div className="choices">
            {db.projects
              .filter((p) => p.team.includes(i))
              .map((p) => (
                <button
                  key={p.id}
                  className="secondary"
                  onClick={() => go("Projects", p.id)}
                >
                  {p.name}
                </button>
              ))}
          </div>
          {(admin || db.me === i) && (
            <button
              className="secondary"
              onClick={() => modal("Edit profile", id)}
            >
              Edit profile
            </button>
          )}
          <h3>Open tasks</h3>
          <div className="panel">
            <TasksList
              tasks={openTasks(db).filter((t) => t.owner === i)}
              compact
            />
          </div>
        </div>
      );
    case "Switch profile":
      return (
        <div className="flow">
          <p>
            Explore a different team member’s tasks and permissions. This
            changes your local demo profile.
          </p>
          <div className="panel">
            {db.people.map((a, j) => (
              <button
                key={j}
                className="listrow"
                onClick={() => {
                  save({ me: j }, "");
                  go("Overview");
                }}
              >
                <Avatar i={j} />
                <span className="lines">
                  <b>{a.name}</b>
                  <small>
                    {a.role} · {a.admin ? "Admin" : "Member"}
                  </small>
                </span>
                {db.me === j && <Check size={17} />}
              </button>
            ))}
          </div>
        </div>
      );
    case "Workspace":
      return (
        <Form
          submit={(f) => {
            if (admin) save({ org: read(f, "org") }, "renamed the workspace");
            close();
          }}
          label={admin ? "Save changes" : "Done"}
        >
          {admin ? (
            <Field name="org" label="Workspace name" value={db.org} />
          ) : (
            <h2>{db.org}</h2>
          )}
          <div className="notice">
            {db.people.length} people · {active.length} active projects · Demo
            workspace
          </div>
          <button type="button" className="text" onClick={() => go("People")}>
            Manage people <ArrowRight size={14} />
          </button>
        </Form>
      );
    case "Add person":
    case "Edit profile": {
      const person = kind === "Add person" ? undefined : u;
      return (
        <Form
          label={person ? "Save changes" : "Add person"}
          submit={(f) => {
            const item = {
              name: read(f, "name"),
              email: read(f, "email"),
              role: read(f, "role"),
              admin:
                admin && (!person || i !== db.me)
                  ? f.has("admin")
                  : !!person?.admin,
              photo: person?.photo,
            };
            if (
              db.people.some(
                (a) =>
                  a !== person &&
                  a.email.toLowerCase() === item.email.toLowerCase(),
              )
            ) {
              toast("Email already used");
              return;
            }
            save(
              {
                people: person
                  ? db.people.map((a) => (a === person ? item : a))
                  : [...db.people, item],
              },
              (person ? "updated " : "added ") + item.name,
              "",
              "Person",
              String(person ? i : db.people.length),
            );
            close();
          }}
        >
          <Field name="name" label="Full name" value={person?.name} />
          <Field name="role" label="Job title" value={person?.role} />
          <Field
            type="email"
            name="email"
            label="Email"
            value={person?.email}
          />
          {admin && (!person || db.me !== i) && (
            <label className="check">
              <input
                type="checkbox"
                name="admin"
                defaultChecked={person?.admin}
              />
              Workspace admin
            </label>
          )}
          <small>Local demo only. No invitation will be sent.</small>
        </Form>
      );
    }
    case "Integration": {
      const c = db.connections[i],
        online = c.status === "Connected";
      function update(sync: boolean) {
        const status = sync ? "Connected" : "Disconnected";
        const doc: Doc = {
          id: uid(),
          name: c.name + " sync summary",
          p: active[0]?.id,
          owner: c.owner,
          kind: "Note",
          source: c.name,
          body:
            "Simulated import from " + c.scope + ". " + (active[0]?.note || ""),
          date: Date.now(),
        };
        save(
          {
            connections: db.connections.map((a) =>
              a === c ? { ...a, status, last: sync ? Date.now() : a.last } : a,
            ),
            docs: sync && active.length ? [doc, ...db.docs] : db.docs,
          },
          (sync ? "synced " : "disconnected ") + c.name,
          sync ? doc.p : "",
          "Integration",
          id,
        );
        close();
      }
      return (
        <div className="flow">
          <div className="split">
            <h2>{c.name}</h2>
            <Badge text={c.status} />
          </div>
          <div className="copy">
            Owner · {db.people[c.owner].name}
            <br />
            Scope · {c.scope}
            <br />
            OAuth 2.0 ·{" "}
            {["Slack", "Jira"].includes(c.name)
              ? "Read and write"
              : "Read only"}{" "}
            · Adapter v1
            <br />
            Last sync · {c.last ? new Date(c.last).toLocaleString() : "Never"}
          </div>
          {c.status === "Needs attention" && (
            <p>Last import timed out. Retry to refresh the local sample.</p>
          )}
          <div className="notice">
            This simulates a connection.
            {active.length > 0
              ? " Sync adds a sample import note to " + active[0].name + "."
              : ""}{" "}
            No credentials or external requests are used.
          </div>
          {admin ? (
            <div className="actions">
              {c.status !== "Disconnected" && (
                <button className="danger" onClick={() => update(false)}>
                  Disconnect
                </button>
              )}
              <button className="primary" onClick={() => update(true)}>
                {online
                  ? "Sync now"
                  : c.status === "Needs attention"
                    ? "Retry sync"
                    : "Connect and sync"}
              </button>
            </div>
          ) : (
            <p>Admins manage connections.</p>
          )}
        </div>
      );
    }
    case "Access policy":
      return (
        <div className="flow">
          <h3>Members</h3>
          <p>
            View shared records, create projects and tasks, edit projects they
            lead, and submit outputs. Private notes are visible only to the
            author.
          </p>
          <h3>Admins</h3>
          <p>
            Review requests, manage people, configure connections, pause agents
            and export the workspace.
          </p>
          <h3>AI assistants</h3>
          <p>
            Use shared context and prepare suggestions. Generated deliverables
            require human approval.
          </p>
          <div className="notice">
            These rules simulate access in the interface. Anyone with access to
            the browser can switch profiles or inspect local data.
          </div>
        </div>
      );
    case "Reset workspace":
      return (
        <div className="flow">
          <p>
            Replace all local changes with the original demo projects and
            people? This cannot be undone.
          </p>
          <div className="actions">
            <button className="secondary" onClick={close}>
              Cancel
            </button>
            <button className="danger" onClick={reset}>
              Reset demo
            </button>
          </div>
        </div>
      );
    case "Help centre":
      return (
        <div className="flow">
          <DemoButton />
          <h3>Explore a project from intake to outcome</h3>
          <p>
            1. Create a project and save a brief. Choose Analyse brief to turn
            sentences into editable tasks.
          </p>
          <p>
            2. Open a task, write or generate an output and submit it. An admin
            can request changes or approve the work.
          </p>
          <p>
            3. Approved outputs appear in project memory. Record a result in
            Insights to compare it with your goal.
          </p>
          <p>
            Use Ctrl or ⌘ + K to search. Select your profile to try another
            role. Reset sample data in Settings.
          </p>
          <div className="notice">
            This is a local demo. AI responses use templates, and connector
            actions are simulated.
          </div>
          <button className="primary" onClick={() => go("Projects")}>
            Explore projects
          </button>
        </div>
      );
  }
  return null;
}
