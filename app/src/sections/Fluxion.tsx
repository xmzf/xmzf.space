import { useEffect, useRef, useState } from "react";
import { Button, Dialog, Glass, ScrollArea } from "glisse";
import { ArrowUpRight, Globe } from "../components/icons";
import { MEMBERS } from "../data/site";

const PRINCIPLES = ["民主治理", "技术为本", "资源共享", "权力制衡"];

const FUNDS = [
  {
    no: "01 / PROMOTE",
    name: "联合推广",
    body: "成员自愿出资，专项用于联合宣传，账目公开。",
  },
  {
    no: "02 / BUILD",
    name: "Token 资助",
    body: "按章程申请与审核，资助标准公开，名单按季度公示。",
  },
];

export function Fluxion() {
  const [charter, setCharter] = useState(false);
  const [counts, setCounts] = useState([0, 0, 0]);
  const seen = useRef(false);

  useEffect(() => {
    const el = document.getElementById("fluxion");
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || seen.current) return;
        seen.current = true;
        const to = [2, 0, 48];
        const t0 = performance.now();
        const tick = (t: number) => {
          const k = Math.min(1, (t - t0) / 1400);
          const eased = 1 - Math.pow(1 - k, 3);
          setCounts([to[0], 0, to[2]].map((n, i) => (i === 1 ? 0 : Math.round(n * eased))));
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.3 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section className="sec fluxion" id="fluxion" aria-labelledby="fluxion-title">
      <div className="plate" aria-hidden="true">
        <img data-glisse-backdrop="" src="/img/bd-fluxion.jpg" alt="" />
      </div>

      <div className="wrap" style={{ position: "relative" }}>
        <header className="sec-head">
          <p className="sec-label mono">
            <b>04</b>Fluxion / Alliance · 由 XMZF vAI 发起
          </p>
          <h2 id="fluxion-title">
            7 间独立工作室，
            <br />
            一个技术共同体。
          </h2>
          <p className="sec-sub">
            各自独立，彼此连接；共同治理，共享资源。
          </p>
        </header>

        <div className="flux-grid">
          <div>
            <ScrollArea bar={44} style={{ maxHeight: 420, borderRadius: 20 }}>
              <div style={{ padding: "4px 4px 24px" }}>
                <h3 className="mono" style={{ color: "var(--ink-3)", padding: "10px 0 6px" }}>
                  成员网络 · 07 Studios
                </h3>
                {MEMBERS.map((m) => (
                  <a
                    className="member-row"
                    key={m.no}
                    href={m.href}
                    target={m.href.startsWith("http") ? "_blank" : undefined}
                    rel="noopener"
                  >
                    <span className="no mono">{m.no}</span>
                    <span>
                      <b>{m.name}</b>
                      <small>{m.desc}</small>
                    </span>
                    <ArrowUpRight />
                  </a>
                ))}
              </div>
            </ScrollArea>
          </div>

          <div>
            <Glass
              style={{
                borderRadius: 24,
                padding: "clamp(20px, 2.4vw, 30px)",
                display: "grid",
                gap: 18,
              }}
            >
              <h3 className="mono" style={{ color: "var(--ink-3)" }}>
                共同治理 · Governed by us
              </h3>
              <p style={{ fontSize: "clamp(16px, 1.4vw, 20px)", lineHeight: 1.55 }}>
                联盟设人数院与工作室院，以选举、监督、任期和公开决议约束管理权力。
              </p>

              <ul className="principles">
                {PRINCIPLES.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>

              <dl className="nums">
                <div>
                  <dd>{counts[0]}</dd>
                  <span>个月</span>
                  <dt>管理方任期</dt>
                </div>
                <div>
                  <dd>2/3</dd>
                  <span>两院同时</span>
                  <dt>重大决议双院门槛</dt>
                </div>
                <div>
                  <dd>{counts[2]}</dd>
                  <span>小时</span>
                  <dt>选举结果公示</dt>
                </div>
              </dl>

              <div className="funds">
                {FUNDS.map((f) => (
                  <div key={f.no} className="fund">
                    <span className="mono">{f.no}</span>
                    <b>{f.name}</b>
                    <p>{f.body}</p>
                  </div>
                ))}
              </div>

              <p className="charter-note">
                以上为章程 v1.2 摘要，该版本目前为<mark>待双确认表决</mark>。完整条款与最新状态以 Fluxion 官网为准。
              </p>

              <div className="link-row">
                <Button
                  variant="filled"
                  icon={<ArrowUpRight />}
                  onClick={() => window.open("https://fluxion.xmzf.space/", "_blank", "noopener")}
                >
                  进入 Fluxion 官网
                </Button>
                <Button icon={<Globe />} onClick={() => setCharter(true)}>
                  章程摘要
                </Button>
              </div>
            </Glass>
          </div>
        </div>
      </div>

      <Dialog
        open={charter}
        onOpenChange={setCharter}
        title="Fluxion 章程 v1.2 摘要"
        description="当前状态为待双确认表决，完整条款以官网为准。"
        actions={
          <>
            <Button onClick={() => setCharter(false)}>关闭</Button>
            <Button
              variant="filled"
              onClick={() => window.open("https://fluxion.xmzf.space/", "_blank", "noopener")}
            >
              查看完整章程
            </Button>
          </>
        }
      />
    </section>
  );
}
