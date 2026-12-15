# Estado de las dependencias

Revisado en diciembre de 2026. El punto de partida eran **314
vulnerabilidades** en la rama `main` de la v1.

| Alcance | Críticas | Altas | Moderadas |
| --- | --- | --- | --- |
| **Producción** (lo que se despliega) | 0 | 0 | 0 |
| Herramientas de desarrollo | 1 | 1 | 0 |

Las dos que quedan son el mismo paquete, `tar`, que trae `@capacitor/cli` 6
(ver abajo).

La CI comprueba en cada push que producción siga a cero (`npm audit --omit=dev
--audit-level=high`).

---

## Corregidas

| Paquete | De | A | Problema |
| --- | --- | --- | --- |
| `drizzle-orm` | 0.38 | 0.45.2 | **Inyección SQL** por identificadores mal escapados. La única que estaba en el camino de ejecución de la API. |
| `jspdf` | 2.5 | 4.2.1 | Denegación de servicio por expresión regular (ReDoS). |
| `jspdf-autotable` | 3.8 | 5.0.8 | Arrastraba una copia vulnerable de `jspdf`. |
| `react-router-dom` | 6.22 | 7.18.1 | **Redirección abierta** con barra invertida (CVE-2025-68470). |
| `vite` | 5 | 7 | Path traversal en el manejo de `.map`. |
| `vitest` | 2 | 4 | Lectura y ejecución de ficheros arbitrarios con la interfaz web activa. |
| `npm-run-all2` | 7 | 8 | Cadena vulnerable de `minimatch`. |
| `hono` | 4.12.32 | 4.13.27 | Varios avisos; uno hacía que `RegExpRouter` se saltase middleware comodín, que es como la API exige sesión. |
| `react-router-dom` | 7.18.1 | 7.18.7 | CSRF en modo RSC y otros avisos del modo servidor. |
| `zod` | 3.25 | 4.6.7 | Agotamiento de memoria al validar colecciones grandes. |
| `@hono/node-server` | 1.19 | 2.1 | Doble decodificación de rutas en `serveStatic`. |
| `vite`, `vitest` | 7.3.6, 4.1.10 | 7.3.8, 4.1.12 | Avisos del servidor de desarrollo. |

El salto de `jspdf` de 2 a 4 rompía la exportación a PDF: desde
`jspdf-autotable` 5 el complemento ya no añade `autoTable` al prototipo de
`jsPDF` y hay que llamar a `autoTable(doc, opciones)`. Está corregido y
verificado en un navegador real: el informe sale con sus tres páginas.

---

## Lo que queda en producción

Nada. El aviso de CSRF de `react-router` en modo RSC se corrigió con la 7.18.7.
`@hono/node-server` ya no forma parte de lo que se despliega: la API se sirve con
un manejador propio (ver [despliegue-notas.md](./despliegue-notas.md)), y el
paquete solo arranca el servidor local de desarrollo, así que se ha podido subir
a la 2.x.

PrimeReact, primeicons, react-parallax y bootstrap-icons se han retirado con el
rediseño, así que también desaparecen de la superficie.

---

## Lo que queda en herramientas de desarrollo

### `tar` 6, a través de `@capacitor/cli` 6 (crítica y alta)

Los avisos tratan de recorridos de ruta y enlaces simbólicos al **extraer un
archivo `.tar` malicioso**. Capacitor solo usa `tar` para descomprimir sus
propias plantillas, que vienen dentro del paquete en `node_modules`, al
ejecutar `cap add` y `cap sync`. Nunca procesa un archivo de fuera.

Forzar `tar` 8 con un `override` rompe `cap sync`: Capacitor 6 lo importa como
`tar.default.extract`, y desde la 7 `tar` ya no tiene exportación por defecto.
Se probó y falló. El arreglo real es pasar a Capacitor 8 o 9, que usan `tar` 8.
Eso exige migrar el proyecto Android (`npx cap migrate`: Gradle, SDK y Java) y
probarlo en un dispositivo, así que va aparte.

### Resueltas con `overrides`

En `package.json`, comprobadas una por una:

| Override | Por qué | Comprobación |
| --- | --- | --- |
| `minimatch@>=7 <11.0.8` → `^11.0.8` | DoS por patrones (cadena de `glob` y `eslint`) | `verify` completo |
| `rimraf` → `glob ^15` | `glob` 9 ignoraba `AbortSignal` y algunos `ignore` | `rimraf.sync` de Capacitor funciona |
| `@esbuild-kit/core-utils` → `esbuild ^0.25` | El `esbuild` 0.18 de `drizzle-kit` exponía su servidor de desarrollo | `drizzle-kit generate` funciona |

El `override` de `tar` (`^7.4.3`) que había antes **nunca se aplicaba**: npm
respeta lo que ya está en el lockfile. Si se hubiera aplicado, habría roto
`cap sync` igual. Se ha quitado. Para que npm aplique un `override` nuevo hay
que regenerar el lockfile desde cero.

## Cómo comprobarlo

```bash
npm audit --omit=dev   # solo lo que se despliega
npm audit              # todo, incluidas las herramientas
```

Con Capacitor 8 o posterior, el total debería quedar a cero.
