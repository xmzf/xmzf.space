import { useEffect, useState } from "react";
import { TabBar } from "glisse";
import { ArrowRight, Folder, Globe, Sparkle, Waveform } from "./icons";

const SECTIONS = [
  { value: "products", label: "产品", icon: <Sparkle />, href: "#products" },
  { value: "studio", label: "工作室", icon: <Folder />, href: "#studio" },
  { value: "about", label: "关于", icon: <Globe />, href: "#about" },
  { value: "fluxion", label: "Fluxion", icon: <Waveform />, href: "#fluxion" },
  { value: "contact", label: "联系", icon: <ArrowRight />, href: "#contact" },
];

/**
 * The floating tab bar. It carries a selection, so Glisse's glass lens sits
 * under the section you are reading and slides as you move.
 */
export function SectionNav() {
  const [section, setSection] = useState("products");

  useEffect(() => {
    const ids = SECTIONS.map((s) => s.value);
    const obs = new IntersectionObserver(
      (entries) => {
        // The section nearest the middle of the screen is the one you're in.
        let best: string | null = null;
        let bestDist = Infinity;
        entries.forEach((e) => {
          const r = e.target.getBoundingClientRect();
          const mid = r.top + r.height / 2;
          const dist = Math.abs(mid - innerHeight / 2);
          if (dist < bestDist) {
            bestDist = dist;
            best = e.target.id;
          }
        });
        if (best) setSection(best);
      },
      { threshold: [0, 0.25, 0.5, 1] },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  return (
    <nav className="dock" aria-label="章节导航">
      <TabBar
        items={SECTIONS}
        value={section}
        onValueChange={(v) => {
          setSection(v);
          document.getElementById(v)?.scrollIntoView({ behavior: "smooth" });
        }}
      />
    </nav>
  );
}
