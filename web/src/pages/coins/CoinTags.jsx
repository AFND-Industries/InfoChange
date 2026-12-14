import { useState } from "react";

const VISIBLE = 8;

/** Etiquetas del activo: las primeras a la vista y el resto al desplegar. */
export default function CoinTags({ tags }) {
  const [showAll, setShowAll] = useState(false);

  if (!tags || tags.length === 0) return null;

  const visible = showAll ? tags : tags.slice(0, VISIBLE);

  return (
    <>
      <ul className="ic-chips">
        {visible.map((tag) => (
          <li key={tag} className="ic-tag">
            {tag}
          </li>
        ))}
      </ul>
      {tags.length > VISIBLE ? (
        <button
          type="button"
          className="btn btn-link btn-sm px-0 mt-2"
          aria-expanded={showAll}
          onClick={() => setShowAll((value) => !value)}
        >
          {showAll ? "Ver menos" : `Ver las ${tags.length}`}
        </button>
      ) : null}
    </>
  );
}
