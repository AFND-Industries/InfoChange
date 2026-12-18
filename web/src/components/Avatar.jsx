/**
 * Avatar de un usuario: sus iniciales en un circulo.
 *
 * Antes se pedia `https://github.com/<usuario>.png`. Eso enviaba a GitHub el
 * nombre de cada usuario que aparecia en pantalla (historial, Bizum, admin) y,
 * peor, quien se registrase con el nombre de una cuenta real de GitHub
 * aparecia con la foto de esa persona: util para hacerse pasar por otro en una
 * transferencia. Ahora se generan las iniciales aqui, sin pedir nada fuera.
 */
function initialsOf(name, username) {
  const source = (name ?? "").trim() || (username ?? "").trim();
  if (!source) return "?";
  const words = source.split(/[\s._-]+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

export default function Avatar({ username, name, size = 48, className = "" }) {
  return (
    <span
      role="img"
      aria-label={username ? `Avatar de ${username}` : "Avatar"}
      className={`ic-avatar ${className}`.trim()}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.34)),
      }}
    >
      {initialsOf(name, username)}
    </span>
  );
}
