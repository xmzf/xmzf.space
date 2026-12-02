import { useEffect, useRef, useState } from "react";
import { Glass, Toolbar, ToolbarTitle } from "glisse";
import { ArrowUpRight, ChevronLeft, ChevronRight, Sparkle } from "./icons";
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
