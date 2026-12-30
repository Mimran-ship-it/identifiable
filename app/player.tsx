import { useRef } from "react";
import { CirclePlay, ArrowRight } from "lucide-react";
import { useApp } from "./ui";
export function DemoButton() {
  const { modal } = useApp();
  return (
    <button className="secondary" onClick={() => modal("Product demo")}>
      <CirclePlay size={17} />
      Watch demo
    </button>
  );
}
const chapters = [
  [0, "The problem"],
  [19.3, "Inbox"],
  [39.35, "Create ticket"],
  [50, "Update Slack"],
  [59.3, "Recovery"],
] as const;
export function DemoPlayer() {
  const { go } = useApp(),
    video = useRef<HTMLVideoElement>(null);
  return (
    <div className="flow">
      <video
        ref={video}
        controls
        playsInline
        autoPlay
        aria-label="Identifiable product demo"
        poster="/demo-cover.jpg"
        src="/Identifiable-Demo.mp4"
      >
        <track kind="captions" label="English" srcLang="en" src="/demo.vtt" />
      </video>
      <div className="choices">
        {chapters.map(([time, name]) => (
          <button
            key={name}
            className="secondary"
            onClick={() => {
              if (video.current) {
                video.current.currentTime = time;
                video.current.play().catch(() => {});
              }
            }}
          >
            {Math.floor(time / 60)}:
            {String(Math.floor(time % 60)).padStart(2, "0")} {name}
          </button>
        ))}
      </div>
      <div className="split wrap">
        <small>Example data · Simulated Slack and Jira connections</small>
        <button className="primary" onClick={() => go("Inbox", "checkout")}>
          Open checkout alert
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
