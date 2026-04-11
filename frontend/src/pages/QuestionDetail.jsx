import { useEffect, useState } from "react";
import {
  Card,
  Typography,
  Button,
  Input,
  List,
  Space,
  Tag,
  Empty,
  message,
  Divider,
} from "antd";
import {
  RobotOutlined,
  UserOutlined,
  MessageOutlined,
  LikeOutlined,
  StarOutlined,
  SendOutlined,
} from "@ant-design/icons";
import { useParams } from "react-router-dom";
import api from "../api";

const { Title, Paragraph, Text } = Typography;

export default function QuestionDetail() {
  const { id } = useParams();
  const token = localStorage.getItem("token");

  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [comments, setComments] = useState([]);
  const [answerContent, setAnswerContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [aiSubmitting, setAiSubmitting] = useState(false);

  const fetchDetail = async () => {
    try {
      const res = await api.get(`/questions/${id}`);
      setQuestion(res.data);
      setAnswers(res.data.answers || []);
      setComments(res.data.comments || []);
    } catch (error) {
      message.error("获取问题详情失败");
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const handleSubmitAnswer = async () => {
    if (!token) {
      message.warning("请先登录后再回答");
      return;
    }

    if (!answerContent.trim()) {
      message.warning("请输入回答内容");
      return;
    }

    try {
      setSubmitting(true);

      const res = await api.post(
        `/questions/${id}/answers`,
        {
          content: answerContent,
          use_ai: false,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setAnswers((prev) => [res.data, ...prev]);
      setAnswerContent("");
      message.success("回答提交成功");
    } catch (error) {
      message.error("回答提交失败");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAiAnswer = async () => {
  if (!token) {
    message.warning("请先登录后再使用 AI 回答");
    return;
  }

  try {
    setAiSubmitting(true);

    const response = await fetch(`http://localhost:8000/questions/${id}/answers/stream`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok || !response.body) {
      throw new Error("流式请求失败");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");

    let aiTempAnswer = {
      id: `temp-ai-${Date.now()}`,
      content: "",
      is_ai: true,
      created_at: new Date().toISOString(),
    };

    // 先把一个空的 AI 回答卡片插进去
    setAnswers((prev) => [aiTempAnswer, ...prev]);

    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split("\n\n");
      buffer = events.pop() || "";

      for (const event of events) {
        if (!event.startsWith("data: ")) continue;

        const jsonStr = event.replace("data: ", "").trim();
        if (!jsonStr) continue;

        const data = JSON.parse(jsonStr);

        if (data.type === "token") {
          aiTempAnswer.content += data.content;

          setAnswers((prev) => {
            const next = [...prev];
            const idx = next.findIndex((a) => a.id === aiTempAnswer.id);
            if (idx !== -1) {
              next[idx] = { ...aiTempAnswer };
            }
            return next;
          });
        }

        if (data.type === "done") {
          setAnswers((prev) => {
            const next = [...prev];
            const idx = next.findIndex((a) => a.id === aiTempAnswer.id);
            if (idx !== -1) {
              next[idx] = {
                ...aiTempAnswer,
                id: data.answer_id,
                content: data.content,
              };
            }
            return next;
          });

          message.success("AI 回答生成完成");
        }

        if (data.type === "error") {
          throw new Error(data.message || "AI 回答失败");
        }
      }
    }
  } catch (error) {
    message.error(error.message || "AI 回答生成失败");
  } finally {
    setAiSubmitting(false);
  }
};

  const handleLike = async (answerId) => {
    if (!token) {
      message.warning("请先登录后再点赞");
      return;
    }

    try {
      await api.post(
        `/answers/${answerId}/vote`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      message.success("点赞成功");
    } catch (error) {
      message.error("点赞失败");
    }
  };

  const handleFavorite = async (answerId) => {
    if (!token) {
      message.warning("请先登录后再收藏");
      return;
    }

    try {
      await api.post(
        `/answers/${answerId}/favorite`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      message.success("收藏成功");
    } catch (error) {
      message.error("收藏失败");
    }
  };

  if (!question) return null;

  const aiAnswers = answers.filter((a) => a.is_ai);
  const userAnswers = answers.filter((a) => !a.is_ai);

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 1100,
        margin: "0 auto",
        padding: "10px 0 40px",
      }}
    >
      {/* 问题主卡片 */}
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
          padding: "34px 30px",
          textAlign: "center",
        }}
      >
        <Tag
          color="blue"
          style={{
            borderRadius: 10,
            padding: "4px 12px",
            marginBottom: 14,
            fontSize: 13,
          }}
        >
          问题详情
        </Tag>

        <Title level={2} style={{ marginBottom: 14 }}>
          {question.title || "问题详情"}
        </Title>

        <Paragraph
          style={{
            fontSize: 17,
            color: "#334155",
            lineHeight: 2,
            marginBottom: 10,
            whiteSpace: "pre-wrap",
          }}
        >
          {question.content}
        </Paragraph>

        <Text style={{ color: "#94a3b8", fontSize: 14 }}>
          发布时间：{question.created_at ? String(question.created_at).replace("T", " ").slice(0, 19) : "未知"}
        </Text>
      </Card>

      {/* 回答输入区 */}
      <Card
        style={{
          borderRadius: 22,
          border: "1px solid #eef2f7",
          boxShadow: "0 10px 28px rgba(15, 23, 42, 0.05)",
          marginBottom: 28,
        }}
        bodyStyle={{ padding: "28px 24px", textAlign: "center" }}
      >
        <Title level={3} style={{ marginBottom: 8 }}>
          参与回答
        </Title>
        <Text style={{ color: "#64748b", fontSize: 15 }}>
          你可以自己回答，也可以让 AI 帮你生成回答
        </Text>

        <div style={{ maxWidth: 760, margin: "22px auto 0" }}>
          <Input.TextArea
            rows={6}
            placeholder="写下你的回答内容..."
            value={answerContent}
            onChange={(e) => setAnswerContent(e.target.value)}
            style={{
              borderRadius: 16,
              textAlign: "center",
              fontSize: 16,
              marginBottom: 16,
            }}
          />

          <Space size="middle" wrap>
            <Button
              type="primary"
              icon={<SendOutlined />}
              size="large"
              loading={submitting}
              onClick={handleSubmitAnswer}
              style={{
                borderRadius: 12,
                minWidth: 140,
                fontWeight: 600,
              }}
            >
              提交回答
            </Button>

            <Button
              icon={<RobotOutlined />}
              size="large"
              loading={aiSubmitting}
              onClick={handleAiAnswer}
              style={{
                borderRadius: 12,
                minWidth: 140,
                fontWeight: 600,
              }}
            >
              AI 回答
            </Button>
          </Space>
        </div>
      </Card>

      {/* AI 回答区 */}
      <Card
        style={{
          borderRadius: 22,
          border: "1px solid #eef2f7",
          boxShadow: "0 10px 28px rgba(15, 23, 42, 0.05)",
          marginBottom: 28,
        }}
        bodyStyle={{ padding: "26px 22px" }}
      >
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <Space align="center">
            <RobotOutlined style={{ fontSize: 22, color: "#1677ff" }} />
            <Title level={3} style={{ margin: 0 }}>
              AI 回答
            </Title>
          </Space>
          <Text style={{ color: "#64748b" }}>
            由 AI 自动生成的回答内容
          </Text>
        </div>

        <Divider style={{ marginTop: 10, marginBottom: 20 }} />

        {aiAnswers.length === 0 ? (
          <Empty description="暂无 AI 回答" />
        ) : (
          <List
            dataSource={aiAnswers}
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
                  bodyStyle={{ padding: "24px 20px" }}
                >
                  <Tag color="blue" style={{ marginBottom: 12 }}>
                    AI 回答
                  </Tag>

                  <Paragraph
                    style={{
                      marginBottom: 16,
                      fontSize: 15,
                      color: "#334155",
                      lineHeight: 1.9,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {a.content || "AI 正在思考中..."}
                  </Paragraph>

                  <Space>
                    <div style={{ marginTop: 12, display: "flex", gap: 12 }}>
                     <Button onClick={() => handleLike(a.id)}>
                        👍 点赞（{a.like_count ?? 0}）
                     </Button>
                    <Button
                      icon={<StarOutlined />}
                      onClick={() => handleFavorite(a.id)}
                    >
                      收藏
                    </Button>
                    </div>
                  </Space>
                </Card>
              </List.Item>
            )}
          />
        )}
      </Card>

      {/* 用户回答区 */}
      <Card
        style={{
          borderRadius: 22,
          border: "1px solid #eef2f7",
          boxShadow: "0 10px 28px rgba(15, 23, 42, 0.05)",
          marginBottom: 28,
        }}
        bodyStyle={{ padding: "26px 22px" }}
      >
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <Space align="center">
            <UserOutlined style={{ fontSize: 22, color: "#16a34a" }} />
            <Title level={3} style={{ margin: 0 }}>
              用户回答
            </Title>
          </Space>
          <Text style={{ color: "#64748b" }}>
            社区用户提交的回答内容
          </Text>
        </div>

        <Divider style={{ marginTop: 10, marginBottom: 20 }} />

        {userAnswers.length === 0 ? (
          <Empty description="暂无用户回答" />
        ) : (
          <List
            dataSource={userAnswers}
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
                  bodyStyle={{ padding: "24px 20px" }}
                >
                  <Tag color="green" style={{ marginBottom: 12 }}>
                    用户回答
                  </Tag>

                  <Paragraph
                    style={{
                      marginBottom: 16,
                      fontSize: 15,
                      color: "#334155",
                      lineHeight: 1.9,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {a.content}
                  </Paragraph>

                  <Space>
                    <div style={{ marginTop: 12, display: "flex", gap: 12 }}>
                    <Button onClick={() => handleLike(a.id)}>
                    👍 点赞（{a.like_count ?? 0}）
                    </Button>
                    <Button
                      icon={<StarOutlined />}
                      onClick={() => handleFavorite(a.id)}
                    >
                      收藏
                    </Button>
                    </div>
                  </Space>
                </Card>
              </List.Item>
            )}
          />
        )}
      </Card>

      {/* 评论区 */}
      <Card
        style={{
          borderRadius: 22,
          border: "1px solid #eef2f7",
          boxShadow: "0 10px 28px rgba(15, 23, 42, 0.05)",
        }}
        bodyStyle={{ padding: "26px 22px" }}
      >
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <Space align="center">
            <MessageOutlined style={{ fontSize: 22, color: "#f97316" }} />
            <Title level={3} style={{ margin: 0 }}>
              评论区
            </Title>
          </Space>
          <Text style={{ color: "#64748b" }}>
            查看社区用户对该问题的评论
          </Text>
        </div>

        <Divider style={{ marginTop: 10, marginBottom: 20 }} />

        {comments.length === 0 ? (
          <Empty description="暂无评论" />
        ) : (
          <List
            dataSource={comments}
            renderItem={(c) => (
              <List.Item>
                <Card
                  style={{
                    width: "100%",
                    borderRadius: 18,
                    boxShadow: "0 8px 22px rgba(15, 23, 42, 0.04)",
                    border: "1px solid #f1f5f9",
                    textAlign: "center",
                  }}
                  bodyStyle={{ padding: "20px 18px" }}
                >
                  <Text
                    strong
                    style={{
                      display: "block",
                      marginBottom: 10,
                      color: "#0f172a",
                    }}
                  >
                    {c.username || "匿名用户"}
                  </Text>

                  <Paragraph
                    style={{
                      marginBottom: 10,
                      fontSize: 15,
                      color: "#334155",
                      lineHeight: 1.8,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {c.content}
                  </Paragraph>

                  <Text style={{ color: "#94a3b8", fontSize: 13 }}>
                    {c.created_at ? String(c.created_at).replace("T", " ").slice(0, 19) : "未知时间"}
                  </Text>
                </Card>
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
}