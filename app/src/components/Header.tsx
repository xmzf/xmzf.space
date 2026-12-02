import { useEffect, useRef, useState } from "react";
import {
  Button,
  Glass,
  Menu,
  SearchField,
  TabBar,
  Toolbar,
  ToolbarTitle,
} from "glisse";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "./icons";

const NAV = [
  { value: "products", label: "产品", href: "#products" },
  { value: "studio", label: "工作室", href: "#studio" },
  { value: "about", label: "关于", href: "#about" },
  { value: "fluxion", label: "Fluxion", href: "#fluxion" },
  { value: "contact", label: "联系", href: "#contact" },
];

export function Header({ progress }: { progress: number }) {
  const [section, setSection] = useState<string>("products");
  const [product, setProduct] = useState<string>("clerk");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const ids = ["products", "studio", "about", "fluxion", "contact"];
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setSection(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const ids = ["clerkbox", "joule", "learn", "podforge"];
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setProduct(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  const onMenuSelect = () => setMenuOpen(false);

  return (
    <>
      <div className="progress-rail" aria-hidden="true">
        <i style={{ ["--p" as string]: progress }} />
      </div>

      <header className="topbar">
        <Toolbar
          aria-label="主导航"
          items={[
            [
              {
                label: "返回顶部",
                icon: <ChevronLeft />,
                onSelect: () => window.scrollTo({ top: 0, behavior: "smooth" }),
              },
            ],
            <ToolbarTitle title="XMZF vAI" subtitle="AI 产品与创意工作室" />,
            "spacer",
            <SearchField
              aria-label="搜索产品与服务"
              placeholder="搜索"
              trailing={<kbd style={{ opacity: 0.5 }}>/</kbd>}
            />,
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

      <nav className="dock" aria-label="章节导航">
        <TabBar
          items={NAV.map((n) => ({
            value: n.value,
            label: n.label,
            href: n.href,
          }))}
          value={section}
          onValueChange={() => undefined}
        />
      </nav>

      <Menu
        aria-label="更多导航"
        icon={<ArrowUpRight />}
        items={[
          { label: "产品", onSelect: onMenuSelect },
          { label: "工作室", onSelect: onMenuSelect },
          { label: "关于", onSelect: onMenuSelect },
          "separator",
          { label: "Fluxion 官网", href: undefined, onSelect: onMenuSelect },
          { label: "Joule 产品站", onSelect: onMenuSelect },
          { label: "ClerkBox 产品站", onSelect: onMenuSelect },
          { label: "vAI Learn", onSelect: onMenuSelect },
          { label: "PodForge", onSelect: onMenuSelect },
        ]}
      />

      <Glass style={{ display: "none" }} aria-hidden="true" />
      <Button style={{ display: "none" }} aria-hidden="true" />
      <ChevronRight style={{ display: "none" }} aria-hidden="true" />
    </>
  );
}
