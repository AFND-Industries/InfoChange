import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const API_PORT = process.env.API_PORT ?? "3003";

/**
 * Cabeceras de seguridad de la SPA tal y como las sirve Vercel, leidas de
 * `vercel.json` para que `vite preview` pruebe exactamente la misma CSP que
 * produccion. En `vite dev` no se aplican: el HMR necesita scripts en linea.
 *
 * `upgrade-insecure-requests` se quita en local porque la vista previa se sirve
 * por http y el navegador intentaria pedir los recursos por https.
 */
function productionSecurityHeaders() {
  const vercel = JSON.parse(
    readFileSync(new URL("../vercel.json", import.meta.url), "utf8"),
  );
  const spa = vercel.headers.find((entry) => entry.source === "/((?!api).*)");
  return Object.fromEntries(
    (spa?.headers ?? []).map(({ key, value }) => [
      key,
      key === "Content-Security-Policy"
        ? value.replace(/;\s*upgrade-insecure-requests/, "")
        : value,
    ]),
  );
}

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  /**
   * En desarrollo la API se sirve bajo el mismo origen que el frontend, igual
   * que en Vercel. Asi la cookie de sesion se comporta identico en local y en
   * produccion, y no hace falta ni CORS ni una URL de servidor configurable.
   */
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: `http://localhost:${API_PORT}`,
        changeOrigin: true,
      },
    },
  },
  // `vite preview` sirve el build de produccion; con el mismo proxy se puede
  // comprobar en local exactamente lo que se va a desplegar.
  preview: {
    port: 4173,
    headers: productionSecurityHeaders(),
    proxy: {
      "/api": {
        target: `http://localhost:${API_PORT}`,
        changeOrigin: true,
      },
    },
  },
  build: {
    target: "es2020",
    // Sin mapas de fuente en produccion: con "hidden" se generan igualmente
    // dentro de dist/ y Vercel los publicaria junto al resto de ficheros.
    sourcemap: false,
    rollupOptions: {
      output: {
        /**
         * Se separan las librerias grandes para que publicar una version nueva
         * de la aplicacion no invalide su cache. Antes todo iba en un unico
         * bundle de 3,7 MB, en buena parte por los 6,7 MB de JSON que se
         * importaban de forma estatica.
         */
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          bootstrap: ["react-bootstrap", "react-bootstrap-icons"],
          query: ["@tanstack/react-query"],
        },
      },
    },
  },
});
