import Avatar from "../../../../../components/Avatar";

/**
 * Un usuario: avatar, @usuario y nombre. Dentro de la lista de sugerencias es
 * una opcion del `listbox` (se elige con clic o con el teclado desde el campo
 * de busqueda); fuera, un simple bloque.
 */
export default function UserItem({ user, onClick, active = false, id, as }) {
  const content = (
    <>
      <Avatar username={user.username} name={`${user.firstName} ${user.lastName}`} size={40} />
      <span className="d-flex flex-column">
        <span className="fw-semibold">@{user.username}</span>
        <span className="text-secondary small">
          {user.firstName} {user.lastName}
        </span>
      </span>
    </>
  );

  if (as === "div") return <div className="ic-user-item">{content}</div>;

  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      className={`ic-user-item${active ? " is-active" : ""}`}
      // `mousedown` en lugar de `click`: se dispara antes de que el campo
      // pierda el foco.
      onMouseDown={(event) => {
        event.preventDefault();
        onClick?.();
      }}
    >
      {content}
    </li>
  );
}
