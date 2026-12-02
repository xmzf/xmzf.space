import { useEffect, useRef, useState } from "react";
import { Glass } from "glisse";
import { Footer, Hero, TopBar } from "./components/Chrome";
import { SectionNav } from "./components/SectionNav";
import { ProductIndex, ProductSpread } from "./sections/Products";
import { Studio } from "./sections/Studio";
import { About } from "./sections/About";
import { Fluxion } from "./sections/Fluxion";
import { Contact } from "./sections/Contact";
import { PRODUCTS } from "./data/site";

/**
 * Reveals sections as they come into view. The observer is an enhancement,
 * never a gate: a scroll pass and a timer reveal everything regardless, so a
 * browser that never fires the observer can't leave the page blank.
 */
function useReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    if (!els.length) return;

    const show = (el: HTMLElement) => {
      if (!el.classList.contains("shown")) el.classList.add("shown");
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          show(e.target as HTMLElement);
          io.unobserve(e.target);
        });
      },
      { threshold: 0, rootMargin: "0px 0px -10% 0px" },
    );
    els.forEach((el) => io.observe(el));

    // Fallback one: anything already within the viewport shows at once.
    const pass = () => {
      els.forEach((el) => {
        if (el.classList.contains("shown")) return;
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight * 0.92 && r.bottom > 0) show(el);
      });
    };
    pass();

    // Fallback two: on every scroll, whatever has come into view shows.
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        pass();
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);

    // Fallback three: if nothing ever arrives, the page is still whole.
    const timer = window.setTimeout(() => els.forEach(show), 2500);

    return () => {
      io.disconnect();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      window.clearTimeout(timer);
    };
  }, []);
}

function useProgress() {
  const [p, setP] = useState(0);
  const ticking = useRef(false);

  useEffect(() => {
    const onScroll = () => {
      if (ticking.current) return;
      ticking.current = true;
      requestAnimationFrame(() => {
        const h = document.documentElement.scrollHeight - innerHeight;
        setP(h > 0 ? scrollY / h : 0);
        ticking.current = false;
      });
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, []);

  return p;
}

function useClock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

export default function App() {
  useReveal();
  const progress = useProgress();
  const clock = useClock();

  const jump = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };



  return (
    <>
      <TopBar progress={progress} onJump={jump} />
      <SectionNav />

      <main id="main">
        <Hero />

        <section className="sec" id="products" aria-labelledby="products-title">
          <div className="wrap">
            <header className="sec-head reveal">
              <p className="sec-label mono">
                <b>01</b>产品 / Products
              </p>
              <h2 id="products-title">
                四件产品，
                <br />
                各做好一件事。
              </h2>
              <p className="sec-sub">
                一个跑在自己电脑上的工作台，一份接进国产模型的订阅，一位会追问的学习导师，
                一间替你写稿配音的播客工坊。每一件都有独立的产品站。
              </p>
            </header>

            <div className="reveal">
              <ProductIndex />
            </div>
          </div>

          {PRODUCTS.map((p) => (
            <div className="reveal" key={p.id}>
              <ProductSpread product={p} />
            </div>
          ))}
        </section>

        <div className="reveal">
          <Studio />
        </div>
        <div className="reveal">
          <About />
        </div>
        <div className="reveal">
          <Fluxion />
        </div>
        <div className="reveal">
          <Contact />
        </div>
      </main>

      <Footer />

      <Glass
        className="status-pill"
        style={{ borderRadius: 999, padding: "8px 16px" }}
        aria-hidden="true"
      >
        <span className="mono">广州 {clock}</span>
      </Glass>
    </>
  );
}
