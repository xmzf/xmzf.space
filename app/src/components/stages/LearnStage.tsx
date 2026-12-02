import { useEffect, useState } from "react";
import { Glass, SegmentedControl } from "glisse";

const STEPS = [
  {
    tab: "① 拍题",
    who: "你",
    text: "直角三角形两条直角边是 3 和 4，斜边是多少？",
    note: "IMG_0412.jpg",
  },
  {
    tab: "② 解析",
    who: "导师",
    text: "先找直角，再用勾股定理：a² + b² = c²，3² + 4² = 25，所以 c = 5。",
    note: "标边、找直角、验算 c = 5",
  },
  {
    tab: "③ 追问",
    who: "导师",
    text: "换你来：如果斜边是 13、一条直角边是 5，另一条是多少？",
    note: "等待你的回答…",
  },
];

/** A worksheet of glass over the Learn plate; the triangle draws itself. */
export function LearnStage() {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(
      () => setStep((s) => (s + 1) % STEPS.length),
      3800,
    );
    return () => window.clearInterval(id);
  }, [auto]);

  const line = STEPS[step];

  return (
    <div className="stage">
      <div className="plate" aria-hidden="true">
        <img data-glisse-backdrop="" src="/img/bd-learn.jpg" alt="" />
      </div>

      <Glass className="stage-inner" style={{ borderRadius: 28 }}>
        <SegmentedControl
          aria-label="学习步骤"
          items={STEPS.map((s, i) => ({ value: String(i), label: s.tab }))}
          value={String(step)}
          onValueChange={(v) => {
            setStep(Number(v));
            setAuto(false);
          }}
        />

        <div className="learn-body">
          <svg className="tri" viewBox="0 0 240 180" aria-hidden="true">
            <path
              className="tri-grid"
              d="M0 30H240M0 60H240M0 90H240M0 120H240M0 150H240M30 0V180M60 0V180M90 0V180M120 0V180M150 0V180M180 0V180M210 0V180"
            />
            <path className="tri-shape" d="M40 150 L200 150 L40 30 Z" />
            <path className="tri-right" d="M40 132 H58 V150" />
            <text x="20" y="95">a</text>
            <text x="116" y="172">b</text>
            <text x="126" y="84">c</text>
          </svg>

          <div className="say">
            <p>
              <span>{line.who}</span>
              {line.text}
              <em>{line.note}</em>
            </p>
          </div>
        </div>

        <p className="stage-cap">
          图 3 · 拍题、解析、追问。导师会主动提问，检验理解。
        </p>
      </Glass>
    </div>
  );
}
