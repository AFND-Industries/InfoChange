# Inicio de sesión con proveedores externos (OAuth)

InfoChange permite entrar con **Google** y con **GitHub** además de con usuario
y contraseña. Este documento explica qué proveedores se valoraron, por qué se
eligieron esos dos, cómo funciona el flujo y cómo activarlo en cada entorno.

## Proveedores valorados

| Proveedor | Coste | Protocolo | ¿Correo verificado? | Decisión |
| --- | --- | --- | --- | --- |
| **Google** | Gratis, sin límite de usuarios | OpenID Connect | Sí (`email_verified`) | **Implementado** |
| **GitHub** | Gratis | OAuth 2.0 + PKCE | Sí (`/user/emails` → `verified`) | **Implementado** |
| Microsoft (Entra ID) | Gratis | OpenID Connect | No es fiable en cuentas de empresa o universidad (ver abajo) | Viable más adelante |
| Discord | Gratis | OAuth 2.0 | Sí (`verified`) | Fácil de añadir |
| GitLab | Gratis | OpenID Connect | Sí | Fácil de añadir |
| Apple | 99 USD al año (programa de desarrolladores) | OpenID Connect | Sí, aunque a veces es una dirección de reenvío | Descartado por coste |
| Facebook / X | Gratis, con revisión de la aplicación y acceso al correo restringido | OAuth 2.0 | Irregular | No recomendado |
| Auth0, Clerk, Supabase Auth, Firebase Auth | Capas gratuitas de 10.000 a 50.000 usuarios al mes | Gestionan el acceso completo | — | Innecesario aquí |

**Por qué Google y GitHub.** Los dos son gratuitos y no tienen límites prácticos.
Los dos garantizan que el correo está verificado, y entre los dos cubren casi a
cualquier usuario de un proyecto universitario.

**Microsoft** es la opción natural en la UMA (Microsoft 365), pero el correo que
da en cuentas de organización lo puede escribir el administrador del tenant. Es
el fallo conocido como «nOAuth». Se puede añadir identificando la cuenta solo
por su `sub`, sin fiarse del correo; queda como mejora.

**Auth0, Clerk y similares** resolverían el acceso entero, pero meten a un
tercero que guarda las sesiones de los usuarios. La API ya tiene sesiones
propias, revocables y probadas, así que no compensa.

## Cómo funciona

```
Navegador                       API (/api/auth/oauth)                Proveedor
    │ GET /api/auth/oauth/github?redirect=/trading ─▶│                      │
    │◀── 302 + cookie infochange_oauth (state, verificador PKCE, firmada) │
    │ ───────────────────────────────────────────────────────────────────▶│ inicia sesión y autoriza
    │◀───────────────── 302 /callback?code=…&state=… ─────────────────────│
    │ GET /callback ────────────────────────────────▶│ comprueba state    │
    │                                                │ canjea code+PKCE ─▶│
    │                                                │ pide el perfil ───▶│
    │◀── 302 /trading + cookie de sesión ────────────│                    │
```

- **`state` en cookie firmada.** Lleva además el verificador PKCE, el modo y la
  ruta de vuelta, y caduca en 10 minutos. Si el `state` que devuelve el
  proveedor no coincide con el de la cookie, se rechaza. Así nadie puede colar
  en el navegador de otra persona el código de su propia cuenta (CSRF de inicio
  de sesión).
- **PKCE (S256).** El código de autorización solo se canjea con el verificador,
  que nunca sale del servidor.
- **Identidad = proveedor + identificador.** Se usa el `sub` de Google y el `id`
  numérico de GitHub, nunca el correo.
- **Sin vinculación automática por correo.** Si ya existe una cuenta con ese
  correo, el acceso se rechaza con `EMAIL_IN_USE`. El dueño entra con su
  contraseña y vincula el proveedor desde *Panel → Ajustes → Cuentas
  vinculadas*. Casar cuentas por correo permitiría quedarse con la cuenta de
  otro registrando su dirección en un proveedor que no la verifique bien.
