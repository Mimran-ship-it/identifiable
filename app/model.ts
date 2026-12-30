export type Person = {
  name: string;
  role: string;
  email: string;
  admin: boolean;
  photo?: number;
};
export type Project = {
  id: string;
  name: string;
  client: string;
  owner: number;
  team: number[];
  color: number;
  health: string;
  due: string;
  stakeholder: string;
  note: string;
  closed?: boolean;
};
export type Task = {
  ticket?: string;
  alert?: string;
  posted?: { author: number; text: string };
  result?: string;
  id: string;
  p: string;
  name: string;
  owner: number;
  status: string;
  due: string;
  priority: string;
  notes: string;
  dependency?: string;
  output?: string;
  run?: string;
  required?: boolean;
};
export type Doc = {
  id: string;
  p: string;
  name: string;
  owner: number;
  source: string;
  kind: string;
  body: string;
  date: number;
  archived?: boolean;
  private?: boolean;
};
export type Review = {
  id: string;
  task: string;
  output: string;
  run?: string;
  date: number;
  author: number;
  decision: string;
  reviewer?: number;
  comment?: string;
};
export type Run = {
  id: string;
  agent: number;
  task?: string;
  p: string;
  prompt: string;
  text: string;
  date: number;
  sources: string[];
  evidence?: string[];
  rating?: number;
};
export type Outcome = {
  id: string;
  p: string;
  name: string;
  base: number;
  target: number;
  value: number;
  unit: string;
  lesson: string;
  date: number;
};
export type Log = {
  id: string;
  p: string;
  name: string;
  actor: number;
  date: number;
  ref?: string;
  kind?: string;
};
export type Connector = {
  name: string;
  scope: string;
  owner: number;
  status: string;
  last?: number;
};
export type DB = {
  replies?: { alert: string; author: number; text: string }[];
  org: string;
  me: number;
  people: Person[];
  projects: Project[];
  tasks: Task[];
  docs: Doc[];
  reviews: Review[];
  runs: Run[];
  outcomes: Outcome[];
  events: Log[];
  paused: number[];
  connections: Connector[];
  read: Record<number, number>;
  alerts: boolean;
};
export const agents = [
  [
    "Insighto",
    "Answers workspace questions using project records.",
    "Read and summarise",
  ],
  [
    "Brief Analyst",
    "Turns a brief into editable, assignable next steps.",
    "Suggest tasks",
  ],
  ["Draft Assistant", "Prepares a task output for human review.", "Draft only"],
  [
    "AlignIQ",
    "Surfaces risks and dependencies across projects.",
    "Read and diagnose",
  ],
];
export const palette = [
  "#7952e8",
  "#0ba599",
  "#f38337",
  "#497cf1",
  "#ed5a91",
  "#597284",
  "#b07725",
  "#7661bd",
];
export const uid = () =>
  globalThis.crypto.randomUUID?.() ??
  Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
export function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function fmt(d: string | number, full = false) {
  return new Date(typeof d === "string" ? d + "T12:00" : d).toLocaleDateString(
    "en-US",
    full
      ? { weekday: "long", month: "long", day: "numeric", year: "numeric" }
      : { month: "short", day: "numeric" },
  );
}
export function ago(d: number) {
  const m = Math.floor((Date.now() - d) / 60000);
  return m < 1
    ? "Just now"
    : m < 60
      ? m + "m ago"
      : m < 1440
        ? Math.floor(m / 60) + "h ago"
        : fmt(d);
}
export function progress(db: DB, id: string) {
  const ts = db.tasks.filter((t) => t.p === id);
  return ts.length
    ? Math.round(
        (ts.filter((t) => t.status === "Done").length * 100) / ts.length,
      )
    : 0;
}
export function blocked(db: DB, t: Task) {
  return db.tasks.find((a) => a.id === t.dependency && a.status !== "Done");
}
export const openTasks = (db: DB) =>
  db.tasks
    .filter(
      (t) =>
        t.status !== "Done" && !db.projects.find((p) => p.id === t.p)?.closed,
    )
    .sort((a, b) => a.due.localeCompare(b.due));
export const visible = (db: DB) =>
  db.docs.filter((d) => !d.archived && (!d.private || d.owner === db.me));
export const pending = (db: DB) =>
  db.reviews.filter((r) => r.decision === "Pending");
