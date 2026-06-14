import { useState } from "react";
import { Card, Input, Button, Typography, message, Space } from "antd";
import { UserAddOutlined, UserOutlined, LockOutlined } from "@ant-design/icons";
import { useNavigate, Link } from "react-router-dom";
import api from "../api";

const { Title, Paragraph, Text } = Typography;

export default function Register() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();

  const handleRegister = async () => {
    if (!username.trim() || !password.trim() || !confirmPassword.trim()) {
      message.warning("请完整填写注册信息");
      return;
    }

    if (password !== confirmPassword) {
      message.warning("两次输入的密码不一致");
      return;
    }

    try {
      setSubmitting(true);

      await api.post("/register", {
        username,
        password,
      });

      message.success("注册成功，请登录");
      navigate("/login");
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
          maxWidth: 560,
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
            <UserAddOutlined style={{ fontSize: 28, color: "#fff" }} />
          </div>

          <Title level={2} style={{ marginBottom: 8 }}>
            创建账号
          </Title>
          <Paragraph style={{ color: "#64748b", fontSize: 15, marginBottom: 0 }}>
            注册后即可提问、评论、收藏内容，并管理个人知识社区记录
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
              确认密码
            </Text>
            <Input.Password
              size="large"
              prefix={<LockOutlined style={{ color: "#94a3b8" }} />}
              placeholder="请再次输入密码"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              style={{ height: 48 }}
              onPressEnter={handleRegister}
            />
          </div>

          <Button
            type="primary"
            size="large"
            block
            loading={submitting}
            onClick={handleRegister}
            style={{
              height: 48,
              fontSize: 16,
              fontWeight: 600,
              marginTop: 4,
              boxShadow: "0 10px 24px rgba(24, 144, 255, 0.22)",
            }}
          >
            注册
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
          已有账号？{" "}
          <Link to="/login" style={{ fontWeight: 600 }}>
            立即登录
          </Link>
        </div>
      </Card>
    </div>
  );
}