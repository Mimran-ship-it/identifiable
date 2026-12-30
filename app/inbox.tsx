import { useState } from "react";
import { DemoButton } from "./player";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Send,
  TrendingDown,
} from "lucide-react";
import { uid, day, Task, Doc, Outcome } from "./model";
import { Head, Avatar, Badge, PanelTitle, useApp, Empty, Tabs } from "./ui";
import { Form, Field, Owner, read } from "./work";
const alerts = [
  {
    id: "checkout",
    project: "p1",
    title: "Checkout success dropped",
    ticket: "PAY-184",
    task: "Restore mobile checkout",
    time: "09:02",
    metric: "Checkout success",
    start: 98,
    low: 72,
    latest: 97,
    goal: 95,
    channel: "customer-support",
    author: 6,
    report:
      "Three customers can’t finish checkout on mobile. Payments stall after verification.",
    reply: "I can reproduce it on mobile. Desktop payments look normal.",
    fix: "Fixed the mobile verification timeout. Test payments are going through.",
  },
  {
    id: "signup",
    project: "p4",
    title: "Signup completion fell",
    ticket: "WEB-216",
    task: "Restore the signup form",
    time: "08:47",
    metric: "Signup completion",
    start: 81,
    low: 58,
    latest: 80,
    goal: 77,
    channel: "growth",
    author: 2,
    report: "The signup form freezes after a new customer selects a region.",
    reply: "Confirmed. The region list fails to load on slow connections.",
    fix: "Restored the cached region list and verified new account creation.",
  },
  {
    id: "delivery",
    project: "p3",
    title: "Email delivery below target",
    ticket: "OPS-372",
    task: "Clear the email delivery backlog",
    time: "08:18",
    metric: "Email delivery",
    start: 99,
    low: 86,
    latest: 99,
    goal: 98,
    channel: "product-launch",
    author: 4,
    report: "Launch invitations have been delayed since this morning.",
    reply: "The email queue is backed up. Existing accounts are unaffected.",
    fix: "Cleared the delivery queue and confirmed that invitations are arriving.",
  },
];
type Alert = (typeof alerts)[number];
function SlackLogo() {
  return (
    <svg aria-label="Slack" viewBox="0 0 24 24" width="21" height="21">
      {["#36c5f0", "#2eb67d", "#ecb22e", "#e01e5a"].map((fill, i) => (
        <g key={i} fill={fill} transform={"rotate(" + 90 * i + " 12 12)"}>
          <rect x=".8" y="7" width="10.5" height="4.6" rx="2.3" />
          <rect x="6.7" y="1" width="4.6" height="4.6" rx="2.3" />
        </g>
      ))}
    </svg>
  );
}
function JiraLogo() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="#3280f8">
      <path d="M8 1h12q3 0 3 3v12q-6 0-6-6V7h-3Q8 7 8 1" />
      <path d="M4 6h9q5 0 5 5v9q-6 0-6-6v-2h-2Q4 12 4 6" fill="#1967d7" />
      <path d="M0 12h8q4 0 4 4v8q-5 0-5-5v-2H5q-5 0-5-5" fill="#104cba" />
    </svg>
  );
}
function Trend({ item, current }: { item: Alert; current: boolean }) {
  const points =
    "0,10 23,11 47,8 71,11 95,10 119,12 143,9 167,11 191,13 211,18 226,48 245,78 266,81 292,78 314,80";
  const tone = current ? "#16ac8b" : "#e96655";
  return (
    <div className="trendgraph">
      <div className="split">
        <h3>{item.metric}</h3>
        <span className={"badge " + (current ? "green" : "red")}>
          {current ? "Recovered" : "Below target"}
        </span>
      </div>
      <div className="values">
        <strong>{current ? item.low : item.start}%</strong>
        <ArrowRight size={23} />
        <strong style={{ color: tone }}>
          {current ? item.latest : item.low}%
        </strong>
      </div>
      <svg
        className="plot"
        viewBox="0 0 400 100"
        preserveAspectRatio="none"
        role="img"
        aria-label={item.metric + " trend"}
      >
        <defs>
          <linearGradient id="plotFill" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={tone} stopOpacity=".21" />
            <stop offset="1" stopColor={tone} stopOpacity=".01" />
          </linearGradient>
        </defs>
        {[10, 38, 66, 94].map((y) => (
          <path
            key={y}
            stroke="var(--line)"
            strokeDasharray="4 5"
            d={"M0 " + y + "H400"}
          />
        ))}
        <polyline
          points={
            points +
            (current
              ? " 336,76 354,37 372,18 400,14"
              : " 340,75 370,78 400,80") +
            " 400,101 0,101"
          }
          fill="url(#plotFill)"
        />
        <polyline
          points={
            points +
            (current ? " 336,76 354,37 372,18 400,14" : " 340,75 370,78 400,80")
          }
          fill="none"
          stroke={tone}
          strokeLinejoin="round"
          style={{ strokeWidth: 3 }}
        />
        <circle cx="398" cy={current ? 14 : 80} r="4" fill={tone} />
      </svg>
      <div className="split">
        <small>Before alert</small>
        <small>Target ≥ {item.goal}%</small>
        <small>{current ? "After fix" : item.time}</small>
      </div>
    </div>
  );
}
export function TicketForm({ id }: { id: string }) {
  const { db, save, close, toast } = useApp();
  const a = alerts.find((a) => a.id === id)!,
    p = db.projects.find((p) => p.id === a.project)!;
  const context =
    a.metric +
    " fell from " +
    a.start +
    "% to " +
    a.low +
    "%.\n\n#" +
    a.channel +
    " · " +
    db.people[a.author].name +
    "\n" +
    a.report +
    "\n" +
    db.people[5].name +
    "\n" +
    a.reply +
    (db.replies || [])
      .filter((m) => m.alert === id)
      .map((m) => "\n" + db.people[m.author].name + " · " + m.text)
      .join("");
  return (
    <Form
      label="Create ticket"
      submit={(f) => {
        if (db.tasks.some((t) => t.alert === a.id)) {
          toast("This alert already has a ticket");
          return;
        }
        const t: Task = {
          id: uid(),
          ticket: a.ticket,
          alert: a.id,
          p: a.project,
          name: read(f, "name"),
          notes: read(f, "notes"),
          owner: +read(f, "owner"),
          status: "In progress",
          priority: read(f, "priority"),
          due: read(f, "due"),
        };
        const d: Doc = {
          id: uid(),
          p: a.project,
          name: a.title,
          kind: "Note",
          body: context,
          owner: db.me,
          source: "Slack · #" + a.channel,
          date: Date.now(),
        };
        save(
          {
            tasks: [t, ...db.tasks],
            projects: db.projects.map((x) =>
              x === p ? { ...x, team: [...new Set([...x.team, t.owner])] } : x,
            ),
            docs: [d, ...db.docs],
          },
          "created " + a.ticket + " from #" + a.channel,
          a.project,
          "Task",
          t.id,
        );
        close();
      }}
    >
      <div className="row">
        <JiraLogo />
        <b>{p.name}</b>
        <small>Simulated Jira</small>
      </div>
      <Field name="name" label="Summary" value={a.task} />
      <div className="pair">
        <Owner value={db.me} label="Assignee" />
        <label>
          Priority
          <select name="priority" defaultValue="Medium">
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </label>
      </div>
      <Field type="date" name="due" label="Due date" value={day()} />
      <Field
        type="area"
        name="notes"
        label="Alert and Slack context"
        value={context}
      />
    </Form>
  );
}
export function InboxScreen() {
  const { db, sub, go, modal, save, admin } = useApp();
  const item = alerts.find((a) => a.id === sub);
  const [view, setView] = useState("All");
  const [checked, setChecked] = useState(false);
  const [message, edit] = useState<string | null>(null);
  const [reply, write] = useState("");
  const linked = (a: Alert) => db.tasks.find((t) => t.alert === a.id);
  const connection = (name: string) =>
    db.connections.find((c) => c.name === name)?.status === "Connected";
  const count = alerts.filter((a) => !linked(a)).length;
  if (!item) {
    const items = alerts.filter(
      (a) =>
        view === "All" ||
        (view === "New" && !linked(a)) ||
        (view === "Resolved" && linked(a)?.result) ||
        (view === "In progress" && linked(a) && !linked(a)?.result),
    );
    return (
      <div className="flow">
        <Head
          title="Inbox"
          desc="Investigate alerts, assign work and follow up with the team."
        >
          <span className="badge purple">Simulated integrations</span>
          <DemoButton />
        </Head>
        <Tabs
          items={["All", "New", "In progress", "Resolved"]}
          value={view}
          set={setView}
        />
        <section className="panel">
          <PanelTitle name="Operational alerts">
            <small>{count} unassigned</small>
          </PanelTitle>
          {items.map((a) => {
            const t = linked(a);
            return (
              <button
                className="listrow alertrow"
                key={a.id}
                onClick={() => go("Inbox", a.id)}
              >
                <span className={"tile " + (t?.result ? "green" : "red")}>
                  {t?.result ? <Check size={20} /> : <TrendingDown size={20} />}
                </span>
                <span className="lines">
                  <b>{a.title}</b>
                  <small>
                    {a.start}% → {a.low}% ·{" "}
                    {db.projects.find((p) => p.id === a.project)?.name}
                  </small>
                </span>
                <span className="row threadlabel">
                  <SlackLogo />
                  <small>#{a.channel}</small>
                </span>
                <Badge text={t?.result ? "Done" : t ? "In progress" : "New"} />
                <small>{a.time}</small>
                <ChevronRight size={16} />
              </button>
            );
          })}
          {!items.length && <Empty>No alerts in this view</Empty>}
        </section>
        <div className="panel card">
          <h3>Connected tools</h3>
          <div className="choices">
            {["Slack", "Jira"].map((n) => (
              <button
                key={n}
                className="secondary"
                onClick={() =>
                  modal(
                    "Integration",
                    String(db.connections.findIndex((c) => c.name === n)),
                  )
                }
              >
                {n === "Slack" ? <SlackLogo /> : <JiraLogo />}
                {n} · {connection(n) ? "Connected" : "Disconnected"}
              </button>
            ))}
          </div>
          <p>
            Use sample messages and tickets to try the workflow. Nothing leaves
            this browser.
          </p>
        </div>
      </div>
    );
  }
  const a = item,
    t = linked(a),
    p = db.projects.find((x) => x.id === a.project)!,
    done = !!t?.result;
  const sync = (name: string) => (
    <button
      className="secondary"
      onClick={() =>
        modal(
          "Integration",
          String(db.connections.findIndex((c) => c.name === name)),
        )
      }
    >
      {admin ? "Connect " : "View "}
      {name}
    </button>
  );
  const post = t
    ? (message ??
      t.ticket +
        " · " +
        db.people[t.owner].name +
        " is working on this. " +
        t.name +
        " is " +
        t.priority.toLowerCase() +
        " priority.")
    : "";
  const messages = db.replies?.filter((m) => m.alert === a.id) || [];
  const saveResult = () => {
    if (!t || done) return;
    const o: Outcome = {
      id: uid(),
      p: p.id,
      name: a.metric,
      base: a.low,
      target: a.goal,
      value: a.latest,
      unit: "%",
      lesson: a.fix + " " + db.people[t.owner].name + " · " + a.ticket,
      date: Date.now(),
    };
    const doc: Doc = {
      id: uid(),
      p: p.id,
      name: a.ticket + " · " + a.metric + " recovered",
      kind: "Learning",
      body: o.lesson + "\n\n" + a.low + "% → " + a.latest + "%",
      owner: db.me,
      source: "Jira · " + a.ticket,
      date: o.date,
    };
    save(
      {
        tasks: db.tasks.map((b) =>
          b === t ? { ...t, result: o.id, status: "Done", output: a.fix } : b,
        ),
        docs: [doc, ...db.docs],
        outcomes: [o, ...db.outcomes],
      },
      "saved " + a.metric.toLowerCase() + " at " + a.latest + "%",
      p.id,
      "Outcome",
      o.id,
    );
  };
  return (
    <div className="flow incident">
      <div className="split">
        <button className="text" onClick={() => go("Inbox")}>
          <ArrowLeft size={15} />
          All alerts
        </button>
        <small>Simulated integrations</small>
      </div>
      <Head title={a.title} desc={p.name + " · Detected at " + a.time}>
        <Badge text={done ? "Done" : t ? "In progress" : "High"} />
      </Head>
      <div className="incidentGrid">
        <div className="flow">
          <section className="panel card">
            <Trend item={a} current={checked || done} />
          </section>
          <section className="panel card workbox">
            <div className="split">
              <div className="row">
                <JiraLogo />
                <h2>Jira {t?.ticket}</h2>
              </div>
              {t && (
                <button className="text" onClick={() => modal("Task", t.id)}>
                  Open task
                  <ArrowUpRight size={15} />
                </button>
              )}
            </div>
            {!connection("Jira") ? (
              sync("Jira")
            ) : !t ? (
              p.closed ? (
                <p>Restore this project to assign a ticket.</p>
              ) : (
                <>
                  <p>
                    Include the alert and the Slack conversation in one ticket.
                  </p>
                  <button
                    className="primary"
                    disabled={!connection("Slack")}
                    onClick={() => modal("Create Jira ticket", a.id)}
                  >
                    Create Jira ticket <ArrowRight size={16} />
                  </button>
                </>
              )
            ) : (
              <>
                <h3>{t.name}</h3>
                <div className="row wrap">
                  <Avatar i={t.owner} size={26} />
                  {db.people[t.owner].name}
                  <Badge text={t.priority} />
                  <Badge text={t.status} />
                </div>
                {done ? (
                  <button
                    className="secondary"
                    onClick={() => modal("Outcome", t.result)}
                  >
                    <Check size={17} />
                    View saved result
                  </button>
                ) : t.required || t.dependency ? (
                  <button
                    className="secondary"
                    onClick={() => modal("Task", t.id)}
                  >
                    Check task requirements
                  </button>
                ) : checked ? (
                  <>
                    <p>{a.fix}</p>
                    <button className="primary" onClick={saveResult}>
                      Save result
                    </button>
                  </>
                ) : (
                  <button
                    className="secondary"
                    onClick={() => setChecked(true)}
                  >
                    <Activity size={17} />
                    Check recovery
                  </button>
                )}
              </>
            )}
          </section>
        </div>
        <section className="panel card thread">
          <div className="row">
            <SlackLogo />
            <h2>Slack</h2>
            <small>#{a.channel}</small>
          </div>
          {!connection("Slack") ? (
            sync("Slack")
          ) : (
            <>
              {[
                { author: a.author, text: a.report },
                { author: 5, text: a.reply },
                ...(t?.posted ? [t.posted] : []),
                ...messages,
                ...(checked || done ? [{ author: t!.owner, text: a.fix }] : []),
              ].map((m, i) => (
                <div className="row chat" key={i}>
                  <Avatar i={m.author} size={33} />
                  <div>
                    <b>{db.people[m.author].name}</b>
                    <p>{m.text}</p>
                  </div>
                </div>
              ))}
              {t && !t.posted && !done ? (
                <>
                  <label>
                    Team update
                    <textarea
                      rows={3}
                      value={post}
                      onChange={(e) => edit(e.target.value)}
                      maxLength={500}
                    />
                  </label>
                  <button
                    className="primary"
                    disabled={!post.trim()}
                    onClick={() =>
                      save(
                        {
                          tasks: db.tasks.map((b) =>
                            b === t
                              ? {
                                  ...t,
                                  posted: { author: db.me, text: post.trim() },
                                }
                              : b,
                          ),
                        },
                        "posted an update to #" + a.channel,
                        p.id,
                        "Task",
                        t.id,
                      )
                    }
                  >
                    <Send size={16} />
                    Post to Slack
                  </button>
                </>
              ) : (
                <form
                  className="reply"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!reply.trim()) return;
                    save(
                      {
                        replies: [
                          ...(db.replies || []),
                          { author: db.me, text: reply.trim(), alert: a.id },
                        ],
                      },
                      "replied in #" + a.channel,
                      p.id,
                      "Project",
                      p.id,
                    );
                    write("");
                  }}
                >
                  <input
                    placeholder="Reply to thread…"
                    aria-label="Reply to thread"
                    value={reply}
                    onChange={(e) => write(e.target.value)}
                    maxLength={500}
                  />
                  <button
                    className="square"
                    aria-label="Send reply"
                    disabled={!reply.trim()}
                  >
                    <Send size={17} />
                  </button>
                </form>
              )}
            </>
          )}
        </section>
      </div>
      {done && (
        <div className="panel card">
          <div className="split wrap">
            <h3>Saved to project memory</h3>
            <button
              className="text"
              onClick={() => go("Projects", p.id, "Memory")}
            >
              Open project memory <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
