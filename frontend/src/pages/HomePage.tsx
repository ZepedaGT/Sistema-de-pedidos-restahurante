import { Link, useSearchParams } from "react-router-dom";
import { Icon } from "../components/ui/Icon";
import { OrderTrackingForm } from "../features/orders/OrderTrackingForm";
import "./HomePage.css";

const principles = [
  {
    number: "一",
    title: "Hecho con intención",
    text: "Cada detalle de tu pedido merece atención, desde que lo eliges hasta que llega.",
  },
  {
    number: "二",
    title: "Información clara",
    text: "Consulta el estado de tu pedido con el número de seguimiento que recibiste.",
  },
  {
    number: "三",
    title: "Tu espacio personal",
    text: "Accede a tu cuenta para tener tus pedidos recientes siempre a la mano.",
  },
];

export function HomePage() {
  const [searchParams] = useSearchParams();
  const orderNumber = searchParams.get("pedido") ?? "";

  return (
    <>
      <section className="hero-section">
        <div className="hero-pattern" aria-hidden="true" />
        <div className="hero-content content-width">
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow">
              <span className="eyebrow-line" /> UNA EXPERIENCIA CON INTENCIÓN
            </span>
            <h1>
              El cuidado está
              <br />
              en cada <em>detalle.</em>
            </h1>
            <p>
              Una forma más tranquila de disfrutar. Haz tu pedido, conoce su
              estado y deja el resto en nuestras manos.
            </p>
            <div className="hero-actions">
              <a className="button button--primary" href="#seguimiento">
                Seguir mi pedido <Icon name="arrow" size={18} />
              </a>
              <Link className="button button--secondary" to="/cuenta">
                Mi cuenta
              </Link>
            </div>
            <div className="hero-note">
              <span className="hero-note__seal">
                <Icon name="check" size={15} />
              </span>
              <span>
                Atención en cada paso, desde el pedido hasta la entrega.
              </span>
            </div>
          </div>
          <div
            className="hero-art"
            aria-label="Detalle geométrico inspirado en patrones orientales"
          >
            <div className="hero-art__ring hero-art__ring--outer" />
            <div className="hero-art__ring hero-art__ring--middle" />
            <div className="hero-art__ring hero-art__ring--inner" />
            <div className="hero-art__core">
              <span className="hero-art__character">心</span>
              <span className="hero-art__caption">HECHO CON CUIDADO</span>
            </div>
            <span className="hero-art__cross hero-art__cross--top" />
            <span className="hero-art__cross hero-art__cross--bottom" />
          </div>
          <div className="hero-index">
            <span>01</span>
            <span className="hero-index__line" />
            <span>03</span>
          </div>
        </div>
        <a className="scroll-cue" href="#principios">
          <span /> DESCUBRE
        </a>
      </section>

      <section className="principles-section content-width" id="principios">
        <div className="section-heading">
          <span className="eyebrow">NUESTRA FORMA DE HACER</span>
          <h2>
            Pequeños detalles.
            <br />
            <em>Mejores momentos.</em>
          </h2>
        </div>
        <div className="principle-grid">
          {principles.map((principle) => (
            <article className="principle-card" key={principle.number}>
              <span className="principle-card__number">{principle.number}</span>
              <span className="principle-card__rule" />
              <h3>{principle.title}</h3>
              <p>{principle.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="tracking-section" id="seguimiento">
        <div className="tracking-section__inner content-width">
          <div className="tracking-section__copy">
            <span className="eyebrow">SI YA HICISTE TU PEDIDO</span>
            <h2>
              El siguiente paso,
              <br />
              <em>con calma.</em>
            </h2>
            <p>
              Ingresa tu número de pedido y revisa la información más reciente.
            </p>
            <Link className="subtle-link" to="/pedidos">
              Ver mi historial <Icon name="arrow" size={16} />
            </Link>
          </div>
          <OrderTrackingForm
            key={orderNumber}
            initialOrderNumber={orderNumber}
          />
        </div>
      </section>

      <section className="closing-section content-width">
        <img
          className="closing-seal"
          src="/logo-liao.jpg"
          alt="LIAO LIAO"
        />
        <div>
          <span className="eyebrow">UN MOMENTO PARA DISFRUTAR</span>
          <h2>
            La buena experiencia
            <br />
            <em>también se nota.</em>
          </h2>
        </div>
        <Link className="button button--secondary closing-action" to="/cuenta">
          Conoce tu espacio <Icon name="arrow" size={18} />
        </Link>
      </section>
    </>
  );
}
