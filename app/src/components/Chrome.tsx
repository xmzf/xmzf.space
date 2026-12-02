import { useEffect, useRef, useState } from "react";
import { Button, Glass, Toolbar, ToolbarTitle } from "glisse";
import { ArrowUpRight, ChevronLeft, ChevronRight, Sparkle } from "./icons";
import { PRODUCTS } from "../data/site";
import { SOCIALS } from "../data/site";

interface Props {
  progress: number;
  onJump: (id: string) => void;
}

export function TopBar({ progress, onJump }: Props) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 40);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <div className="progress-rail" aria-hidden="true">
        <i style={{ ["--p" as string]: progress }} />
      </div>

      <header className="topbar" style={{ opacity: scrolled ? 1 : 0.001 }}>
        <Toolbar
          aria-label="站点工具栏"
          items={[
            [
              {
                label: "返回顶部",
                icon: <ChevronLeft />,
                onSelect: () => window.scrollTo({ top: 0, behavior: "smooth" }),
              },
              {
                label: "产品",
                icon: <ChevronRight />,
                onSelect: () => onJump("products"),
              },
            ],
            <ToolbarTitle title="XMZF vAI" subtitle="AI 产品与创意工作室" />,
            "spacer",
            [
              {
                label: "GitHub",
                icon: <ArrowUpRight />,
                href: "https://github.com/XMZF-vAI",
                target: "_blank",
              },
            ],
          ]}
        />
      </header>
    </>
  );
}

export function Hero() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const id = window.setInterval(() => {
      setActive((i) => (i + 1) % PRODUCTS.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-glow" aria-hidden="true" />

      <div className="wrap hero-inner">
        <p className="hero-meta mono">
          <span>XMZF vAI</span>
          <span>独立 AI 产品与创意工作室</span>
          <span>广州 · 远程</span>
        </p>

        <h1 className="hero-title" id="hero-title">
          把 AI 做成
          <br />
          趁手的工具。
        </h1>

        <p className="hero-lede">
          我们做四个自有 AI 产品，也接网站、品牌与交互委托。
          从一个问题开始，做出能用的版本。
        </p>

        <div className="hero-products">
          {PRODUCTS.map((p, i) => (
            <button
              type="button"
              key={p.id}
              className={`hero-chip${i === active ? " on" : ""}`}
              onClick={() => {
                setActive(i);
                document
                  .getElementById(p.id === "pf" ? "podforge" : p.id === "clerk" ? "clerkbox" : p.id)
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              aria-pressed={i === active}
            >
              <span className="hero-chip-mark">
                <img src={p.logo} alt="" />
              </span>
              <span className="hero-chip-text">
                <b>{p.name}</b>
                <small>{p.kind}</small>
              </span>
            </button>
          ))}
        </div>

        <div className="hero-actions">
          <Button
            variant="filled"
            onClick={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" })}
          >
            看四个产品
          </Button>
          <Button onClick={() => document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" })}>
            联系我们
          </Button>
        </div>
      </div>
    </section>
  );
}

export function WordmarkRow() {
  return (
    <div className="wrap" style={{ paddingBottom: 8 }}>
      <Glass
        style={{
          borderRadius: 999,
          padding: "10px 18px",
          display: "inline-flex",
          gap: 10,
          alignItems: "center",
        }}
      >
        <Sparkle />
        <span style={{ fontSize: 14 }}>四个产品，一套主站</span>
      </Glass>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <p className="foot-word">
          XMZF<em>vAI</em>
        </p>
        <div className="foot-row">
          <nav aria-label="社交链接">
            {SOCIALS.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener">
                {s.label} ↗
              </a>
            ))}
          </nav>
          <p className="mono">© 2024—2026 XMZF vAI · 广州 · 远程</p>
          <a className="mono" href="#top">
            回到顶部 ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
