import { Button, Glass } from "glisse";
import { ArrowUpRight } from "../components/icons";

export function About() {
  return (
    <section className="sec" id="about" aria-labelledby="about-title">
      <div className="wrap about-grid">
        <p className="sec-label mono">
          <b>03</b>关于 / About
        </p>

        <div className="about-copy">
          <h2 id="about-title">
            <span className="old-name">XMZF Studio</span>{" "}
            <span className="old-name">vAI</span>
            <br />
            现在都叫 XMZF vAI。
          </h2>
          <p>
            两个名字合并成一个主站。自有 AI 产品、实验与创意服务，从这里使用同一个入口。
          </p>
          <p>
            我们关心模型怎样进入真实的工作，也继续做网站、品牌和交互。代码、文档与产品更新，留在各自的产品站。
          </p>

          <div className="link-row" style={{ marginTop: 26 }}>
            <Button
              icon={<ArrowUpRight />}
              onClick={() => window.open("https://github.com/XMZF-vAI", "_blank", "noopener")}
            >
              GitHub · XMZF-vAI
            </Button>
            <Button onClick={() => window.open("https://github.com/xmzf", "_blank", "noopener")}>
              GitHub · xmzf
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
