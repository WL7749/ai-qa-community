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
  LikeFilled,
  StarOutlined,
  StarFilled,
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
      const res = await api.get(`/questions/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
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

      setAnswers((prev) => [
        {
          ...res.data,
          like_count: res.data.like_count ?? 0,
          liked_by_me: false,
          favorited_by_me: false,
        },
        ...prev,
      ]);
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

    const tempId = `temp-ai-${Date.now()}`;
    let aiTempAnswer = {
      id: tempId,
      content: "",
      is_ai: true,
      created_at: new Date().toISOString(),
    };

    const removeTempAnswer = () => {
      setAnswers((prev) => prev.filter((a) => a.id !== tempId));
    };

    const processSseLine = (line) => {
      if (!line.startsWith("data: ")) return;

      const jsonStr = line.slice(6).trim();
      if (!jsonStr) return;

      const data = JSON.parse(jsonStr);

      if (data.type === "token") {
        aiTempAnswer = { ...aiTempAnswer, content: aiTempAnswer.content + data.content };
        setAnswers((prev) => {
          const next = [...prev];
          const idx = next.findIndex((a) => a.id === tempId);
          if (idx !== -1) {
            next[idx] = { ...aiTempAnswer };
          }
          return next;
        });
      }

      if (data.type === "done") {
        setAnswers((prev) => {
          const next = [...prev];
          const idx = next.findIndex((a) => a.id === tempId);
          if (idx !== -1) {
            next[idx] = {
              ...aiTempAnswer,
              id: data.answer_id,
              content: data.content,
              like_count: 0,
              liked_by_me: false,
              favorited_by_me: false,
            };
          }
          return next.sort((a, b) => (b.like_count ?? 0) - (a.like_count ?? 0));
        });
        message.success("AI 回答生成完成");
      }

      if (data.type === "error") {
        throw new Error(data.message || "AI 回答失败");
      }
    };

    const processSseBuffer = (rawBuffer, flush = false) => {
      const normalized = rawBuffer.replace(/\r\n/g, "\n");
      const lines = normalized.split("\n");
      const remaining = flush ? "" : lines.pop() || "";

      for (const line of lines) {
        processSseLine(line);
      }

      return remaining;
    };

    try {
      setAiSubmitting(true);
      setAnswers((prev) => [aiTempAnswer, ...prev]);

      const response = await fetch(
        `${api.defaults.baseURL}/questions/${id}/answers/stream`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        let detail = "流式请求失败";
        try {
          const err = await response.json();
          detail = err.detail || detail;
        } catch {
          // ignore parse errors
        }
        throw new Error(detail);
      }

      if (!response.body) {
        throw new Error("浏览器不支持流式响应");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();

        if (value) {
          buffer += decoder.decode(value, { stream: !done });
        }

        buffer = processSseBuffer(buffer, done);

        if (done) break;
      }
    } catch (error) {
      removeTempAnswer();
      message.error(error.message || "AI 回答生成失败");
    } finally {
      setAiSubmitting(false);
    }
  };

  const updateAnswerState = (answerId, updates) => {
    setAnswers((prev) =>
      [...prev]
        .map((a) => (a.id === answerId ? { ...a, ...updates } : a))
        .sort((a, b) => (b.like_count ?? 0) - (a.like_count ?? 0))
    );
  };

  const handleLike = async (answerId) => {
    if (!token) {
      message.warning("请先登录后再点赞");
      return;
    }

    try {
      const res = await api.post(
        `/answers/${answerId}/vote`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      updateAnswerState(answerId, {
        liked_by_me: res.data.liked,
        like_count: res.data.like_count,
      });
      message.success(res.data.msg);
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
      const res = await api.post(
        `/answers/${answerId}/favorite`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      updateAnswerState(answerId, {
        favorited_by_me: res.data.favorited,
        favorite_count: res.data.favorite_count,
      });
      message.success(res.data.msg);
    } catch (error) {
      message.error("收藏失败");
    }
  };

  const renderAnswerActions = (a) => {
    const isTemp = String(a.id).startsWith("temp-ai-");

    return (
      <div style={{ marginTop: 12, display: "flex", gap: 12, justifyContent: "center" }}>
        <Button
          icon={a.liked_by_me ? <LikeFilled /> : <LikeOutlined />}
          type={a.liked_by_me ? "primary" : "default"}
          disabled={isTemp}
          onClick={() => handleLike(a.id)}
        >
          {a.liked_by_me ? "已点赞" : "点赞"}（{a.like_count ?? 0}）
        </Button>
        <Button
          icon={a.favorited_by_me ? <StarFilled /> : <StarOutlined />}
          type={a.favorited_by_me ? "primary" : "default"}
          disabled={isTemp}
          onClick={() => handleFavorite(a.id)}
        >
          {a.favorited_by_me ? "已收藏" : "收藏"}
        </Button>
      </div>
    );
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

                  {renderAnswerActions(a)}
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

                  {renderAnswerActions(a)}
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