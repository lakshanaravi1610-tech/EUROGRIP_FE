import { Eyebrow } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import { Gift, Handshake, Package, ReceiptText, Search, Sparkle, TrendingUp } from "lucide-react";
import TyreIcon from "../components/TyreIcon.jsx";
import { Link } from "../router.jsx";

export default function Home() {
  const { t } = useI18n();
  const features = [
    ["stock-icon", <Search />, "home.feature.stock"],
    ["sales-icon", <ReceiptText />, "home.feature.sales"],
    ["rewards-icon", <Gift />, "home.feature.rewards"],
  ];
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <Eyebrow>{t("home.eyebrow")}</Eyebrow>
          <h1 id="hero-title">{t("home.title")}</h1>
          <p className="hero-intro">{t("home.intro")}</p>
          <div className="hero-actions">
            <Link className="primary-link" to="/signup">{t("auth.signup")}</Link>
            <Link className="secondary-link" to="/login">{t("auth.signin")}</Link>
          </div>
          <div className="hero-tags">
            <span><span aria-hidden="true"><TyreIcon /></span>{t("home.primary")}</span>
            <span><span aria-hidden="true"><Handshake /></span>{t("home.secondary")}</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="art-center">
            <span className="art-mark"><TyreIcon /></span>
            <span className="art-spark spark-one"><Sparkle /></span>
            <span className="art-spark spark-two"><Sparkle /></span>
          </div>
          <div className="art-label label-stock"><span><Package /></span><span>{t("home.feature.stock")}</span></div>
          <div className="art-label label-sales"><span><TrendingUp /></span><span>{t("home.feature.sales")}</span></div>
        </div>
      </section>
      <section className="feature-strip">
        {features.map(([style, icon, key]) => (
          <article className="feature-card" key={key}>
            <span className={`feature-icon ${style}`} aria-hidden="true">{icon}</span>
            <h2>{t(key)}</h2>
          </article>
        ))}
      </section>
      <p className="network-status"><span className="status-pulse" aria-hidden="true" />{t("home.status")}</p>
    </>
  );
}
