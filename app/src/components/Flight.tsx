import { useEffect, useRef, useState } from "react";
import { Button, Glass } from "glisse";
import { mountScrollWorld } from "../vendor/scrub-engine";
import { ArrowUpRight } from "./icons";
import { PRODUCTS, SERVICES } from "../data/site";

export interface FlightScene {
  id: string;
  label: string;
  still: string;
  accent: string;
  eyebrow: string;
  title: string;
  body: string;
  tags?: string[];
  chip?: string;
}

export const SCENES: FlightScene[] = [
  {
    id: "scene-hero",
    label: "开始",
    still: "/img/scene-hero.jpg",
    accent: "#8ea2ff",
    eyebrow: "XMZF vAI · 广州",
    title: "把 AI 做成趁手的工具。",
    body: "一间独立工作室，做四个自有 AI 产品，也接网站、品牌与交互委托。",
    tags: ["ClerkBox", "Joule", "vAI Learn", "PodForge"],
  },
  {
    id: "scene-clerk",
    label: "ClerkBox",
    still: "/img/scene-clerk.jpg",
    accent: "#c8f169",
    eyebrow: "01 / 桌面 Agent",
    title: "你的 AI 同事，运行在自己的电脑上。",
    body: "开源、本地优先的 AI 桌面工作台。工具执行、子 Agent 与技能都在同一个窗口里，会话与记忆留在本地。",
    tags: ["Apache-2.0", "本地优先", "ReAct"],
    chip: "/img/chip-clerk.png",
  },
  {
    id: "scene-joule",
    label: "Joule",
    still: "/img/scene-joule.jpg",
    accent: "#f07a0a",
    eyebrow: "02 / AI Coding 订阅",
    title: "一个 Key，接进国产模型。",
    body: "DeepSeek、GLM、Kimi、MiniMax 的在售模型，兼容 OpenAI 与 Anthropic 协议。额度按 5 小时窗口、周上限、月额度三层计算。",
    tags: ["约 $1.3 起", "三层额度", "逐笔可查"],
    chip: "/img/chip-joule.png",
  },
  {
    id: "scene-learn",
    label: "vAI Learn",
    still: "/img/scene-learn.jpg",
    accent: "#6f9bff",
    eyebrow: "03 / AI 学习导师",
    title: "拍一道题，学会一道题。",
    body: "上传题目照片或直接输入问题。分步讲解、画图演示、语音陪读，讲完还会反过来问你。",
    tags: ["数学 · 物理 · 化学", "图形可视化", "跨设备同步"],
    chip: "/img/chip-learn.png",
  },
  {
    id: "scene-pf",
    label: "PodForge",
    still: "/img/scene-pf.jpg",
    accent: "#ff7a29",
    eyebrow: "04 / 播客工坊",
    title: "把想法，锻造成能听的播客。",
    body: "说出主题、上传资料，工坊替你联网研究、写稿、配音，几分钟交付一条可下载的完整播客。",
    tags: ["联网研究", "文稿先确认", "响度统一"],
    chip: "/img/chip-pf.png",
  },
  {
    id: "scene-finale",
    label: "继续",
    still: "/img/scene-finale.jpg",
    accent: "#b6c0ff",
    eyebrow: "继续往前",
    title: "四个产品，一个入口。",
    body: "往下是每个产品的细节、工作室服务，以及 Fluxion 联盟。",
    tags: ["工作室", "Fluxion", "联系"],
  },
];

const DIVE = 1.05;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};

/**
 * Mounts the scroll-world engine and keeps a React copy layer in step with it.
 * The engine owns the camera; this owns what the glass panels say.
 */
export function Flight({ onLeave }: { onLeave: (past: boolean) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [y, setY] = useState(0);
  const [vh, setVh] = useState(() => (typeof innerHeight === "number" ? innerHeight : 800));

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    mountScrollWorld(el, {
      nav: false,
      atmosphere: true,
      diveScroll: DIVE,
      hint: "向下滚动",
      sections: SCENES.map((s) => ({
        id: s.id,
        label: s.label,
        still: s.still,
        accent: s.accent,
      })),
      connectors: [],
    });

    // The engine's own copy layer is replaced by React, so the glass panels
    // can be real Glisse surfaces.
    el.querySelectorAll(".sw-scene__still").forEach((img) => {
      img.setAttribute("data-glisse-backdrop", "");
    });

    return () => {
      el.innerHTML = "";
    };
  }, []);

  useEffect(() => {
    let ticking = false;
    const read = () => {
      ticking = false;
      setY(scrollY);
      setVh(innerHeight);
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(read);
    };
    read();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, []);

  const flightEnd = SCENES.length * DIVE * vh;
  useEffect(() => {
    onLeave(y > flightEnd * 0.98);
  }, [y, flightEnd, onLeave]);

  const copy = SCENES.map((s, i) => {
    const start = i * DIVE * vh;
    const end = (i + 1) * DIVE * vh;
    const pr = clamp((y - start) / (end - start));
    const before = y < start;
    const after = y > end;
    let opacity: number;
    if (i === 0) opacity = after ? 0 : smooth(1 - pr / 0.62);
    else if (i === SCENES.length - 1) opacity = before ? 0 : smooth(pr / 0.4);
    else opacity = before || after ? 0 : smooth(1 - Math.abs(pr - 0.5) / 0.5);
    return { s, opacity, pr };
  });

  return (
    <>
      <div className="world" ref={host} aria-hidden="true" />

      <div className="flight-ui">
        {copy.map(({ s, opacity, pr }) => (
          <article
            className="flight-card"
            key={s.id}
            style={{
              opacity,
              transform: `translateY(${(0.5 - pr) * 4}vh)`,
              pointerEvents: opacity > 0.5 ? "auto" : "none",
              ["--accent" as string]: s.accent,
            }}
            aria-hidden={opacity < 0.05}
          >
            <Glass
              className="flight-glass"
              style={{ borderRadius: 28, tint: s.accent }}
            >
              <div className="flight-head">
                {s.chip && (
                  <span className="flight-chip">
                    <img src={s.chip} alt="" />
                  </span>
                )}
                <span className="mono flight-eyebrow">{s.eyebrow}</span>
              </div>

              <h2 className="flight-title">{s.title}</h2>
              <p className="flight-body">{s.body}</p>

              {s.tags && (
                <ul className="flight-tags">
                  {s.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}

              {s.id === "scene-hero" && (
                <div className="flight-links">
                  {PRODUCTS.map((p) => (
                    <a key={p.id} href={`#${p.id === "pf" ? "podforge" : p.id === "clerk" ? "clerkbox" : p.id}`}>
                      {p.name}
                    </a>
                  ))}
                </div>
              )}

              {s.id === "scene-finale" && (
                <div className="flight-cta">
                  <Button
                    variant="filled"
                    icon={<ArrowUpRight />}
                    onClick={() => {
                      document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    工作室服务
                  </Button>
                  <Button
                    onClick={() => {
                      document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    联系我们
                  </Button>
                </div>
              )}
            </Glass>
          </article>
        ))}
      </div>
    </>
  );
}
