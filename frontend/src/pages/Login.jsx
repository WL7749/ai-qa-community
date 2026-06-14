import { useState } from "react";
import { Card, Input, Button, Typography, message, Space } from "antd";
import { UserOutlined, LockOutlined, LoginOutlined } from "@ant-design/icons";
import { useNavigate, Link } from "react-router-dom";
import api from "../api";

const { Title, Paragraph, Text } = Typography;

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      message.warning("请输入用户名和密码");
      return;
    }

    try {
      setSubmitting(true);

      const formData = new URLSearchParams();
      formData.append("username", username);
      formData.append("password", password);

      const res = await api.post("/login", formData, {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });

      localStorage.setItem("token", res.data.access_token);
      message.success("登录成功");
      navigate("/");
    } catch (error) {
      const errMsg = error?.response?.data?.detail || error.message || "网络连接失败，请检查后端是否启动";
      message.error(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "72vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
    >
      <Card
        style={{
          width: "100%",
          maxWidth: 520,
          border: "none",
          borderRadius: 26,
          boxShadow: "0 18px 45px rgba(15, 23, 42, 0.08)",
          background:
            "linear-gradient(135deg, #ffffff 0%, #f8fbff 58%, #eef6ff 100%)",
        }}
        bodyStyle={{
          padding: "42px 34px",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 30 }}>
          <div
            style={{
              width: 64,
              height: 64,
              margin: "0 auto 16px",
              borderRadius: 20,
              background: "linear-gradient(135deg, #1677ff 0%, #69b1ff 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 12px 28px rgba(22, 119, 255, 0.28)",
            }}
          >
            <LoginOutlined style={{ fontSize: 28, color: "#fff" }} />
          </div>

          <Title level={2} style={{ marginBottom: 8 }}>
            欢迎登录
          </Title>
          <Paragraph style={{ color: "#64748b", fontSize: 15, marginBottom: 0 }}>
            登录 AI 智能问答社区，继续提问、互动与沉淀知识
          </Paragraph>
        </div>

        <Space direction="vertical" size={18} style={{ width: "100%" }}>
          <div>
            <Text
              style={{
                display: "block",
                marginBottom: 8,
                fontWeight: 600,
                color: "#334155",
              }}
            >
              用户名
            </Text>
            <Input
              size="large"
              prefix={<UserOutlined style={{ color: "#94a3b8" }} />}
              placeholder="请输入用户名"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={{ height: 48 }}
            />
          </div>

          <div>
            <Text
              style={{
                display: "block",
                marginBottom: 8,
                fontWeight: 600,
                color: "#334155",
              }}
            >
              密码
            </Text>
            <Input.Password
              size="large"
              prefix={<LockOutlined style={{ color: "#94a3b8" }} />}
              placeholder="请输入密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ height: 48 }}
              onPressEnter={handleLogin}
            />
          </div>

          <Button
            type="primary"
            size="large"
            block
            loading={submitting}
            onClick={handleLogin}
            style={{
              height: 48,
              fontSize: 16,
              fontWeight: 600,
              marginTop: 4,
              boxShadow: "0 10px 24px rgba(24, 144, 255, 0.22)",
            }}
          >
            登录
          </Button>
        </Space>

        <div
          style={{
            marginTop: 24,
            textAlign: "center",
            color: "#64748b",
            fontSize: 14,
          }}
        >
          还没有账号？{" "}
          <Link to="/register" style={{ fontWeight: 600 }}>
            立即注册
          </Link>
        </div>
      </Card>
    </div>
  );
}