import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/ui";
import { PrototypeSwitcher } from "@/ui/assumptionSources.prototype";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

createRoot(root).render(
  <StrictMode>
    <App />
    <PrototypeSwitcher />
  </StrictMode>,
);
