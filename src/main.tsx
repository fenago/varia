import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./ui/styles/tokens.css";
import "./ui/styles/app.css";
import { App } from "./ui/router";
import { loadServices } from "./lib/services";
import { initTheme } from "./lib/theme";
import { AppErrorBoundary } from "./ui/AppErrorBoundary";
import { installStaleBuildReload } from "./ui/staleBuild";

installStaleBuildReload(); // a tab left open across a deploy reloads instead of going blank

initTheme(); // light / dark / system on <html data-theme>, follows the OS while on "system"

void loadServices(); // which keys the site provides (Claude, GitHub, Deepgram)

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AppErrorBoundary>
  </React.StrictMode>,
);
