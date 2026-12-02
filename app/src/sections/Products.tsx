import { Button, ContextMenu, Glass } from "glisse";
import { ArrowUpRight } from "../components/icons";
import { PRODUCTS, type Product } from "../data/site";
import { ClerkStage } from "../components/stages/ClerkStage";
import { JouleStage } from "../components/stages/JouleStage";
import { LearnStage } from "../components/stages/LearnStage";
import { PodForgeStage } from "../components/stages/PodForgeStage";

const STAGES = {
  clerk: ClerkStage,
  joule: JouleStage,
  learn: LearnStage,
  pf: PodForgeStage,
} as const;

export function ProductIndex() {
  return (
    <div className="prod-index">
      {PRODUCTS.map((p) => (
        <Glass key={p.id} className="prod-card" style={{ borderRadius: 24 }}>
          <div className="top">
            <span className="mono">{p.index}</span>
            <span className="mono">{p.kind}</span>
          </div>
          <div className={`prod-mark${p.logoDark ? " on-dark" : ""}`}>
            <img src={p.logo} alt="" />
          </div>
          <h3>{p.name}</h3>
          <p>{p.claim}</p>
          <a className="go" href={`#${p.id === "pf" ? "podforge" : p.id === "clerk" ? "clerkbox" : p.id}`}>
            查看 <ArrowUpRight />
          </a>
        </Glass>
      ))}
    </div>
  );
}

export function ProductSpread({ product }: { product: Product }) {
  const Stage = STAGES[product.id];
  const reversed = product.id === "learn" || product.id === "pf";

  return (
    <article
      className={`prod${reversed ? " reverse" : ""}`}
      id={product.id === "pf" ? "podforge" : product.id === "clerk" ? "clerkbox" : product.id}
      aria-labelledby={`${product.id}-name`}
    >
      <div className="wrap prod-grid">
        <div className="prod-copy">
          <p className="prod-kind mono">
            {product.index} / {product.kind}
          </p>
          <h3 className="prod-name" id={`${product.id}-name`}>
            {product.name}
          </h3>
          <p className="prod-claim">{product.claim}</p>
          <p className="prod-body">{product.body}</p>

          <dl className="specs">
            {product.specs.map((s) => (
              <div key={s.dt}>
                <dt>{s.dt}</dt>
                <dd>{s.dd}</dd>
              </div>
            ))}
          </dl>

          <div className="link-row">
            <Button
              variant="filled"
              icon={<ArrowUpRight />}
              onClick={() => window.open(product.site, "_blank", "noopener")}
            >
              {product.cta}
            </Button>
            {product.links.slice(1).map((l) => (
              <Button key={l.href} onClick={() => window.open(l.href, "_blank", "noopener")}>
                {l.label}
              </Button>
            ))}
          </div>
        </div>

        <Stage />
      </div>
    </article>
  );
}
