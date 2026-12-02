import { useEffect, useRef, useState } from "react";
import { Glass } from "glisse";
import { Footer, TopBar } from "./components/Chrome";
import { Flight } from "./components/Flight";
import { SectionNav } from "./components/SectionNav";
import { ProductIndex, ProductSpread } from "./sections/Products";
import { Studio } from "./sections/Studio";
import { About } from "./sections/About";
import { Fluxion } from "./sections/Fluxion";
import { Contact } from "./sections/Contact";
import { PRODUCTS } from "./data/site";

/** Reveals sections as they come into view, once each. */
function useReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("shown");
          io.unobserve(e.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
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

  const [flew, setFlew] = useState(false);

  return (
    <>
      <TopBar progress={progress} onJump={jump} />
      <SectionNav />

      <main id="main">
        <div className={flew ? "flew" : ""}>
          <Flight onLeave={setFlew} />
        </div>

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
