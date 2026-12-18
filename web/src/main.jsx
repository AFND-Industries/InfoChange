import { QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

// Bootstrap se sirve desde npm y no desde un CDN: la aplicacion dejaba de
// funcionar si jsdelivr no respondia. Solo el CSS: los componentes
// interactivos son de react-bootstrap y no necesitan el JavaScript global.
import "bootstrap/dist/css/bootstrap.min.css";

// Tipografias autoalojadas (la CSP no permite fuentes de terceros). Jost es la
// alternativa libre a Futura, que es la del logotipo y tiene licencia de pago.
import "@fontsource/jost/400.css";
import "@fontsource/jost/500.css";
import "@fontsource/jost/600.css";
import "@fontsource/jost/700.css";
import "@fontsource/jost/800.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/600.css";

import "./styles/tokens.css";
import "./styles/theme.css";
import "./styles/ui.css";

import App from "./App";
import { createQueryClient } from "./lib/query-client";
import { initTheme } from "./lib/theme";
import { ToastProvider } from "./providers/ToastProvider";

// Antes de montar React, para no pintar un fotograma con el tema equivocado.
initTheme();

const queryClient = createQueryClient();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);