- **Solo correos verificados.** Si el proveedor no da un correo verificado, el
  acceso se rechaza con `EMAIL_NOT_VERIFIED`.
- **Cuentas creadas por OAuth.** No tienen contraseña: el formulario de
  contraseña las rechaza igual que a una contraseña errónea. Reciben los 10.000
  USDT de bienvenida, como el alta normal. No se puede desvincular su único
  proveedor.
- **La sesión resultante es la misma** de siempre: cookie `httpOnly` con la
  versión de sesión, revocable al cerrar sesión.

## Activarlo

Cada proveedor se activa en cuanto tiene sus dos variables de entorno. Sin
ellas, la web no muestra su botón.

### Google

1. En <https://console.cloud.google.com/> crea un proyecto o usa uno existente.
2. Entra en *APIs y servicios → Pantalla de consentimiento de OAuth*. Elige el
   tipo **Externo**, pon nombre, correo de soporte y los ámbitos `openid`,
   `email` y `profile`.
3. Entra en *Credenciales → Crear credenciales → ID de cliente de OAuth* y elige
   el tipo **Aplicación web**.
4. Añade en **URI de redireccionamiento autorizados**:
   - `https://TU-DOMINIO/api/auth/oauth/google/callback`
   - `http://localhost:5173/api/auth/oauth/google/callback` (desarrollo)
5. Copia el ID y el secreto en `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`.

Mientras la pantalla de consentimiento esté «en pruebas», solo pueden entrar
las cuentas añadidas como usuarios de prueba. Publícala para abrirla a todos:
con estos ámbitos no hace falta verificación de Google.

### GitHub

1. Ve a <https://github.com/settings/developers> y elige *OAuth Apps → New
   OAuth App*. Para que sea de la organización, créala desde los ajustes de
   AFND Industries.
2. Rellena:
   - **Homepage URL:** `https://TU-DOMINIO`.
   - **Authorization callback URL:**
     `https://TU-DOMINIO/api/auth/oauth/github/callback`.
3. GitHub solo admite una URL de vuelta por aplicación. Para desarrollo, crea
   una segunda app con `http://localhost:5173/api/auth/oauth/github/callback`.
4. Genera un secreto y copia los valores en `GITHUB_CLIENT_ID` y
   `GITHUB_CLIENT_SECRET`.

### Variables de entorno

| Variable | Dónde | Para qué |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Vercel y `.env` | Activa Google |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Vercel y `.env` | Activa GitHub |
| `PUBLIC_URL` | Vercel (recomendado) | Origen público con el que se construye la URL de vuelta. Sin ella se usa el de la petición. En desarrollo vale `http://localhost:5173` por defecto. |

En Vercel, define `PUBLIC_URL` solo en el entorno **Production**. Las vistas
previas tienen cada una su propio dominio, y los proveedores solo aceptan las
URL de vuelta registradas exactamente. Por eso el acceso con OAuth no funciona
en las vistas previas salvo que se registre también su dominio.

## Limitaciones conocidas

- **Aplicación Android (Capacitor).** Google bloquea el inicio de sesión dentro
  de un WebView (`disallowed_useragent`). Para la aplicación móvil haría falta
  abrir el flujo en el navegador del sistema con `@capacitor/browser` y volver
  con un enlace profundo.
- **Cuentas creadas por OAuth sin contraseña.** No pueden añadir una contraseña
  desde la aplicación: no hay pantalla para fijarla.
- **Datos de perfil.** Las cuentas OAuth no tienen dirección, teléfono ni
  documento. El perfil los muestra vacíos.

## Añadir otro proveedor

Cada proveedor es una entrada de `PROVIDERS` en
[`server/src/lib/oauth.ts`](../server/src/lib/oauth.ts) con:

- la URL de autorización y los ámbitos;
- `exchangeCode`, que canjea el código por un token;
- `fetchProfile`, que traduce el perfil del proveedor a `{ id, email,
  emailVerified, firstName, lastName, username }`.

En la web basta con añadir su icono en
[`web/src/lib/oauthProviders.js`](../web/src/lib/oauthProviders.js). Discord y
GitLab encajan sin más cambios.
