import { useEffect, useState } from "react";
import { Card, List, Typography, Empty, Row, Col, Statistic, message, Tag } from "antd";
import {
  UserOutlined,
  MessageOutlined,
  StarOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import api from "../api";

const { Title, Paragraph, Text } = Typography;

export default function Profile() {
  const token = localStorage.getItem("token");

  const [user, setUser] = useState({
    username: "",
    questions: [],
    answers: [],
    favorites: [],
  });

  const fetchProfile = async () => {
    try {
      const res = await api.get("/users/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser({
        username: res.data.username || "",
        questions: res.data.questions || [],
        answers: res.data.answers || [],
        favorites: res.data.favorites || [],
      });
    } catch (error) {
      message.error("获取个人中心数据失败，请先登录");
    }
  };

  useEffect(() => {
    if (token) {
      fetchProfile();
    }
  }, []);

  const sectionCardStyle = {
    borderRadius: 22,
    border: "1px solid #eef2f7",
    boxShadow: "0 10px 28px rgba(15, 23, 42, 0.05)",
    marginBottom: 24,
  };

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 1180,
        margin: "0 auto",
        padding: "10px 0 30px",
      }}
    >
      {/* 顶部个人信息卡片 */}
      <Card
        style={{
          borderRadius: 26,
          border: "none",
          boxShadow: "0 18px 45px rgba(15, 23, 42, 0.08)",
          background:
            "linear-gradient(135deg, #ffffff 0%, #f8fbff 58%, #eef6ff 100%)",
          marginBottom: 28,
        }}
        bodyStyle={{
          padding: "34px 28px",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: 24,
              margin: "0 auto 16px",
              background: "linear-gradient(135deg, #1677ff 0%, #69b1ff 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 12px 28px rgba(22, 119, 255, 0.28)",
            }}
          >
            <UserOutlined style={{ fontSize: 34, color: "#fff" }} />
          </div>

          <Title level={2} style={{ marginBottom: 8 }}>
            {user.username || "未登录用户"}
          </Title>

          <Paragraph
            style={{
              color: "#64748b",
              fontSize: 15,
              maxWidth: 520,
              margin: "0 auto 28px",
            }}
          >
            在这里查看你的提问记录、回答内容与收藏信息，持续沉淀个人知识与社区互动轨迹
          </Paragraph>
        </div>

        <Row gutter={[16, 16]} justify="center">
          <Col xs={24} sm={8}>
            <Card
              bordered={false}
              style={{
                borderRadius: 18,
                background: "#ffffff",
                boxShadow: "0 10px 24px rgba(15, 23, 42, 0.04)",
              }}
            >
              <Statistic
                title="我的提问"
                value={user.questions.length}
                prefix={<FileTextOutlined />}
              />
            </Card>
          </Col>

          <Col xs={24} sm={8}>
            <Card
              bordered={false}
              style={{
                borderRadius: 18,
                background: "#ffffff",
                boxShadow: "0 10px 24px rgba(15, 23, 42, 0.04)",
              }}
            >
              <Statistic
                title="我的回答"
                value={user.answers.length}
                prefix={<MessageOutlined />}
              />
            </Card>
          </Col>

          <Col xs={24} sm={8}>
            <Card
              bordered={false}
              style={{
                borderRadius: 18,
                background: "#ffffff",
                boxShadow: "0 10px 24px rgba(15, 23, 42, 0.04)",
              }}
            >
              <Statistic
                title="我的收藏"
                value={user.favorites.length}
                prefix={<StarOutlined />}
              />
            </Card>
          </Col>
        </Row>
      </Card>

      {/* 我的提问 */}
      <Card style={sectionCardStyle} bodyStyle={{ padding: "26px 22px" }}>
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <Title level={3} style={{ marginBottom: 6 }}>
            我的提问
          </Title>
          <Text style={{ color: "#64748b" }}>
            这里展示你在社区中发布过的问题
          </Text>
        </div>

        {user.questions.length === 0 ? (
          <Empty description="暂无提问记录" />
        ) : (
          <List
            dataSource={user.questions}
            renderItem={(q) => (
              <List.Item>
                <Card
                  hoverable
                  style={{
                    width: "100%",
                    borderRadius: 18,
                    boxShadow: "0 8px 22px rgba(15, 23, 42, 0.04)",
                    border: "1px solid #f1f5f9",
                    textAlign: "center",
                  }}
                  bodyStyle={{ padding: "22px 18px" }}
                >
                  <Title level={5} style={{ marginBottom: 10 }}>
                    {q.title || "未命名问题"}
                  </Title>
                  <Paragraph style={{ marginBottom: 12, fontSize: 15, color: "#334155" }}>
                    {q.content || "暂无内容"}
                  </Paragraph>
                  <Tag color="blue">提问</Tag>
                </Card>
              </List.Item>
            )}
          />
        )}
      </Card>

      {/* 我的回答 */}
      <Card style={sectionCardStyle} bodyStyle={{ padding: "26px 22px" }}>
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <Title level={3} style={{ marginBottom: 6 }}>
            我的回答
          </Title>
          <Text style={{ color: "#64748b" }}>
            这里展示你在社区中参与过的回答内容
          </Text>
        </div>

        {user.answers.length === 0 ? (
          <Empty description="暂无回答记录" />
        ) : (
          <List
            dataSource={user.answers}
            renderItem={(a) => (
              <List.Item>
                <Card
                  hoverable
                  style={{
                    width: "100%",
                    borderRadius: 18,
                    boxShadow: "0 8px 22px rgba(15, 23, 42, 0.04)",
                    border: "1px solid #f1f5f9",
                    textAlign: "center",
                  }}
                  bodyStyle={{ padding: "22px 18px" }}
                >
                  <Paragraph style={{ marginBottom: 12, fontSize: 15, color: "#334155" }}>
                    {a.content || "暂无回答内容"}
                  </Paragraph>
                  <Tag color="green">回答</Tag>
                </Card>
              </List.Item>
            )}
          />
        )}
      </Card>

      {/* 我的收藏 */}
      <Card style={sectionCardStyle} bodyStyle={{ padding: "26px 22px" }}>
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <Title level={3} style={{ marginBottom: 6 }}>
            我的收藏
          </Title>
          <Text style={{ color: "#64748b" }}>
            这里展示你收藏过的优质内容
          </Text>
        </div>

        {user.favorites.length === 0 ? (
          <Empty description="暂无收藏记录" />
        ) : (
          <List
            dataSource={user.favorites}
            renderItem={(f) => (
              <List.Item>
                <Card
                  hoverable
                  style={{
                    width: "100%",
                    borderRadius: 18,
                    boxShadow: "0 8px 22px rgba(15, 23, 42, 0.04)",
                    border: "1px solid #f1f5f9",
                    textAlign: "center",
                  }}
                  bodyStyle={{ padding: "22px 18px" }}
                >
                  <Paragraph style={{ marginBottom: 12, fontSize: 15, color: "#334155" }}>
                    {f.answer?.content || "暂无收藏内容"}
                  </Paragraph>
                  <Tag color="gold">收藏</Tag>
                </Card>
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
}