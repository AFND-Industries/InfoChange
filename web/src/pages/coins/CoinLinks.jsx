import {
  ChatDots,
  EnvelopeFill,
  Facebook,
  FileEarmarkText,
  Github,
  Globe2,
  InfoSquareFill,
  MegaphoneFill,
  Reddit,
  TwitterX,
} from "../../lib/icons";

/** Enlaces oficiales del activo, buscados por clave (no por posicion). */
const LINK_TYPES = {
  website: { Icon: Globe2, label: "Web" },
  technical_doc: { Icon: FileEarmarkText, label: "Documentación" },
  explorer: { Icon: InfoSquareFill, label: "Explorador" },
  source_code: { Icon: Github, label: "Código" },
  twitter: { Icon: TwitterX, label: "X / Twitter" },
  reddit: { Icon: Reddit, label: "Reddit" },
  facebook: { Icon: Facebook, label: "Facebook" },
  chat: { Icon: ChatDots, label: "Chat" },
  message_board: { Icon: EnvelopeFill, label: "Foro" },
  announcement: { Icon: MegaphoneFill, label: "Anuncios" },
};

/**
 * Los enlaces vienen de un volcado de terceros (CoinMarketCap). Solo se pintan
 * los http(s): un `javascript:` en un href se ejecutaria al pulsarlo.
 */
const isSafeUrl = (url) => typeof url === "string" && /^https?:\/\//i.test(url);

export default function CoinLinks({ urls }) {
  const links = Object.entries(LINK_TYPES)
    .map(([key, type]) => ({ key, ...type, url: urls?.[key]?.find(isSafeUrl) }))
    .filter((link) => link.url);

  if (links.length === 0) return <p className="text-secondary mb-0">Sin enlaces conocidos.</p>;

  return (
    <ul className="ic-links">
      {links.map(({ key, Icon, label, url }) => (
        <li key={key}>
          <a href={url} target="_blank" rel="noopener noreferrer">
            <Icon aria-hidden="true" />
            {label}
            <span className="visually-hidden"> (se abre en otra pestaña)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
