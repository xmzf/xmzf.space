import { useState } from "react";
import { Glass, Progress, SegmentedControl } from "glisse";
import { PLANS } from "../../data/site";

/**
 * The plan switcher is a SegmentedControl; the three quota tiers are
 * Progress bars whose values are the tier's share of the largest one.
 */
export function JouleStage() {
  const [plan, setPlan] = useState("plus");
  const current = PLANS.find((p) => p.id === plan) ?? PLANS[1];

  const tiers = [
    { label: "5h 窗口", value: current.win, share: Number(current.win.slice(1)) / 30 },
    { label: "周上限", value: current.week, share: Number(current.week.slice(1)) / 75 },
    { label: "月额度", value: current.quota, share: Number(current.quota.slice(1)) / 150 },
  ];

  return (
    <div className="stage">
      <div className="plate" aria-hidden="true">
        <img data-glisse-backdrop="" src="/img/bd-joule.jpg" alt="" />
      </div>

      <Glass className="stage-inner" style={{ borderRadius: 28 }}>
        <SegmentedControl
          className="plan-switch"
          aria-label="订阅档位"
          items={PLANS.map((p) => ({ value: p.id, label: p.name }))}
          value={plan}
          onValueChange={setPlan}
        />

        <div className="plan-price">
          <span>每月</span>
          <strong>{current.price}</strong>
        </div>

        <div className="tiers">
          {tiers.map((t) => (
            <div className="tier" key={t.label}>
              <p>
                <span>{t.label}</span>
                <b>{t.value}</b>
              </p>
              <Progress
                aria-label={`${t.label}额度`}
                value={t.share}
                max={1}
              />
            </div>
          ))}
        </div>

        <table className="rate-table">
          <caption>
            每 5 小时预估请求次数 · 并发 {current.conc}
          </caption>
          <thead>
            <tr>
              <th scope="col">模型</th>
              <th scope="col">请求 / 5h</th>
              <th scope="col">月上限</th>
            </tr>
          </thead>
          <tbody>
            {current.rates.map((r) => (
              <tr key={r.model}>
                <th scope="row" style={{ fontWeight: 400 }}>
                  {r.model}
                </th>
                <td>{r.req}</td>
                <td>{r.cap}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="stage-cap">
          图 2 · 三层额度，数据取自 Joule 定价页，以站内为准。
        </p>
      </Glass>
    </div>
  );
}
