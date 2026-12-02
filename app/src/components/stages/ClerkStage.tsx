import { useEffect, useRef, useState } from "react";
import { Button, Glass, Progress, Spinner } from "glisse";
import { Check, Play, Terminal } from "../icons";

/**
 * A live ReAct loop. The terminal is a glass panel over a plate, so the
 * material bends the plate's pixels rather than frosting a flat page.
 */
export function ClerkStage() {
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [confirmed, setConfirmed] = useState<"yes" | "no" | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const lines = [
    { who: "你", text: "把首页的价格表换成新版口径，改完跑一下构建。" },
    { who: "推理", text: "需要读取 index.html 与价格数据，先定位相关片段。" },
    { who: "工具", text: "read_file index.html · 0.2s" },
    { who: "工具", text: "edit_file index.html · 已自动备份" },
    {
      who: "确认",
      text: "即将执行 npm run build，允许吗？",
      gate: true,
    },
    { who: "完成", text: "构建通过。4 步 / 上限 100 步，可一键回滚。" },
  ];

  const run = () => {
    setRunning(true);
    setConfirmed(null);
    setStep(0);
    timer.current = window.setInterval(() => {
      setStep((s) => {
        if (s >= lines.length - 1) {
          window.clearInterval(timer.current);
          setRunning(false);
          return s;
        }
        return s + 1;
      });
    }, 620);
  };

  useEffect(() => {
    // The run plays on its own: it must not wait for a scroll event that may
    // never come.
    const id = window.setTimeout(() => {
      setRunning(true);
      timer.current = window.setInterval(() => {
        setStep((s) => {
          if (s >= lines.length - 1) {
            window.clearInterval(timer.current);
            setRunning(false);
            return s;
          }
          return s + 1;
        });
      }, 620);
    }, 700);
    return () => {
      window.clearTimeout(id);
      window.clearInterval(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shown = step >= 5 ? lines.slice(0, 5) : lines.slice(0, step + 1);
  const playing = running || step < lines.length - 1;
  const gate = lines[4];

  return (
    <div className="stage">
      <div className="plate" aria-hidden="true">
        <img data-glisse-backdrop="" src="/img/bd-clerk.jpg" alt="" />
      </div>

      <Glass className="stage-inner" style={{ borderRadius: 28 }}>
        <div className="stage-bar">
          <span className="mono">
            <Terminal /> ClerkBox — ~/projects/site
          </span>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {running && <Spinner aria-label="任务执行中" size="sm" />}
            <Button
              size="sm"
              onClick={run}
              disabled={running}
              icon={<Play />}
              aria-label="重放这一轮工具循环"
            >
              {running ? "执行中" : "重放"}
            </Button>
          </div>
        </div>

        <div className={`term${playing ? " playing" : ""}`}>
          {lines.map((l, i) => (
            <div
              key={i}
              className={[
                i <= step ? "show" : "",
                "term-row",
                l.who === "你" ? "you" : "",
                l.gate ? "gate" : "",
                l.who === "完成" ? "done" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <b>{l.who}</b>
              <span>
                {l.text}
                {l.gate && confirmed && (
                  <span className="mono" style={{ marginLeft: 8, opacity: 0.75 }}>
                    {confirmed === "yes" ? "已允许" : "已拒绝"}
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>

        {step === 4 && confirmed === null && (
          <div className="gate-actions">
            <Button variant="filled" size="sm" onClick={() => setConfirmed("yes")}>
              允许
            </Button>
            <Button size="sm" onClick={() => setConfirmed("no")}>
              拒绝
            </Button>
          </div>
        )}

        {step >= 5 && (
          <Progress aria-label="本轮进度" value={100} max={100} />
        )}

        <p className="stage-cap">图 1 · 一轮 ReAct 工具循环：推理、执行、确认、完成。</p>
      </Glass>
    </div>
  );
}
