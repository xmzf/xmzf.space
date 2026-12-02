import { useState } from "react";
import { Button, Combobox, Glass, Input, Modal, RadioGroup, SearchField, Sheet } from "glisse";
import { ArrowUpRight, Check, Copy } from "../components/icons";
import { PRODUCTS, SERVICES } from "../data/site";

const MAIL = "hi@xmzf.space";

export function Contact() {
  const [copied, setCopied] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [modal, setModal] = useState(false);
  const [topic, setTopic] = useState<string | null>("产品");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(MAIL);
    } catch {
      /* clipboard refused; the address is on screen anyway */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <section className="sec" id="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <p className="sec-label mono">
          <b>05</b>联系 / Contact
        </p>

        <p className="contact-q">项目、合作，或者对产品的反馈——</p>

        <a className="mail" href={`mailto:${MAIL}`}>
          <span>{MAIL}</span>
        </a>

        <div className="contact-actions">
          <Button variant="filled" icon={copied ? <Check /> : <Copy />} onClick={copy}>
            {copied ? "已复制" : "复制邮箱"}
          </Button>
          <Button onClick={() => setModal(true)}>写信给我们</Button>
          <Button onClick={() => setSheet(true)}>常见问题</Button>
        </div>

        <p className="mono" style={{ color: "var(--ink-3)", marginTop: 20 }}>
          广州 · 远程 · 通常两个工作日内回复
        </p>
      </div>

      {/* A form is a panel over the page: a Modal, not a Dialog. */}
      <Modal
        open={modal}
        onOpenChange={setModal}
        title="写信给我们"
        size="sm"
        footer={
          <>
            <Button onClick={() => setModal(false)}>取消</Button>
            <Button
              variant="filled"
              loading={sent}
              onClick={() => {
                setSent(true);
                window.setTimeout(() => {
                  setSent(false);
                  setModal(false);
                }, 1400);
              }}
            >
              发送
            </Button>
          </>
        }
      >
        <div className="form-grid">
          <RadioGroup
            aria-label="咨询类型"
            items={[
              { value: "产品", label: "产品咨询" },
              { value: "委托", label: "委托项目" },
              { value: "合作", label: "合作" },
              { value: "反馈", label: "产品反馈" },
            ]}
            value={topic}
            onValueChange={setTopic}
          />

          <Input
            aria-label="你的邮箱"
            placeholder="你的邮箱"
            value={email}
            onValueChange={setEmail}
          />

          <Input
            aria-label="想说的话"
            placeholder="想说的话"
            trailing={<span className="mono">选填</span>}
          />
        </div>
      </Modal>

      {/* A panel from the bottom edge, for the questions people ask most. */}
      <Sheet
        title="常见问题"
        open={sheet}
        onOpenChange={setSheet}
        snapPoints={[0.55, 0.9]}
      >
        <div className="faq">
          <details open>
            <summary>用哪个账号登录？</summary>
            <p>热土统一身份。不用再注册一套账号，产品与主站共用同一个登录。</p>
          </details>
          <details>
            <summary>可以自己部署产品吗？</summary>
            <p>ClerkBox 是 Apache-2.0 开源，提供 Windows、macOS、Linux 安装包，可自行部署。</p>
          </details>
          <details>
            <summary>Joule 的额度怎么算？</summary>
            <p>按 5 小时窗口、周上限、月额度三层计算，重置时间在控制台实时可见，每笔用量逐笔可查。</p>
          </details>
          <details>
            <summary>委托项目怎么开始？</summary>
            <p>写信说明项目背景、范围与时间，我们通常两个工作日内回复，会先给一个可行方向的判断。</p>
          </details>
          <details>
            <summary>Fluxion 可以加入吗？</summary>
            <p>成员为独立工作室，需按章程申请与审核，Token 资助标准公开，名单按季度公示。</p>
          </details>
        </div>
      </Sheet>
    </section>
  );
}

/** A combobox that jumps to a product or a service. */
export function JumpTo() {
  const items = [
    ...PRODUCTS.map((p) => ({ value: `#${p.id === "pf" ? "podforge" : p.id === "clerk" ? "clerkbox" : p.id}`, label: `${p.name} · ${p.kind}` })),
    ...SERVICES.map((s) => ({ value: "#studio", label: `服务 · ${s.name}` })),
  ];

  return (
    <div className="jump">
      <SearchField aria-label="在站内搜索" placeholder="搜索产品或服务" />
      <Combobox aria-label="跳到" items={items} empty="没有匹配项" />
    </div>
  );
}
