import { useState } from "react";
import { Sparkles, ArrowRight } from "lucide-react";
import { Doc, Task, Outcome, Run, uid, fmt } from "./model";
import { useApp, Avatar, Dialog, Download } from "./ui";
import { Form, Field, Owner, ProjectPicker, read } from "./work";
export function DocumentForm({ kind, id }: Dialog) {
  const { db, save, modal, close, admin, go } = useApp();
  const d = kind === "Document" ? db.docs.find((d) => d.id === id) : undefined;
  const [edit, set] = useState(!d),
    brief = d ? d.kind === "Brief" : kind === "New brief";
  const p = db.projects.find((a) => a.id === d?.p);
  if (d?.private && d.owner !== db.me) return <p>This note is private.</p>;
  if (!edit && d)
    return (
      <div className="flow">
        <button className="text" onClick={() => go("Projects", d.p, "Memory")}>
          {p?.name}
          <ArrowRight size={15} />
        </button>
        <h2>{d.name}</h2>
        <div className="row">
          <Avatar i={d.owner} />
          {db.people[d.owner].name} · {fmt(d.date)}
        </div>
        <small>
          {d.source} · {d.kind} ·{" "}
          {d.archived ? "Archived" : d.private ? "Private" : "Workspace"}
        </small>
        <div className="copy">{d.body}</div>
        {brief && !d.archived && !p?.closed && (
          <button
            className="primary"
            disabled={db.paused.includes(1)}
            onClick={() => modal("Analyse brief", d.id)}
          >
            <Sparkles size={16} />
            {db.paused.includes(1) ? "Brief Analyst paused" : "Analyse brief"}
          </button>
        )}
        <div className="actions">
          <Download value={d} name={d.name} />
          {(admin || d.owner === db.me) && (
            <>
              <button
                className="secondary"
                onClick={() => {
                  save(
                    {
                      docs: db.docs.map((x) =>
                        x === d ? { ...x, archived: !x.archived } : x,
                      ),
                    },
                    (d.archived ? "restored " : "archived ") +
                      (d.private ? "a private note" : d.name),
                    d.p,
                    "Document",
                    d.id,
                  );
                  close();
                }}
              >
                {d.archived ? "Restore" : "Archive"}
              </button>
              {!d.archived && ["Brief", "Note"].includes(d.kind) && (
                <button className="primary" onClick={() => set(true)}>
                  Edit
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  function submit(f: FormData) {
    const doc: Doc = {
      id: d?.id || uid(),
      name: read(f, "name"),
      body: read(f, "body"),
      owner: d?.owner ?? db.me,
      kind: brief ? "Brief" : "Note",
      p: d?.p || read(f, "p"),
      source: read(f, "source") || "Workspace",
      date: Date.now(),
      private: f.has("private"),
    };
    save(
      { docs: d ? db.docs.map((a) => (a === d ? doc : a)) : [doc, ...db.docs] },
      (d ? "updated " : "added ") + (doc.private ? "a private note" : doc.name),
      doc.p,
      "Document",
      doc.id,
    );
    if (d) set(false);
    else {
      close();
      modal("Document", doc.id);
    }
  }
  return (
    <Form
      submit={submit}
      label={d ? "Save changes" : brief ? "Save brief" : "Save document"}
    >
      {!d && <ProjectPicker id={id} />}
      <Field name="name" label="Title" value={d?.name} />
      <Field
        name="source"
        label="Source"
        value={d?.source}
        hint="Client meeting, document name or URL"
        optional
      />
      <Field
        name="body"
        label={brief ? "Brief and deliverables" : "Content"}
        type="area"
        value={d?.body}
        hint={
          brief
            ? "Use one sentence or line per deliverable."
            : "Add a note for the team…"
        }
      />
      {!brief && !d && (
        <label className="check">
          <input type="checkbox" name="private" />
          Private to this profile · excluded from AI
        </label>
      )}
      {d?.private && <input type="hidden" name="private" value="yes" />}
    </Form>
  );
}
export function Analyse({ id }: Dialog) {
  const { db, save, go, toast } = useApp(),
    d = db.docs.find((a) => a.id === id)!,
    p = db.projects.find((p) => p.id === d.p)!;
  const [unchecked, skip] = useState<number[]>([]);
  const [suggest] = useState(() =>
    [
      ...new Set(
        d.body
          .split(/[.!?;\n]+/)
          .map((s) =>
            s
              .replace(/^[-*•\s\d)]+/, "")
              .trim()
              .slice(0, 135),
          )
          .filter(Boolean),
      ),
    ].slice(0, 12),
  );
  if (!suggest.length)
    return <p>Add specific deliverables to the brief first.</p>;
  return (
    <Form
      label="Create selected tasks"
      submit={(f) => {
        const names = suggest
          .map((s, i) => read(f, "title" + i))
          .filter(Boolean);
        if (!names.length) {
          toast("Choose at least one suggestion");
          return;
        }
        if (
          new Set(names).size !== names.length ||
          names.some((n) => db.tasks.some((t) => t.p === d.p && t.name === n))
        ) {
          toast("Rename or uncheck duplicate tasks");
          return;
        }
        const items: Task[] = names.map((name) => ({
          id: uid(),
          name,
          p: d.p,
          status: "To do",
          notes: "From " + d.name + "\n\n" + d.body,
          owner: +read(f, "owner"),
          priority: "Medium",
          due: read(f, "due"),
        }));
        const r: Run = {
          id: uid(),
          p: d.p,
          agent: 1,
          prompt: "Analyse " + d.name,
          text: names.join("\n"),
          date: Date.now(),
          sources: [d.id],
          evidence: [d.name + "\n" + d.body],
        };
        save(
          {
            tasks: [...items, ...db.tasks],
            runs: [r, ...db.runs],
            projects: db.projects.map((a) =>
              a === p
                ? { ...p, team: [...new Set([...p.team, items[0].owner])] }
                : a,
            ),
          },
          "created " + items.length + " tasks from " + d.name,
          d.p,
          "AI run",
          r.id,
        );
        go("Projects", d.p, "Tasks");
      }}
    >
      <p>
        Brief Analyst found {suggest.length} possible deliverables. Edit the
        suggestions and tick the ones to assign.
      </p>
      {suggest.map((s, i) => (
        <label className="check" key={i}>
          <input
            type="checkbox"
            aria-label={"Include suggestion " + (i + 1)}
            checked={!unchecked.includes(i)}
            onChange={(e) =>
              skip(
                e.target.checked
                  ? unchecked.filter((j) => i !== j)
                  : [...unchecked, i],
              )
            }
          />
          <input
            type="text"
            aria-label={"Suggestion " + (i + 1)}
            name={"title" + i}
            defaultValue={s}
            disabled={unchecked.includes(i)}
            maxLength={140}
          />
        </label>
      ))}
      <div className="pair">
        <Owner label="Assignee" />
        <Field type="date" name="due" label="Due date" value={p.due} />
      </div>
    </Form>
  );
}
export function OutcomeForm({ kind, id }: Dialog) {
  const { db, modal, save, close, toast } = useApp();
  const item = db.outcomes.find((o) => o.id === id);
  if (kind === "Outcome" && item)
    return (
      <div className="flow">
        <h2>{item.name}</h2>
        <p>
          Baseline {item.base}
          {item.unit} · Target {item.target}
          {item.unit}
        </p>
        {db.outcomes
          .filter((o) => o.p === item.p && o.name === item.name)
          .map((o) => (
            <div className="notice" key={o.id}>
              <div className="split">
                <b>
                  {o.value}
                  {o.unit}
                </b>
                <small>{fmt(o.date)}</small>
              </div>
              <p>{o.lesson}</p>
            </div>
          ))}
        <button className="primary" onClick={() => modal("Record outcome", id)}>
          Update measurement
        </button>
      </div>
    );
  return (
    <Form
      label="Record outcome"
      submit={(f) => {
        const o: Outcome = {
          id: uid(),
          p: item?.p || read(f, "p"),
          name: item?.name || read(f, "name"),
          base: item?.base ?? Number(read(f, "base")),
          target: item?.target ?? Number(read(f, "target")),
          value: +read(f, "value"),
          lesson: read(f, "lesson"),
          unit: item?.unit ?? read(f, "unit"),
          date: Date.now(),
        };
        if (o.target === o.base) {
          toast("Choose a target different from the baseline");
          return;
        }
        if (
          !item &&
          db.outcomes.some((a) => a.p === o.p && a.name === o.name)
        ) {
          toast("Open this outcome in Insights to update it");
          return;
        }
        const doc: Doc = {
          id: uid(),
          name: o.name + " · " + o.value + o.unit,
          p: o.p,
          owner: db.me,
          kind: "Learning",
          source: "Outcomes",
          body: o.lesson,
          date: o.date,
        };
        save(
          { outcomes: [o, ...db.outcomes], docs: [doc, ...db.docs] },
          "recorded " + o.name,
          o.p,
          "Outcome",
          o.id,
        );
        close();
      }}
    >
      {item ? (
        <h2>{item.name}</h2>
      ) : (
        <>
          <ProjectPicker id={id} />
          <Field
            name="name"
            label="Success measure"
            hint="e.g. Signup completion"
          />
          <div className="pair">
            <Field name="base" label="Baseline" type="number" />
            <Field name="target" label="Target" type="number" />
          </div>
          <Field name="unit" label="Unit" optional hint="% or days" />
        </>
      )}
      <Field name="value" label="Measured result" type="number" />
      <Field name="lesson" label="What did you learn?" type="area" />
      <small>This learning will be saved in project memory.</small>
    </Form>
  );
}
