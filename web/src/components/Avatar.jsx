/**
 * Avatar de un usuario: iniciales sobre una moneda de color.
 *
 * Antes se pedia `https://github.com/<usuario>.png`. Eso enviaba a GitHub el
 * nombre de cada usuario que aparecia en pantalla (historial, Bizum, admin) y,
 * peor, quien se registrase con el nombre de una cuenta real de GitHub
 * aparecia con la foto de esa persona: util para hacerse pasar por otro en una
 * transferencia. Ahora todo se genera aqui y el color sale del propio nombre,
 * de modo que cada usuario tiene siempre el mismo.
 */
const PALETTE = [
  "var(--ic-cyan)",
  "var(--ic-bizum)",
  "var(--ic-pay)",
  "var(--ic-admin)",
  "var(--ic-lime)",
  "#a9b8ff",
];

function hash(text) {
  let value = 0;
  for (const char of text) value = (value * 31 + char.codePointAt(0)) >>> 0;
  return value;
}

function initialsOf(name, username) {
  const source = (name ?? "").trim() || (username ?? "").trim();
  if (!source) return "?";
  const words = source.split(/[\s._-]+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

export default function Avatar({ username, name, size = 48, className = "" }) {
  const color = PALETTE[hash(username ?? name ?? "") % PALETTE.length];

  return (
    <span
      role="img"
      aria-label={username ? `Avatar de ${username}` : "Avatar"}
      className={`ic-avatar ${className}`.trim()}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(11, Math.round(size * 0.38)),
        "--ic-avatar-bg": color,
      }}
    >
      {initialsOf(name, username)}
    </span>
  );
}
