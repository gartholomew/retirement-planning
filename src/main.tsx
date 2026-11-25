import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/App";
import { theme } from "@/theme";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

createRoot(root).render(
  <StrictMode>
    {/* No storage: the colour scheme always follows the system, and nothing but the plan goes in local storage. */}
    <ThemeProvider theme={theme} storageManager={null}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </StrictMode>,
);
