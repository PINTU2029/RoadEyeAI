import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./modules/auth/AuthContext";
import { AppProvider } from "./context/AppContext";
import { I18nProvider } from "./I18nContext";
import "./index.css";

const storedTheme = localStorage.getItem("roadeye_theme");
const initialTheme = storedTheme || "dark";
document.documentElement.classList.toggle("dark", initialTheme === "dark");

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <I18nProvider>
            <App />
          </I18nProvider>
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
