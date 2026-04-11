import { DatabaseOutlined } from "@ant-design/icons";
import KnowledgeManage from "./pages/KnowledgeManage";
import { Layout, Button, Space } from "antd";
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from "react-router-dom";
import {
  UserOutlined,
  LoginOutlined,
  UserAddOutlined,
  HomeOutlined,
} from "@ant-design/icons";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import QuestionDetail from "./pages/QuestionDetail";

const { Header, Content, Footer } = Layout;

function AppHeader() {
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <Header className="app-header">
      <div className="app-header-inner">
        <Link to="/" className="brand-wrap">
          <div className="brand-logo">AI</div>
          <div className="brand-text-wrap">
            <div className="brand-title">AI 智能问答社区</div>
            <div className="brand-subtitle">AI + 社区协同问答平台</div>
          </div>
        </Link>

        <Space size="middle" wrap>
          <Link to="/">
            <Button
              icon={<HomeOutlined />}
              type={isActive("/") ? "primary" : "default"}
              className="nav-btn"
            >
              首页
            </Button>
          </Link>

          <Link to="/login">
            <Button
              icon={<LoginOutlined />}
              type={isActive("/login") ? "primary" : "default"}
              className="nav-btn"
            >
              登录
            </Button>
          </Link>

          <Link to="/register">
            <Button
              icon={<UserAddOutlined />}
              type={isActive("/register") ? "primary" : "default"}
              className="nav-btn"
            >
              注册
            </Button>
          </Link>

          <Link to="/knowledge">
  <Button
    icon={<DatabaseOutlined />}
    type={isActive("/knowledge") ? "primary" : "default"}
    className="nav-btn"
  >
    知识库
  </Button>
</Link>

          <Link to="/profile">
            <Button
              icon={<UserOutlined />}
              type={isActive("/profile") ? "primary" : "default"}
              className="nav-btn"
            >
              个人中心
            </Button>
          </Link>
        </Space>
      </div>
    </Header>
  );
}

export default function App() {
  return (
    <Router>
      <Layout className="app-shell">
        <AppHeader />

        <Content className="app-content">
          <div className="app-content-inner">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/question/:id" element={<QuestionDetail />} />
              <Route path="/knowledge" element={<KnowledgeManage />} />
            </Routes>
          </div>
        </Content>

        <Footer className="app-footer">
          <div className="app-footer-main">© 2026 明明的 AI 智能问答社区</div>
          <div className="app-footer-sub">让 AI 与社区共同帮助你解决问题</div>
        </Footer>
      </Layout>
    </Router>
  );
}