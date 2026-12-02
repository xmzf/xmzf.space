import { Button, Glass, Menu } from "glisse";
import { ArrowUpRight, Copy, Folder, Sparkle } from "../components/icons";
import { SERVICES } from "../data/site";

const MAIL = "hi@xmzf.space";

export function Studio() {
  return (
    <section className="sec" id="studio" aria-labelledby="studio-title">
      <div className="wrap">
        <header className="sec-head">
          <p className="sec-label mono">
            <b>02</b>工作室 / Studio
          </p>
          <h2 id="studio-title">
            产品之外，
            <br />
            也接委托项目。
          </h2>
          <p className="sec-sub">
            从结构到上线，设计稿就是代码。点一项服务，直接发邮件给我们；也可以先看看我们会怎么做。
          </p>
        </header>

        <div className="svc-list">
          {SERVICES.map((s) => (
            <div className="svc-row" key={s.no}>
              <span className="no mono">{s.no}</span>
              <b>{s.name}</b>
              <small>{s.desc}</small>
              <div className="svc-actions">
                <Button
                  variant="filled"
                  size="sm"
                  icon={<ArrowUpRight />}
                  onClick={() => {
                    location.href = `mailto:${MAIL}?subject=${encodeURIComponent(s.mail)}`;
                  }}
                >
                  发邮件
                </Button>
                <Menu
                  aria-label={`${s.name}服务详情`}
                  items={[
                    { label: `写信咨询${s.name}`, onSelect: () => {
                      location.href = `mailto:${MAIL}?subject=${encodeURIComponent(s.mail)}`;
                    } },
                    { label: "复制邮箱地址", icon: <Copy />, onSelect: () => {
                      navigator.clipboard?.writeText(MAIL);
                    } },
                  ]}
                />
              </div>
            </div>
          ))}
        </div>

        <Glass
          style={{
            borderRadius: 24,
            padding: "clamp(18px, 2.4vw, 28px)",
            marginTop: "clamp(28px, 4vw, 56px)",
            display: "grid",
            gap: 14,
            gridTemplateColumns: "minmax(0,1fr) auto",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <Folder />
            <p style={{ fontSize: 15, color: "var(--ink-2)" }}>
              我们同时维护四个产品站与本主站，代码、文档与更新都留在各自的仓库。
            </p>
          </div>
          <Button
            icon={<Sparkle />}
            onClick={() => window.open("https://github.com/xmzf", "_blank", "noopener")}
          >
            看代码
          </Button>
        </Glass>
      </div>
    </section>
  );
}
