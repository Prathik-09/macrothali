import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import axios from "axios";
import "./index.css";
import App from "./App.jsx";

// In local dev this is "" (uses Vite proxy). On Vercel, set VITE_API_URL to your Render URL.
axios.defaults.baseURL = import.meta.env.VITE_API_URL || "";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);