const agoMin = (m: number) => Date.now() - m * 60000;
export function seed(): DB {
  const people = [
    "Olivia Bennett",
    "James Wilson",
    "Maya Chen",
    "Noah Brooks",
    "Sofia Reed",
    "Ethan Park",
    "Amara Jones",
    "Liam Hayes",
  ].map((name, i) => ({
    name,
    email: name.split(" ")[0].toLowerCase() + "@forma.example",
    role: [
      "Workspace admin",
      "Project lead",
      "Design lead",
      "Product manager",
      "Strategist",
      "Engineer",
      "Research lead",
      "Operations lead",
    ][i],
    admin: i < 2,
    photo: i,
  }));
  const names = [
    "Brand Refresh",
    "Platform Redesign",
    "Market Expansion",
    "Product Launch",
    "Customer Research",
    "Team Onboarding",
    "Partner Programme",
    "Operations Review",
  ];
  const clients = [
    "Acme Corporation",
    "Orbit Labs",
    "Vertex Global",
    "Lumina",
    "Beacon Health",
    "Forma Studio",
    "Nexus Group",
    "Atlas Systems",
  ];
  const objectives = [
    "Unify the brand across digital and print. Keep the existing wordmark, simplify the colour system and test it with customers.",
    "Reduce friction in the account setup flow. Validate the new navigation with five users before releasing the beta.",
    "Assess demand in two new regions. Prioritise distribution partners in Berlin and Amsterdam.",
    "Introduce the new mobile product to existing customers. Coordinate email, social and launch support.",
    "Understand why new customers leave in the first month. Run moderated interviews and document recurring themes.",
    "Reduce time to first contribution. Assign a buddy and publish a checklist for the first week.",
    "Build a referral channel for agencies. Agree on partner criteria and incentives before inviting the pilot group.",
    "Shorten the weekly reporting cycle. Map manual steps and define a single source for delivery metrics.",
  ];
  const projects = names.map((name, i) => ({
    id: "p" + i,
    name,
    client: clients[i],
    owner: (i + 1) % 8,
    team: [
      (i + 1) % 8,
      (i + 2) % 8,
      (i + 4) % 8,
      ...(i % 3 === 0 ? [(i + 5) % 8, (i + 6) % 8] : []),
    ],
    color: i,
    health: i === 1 || i === 6 ? "At risk" : "On track",
    due: day([12, 8, 24, 18, 34, 6, 22, 15][i]),
    stakeholder: [
      "Alex Morgan",
      "Jordan Blake",
      "Priya Shah",
      "Bella Martin",
      "Joe Harper",
      "Olivia Bennett",
      "Kim Nguyen",
      "Alix Rose",
    ][i],
    note: [
      "Final identity concepts are ready for review.",
      "Beta testing is waiting on navigation sign-off.",
      "Partner shortlists are ready in both markets.",
      "Launch copy is in review with marketing.",
      "Interviews are booked for next week.",
      "The buddy pilot starts this week.",
      "Two partners have yet to confirm terms.",
      "New reporting templates are in trial.",
    ][i],
  }));
  const docs: Doc[] = projects.flatMap((p, i) => [
    {
      id: "b" + i,
      p: p.id,
      kind: "Brief",
      name: p.name + " brief",
      owner: p.owner,
      source: p.client,
      body: objectives[i],
      date: agoMin(18000 - i * 500),
    },
    {
      id: "d" + i,
      p: p.id,
      kind: "Note",
      name: [
        "Visual identity guidelines",
        "Usability testing plan",
        "EMEA opportunity analysis",
        "Launch channel strategy",
        "Interview guide",
        "First week handbook",
        "Partnership terms",
        "Delivery dashboard notes",
      ][i],
      source: ["Google Drive", "Notion", "SharePoint", "Google Drive"][i % 4],
      owner: p.team[1],
      body: [
        "Use deep navy on warm white as the primary pairing. Reserve coral for emphasis. Keep one wordmark height of clear space.",
        "Recruit five first-time users. Measure successful signup, time on task and help requests. Record where users leave the flow.",
        "Start with Berlin for its partner density. Amsterdam has a shorter lead time but higher local distribution costs.",
        "Invite existing customers to the early release by email. Follow with two short product demos and a community Q&A.",
        "Start with the first login. Ask about the first moment of value and barriers to returning in week two.",
        "The buddy schedules daily check-ins. Access requests go to the operations lead. Share the first project on Friday.",
        "Pilot partners qualify after two successful referrals. Renew the arrangement after a quarterly review.",
        "Use closed tasks as the numerator and all planned tasks as the denominator. Exclude archived projects.",
      ][i],
      date: agoMin(7200 + i * 210),
    },
  ]);
  const tasks: Task[] = [],
    reviews: Review[] = [],
    runs: Run[] = [];
  const work = [
    [
      "Review brand guidelines",
      "Finalise logo concepts",
      "Package brand assets",
    ],
    [
      "Approve wireframes",
      "Validate signup flow",
      "Prepare usability study",
      "Update prototype",
      "Schedule beta test",
    ],
    [
      "Finalise market analysis",
      "Compare partner proposals",
      "Review regional pricing",
      "Confirm market priorities",
    ],
    [
      "Prepare launch brief",
      "Draft launch announcement",
      "Build launch calendar",
      "Confirm launch channels",
    ],
    [
      "Review interview questions",
      "Schedule customer interviews",
      "Code interview notes",
      "Share research summary",
    ],
    ["Publish onboarding checklist", "Introduce new buddies"],
    ["Review partner terms", "Shortlist agencies", "Set referral targets"],
    [
      "Consolidate weekly report",
      "Map reporting tools",
      "Confirm metric owners",
    ],
  ];
  const deliverables = [
    "Two logo directions are ready. Direction A retains the original wordmark with a navy palette. Direction B adds a coral accent. Recommend A for the core identity and B for campaigns.",
    "Ask each participant to register, find the dashboard and invite a colleague. Capture completion time and any point where a moderator needs to intervene.",
    "Early access is here. Explore your new mobile workspace, organise priorities and send us your feedback from the Help menu.",
    "Each hire gets a buddy, tool access and a first-week goal. On Friday, share a first contribution and discuss any gaps with the team lead.",
  ];
  projects.forEach((p, i) => {
    work[i].forEach((name, j) => {
      const id = "t" + i + j,
        k = ["t01", "t12", "t31", "t50"].indexOf(id);
      const mine = j === 0 && [0, 1, 2, 3, 4, 6].includes(i);
      const t: Task = {
        id,
        p: p.id,
        name,
        owner: mine ? 0 : p.team[j % p.team.length],
        status: k >= 0 ? "In review" : j % 2 ? "To do" : "In progress",
        due: day(mine ? [0, 0, 1, 2, 3, 4, 5][i] : j + i + 1),
        priority: i < 2 ? "High" : "Medium",
        notes: p.note,
        dependency: id === "t14" ? "t10" : undefined,
      };
      if (k >= 0) {
        t.output = deliverables[k];
        t.required = true;
        t.run = "r" + k;
        reviews.push({
          id: "v" + k,
          task: id,
          output: t.output,
          run: t.run,
          date: agoMin(48 + k * 110),
          author: t.owner,
          decision: "Pending",
        });
        runs.push({
          id: t.run,
          agent: 2,
          p: p.id,
          task: id,
          text: t.output,
          prompt: name,
          sources: ["b" + i, "d" + i],
          date: agoMin(62 + k * 110),
        });
      }
      tasks.push(t);
    });

    const done = [
      "Collect requirements",
      "Confirm project scope",
      "Run discovery session",
      "Map stakeholders",
      "Review existing materials",
      "Set delivery milestones",
      "Agree on success measures",
      "Document risks",
      "Review initial findings",
    ];
    done.slice(0, [9, 4, 6, 8, 3, 6, 2, 5][i]).forEach((name, j) =>
      tasks.push({
        id: "done" + i + j,
        p: p.id,
        name,
        status: "Done",
        notes: "Completed during discovery.",
        priority: "Medium",
        due: day(-j - 1),
        owner: p.team[j % 3],
      }),
    );
  });
  for (let i = 0; i < 32; i++) {
    const p = projects[i % 8],
      a = [0, 3, 1, 0][Math.floor(i / 8)];
    runs.push({
      id: "prior" + i,
      p: p.id,
      agent: a,
      date: agoMin(70 + i * 237),
      prompt: [
        "Summarise " + p.name,
        "Identify next steps",
        "Draft a status note",
        "Check delivery risk",
      ][a],
      text: [
        objectives[i % 8],
        work[i % 8].join("\n"),
        p.note,
        p.health + " · " + p.note,
      ][a],
      sources: ["b" + (i % 8)],
      rating: i % 5 === 1 ? 1 : undefined,
    });
  }
  const outcomes = projects.slice(0, 4).map((p, i) => ({
    id: "o" + i,
    p: p.id,
    name: [
      "Brand recognition",
      "Signup completion",
      "Qualified partners",
      "Early access signups",
    ][i],
    base: [38, 54, 2, 120][i],
    value: [58, 61, 8, 830][i],
    target: [65, 80, 8, 1200][i],
    unit: i < 2 ? "%" : "",
    lesson: [
      "The simplified palette improved recall in interviews.",
      "Participants need a clearer verification step.",
      "Local introductions produced the strongest leads.",
      "The demo email generated the most signups.",
    ][i],
    date: agoMin(2310 + i * 240),
  }));
  const events: Log[] = [
    {
      id: "e1",
      actor: 2,
      name: "submitted Finalise logo concepts for approval",
      p: "p0",
      date: agoMin(48),
      ref: "t01",
      kind: "Task",
    },
    {
      id: "e2",
      actor: 1,
      name: "updated Brand Refresh",
      p: "p0",
      date: agoMin(65),
      ref: "p0",
      kind: "Project",
    },
    {
      id: "e3",
      actor: 4,
      name: "added a research plan",
      p: "p1",
      date: agoMin(122),
      ref: "d1",
      kind: "Document",
    },
    {
      id: "e4",
      actor: 6,
      name: "recorded a new outcome for Market Expansion",
      p: "p2",
      date: agoMin(2790),
      ref: "p2",
      kind: "Project",
    },
  ];
  const connections = [
    "Google Drive",
    "Notion",
    "SharePoint",
    "Slack",
    "Jira",
    "Salesforce",
  ].map((name, i) => ({
    name,
    owner: i % 2,
    scope: [
      "Shared documents",
      "Project pages",
      "Client folders",
      "Public channels",
      "Issues",
      "Account notes",
    ][i],
    status: i === 2 ? "Needs attention" : i < 5 ? "Connected" : "Disconnected",
    last: i < 5 ? agoMin(45 + i * 20) : undefined,
  }));
  return {
    org: "Forma Studio",
    me: 0,
    people,
    projects,
    tasks,
    docs,
    reviews,
    runs,
    outcomes,
    events,
    connections,
    paused: [],
    read: {},
    alerts: true,
  };
}
