import { useEffect, useMemo, useState } from "react";
import { Button, Glass, Progress } from "glisse";
import { Pause, Play } from "../icons";

const SCRIPT = [
  "我们总在赶时间，却很少问：快，是为了去哪里？",
  "今天这一期，想和你聊聊「慢」这件事。",
  "先从一个数字说起——",
];

const STAGES = ["研究与理解", "撰写文稿", "自动配音"];

/** The forge: three steps light in turn, then the waveform plays. */
export function PodForgeStage() {
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const bars = useMemo(
    () =>
      Array.from({ length: 56 }, (_, i) => {
        const env = 0.35 + 0.65 * Math.sin((i / 56) * Math.PI) ** 1.4;
        const amp = env * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.17)));
        return Math.round(18 + 70 * amp + 8 * ((i * 7) % 3));
      }),
    [],
  );

  useEffect(() => {
    if (stage >= STAGES.length) return;
    const id = window.setTimeout(() => setStage((s) => s + 1), 900);
    return () => window.clearTimeout(id);
  }, [stage]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          window.clearInterval(id);
          setPlaying(false);
          return 100;
        }
        return p + 1.6;
      });
    }, 90);
    return () => window.clearInterval(id);
  }, [playing]);

  const lit = Math.floor((progress / 100) * bars.length);

  return (
    <div className="stage">
      <div className="plate" aria-hidden="true">
        <img data-glisse-backdrop="" src="/img/bd-pf.jpg" alt="" />
      </div>

      <Glass className="stage-inner" style={{ borderRadius: 28 }}>
        <div className="stage-bar">
          <span className="mono">
            <img
              src="/img/podforge.svg"
              alt=""
              width={22}
              height={22}
              style={{ display: "inline-block", verticalAlign: "-4px", marginRight: 8 }}
            />
            播客工坊 · EP.01
          </span>
          <Button
            size="sm"
            icon={playing ? <Pause /> : <Play />}
            onClick={() => {
              setProgress(0);
              setPlaying((p) => !p);
            }}
            aria-label={playing ? "暂停试听" : "试听这一期"}
          >
            {playing ? "暂停" : "试听"}
          </Button>
        </div>

        <p className="ep-title">一期关于「慢」的节目</p>

        <ol className="forge-steps">
          {STAGES.map((s, i) => (
            <li key={s} className={i < stage ? "on" : i === stage ? "now" : ""}>
              <b className="mono">0{i + 1}</b>
              <span>{s}</span>
            </li>
          ))}
        </ol>

        <div className="ep-script">
          {SCRIPT.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>

        <div className="wave" aria-hidden="true">
          {bars.map((h, i) => (
            <i key={i} style={{ ["--h" as string]: `${h}%` }} className={i < lit ? "on" : ""} />
          ))}
        </div>

        <Progress aria-label="试听进度" value={progress} max={100} />

        <p className="stage-cap">
          图 4 · 研究、成稿、配音三步，最后交付一条完整音频。
        </p>
      </Glass>
    </div>
  );
}
