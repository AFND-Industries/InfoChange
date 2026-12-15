# Análisis de seguridad (diciembre de 2026)

Revisión de la v2 completa: API (Hono + Drizzle + Postgres), frontend (React),
plataforma (Vercel, contenedor Android, CI) y el propio repositorio. Es la
continuación de [auditoria.md](./auditoria.md), que recogía la migración desde la
v1. Aquí no se repite lo que ya estaba resuelto; solo lo nuevo, lo que seguía
abierto y lo que la auditoría anterior daba por hecho y no lo estaba.

## Resumen

El núcleo de la API está bien resuelto:

- No hay inyección SQL: todas las consultas van parametrizadas, sin `sql.raw`.
- No hay rutas con `:id` ni acceso a recursos ajenos (IDOR).
- El rol de administrador se lee de la base de datos en cada petición.
- El doble gasto está cerrado: el débito es un `UPDATE … WHERE quantity >= x`
  dentro de una transacción, y además hay `CHECK (quantity >= 0)` en la tabla.

Lo que faltaba estaba en los bordes:

- Las páginas no tenían cabeceras de seguridad.
- Cerrar sesión no invalidaba el token.
- No había protección CSRF propia.
- Se podía operar con un precio de mercado congelado.
- Seguía publicado un fichero con contraseñas y datos personales.

| Severidad | Encontrados | Corregidos | Pendientes (manual) | Aceptados |
| --- | --- | --- | --- | --- |
| Alta | 3 | 2 | 1 | 0 |
| Media | 10 | 10 | 0 | 0 |
| Baja | 14 | 10 | 1 | 3 |

Pruebas:

- **Tests automáticos:** pasan de 52 a 68. Los nuevos cubren CSRF, revocación
  de sesión, precio caducado, decimales, interbloqueos, directorio de usuarios,
  redacción de logs y validación del alta.
- **Prueba en navegador real (Chromium) contra la build de producción:**
  - La CSP no produce ninguna violación.
  - Los gráficos de TradingView cargan.
  - Se recorrió el flujo completo sin un solo error de API: alta, ingreso,
    compra, bizum, historial y cierre de sesión.

---

## Hallazgos

### Alta

#### S1. Contraseñas en claro y datos personales publicados en el repositorio · Repositorio · **Corregido en `main`, pendiente en el historial**

`server/_legacy_assets/users.json` seguía en `main` con tres usuarios. Contenía:

- contraseñas en claro (`"1234"`);
- nombres, un correo personal, teléfonos, números de documento y direcciones.

[auditoria.md](./auditoria.md) lo daba por eliminado, pero volvió en el commit
`a1fd76a` junto con el resto de `server/_legacy_*`. Nada importaba esas carpetas.

