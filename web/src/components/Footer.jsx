import BrandMark from "./ui/BrandMark";

/**
 * Pie comun: el aviso de que esto es un simulador, en grande y sin letra
 * pequena, que es lo unico que de verdad tiene que quedar claro.
 */
export default function Footer() {
  return (
    <footer className="ic-footer">
      <div className="ic-container">
        <div className="row g-4 align-items-end">
          <div className="col-lg-7">
            <BrandMark />
            <p className="ic-footer__note">
              Simulador de exchange. Los precios vienen del mercado real; los
              saldos, las operaciones y los medios de pago son ficticios. No se
              mueve dinero ni se guardan datos bancarios.
            </p>
          </div>
          <div className="col-lg-5">
            <ul className="ic-footer__links justify-content-lg-end">
              <li>
                <a href="https://github.com/AFND-Industries" rel="noreferrer">
                  AFND Industries
                </a>
              </li>
              <li>
                <a href="/api/health" target="_blank" rel="noreferrer">
                  Estado del servicio
                </a>
              </li>
            </ul>
          </div>
        </div>
        <p className="ic-footer__legal mb-0">
          © {new Date().getFullYear()} InfoChange · Proyecto académico · Universidad de Málaga
        </p>
      </div>
    </footer>
  );
}
