import { useState, useEffect, useRef } from "react";
import { ThumbsUp, ThumbsDown, ChevronRight } from "lucide-react";
import {
  DB,
  Run,
  agents,
  uid,
  openTasks,
  pending,
  blocked,
  visible,
  day,
  fmt,
  progress,
} from "./model";
import { Dialog, Ask, useApp, Badge, RunList } from "./ui";
function answer(db: DB, prompt: string): Run {
  const q = prompt.toLowerCase(),
    risk = /risk|delay|block|stuck/.test(q);
  const r: Run = {
    id: uid(),
    agent: risk ? 3 : 0,
    p: "",
    prompt,
    date: Date.now(),
    sources: [],
    text: "",
  };
  const projects = db.projects.filter((p) => !p.closed);
  const words = q
    .split(/[^a-z0-9]+/)
    .filter(
      (w) =>
        w.length > 2 &&
        ![
          "what",
          "where",
          "who",
          "the",
          "and",
          "project",
          "for",
          "are",
          "can",
          "you",
          "with",
          "about",
          "our",
          "how",
          "from",
          "give",
          "find",
          "tell",
          "has",
          "this",
          "that",
          "show",
          "summarise",
          "any",
        ].includes(w),
    );
  const match = (s: string) =>
    words.filter((w) => s.toLowerCase().includes(w)).length;
  const named =
    projects.find(
      (p) =>
        q.includes(p.name.toLowerCase()) || q.includes(p.client.toLowerCase()),
    ) ||
    projects.find(
      (p) =>
        match(p.name) > 0 ||
        words.some((w) => w === p.client.split(" ")[0].toLowerCase()),
    );
  const ps = named ? [named] : projects;
  r.p = named?.id || "";
  const tasks = openTasks(db).filter((t) => !named || t.p === named.id);
  const user = db.people.findIndex((u) =>
    q.includes(u.name.split(" ")[0].toLowerCase()),
  );
  const docs = visible(db)
    .filter(
      (d) =>
        !d.private &&
        (!named || d.p === named.id) &&
        match(d.name + " " + d.body) > 0,
    )
    .sort((a, b) => match(b.name) - match(a.name));
  const describe = (t: DB["tasks"][number]) => {
    r.sources.push(t.id);
    return (
      t.name +
      " · " +
      db.people[t.owner].name +
      " · " +
      (t.due === day() ? "Today" : fmt(t.due))
    );
  };
  if (risk) {
    const issues = ps.filter((p) => p.health !== "On track"),
      waiting = tasks.filter((t) => blocked(db, t));
    r.text =
      issues.length +
      " projects at risk, " +
      waiting.length +
      " blocked tasks." +
      issues
        .map((p) => {
          r.sources.push(p.id);
          return (
            "\n\n" +
            p.name +
            " — " +
            p.note +
            " Lead: " +
            db.people[p.owner].name +
            "."
          );
        })
        .join("") +
      waiting
        .slice(0, 5)
        .map(
          (t) =>
            "\n\n" +
            describe(t) +
            " is waiting for " +
            blocked(db, t)!.name +
            ".",
        )
        .join("");
  } else if (/approv|review request/.test(q)) {
    const list = tasks.filter((t) => t.status === "In review");
    r.text =
      list.length +
      " outputs waiting for approval.\n\n" +
      list.map(describe).join("\n");
  } else if (
    /task|due|today|overdue|focus|priorit|tomorrow|workload/.test(q) ||
    user >= 0
  ) {
    const list = tasks.filter(
      (t) =>
        (user >= 0
          ? t.owner === user
          : !q.includes("my ") || t.owner === db.me) &&
        (!q.includes("today") || t.due === day()) &&
        (!q.includes("tomorrow") || t.due === day(1)) &&
        (!q.includes("overdue") || t.due < day()),
    );
    r.text =
      list.length +
      " matching open tasks, ordered by due date.\n\n" +
      list.slice(0, 8).map(describe).join("\n");
  } else if (/outcome|result|metric|goal/.test(q)) {
    r.text =
      db.outcomes
        .filter((o) => !named || o.p === named.id)
        .slice(0, 5)
        .map((o) => {
          r.sources.push(o.id);
          return (
            o.name +
            " · " +
            o.value +
            o.unit +
            " of " +
            o.target +
            o.unit +
            "\n" +
            o.lesson
          );
        })
        .join("\n\n") || "No outcomes recorded yet.";
  } else if (
    named &&
    !/brief|document|guideline|note|decision|learning|plan|strategy|guide|analysis|handbook|terms/.test(
      q,
    )
  ) {
    r.sources.push(named.id);
    r.text =
      named.name +
      " is " +
      progress(db, named.id) +
      "% complete and " +
      named.health.toLowerCase() +
      ". " +
      named.note +
      "\n\nLead: " +
      db.people[named.owner].name +
      "\nStakeholder: " +
      (named.stakeholder || "Unassigned") +
      "\nDue: " +
      fmt(named.due) +
      "\n\n" +
      tasks.slice(0, 3).map(describe).join("\n");
  } else if (docs.length && (!q.includes("projects") || named)) {
    r.text = docs
      .slice(0, 3)
      .map((d) => {
        r.sources.push(d.id);
        return d.name + "\n" + d.body.slice(0, 500);
      })
      .join("\n\n");
  } else if (/project|overview|summary|update|workspace/.test(q)) {
    r.text =
      projects.length +
      " active projects · " +
      tasks.length +
      " open tasks · " +
      pending(db).length +
      " pending approvals\n\n" +
      ps
        .slice(0, 8)
        .map((p) => {
          r.sources.push(p.id);
          return p.name + " · " + progress(db, p.id) + "% · " + p.health;
        })
        .join("\n");
  } else
    r.text =
      "I couldn’t match this to a workspace record. Try a project name, a document keyword, or one of the questions below.";
  return r;
}
export function Insighto({ info }: Dialog) {
  const { db, save, toast } = useApp(),
    [result, set] = useState<Run>(),
    started = useRef(false);
  function ask(q: string) {
    if (!q) return;
    const r = answer(db, q);
    if (db.paused.includes(r.agent)) {
      toast(agents[r.agent][0] + " is paused in AI workforce");
      return;
    }
    save(
      { runs: [r, ...db.runs] },
      "ran " + agents[r.agent][0],
      r.p,
      "AI run",
      r.id,
    );
    set(r);
  }
  useEffect(() => {
    if (info && !started.current) {
      started.current = true;
      ask(info);
    }
  }, []);
  return (
    <div className="flow">
      <div className="notice">
        Simulated assistant · Searches shared workspace records locally.
      </div>
      {result && <RunDetail id={result.id} kind="Answer" />}
      <Ask ask={ask} />
      <div className="choices">
        {[
          "What projects are at risk?",
          "What’s due today?",
          "Show pending approvals",
          "Summarise our outcomes",
        ].map((q) => (
          <button className="secondary" key={q} onClick={() => ask(q)}>
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
export function RunDetail({ id, kind }: Dialog) {
  const { db, go, modal, save } = useApp(),
    run = db.runs.find((r) => r.id === id)!;
  return (
    <div className="flow">
      <h3>{run.prompt}</h3>
      <div className="copy">{run.text}</div>
      {run.sources.length > 0 && (
        <div>
          <h4>Sources</h4>
          {run.sources.map((id) => {
            const p = db.projects.find((a) => a.id === id),
              t = db.tasks.find((a) => a.id === id),
              d = db.docs.find((a) => a.id === id && !a.private),
              o = db.outcomes.find((a) => a.id === id);
            const source = p || t || d || o;
            return source ? (
              <button
                className="sourcelink"
                key={id}
                onClick={() =>
                  p
                    ? go("Projects", id)
                    : modal(t ? "Task" : d ? "Document" : "Outcome", id)
                }
              >
                {source.name}
                <ChevronRight size={15} />
              </button>
            ) : null;
          })}
        </div>
      )}
      {run.evidence && run.evidence.length > 0 && (
        <details>
          <summary>Original source text</summary>
          {run.evidence.map((text, i) => (
            <div className="copy" key={i}>
              {text}
            </div>
          ))}
        </details>
      )}
      <div className="split">
        <small>
          {agents[run.agent][0]} · {fmt(run.date)}
        </small>
        <div className="row">
          {[1, -1].map((v) => (
            <button
              key={v}
              className={"square " + (run.rating === v ? "purple" : "bordered")}
              aria-label={v === 1 ? "Helpful" : "Unhelpful"}
              onClick={() =>
                save(
                  {
                    runs: db.runs.map((x) =>
                      x === run ? { ...x, rating: v } : x,
                    ),
                  },
                  "rated an AI response",
                  run.p,
                  "AI run",
                  run.id,
                )
              }
            >
              {v === 1 ? <ThumbsUp size={16} /> : <ThumbsDown size={16} />}
            </button>
          ))}
        </div>
      </div>
      <details open={kind === "AI run"}>
        <summary>Run details</summary>
        <div className="copy">
          Local simulator · Template v1.0
          <br />
          Authority · {agents[run.agent][2]}
          <br />
          Validation ·{" "}
          {run.sources.length
            ? "Source references recorded"
            : "No sources found"}
          <br />
          Run ID · {run.id}
          <br />
          {new Date(run.date).toLocaleString()}
        </div>
      </details>
      {run.task && (
        <button className="secondary" onClick={() => modal("Task", run.task)}>
          Open task
        </button>
      )}
    </div>
  );
}
export function Agent({ id }: Dialog) {
  const { db, admin, modal, go, save } = useApp(),
    i = Number(id),
    [name, desc, policy] = agents[i],
    paused = db.paused.includes(i);
  return (
    <div className="flow">
      <div className="split">
        <h2>{name}</h2>
        <Badge text={paused ? "Paused" : "Active"} />
      </div>
      <p>{desc}</p>
      <div className="notice">
        {policy} · Cannot approve work or contact external services.
      </div>
      <div className="actions">
        {admin && (
          <button
            className="secondary"
            onClick={() =>
              save(
                {
                  paused: paused
                    ? db.paused.filter((a) => a !== i)
                    : [...db.paused, i],
                },
                (paused ? "resumed " : "paused ") + name,
              )
            }
          >
            {paused ? "Resume" : "Pause"}
          </button>
        )}
        <button
          className="primary"
          disabled={paused}
          onClick={() =>
            i === 0
              ? modal("Insighto")
              : i === 3
                ? modal("Insighto", undefined, "Which projects are at risk?")
                : i === 1
                  ? go("Knowledge", "Brief")
                  : go("Tasks")
          }
        >
          {["Ask Insighto", "Open briefs", "Choose a task", "Check risks"][i]}
        </button>
      </div>
      <h3>Recent runs</h3>
      <div className="panel">
        <RunList runs={db.runs.filter((a) => a.agent === i).slice(0, 5)} />
      </div>
    </div>
  );
}
