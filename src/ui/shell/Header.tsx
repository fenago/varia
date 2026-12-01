import { useLocation } from "react-router-dom";
import { GENERATOR_MODELS } from "@shared/types";
import { useSettings } from "@lib/store/settings";
import { PAGES, pageKeyForPath } from "../router";
import { usePageTitleOverride } from "./PageTitleContext";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const { pathname } = useLocation();
  const key = pageKeyForPath(pathname);
  const base = PAGES[key];
  const override = usePageTitleOverride();
  const crumb = override?.crumb || base.crumb;
  const title = override?.title || base.title;

  const settings = useSettings();
  const mode = settings?.mode ?? "demo";
  const modelId = settings?.generatorModel;

  return (
    <header className="va-header">
      <div className="va-header-left">
        <div className="va-crumb">{crumb}</div>
        <h4>{title}</h4>
      </div>
      <div className="va-header-right">
        <label className="va-model-pick" title={mode === "live" ? "The Claude model that reads assignments and writes the versions (the expert team uses its own models)" : "Used when assignments run for real"}>
          <span className="va-model-pick-k">Model</span>
          <select value={modelId} onChange={(e) => settings.setModels({ generatorModel: e.target.value })} aria-label="Claude model for VARIA">
            {GENERATOR_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <ThemeToggle />
      </div>
    </header>
  );
}
