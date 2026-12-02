import { TabBar } from "glisse";
import { ArrowRight, Folder, Globe, Sparkle, Terminal, Waveform } from "./icons";

const SECTIONS = [
  { value: "products", label: "产品", icon: <Sparkle />, href: "#products" },
  { value: "studio", label: "工作室", icon: <Folder />, href: "#studio" },
  { value: "about", label: "关于", icon: <Globe />, href: "#about" },
  { value: "fluxion", label: "Fluxion", icon: <Waveform />, href: "#fluxion" },
  { value: "contact", label: "联系", icon: <ArrowRight />, href: "#contact" },
];

/**
 * A floating tab bar that navigates the page. Tabs carry hrefs, so they are
 * links: the bar tracks the section in view without any routing library.
 */
export function SectionNav() {
  return (
    <nav className="dock" aria-label="章节导航">
      <TabBar items={SECTIONS} />
    </nav>
  );
}

export function ProductTabs() {
  return (
    <span className="sr">
      <Terminal />
    </span>
  );
}
