import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ConfigProvider } from "antd";
import zhCN from "antd/locale/zh_CN";

import "./index.css";

const container = document.getElementById("root");
const root = createRoot(container);

root.render(
  <ConfigProvider locale={zhCN} theme={{ token: { colorPrimary: '#1890ff' } }}>
    <App />
  </ConfigProvider>
);