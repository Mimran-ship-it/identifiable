import { useState, ReactNode } from "react";
import { Check, Sparkles, ChevronRight } from "lucide-react";
import { DB, Doc, Task, Project, Run, uid, day, fmt, visible } from "./model";
import { Dialog, useApp, Avatar, Badge, ReviewList, Mark, Empty } from "./ui";
export function Form({
  submit,
  children,
  label = "Save changes",
  extra,
}: {
  submit: (f: FormData) => void;
  children: ReactNode;
  label?: string;
  extra?: ReactNode;
}) {
  const { close, toast } = useApp();
  return (
    <form
      className="flow form"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        for (const el of e.currentTarget.querySelectorAll<HTMLInputElement>(
          "[required]",
        ))
          if (!el.value.trim()) {
            el.focus();
            toast("Complete the required fields");
            return;
          }
        submit(f);
      }}
    >
      {children}
      <div className="actions">
        {extra}
        <button className="secondary" type="button" onClick={close}>
          Cancel
        </button>
        <button className="primary">{label}</button>
      </div>
    </form>
  );
}
export const read = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export function Field({
  name,
  label,
  value,
  optional = false,
  type = "text",
  hint,
}: {
  name: string;
  label: string;
  value?: string | number;
  type?: string;
  optional?: boolean;
  hint?: string;
}) {
  return (
    <label>
      {label}
      {type === "area" ? (
        <textarea
          rows={5}
          placeholder={hint}
          required={!optional}
          name={name}
          defaultValue={value}
          maxLength={10000}
        />
      ) : (
        <input
          placeholder={hint}
          type={type}
          required={!optional}
          step={type === "number" ? "any" : undefined}
          name={name}
          defaultValue={value}
          maxLength={140}
        />
      )}
    </label>
  );
}
export function Owner({
  value,
  label = "Owner",
}: {
  value?: number;
  label?: string;
}) {
  const { db } = useApp();
  return (
    <label>
      {label}
      <select name="owner" defaultValue={value ?? db.me}>
        {db.people.map((u, i) => (
          <option key={i} value={i}>
            {u.name}
          </option>
        ))}
      </select>
    </label>
  );
}
export function ProjectPicker({
  id,
  onChange,
}: {
  id?: string;
  onChange?: (v: string) => void;
}) {
  const { db } = useApp();
  return (
    <label>
      Project
      <select
        name="p"
        required
        defaultValue={id}
        onChange={(e) => onChange?.(e.target.value)}
      >
        {db.projects
          .filter((p) => !p.closed || p.id === id)
          .map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
      </select>
    </label>
  );
}
export function ProjectForm({ id }: Dialog) {
  const { db, go, save, close, toast } = useApp(),
    p = db.projects.find((x) => x.id === id);
  function submit(f: FormData) {
    const owner = +read(f, "owner"),
      item: Project = {
        id: p?.id || uid(),
        color: p?.color ?? db.projects.length % 8,
        owner,
        team: [...new Set([owner, ...f.getAll("team").map(Number)])],
        client: read(f, "client"),
        stakeholder: read(f, "stakeholder"),
        name: read(f, "name"),
        due: read(f, "due"),
        health: read(f, "health"),
        note: read(f, "note"),
        closed: f.has("closed"),
      };
    if (
      item.closed &&
      db.tasks.some((t) => t.p === item.id && t.status !== "Done")
    ) {
      toast("Complete all tasks before archiving");
      return;
    }
    save(
      {
        projects: p
          ? db.projects.map((a) => (a === p ? item : a))
          : [item, ...db.projects],
      },
      (p ? "updated " : "created ") + item.name,
      item.id,
      "Project",
      item.id,
    );
    if (p) close();
    else go("Projects", item.id, "Briefs");
  }
  return (
    <Form submit={submit} label={p ? "Save changes" : "Create project"}>
      <Field name="name" label="Project name" value={p?.name} />
      <div className="pair">
        <Field name="client" label="Client or department" value={p?.client} />
        <Field
          name="stakeholder"
          label="Key stakeholder"
          optional
          value={p?.stakeholder}
        />
      </div>
      <div className="pair">
        <Owner value={p?.owner} label="Project lead" />
        <Field
          name="due"
          type="date"
          label="Target date"
          value={p?.due || day(30)}
        />
      </div>
      <label>
        Project health
        <select name="health" defaultValue={p?.health}>
          {["On track", "At risk", "Off track"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <Field
        name="note"
        type="area"
        label="Status update"
        optional
        hint="What’s happening and what needs attention?"
        value={p?.note}
      />
      <details>
        <summary>Team members</summary>
        <div className="pair">
          {db.people.map((u, i) => (
            <label className="check" key={i}>
              <input
                type="checkbox"
                name="team"
                value={i}
                defaultChecked={p?.team.includes(i)}
              />
              {u.name}
            </label>
          ))}
        </div>
      </details>
      {p && (
        <label className="check">
          <input type="checkbox" name="closed" defaultChecked={p.closed} />
          Archive project
        </label>
      )}
    </Form>
  );
}
function joinTeam(db: DB, p: string, owner: number) {
  return db.projects.map((a) =>
    a.id === p && !a.team.includes(owner)
      ? { ...a, team: [...a.team, owner] }
      : a,
  );
}
export function TaskForm({ id, kind, info }: Dialog) {
  const { db, save, close, modal, toast, go } = useApp();
  const t = kind === "Task" ? db.tasks.find((t) => t.id === id) : undefined;
  const [pid, setPid] = useState(
      t?.p || id || db.projects.find((a) => !a.closed)?.id || "",
    ),
    p = db.projects.find((a) => a.id === pid);
  const [dep, setDep] = useState(t?.dependency || ""),
    [output, setOutput] = useState(t?.output || ""),
    [run, setRun] = useState(t?.run);
  const [status, setStatus] = useState(t?.status || "To do"),
    [required, setRequired] = useState(!!t?.required);
  if (!p)
    return (
      <Empty>
        <button onClick={() => modal("New project")}>
          Create a project first
        </button>
      </Empty>
    );
  const history = t ? db.reviews.filter((a) => a.task === t.id) : [];
  const waiting = db.tasks.find((a) => a.id === dep && a.status !== "Done");
  const locked =
    status === "In review" ||
    !!t?.result ||
    (t?.status === "Done" && required) ||
    p.closed;
  function cyclic(a: Task): boolean {
    return (
      a === t ||
      (!!a.dependency &&
        db.tasks.some((b) => b.id === a.dependency && cyclic(b)))
    );
  }
  function submit(f: FormData, review = false) {
    if (!p) return;
    const item: Task = {
      ...t,
      id: t?.id || uid(),
      name: read(f, "name"),
      p: pid,
      owner: +read(f, "owner"),
      status: review ? "In review" : status,
      due: read(f, "due"),
      priority: read(f, "priority"),
      notes: read(f, "notes"),
      dependency: dep,
      output: output.trim(),
      required: required || review,
      run,
    };
    if (review && !item.name) {
      toast("Enter a task name");
      return;
    }
    if (review && !item.output) {
      toast("Write or generate an output to submit");
      return;
    }
    if (waiting && (review || status === "Done")) {
      toast("Complete the dependency first");
      return;
    }
    if (
      t &&
      (status !== "Done" || review) &&
      db.tasks.some(
        (a) =>
          a.dependency === t.id && ["In review", "Done"].includes(a.status),
      )
    ) {
      toast("A reviewed or completed task depends on this one");
      return;
    }
    if (status === "Done" && required && !review) {
      toast("Submit this task for approval first");
      return;
    }
    const reviews = review
      ? [
          {
            id: uid(),
            task: item.id,
            output: item.output!,
            date: Date.now(),
            author: db.me,
            decision: "Pending",
            run,
          },
          ...db.reviews,
        ]
      : db.reviews;
    save(
      {
        reviews,
        tasks: t
          ? db.tasks.map((a) => (a === t ? item : a))
          : [item, ...db.tasks],
        projects: joinTeam(db, pid, item.owner),
      },
      review
        ? "submitted " + item.name + " for approval"
        : (t ? "updated " : "created ") + item.name,
      pid,
      "Task",
      item.id,
    );
    close();
  }
  function generate(f: FormData) {
    if (!p || !t) return;
    const docs = visible(db)
      .filter((d) => d.p === pid && !d.private)
      .slice(0, 3);
    const prompt = read(f, "name"),
      text =
        prompt +
        " — " +
        p.client +
        "\n\nObjective\n" +
        (docs.find((d) => d.kind === "Brief")?.body || p.note || prompt) +
        "\n\nRecommendation\n" +
        (docs.find((d) => d.kind !== "Brief")?.body ||
          read(f, "notes") ||
          "Confirm the scope with " +
            (p.stakeholder || "the project lead") +
            ".") +
        "\n\nNext step\n" +
        db.people[+read(f, "owner")].name +
        " to validate the deliverable with " +
        (p.stakeholder || p.client) +
        " by " +
        fmt(read(f, "due")) +
        ".";
    const r: Run = {
      id: uid(),
      agent: 2,
      task: t.id,
      p: pid,
      date: Date.now(),
      prompt,
      text,
      sources: docs.map((d) => d.id),
      evidence: docs.map((d) => d.name + "\n" + d.body),
    };
    setRun(r.id);
    setOutput(text);
    setRequired(true);
    if (status === "Done") setStatus("In progress");
    save(
      { runs: [r, ...db.runs] },
      "generated a draft for " + prompt,
      pid,
      "AI run",
      r.id,
    );
  }
  return (
    <div className="flow">
      {t?.ticket && (
        <button className="text" onClick={() => go("Inbox", t.alert)}>
          Open {t.ticket} in Inbox
        </button>
      )}
      {t && (
        <div className="split">
          <button className="text" onClick={() => go("Projects", pid)}>
            <Mark p={p} size={25} />
            {p.name}
          </button>
          <Badge text={t.status} />
        </div>
      )}
      {waiting && (
        <div className="notice">
          Waiting for{" "}
          <button className="text" onClick={() => modal("Task", waiting.id)}>
            {waiting.name}
          </button>
        </div>
      )}
      {history.length > 0 && (
        <div className="panel">
          <ReviewList items={history} />
          {history[0].comment && <p className="notice">{history[0].comment}</p>}
        </div>
      )}
      {locked ? (
        <>
          <h2>{t?.name}</h2>
          <p>{t?.notes}</p>
          <div className="row">
            <Avatar i={t!.owner} />
            {db.people[t!.owner].name} · {fmt(t!.due)}
          </div>
          <div className="copy">{output}</div>
          {status === "In review" && (
            <button
              className="primary"
              onClick={() => modal("Review", history[0].id)}
            >
              Open approval
            </button>
          )}
        </>
      ) : (
        <Form submit={submit} label={t ? "Save changes" : "Create task"}>
          {!t && (
            <ProjectPicker
              id={pid}
              onChange={(v) => {
                setPid(v);
                setDep("");
              }}
            />
          )}
          <Field name="name" label="Task name" value={t?.name || info} />
          <div className="pair">
            <Owner label="Assignee" value={t?.owner} />
            <Field
              type="date"
              name="due"
              label="Due date"
              value={t?.due || day(1)}
            />
          </div>
          <div className="pair">
            <label>
              Status
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {[
                  ...new Set([
                    "To do",
                    "In progress",
                    ...(required ? [] : ["Done"]),
                    status,
                  ]),
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Priority
              <select name="priority" defaultValue={t?.priority || "Medium"}>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </label>
          </div>
          <label>
            Depends on
            <select value={dep} onChange={(e) => setDep(e.target.value)}>
              <option value="">No dependency</option>
              {db.tasks
                .filter((a) => a.p === pid && !cyclic(a))
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </label>
          <Field
            type="area"
            name="notes"
            optional
            label="Description"
            value={t?.notes}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={required}
              disabled={!!run || !!history.length}
              onChange={(e) => {
                setRequired(e.target.checked);
                if (status === "Done") setStatus("In progress");
              }}
            />
            Require human approval
          </label>
          {t && (
            <>
              <div className="split">
                <h3>Task output</h3>
                <button
                  type="button"
                  className="text"
                  disabled={db.paused.includes(2)}
                  onClick={(e) => {
                    const f = e.currentTarget.form!;
                    if (
                      f.reportValidity() &&
                      (!output ||
                        confirm("Replace the current output with a new draft?"))
                    )
                      generate(new FormData(f));
                  }}
                >
                  <Sparkles size={16} />
                  {db.paused.includes(2)
                    ? "Assistant paused"
                    : "Generate draft"}
                </button>
              </div>
              <textarea
                aria-label="Task output"
                placeholder="Write the deliverable or generate a draft…"
                rows={6}
                value={output}
                onChange={(e) => setOutput(e.target.value)}
              />
              {run && (
                <small>
                  Simulated draft · Save changes before opening run details in
                  AI workforce.
                </small>
              )}
              <button
                className="secondary"
                type="button"
                disabled={!!waiting || !output.trim()}
                onClick={(e) => {
                  const f = e.currentTarget.form!;
                  if (f.reportValidity()) submit(new FormData(f), true);
                }}
              >
                Submit for approval
              </button>
            </>
          )}
        </Form>
      )}
    </div>
  );
}
export function Review({ id }: Dialog) {
  const { db, modal, admin, toast, save, close } = useApp(),
    r = db.reviews.find((r) => r.id === id)!,
    t = db.tasks.find((t) => t.id === r.task)!,
    p = db.projects.find((p) => p.id === t.p)!;
  const [comment, set] = useState("");
  function decide(decision: string) {
    if (decision !== "Approved" && !comment.trim()) {
      toast("Explain what needs to change");
      return;
    }
    const updated = {
        ...r,
        decision,
        comment: comment.trim(),
        reviewer: db.me,
      },
      approved = decision === "Approved";
    const doc: Doc = {
      id: uid(),
      p: t.p,
      name: t.name,
      owner: db.me,
      kind: "Decision",
      source: "Review · " + db.people[r.author].name,
      body: r.output + (comment ? "\n\nReviewer note\n" + comment : ""),
      date: Date.now(),
    };
    save(
      {
        reviews: db.reviews.map((v) => (v === r ? updated : v)),
        tasks: db.tasks.map((a) =>
          a === t ? { ...a, status: approved ? "Done" : decision } : a,
        ),
        docs: approved ? [doc, ...db.docs] : db.docs,
      },
      decision.toLowerCase() + " · " + t.name,
      t.p,
      "Review",
      r.id,
    );
    close();
  }
  return (
    <div className="flow">
      <div className="split">
        <button className="text" onClick={() => modal("Task", t.id)}>
          {p.name} <ChevronRight size={14} />
          Task
        </button>
        <Badge text={r.decision} />
      </div>
      <h2>{t.name}</h2>
      <div className="row">
        <Avatar i={r.author} />
        {db.people[r.author].name} · {fmt(r.date)}
      </div>
      <div className="copy">{r.output}</div>
      {r.run && (
        <button className="text" onClick={() => modal("AI run", r.run)}>
          <Sparkles size={15} />
          Inspect original draft and sources
        </button>
      )}
      {r.decision === "Pending" ? (
        admin ? (
          <>
            <p>
              Approval completes the task and saves this output to project
              memory.
            </p>
            <label>
              Reviewer note
              <textarea
                rows={3}
                placeholder="Required for changes or rejection"
                value={comment}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <div className="actions">
              <button className="danger" onClick={() => decide("Rejected")}>
                Reject
              </button>
              <button
                className="secondary"
                onClick={() => decide("Changes requested")}
              >
                Request changes
              </button>
              <button className="primary" onClick={() => decide("Approved")}>
                <Check size={16} />
                Approve
              </button>
            </div>
          </>
        ) : (
          <p>Only workspace admins can decide. Switch profile to review.</p>
        )
      ) : (
        <div className="notice">
          Reviewed by {db.people[r.reviewer!].name}
          <p>{r.comment}</p>
        </div>
      )}
    </div>
  );
}
