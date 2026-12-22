import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import "./styles/index.css";

document.documentElement.lang=localStorage.getItem("appLang")||"fr";
document.documentElement.dir=document.documentElement.lang==="ar"?"rtl":"ltr";
document.documentElement.dataset.theme=localStorage.getItem("appDarkMode")==="true"?"dark":"light";
ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
