"use client";
import {
  type CSSProperties,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  LayoutDashboard,
  FolderKanban,
  SquareCheckBig,
  ClipboardCheck,
  BookOpen,
  ChartNoAxesCombined,
  Users,
  Blocks,
  History,
  Settings,
  ChevronsUpDown,
  ChevronRight,
  Search,
  Bell,
  Plus,
  PanelLeft,
  Menu,
  X,
  ArrowLeft,
  CheckCircle2,
  Bot,
  FileText,
  CircleHelp,
  ChevronDown,
  SlidersHorizontal,
  Ellipsis,
  Inbox,
} from "lucide-react";
import { DB, seed, uid, pending } from "./model";
import { Context, Dialog, Avatar, State } from "./ui";
import { Dashboard } from "./dashboard";
import { Screens } from "./screens";
import { Dialogs } from "./dialogs";
import { Appearance, SidebarGrip, usePreferences } from "./preferences";
const groups = [
  {
    title: "Workspace",
    items: [
      ["Overview", LayoutDashboard],
      ["Inbox", Inbox],
      ["Projects", FolderKanban],
      ["Tasks", SquareCheckBig],
      ["Approvals", ClipboardCheck],
      ["Knowledge", BookOpen],
    ],
  },
  {
    title: "Intelligence",
    items: [
      ["AI workforce", Bot],
      ["Insights", ChartNoAxesCombined],
    ],
  },
  {
    title: "Organisation",
    items: [
      ["People", Users],
      ["Integrations", Blocks],
      ["Activity log", History],
    ],
  },
] as const;
const storageKey = "identifiable:demo:v1";
export default function Workspace() {
  const [db, setDb] = useState<DB | null>(null),
    [route, setRoute] = useState(["Overview"]),
    [stack, setStack] = useState<Dialog[]>([]),
    [message, setMessage] = useState(""),
    [mobile, setMobile] = useState(false),
    [menu, setMenu] = useState(false),
    [storageError, setError] = useState(false);
  const { prefs, update, unavailable } = usePreferences(db?.me);
  const scrollPositions = useRef<number[]>([]);
  const asideRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const [undo, setUndo] = useState<{
    id: string;
    previous: string;
    next: string;
  } | null>(null);
  const [page, sub = "", tab = ""] = route,
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dialog = stack.at(-1),
    dialogRef = useRef<HTMLDialogElement>(null);
  function toast(s: string) {
    setUndo(null);
    setMessage(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 3100);
  }
  function modal(kind: string, id?: string, info?: string) {
    setMessage("");
    scrollPositions.current[stack.length] = 0;
    if (dialog)
      scrollPositions.current[stack.length - 1] =
        dialogRef.current?.scrollTop || 0;
    setMenu(false);
    setMobile(false);
    setStack((old) => [...old, { kind, id, info }]);
  }
  function close() {
    setStack((s) => s.slice(0, -1));
  }
  function go(page: string, sub = "", tab = "") {
    setMobile(false);
    setMenu(false);
    setStack([]);
    location.hash = [page, sub, tab]
      .map(encodeURIComponent)
      .join("/")
      .replace(/\/+$/, "");
    if (
      page !== route[0] ||
      (["Projects", "Inbox"].includes(page) && sub !== route[1])
    )
      window.scrollTo(0, 0);
  }
  useEffect(() => {
    try {
      setDb(JSON.parse(localStorage.getItem(storageKey) || "null") || seed());
    } catch {
      setDb(seed());
      setError(true);
    }
    const onRoute = () => {
      try {
        setRoute(
          (location.hash.slice(1) || "Overview")
            .split("/")
            .map(decodeURIComponent),
        );
      } catch {
        setRoute(["Overview"]);
      }
      setStack([]);
      setMenu(false);
      setMobile(false);
    };
    onRoute();
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!document.querySelector("dialog[open]")) {
          scrollPositions.current[0] = 0;
          setStack([{ kind: "Search" }]);
          setMobile(false);
        }
        setMenu(false);
      }
      if (e.key === "Escape") {
        setMobile(false);
        setMenu(false);
      }
    };
    window.addEventListener("hashchange", onRoute);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("hashchange", onRoute);
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (db)
      try {
        localStorage.setItem(storageKey, JSON.stringify(db));
        setError(false);
      } catch {
        setError(true);
      }
  }, [db]);
  useLayoutEffect(() => {
    if (mobile) {
      const viewport = window.matchMedia("(max-width:1000px)");
      const hide = () => {
        if (!viewport.matches) setMobile(false);
      };
      viewport.addEventListener("change", hide);
      document.body.style.overflow = "hidden";
      asideRef.current
        ?.querySelector<HTMLButtonElement>(".active, .brand")
        ?.focus();
      return () => {
        document.body.style.overflow = "";
        viewport.removeEventListener("change", hide);
        menuRef.current?.focus({ preventScroll: true });
      };
    }
  }, [mobile]);
  useLayoutEffect(() => {
    if (dialog) {
      dialogRef.current?.showModal();
      if (dialog.kind === "Search" || dialog.kind === "Insighto")
        dialogRef.current
          ?.querySelector<HTMLElement>(".dialogpane:not([hidden]) input")
          ?.focus();
      if (dialogRef.current)
        dialogRef.current.scrollTop =
          scrollPositions.current[stack.length - 1] || 0;
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [dialog, stack.length]);
  useEffect(() => {
    document.title = page + " · Identifiable";
  }, [page]);
  if (!db)
    return (
      <div className="loading">
        <img width="42" src="/icon.svg" alt="Loading Identifiable" />
      </div>
    );
  const save: State["save"] = (patch, name, p = "", kind = "", ref = "") => {
    setDb(
      (old) =>
        old && {
          ...old,
          ...patch,
          events: name
            ? [
                {
                  id: uid(),
                  name,
                  actor: old.me,
                  date: Date.now(),
                  p,
                  kind,
                  ref,
                },
                ...old.events,
              ]
            : old.events,
        },
    );
    if (name) toast(name[0].toUpperCase() + name.slice(1));
  };
  const admin = db.people[db.me].admin;
  const group = groups.find((g) => g.items.some(([n]) => n === page));
  const project = page === "Projects" && db.projects.find((p) => p.id === sub);
  const unread =
    db.alerts &&
    db.events.some((e) => e.date > (db.read[db.me] || 0) && e.actor !== db.me);
  return (
    <Context.Provider
      value={{
        db,
        go,
        page,
        sub,
        tab,
        save,
        modal,
        close,
        toast,
        allowUndo: (id, previous, next) => setUndo({ id, previous, next }),
        admin,
        reset: () => {
          setDb(seed());
          go("Overview");
          toast("Restored demo workspace");
        },
      }}
    >
      <div
        className={
          "shell " + (prefs.mini ? "mini " : "") + (mobile ? "mobile" : "")
        }
        style={
          prefs.width
            ? ({ "--preferred-width": prefs.width + "px" } as CSSProperties)
            : undefined
        }
      >
        {mobile && (
          <button
            className="veil"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          />
        )}
        <aside ref={asideRef} aria-label="Workspace navigation">
          <button className="brand" onClick={() => go("Overview")}>
            <img src="/icon.svg" alt="" />
            <span>Identifiable</span>
          </button>
          <button
            className="workspace"
            onClick={() => modal("Workspace")}
            title={db.org}
          >
            <span className="orglogo">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
                <path d="M2 20 12 3h5L7 20Zm8 0 8-13 2.5 4-5.5 9Zm8 0 4-6v6Z" />
              </svg>
            </span>
            <b>{db.org}</b>
            <ChevronsUpDown size={15} />
          </button>
          <nav>
            {groups.map((g) => (
              <div className="navgroup" key={g.title}>
                <h4>{g.title}</h4>
                {g.items.map(([name, Icon]) => (
                  <button
                    title={name}
                    aria-current={name === page ? "page" : undefined}
                    className={name === page ? "active" : ""}
                    key={name}
                    onClick={() => go(name)}
                  >
                    <Icon size={18} />
                    <span>{name}</span>
                    {name === "Inbox" &&
                      !db.tasks.some((t) => t.alert === "checkout") && (
                        <i className="inboxdot" />
                      )}
                    {name === "Approvals" && pending(db).length > 0 && (
                      <em>{pending(db).length}</em>
                    )}
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="lower">
            <button
              title="Settings"
              className={page === "Settings" ? "active" : ""}
              onClick={() => go("Settings")}
            >
              <Settings size={18} />
              <span>Settings</span>
            </button>
            <button title="Help centre" onClick={() => modal("Help centre")}>
              <CircleHelp size={18} />
              <span>Help centre</span>
            </button>
          </div>
          <button
            className="profile"
            onClick={() => modal("Switch profile")}
            title="Switch profile"
          >
            <Avatar i={db.me} size={35} />
            <span className="lines">
              <b>{db.people[db.me].name}</b>
              <small>{db.people[db.me].role}</small>
            </span>
            <ChevronsUpDown size={15} />
          </button>
        </aside>
        <SidebarGrip prefs={prefs} update={update} />
        <main inert={mobile}>
          <header>
            <button
              className="square desktop"
              aria-label="Toggle sidebar"
              title={prefs.mini ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!prefs.mini}
              onClick={() => update({ mini: !prefs.mini })}
            >
              <PanelLeft size={18} />
            </button>
            <button
              className="square hamburger"
              ref={menuRef}
              aria-label="Menu"
              onClick={() => setMobile(true)}
            >
              <Menu size={21} />
            </button>
            <div className="crumb">
              <span>{group?.title || "Workspace"}</span>
              <ChevronRight size={15} />
              <button onClick={() => go(page)}>{page}</button>
              {project && (
                <>
                  <ChevronRight size={15} />
                  <b>{project.name}</b>
                </>
              )}
            </div>
            <div className="headtools">
              <button
                className="searchbtn"
                aria-label="Search workspace"
                onClick={() => modal("Search")}
              >
                <Search size={16} />
                <span>Search workspace...</span>
                <kbd>{/Mac/.test(navigator.platform) ? "⌘ K" : "Ctrl K"}</kbd>
              </button>
              <button
                className="square adjust"
                title="Customise workspace"
                aria-label="Customise workspace"
                onClick={() => modal("Customise workspace")}
              >
                <SlidersHorizontal size={18} />
              </button>
              <button
                className="square bell"
                aria-label="Notifications"
                onClick={() => modal("Notifications")}
              >
                <Bell size={19} />
                {unread && <i />}
              </button>
              <button
                className="primary create"
                aria-expanded={menu}
                onClick={() => setMenu(!menu)}
              >
                <Plus size={18} /> Create <ChevronDown size={14} />
              </button>
              {menu && (
                <>
                  <button
                    className="outside"
                    aria-label="Close menu"
                    onClick={() => setMenu(false)}
                  />
                  <div className="popover">
                    {(
                      [
                        ["New project", FolderKanban],
                        ["New task", SquareCheckBig],
                        ["New brief", FileText],
                        ["New document", BookOpen],
                        ["Record outcome", ChartNoAxesCombined],
                        ["Add person", Users],
                      ] as const
                    )
                      .filter(([n]) => admin || n !== "Add person")
                      .map(([n, Icon]) => (
                        <button
                          key={n}
                          onClick={() =>
                            modal(n, project ? project.id : undefined)
                          }
                        >
                          <Icon size={17} />
                          {n}
                        </button>
                      ))}
                  </div>
                </>
              )}
            </div>
          </header>
          <div className="content" key={page}>
            {(storageError || unavailable) && (
              <p role="alert">
                Storage unavailable. Changes will only last until reload.
              </p>
            )}
            {page === "Overview" ? <Dashboard prefs={prefs} /> : <Screens />}
          </div>
          <div
            className="quicknav"
            aria-label="Quick navigation"
            role="navigation"
          >
            {groups[0].items.slice(0, 4).map(([name, Icon]) => (
              <button
                key={name}
                aria-current={page === name ? "page" : undefined}
                onClick={() => go(name)}
              >
                <Icon size={20} />
                {name}
              </button>
            ))}
            <button
              aria-current={
                !groups[0].items.slice(0, 4).some(([name]) => name === page)
                  ? "page"
                  : undefined
              }
              onClick={() => setMobile(true)}
            >
              <Ellipsis size={20} />
              More
            </button>
          </div>
        </main>
      </div>
      {dialog && (
        <dialog
          className={
            dialog.kind === "Product demo"
              ? "filmDialog"
              : dialog.kind === "Customise workspace"
                ? "drawer"
                : dialog.kind === "Search"
                  ? "searchDialog"
                  : ""
          }
          ref={dialogRef}
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          aria-label={dialog.kind}
        >
          <div className="dialogbody">
            <div className="dialoghead">
              {stack.length > 1 && (
                <button className="square" aria-label="Back" onClick={close}>
                  <ArrowLeft size={18} />
                </button>
              )}
              <h2>{dialog.kind}</h2>
              <button
                aria-label="Close"
                className="square"
                onClick={() => setStack([])}
              >
                <X size={19} />
              </button>
            </div>
            {stack.map((entry, i) => (
              <div
                hidden={i !== stack.length - 1}
                className="dialogpane"
                key={
                  i +
                  entry.kind +
                  (entry.id || "") +
                  (entry.kind === "Task"
                    ? db.tasks.find((t) => t.id === entry.id)?.status
                    : "")
                }
              >
                {entry.kind === "Customise workspace" ? (
                  <Appearance prefs={prefs} update={update} close={close} />
                ) : (
                  <Dialogs {...entry} />
                )}
              </div>
            ))}
            {message && (
              <div role="status" className="dialogtoast">
                {message}
              </div>
            )}
          </div>
        </dialog>
      )}
      {message && !dialog && (
        <div role="status" className="toast">
          <CheckCircle2 size={18} />
          {message}
          {undo && (
            <button
              className="undo"
              onClick={() => {
                const t = db.tasks.find((t) => t.id === undo.id);
                if (t && t.status === undo.next)
                  save(
                    {
                      tasks: db.tasks.map((a) =>
                        a === t ? { ...t, status: undo.previous } : a,
                      ),
                    },
                    "restored " + t.name,
                    t.p,
                    "Task",
                    t.id,
                  );
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </Context.Provider>
  );
}