- **Hecho:** se ha borrado `server/_legacy_*` entero.
- **Pendiente (manual):** el fichero sigue en el historial y en las ramas
  remotas. Ver [Pasos manuales](#pasos-manuales).
  - Si alguna de esas personas reutilizaba la contraseña en otro sitio, debería
    cambiarla.

#### S2. Las páginas no enviaban ninguna cabecera de seguridad · Plataforma · **Corregido**

`secureHeaders()` solo cubría `/api/*`. El HTML de la aplicación (las pantallas
de trading, Bizum y pago) llegaba sin CSP, sin `X-Frame-Options` y sin
`frame-ancestors`. Esto tenía dos consecuencias:

- **Clickjacking:** cualquier web podía incrustar InfoChange en un iframe
  invisible y hacer que el usuario pulsase «Enviar» sin saberlo.
- **Sin segunda barrera ante XSS:** un script inyectado, o uno de un tercero
  comprometido, podía hacer cualquier cosa.

Ahora `vercel.json` aplica a todo lo que no es `/api`:

```
Content-Security-Policy: default-src 'self';
  script-src 'self' https://s3.tradingview.com;
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https://s2.coinmarketcap.com;
  font-src 'self'; connect-src 'self';
  frame-src https://*.tradingview.com https://*.tradingview-widget.com;
  object-src 'none'; base-uri 'self'; form-action 'self';
  frame-ancestors 'none'; upgrade-insecure-requests
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), …
Cross-Origin-Opener-Policy: same-origin
```

- Para que la CSP fuese viable, las tipografías se sirven desde el propio
  dominio (`@fontsource`) y se dejaron de usar las fotos de GitHub (ver S16).
- `style-src` necesita `'unsafe-inline'` porque los widgets de TradingView y
  React Bootstrap insertan estilos en línea. No hay ningún script en línea.
- `vite preview` lee las mismas cabeceras de `vercel.json`, así que la CSP se
  puede probar en local antes de desplegar.

#### S3. Dependencias de producción con avisos de seguridad · API y frontend · **Corregido**

`npm audit --omit=dev` daba 5 avisos, entre ellos varios de `hono`.

- Uno de los avisos de `hono` dice que *RegExpRouter se salta middleware
  comodín en algunas rutas*. Es justo el patrón que usa la API para exigir
  sesión (`walletRoutes.use("*", requireAuth)`).
- **Hecho:**
  - `hono` → 4.13.27.
  - `react-router` → 7.18.7.
  - `zod` → 4.6.7 (agotamiento de memoria en colecciones).
- **Resultado:** 0 vulnerabilidades en producción.
- La CI ahora falla si aparece alguna alta o crítica (`npm audit --omit=dev
  --audit-level=high`).

### Media

#### S4. Cerrar sesión no invalidaba el token · API · **Corregido**

El JWT es autocontenido y `/auth/logout` solo borraba la cookie. Quien hubiese
copiado el token, por ejemplo con una extensión o desde un equipo compartido,
seguía dentro hasta 7 días.

- **Hecho:**
  - Nueva columna `users.session_version` (migración `0001_session_version`).
  - Cada JWT lleva la versión con la que se emitió (`sv`).
  - `requireAuth` y `/auth/me` rechazan los tokens de una versión anterior.
  - `/auth/logout` sube la versión, de modo que cierra la sesión en todos los
    dispositivos.
- **Además:** `jwtVerify` fija `algorithms: ["HS256"]` en lugar de aceptar el que
  diga la cabecera del token.

#### S5. El token de sesión viajaba también en el cuerpo de la respuesta · API · **Corregido**

`/auth/login` y `/auth/register` devolvían `token` en el JSON además de en la
cookie `httpOnly`. El frontend no lo usaba, pero anulaba la ventaja de
`httpOnly`: cualquier script que viese la respuesta se llevaba un token de 7
días. Ahora el token solo va en la cookie.

#### S6. Sin protección CSRF propia · API · **Corregido**

La única defensa era `SameSite=Lax`, que tiene tres huecos:

- **Login CSRF:** el inicio de sesión no necesita cookie, así que un atacante
  puede meter a la víctima en su propia cuenta.
- **Subdominios:** cualquier subdominio hermano cuenta como «mismo sitio».
- **Despliegue en otro dominio:** el que describe `despliegue.md` obliga a
  `SameSite=None`.

Además, la API lee el cuerpo como JSON sin mirar el `Content-Type`, así que un
`<form enctype="text/plain">` bien construido producía un cuerpo válido.

- **Hecho:** nuevo middleware [`csrf.ts`](../server/src/middleware/csrf.ts) para
  POST, PUT, PATCH y DELETE:
  - Con `Sec-Fetch-Site` solo pasan `same-origin`/`none`, o un `Origin` de
    `CORS_ORIGIN`.
  - En navegadores sin esa cabecera se compara `Origin` con el host.
  - Sin ninguna de las dos (curl, tests, apps nativas) no hay navegador y por
    tanto tampoco cookie ajena que aprovechar.
- No se usa `hono/csrf` porque solo comprueba los `Content-Type` de formulario.

#### S7. Se podía operar contra un precio congelado · API · **Corregido**

Si Binance fallaba, la caché de precios servía el último valor bueno
indefinidamente, y `/wallet/trade` ejecutaba contra él. Con un único precio para
comprar y vender y una comisión del 0,065 %, quien mirase el mercado real podía
operar contra el precio desfasado con ganancia asegurada, y copar el ranking del
panel de administración.

- **Hecho:** la caché guarda cuándo se obtuvo cada dato. Las operaciones rechazan
  precios de más de 30 s con `503 MARKET_STALE`.
- Las pantallas de cotización siguen usando el último valor conocido.

#### S8. El directorio de usuarios se podía volcar · API · **Corregido**

`GET /wallet/recipients` tenía tres problemas:

- Con `q` vacío devolvía los 20 primeros usuarios.
- `%` y `_` funcionaban como comodines.
- No tenía límite de peticiones.

Como el alta es libre y abre sesión al instante, cualquiera podía listar el
nombre y los apellidos de todos los usuarios.

- **Hecho:**
  - Hacen falta 2 caracteres como mínimo; con menos, la lista vuelve vacía.
  - El `ILIKE` se escapa.
  - Límite de 60 peticiones por minuto.
- **Consecuencia:** el historial de Bizum traducía identificadores a nombres
  con ese mismo listado, lo cual además fallaba con cualquier contraparte fuera
  de esos 20. Ahora `/history/transfers` trae el resumen público (usuario y
  nombre) de las dos partes de cada transferencia, y nada más.

#### S9. Los logs copiaban datos personales y hashes · API · **Corregido**

Drizzle envuelve los fallos de consulta con un mensaje que termina en
`params: …` con todos los valores. Por ejemplo, un alta fallida escribía en los
logs de Vercel el hash de la contraseña, el correo, el teléfono y el documento.

- **Hecho:** el manejador de errores sustituye esos valores por
  `params: [omitidos]` en el mensaje y en la traza.
- Del error de Postgres solo registra el código y el mensaje, no `detail`, que
  repite valores.

#### S10. Interbloqueos convertidos en errores 500 · API · **Corregido**

Las filas se bloquean en un orden u otro según el sentido de la operación, y
dos operaciones en sentido contrario chocan:

- una transferencia de A a B y otra de B a A;
- una compra y una venta del mismo par.

Postgres aborta una de las dos (`40P01`) y el usuario veía un error genérico.
Ahora la transacción se reintenta hasta 3 veces ante `40P01`/`40001`.

#### S11. Importes con más decimales de los que se guardan · API · **Corregido**

`0.0000000000000000001` pasaba la validación, se truncaba a `0` al guardarlo y
la restricción `CHECK` de la base de datos tumbaba la operación con un 500.

- Ahora el esquema admite como máximo 18 decimales y responde 400.
- El trade calcula comisión y cantidad recibida sobre el importe tal y como se
  guarda.

#### S12. El formulario de pago invitaba a introducir tarjetas reales · Frontend · **Corregido**

Los campos usaban `autocomplete="cc-number"`, `"cc-csc"` y `"cc-exp"`, así que
el navegador ofrecía rellenar las tarjetas reales guardadas del usuario, CVV
incluido, y se enviaban a un servidor que no tiene por qué recibirlas.

- Ya no se pide el CVV y los campos no dan pistas de autocompletado.
- Un aviso visible dice que no se usen datos reales.
- El servidor sigue aceptando `cvv` por compatibilidad y lo descarta.

#### S13. Contenedor Android: copias de seguridad y tráfico en claro · Plataforma · **Corregido**

- `allowBackup="true"`: la cookie de sesión del WebView se podía extraer con una
  copia de seguridad.
- `minSdk` 22: en Android 5 a 8 el tráfico HTTP en claro está permitido por
  defecto.
- El `FileProvider` compartía la raíz entera del almacenamiento externo.

**Hecho:**

- Copias de seguridad desactivadas, con `dataExtractionRules` para Android 12 y
  posteriores.
- `network_security_config` solo HTTPS.
- `FileProvider` limitado a la caché de la aplicación.

### Baja

| ID | Hallazgo | Superficie | Estado |
| --- | --- | --- | --- |
| S14 | `/api/health` exponía la versión de Node, y la función devolvía `error.message` con rutas absolutas si no arrancaba | API | Corregido |
| S15 | Cuerpo de petición sin límite propio (solo el de 4,5 MB de Vercel) | API | Corregido: 64 KB, respuesta 413 |
| S16 | Los avatares se pedían a `github.com/<usuario>.png`. Esto filtraba a GitHub cada nombre que aparecía en pantalla y, sobre todo, quien se registrase con el nombre de una cuenta real aparecía con la foto de esa persona, lo que facilitaba suplantarla en un Bizum | Frontend | Corregido: avatar de iniciales generado en local |
| S17 | La IP del limitador salía del primer valor de `X-Forwarded-For`, que controla el cliente salvo que un proxy lo reescriba | API | Corregido: se prefiere `x-vercel-forwarded-for` y después `x-real-ip` |
| S18 | Una `securityQuestionId` inexistente rompía la clave ajena y daba 500 | API | Corregido: 400 `INVALID_SECURITY_QUESTION` |
| S19 | El administrador sembrado tenía la respuesta de seguridad fija `"infochange"`, publicada en el repositorio | API | Corregido: respuesta aleatoria |
| S20 | Enlaces de las monedas sin validar el esquema: un `javascript:` en los datos de CoinMarketCap se habría ejecutado | Frontend | Corregido: solo `http(s)`, en el script de datos y al pintar |
| S21 | Source maps de producción publicados | Frontend | Corregido: no se generan |
| S22 | Flujo de CI con los permisos por defecto del token | CI | Corregido: `contents: read` |
| S23 | El registro decía «más adelante te pediremos que verifiques tu identidad», cosa que no ocurre, y animaba a dar el documento real | Frontend | Corregido: el texto avisa de que puede ser inventado |
| S24 | Limitador de peticiones en memoria por instancia: el límite real se multiplica por las instancias activas y se reinicia en cada arranque en frío | API | Aceptado. Un limitador compartido (Upstash, o una tabla en Postgres) exige un servicio más; es lo siguiente a hacer si hay abuso |
| S25 | Se puede saber si un correo está registrado (`/auth/check-email` y el 409 del alta) | API | Aceptado. Es la comprobación en vivo del formulario de registro; está limitada a 30 cada 10 minutos |
| S26 | scrypt con N=2¹⁵, por debajo de la recomendación actual de OWASP (2¹⁷) | API | Aceptado. Se usa la variante síncrona porque la asíncrona se quedaba sin CPU en Vercel, y cuadruplicar el coste lo agravaría. El formato guardado permite subirlo sin migrar |
| S27 | Los scripts de TradingView se ejecutan dentro de la página, con acceso a la sesión | Frontend | Pendiente (mejora). La CSP limita de dónde salen. Para aislarlos del todo habría que servirlos en un iframe de otro origen |

### Recomendaciones de producto (sin cambios en el código)

- **Minimizar datos personales.** El alta pide DNI, género, dirección, teléfono y
  una pregunta de seguridad que no se usa para nada. Para un simulador basta con
  usuario, correo y contraseña. Menos datos significa menos que proteger y menos
  obligaciones RGPD.
- **Depósitos ilimitados.** Cualquier «tarjeta» de 13 a 19 dígitos ingresa hasta
  1.000 millones, 20 veces por minuto. Es coherente con un simulador, pero deja
  sin sentido el ranking y los totales del panel de administración. Un tope por
  usuario y día lo arreglaría.
- **Diferencial de precios.** Comprar y vender al mismo precio con una comisión
  mínima no se parece a un exchange real. Un diferencial pequeño, o un límite de
  deslizamiento enviado por el cliente, haría la simulación más realista.
- **Fijar las GitHub Actions por SHA** en lugar de por etiqueta.

---

## Inicio de sesión con OAuth (añadido después)

El acceso con Google y GitHub se diseñó con los mismos criterios; el detalle
está en [oauth.md](./oauth.md):

- **`state` y PKCE.** El `state` va en una cookie firmada de 10 minutos y se
  comprueba a la vuelta; el código se canjea con PKCE (S256).
- **Identidad.** La cuenta se identifica por proveedor e identificador del
  proveedor, nunca por el correo. Esto evita el fallo «nOAuth», en el que se
  entra en la cuenta de otro cambiando el correo en un proveedor que no lo
  verifica.
- **Sin vinculación automática.** Si ya existe una cuenta con el mismo correo,
  no se vincula sola: se hace desde Ajustes con la sesión abierta.
- **Solo correos verificados.**
- **Redirección interna.** La ruta de vuelta solo admite rutas internas: ni
  `//dominio` ni barras invertidas.
- **Cuentas sin contraseña.** Las cuentas creadas así no tienen contraseña, y el
  formulario de acceso las rechaza sin revelar cómo se crearon.
- **Pruebas:** 18 tests nuevos, entre ellos `state` manipulado, vuelta sin
  cookie, correo ajeno, correo sin verificar y redirección externa.

---

## Dependencias de desarrollo

Quedan avisos en herramientas que **no se despliegan**:

| Paquete | Origen | Motivo |
| --- | --- | --- |
| `tar` | `@capacitor/cli` | El arreglo exige saltar de Capacitor 6 a 8 |
| `esbuild` antiguo | `drizzle-kit`, vía `@esbuild-kit` | Solo al generar migraciones |
| `glob` / `minimatch` | `eslint`, `@capacitor/cli` | El arreglo exige saltos de versión mayor |

`@hono/node-server` pasa a la 2.x: ya no se usa como adaptador de Vercel (ver
[despliegue-notas.md](./despliegue-notas.md)), solo en el servidor de desarrollo.
El detalle está en [dependencias.md](./dependencias.md).

---

## Pasos manuales

Estos pasos reescriben el historial o tocan servicios externos. No se han
ejecutado porque no tienen vuelta atrás y afectan a todos los que tengan el
repositorio clonado.

1. **Borrar las ramas antiguas.** Aún contienen `.env` con el usuario y la
   contraseña de MySQL y varios `users.json`:

   ```bash
   git push origin --delete develop prod-backend prod-frontend
   git branch -D refactor/cloud-native   # local, ya integrada
   ```

2. **Purgar el historial** de `.env`, `users.json` y la fuente Futura:

   ```bash
   pip install git-filter-repo
   git clone --mirror git@github.com:AFND-Industries/InfoChange.git
   cd InfoChange.git
   git filter-repo --invert-paths \
     --path-glob '*.env' --path-glob '**/.env' \
     --path-glob '**/users.json' \
     --path docs/design/fonts/FUTURA65MEDIUM.TTF
   git push --force --mirror
   ```

   Después, todos los colaboradores deben volver a clonar. GitHub puede conservar
   copias en caché de commits antiguos durante un tiempo; para eliminarlas del
   todo hay que pedirlo a su soporte.

3. **Rotar** la contraseña del usuario MySQL `taw_grupo8` si sigue existiendo, y
   eliminar los secretos de GitHub Actions que ya no se usan (`HOST`,
   `USERNAME`, `KEY`, `PORT`, `PASSWORD`, `ANT_GITHUB_TOKEN`).

4. **Aplicar las migraciones** `0001_session_version` y `0002_oauth_accounts`
   en producción antes de desplegar esta versión (`npm run db:migrate`). La columna tiene valor por
   defecto, así que la migración no bloquea la tabla ni rompe nada.

   Los tokens emitidos antes de desplegar no llevan versión y dejarán de valer:
   cada usuario tendrá que volver a iniciar sesión una vez.
