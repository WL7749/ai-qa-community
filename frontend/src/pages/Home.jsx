import { useState, useEffect } from "react";
import {
  Input,
  Card,
  Pagination,
  message,
  Button,
  Space,
  Empty,
  Typography,
  Divider,
} from "antd";
import {
  LikeOutlined,
  LikeFilled,
  MessageOutlined,
  StarOutlined,
  StarFilled,
  FireOutlined,
  HistoryOutlined,
  SearchOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import api from "../api";

const { Title, Paragraph, Text } = Typography;

export default function Home() {
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [submittedQuestions, setSubmittedQuestions] = useState([]);
  const [newContent, setNewContent] = useState("");
  const [commentInputs, setCommentInputs] = useState({});
  const [searchKeyword, setSearchKeyword] = useState("");
  const [currentKeyword, setCurrentKeyword] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 5;

  const token = localStorage.getItem("token");

  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const fetchQuestions = async (keyword = "") => {
    try {
      const res = await api.get("/questions", {
        params: keyword ? { keyword } : {},
        headers: authHeaders,
      });

      const allQuestions = Array.isArray(res.data) ? res.data : [];
      setTotal(allQuestions.length);
      setQuestions(allQuestions.slice((page - 1) * pageSize, page * pageSize));
    } catch (error) {
      message.error("获取问题列表失败");
    }
  };

  useEffect(() => {
    fetchQuestions(currentKeyword);
  }, [page, currentKeyword]);

  const handleSearch = () => {
    setPage(1);
    setCurrentKeyword(searchKeyword.trim());
  };

  const handleResetSearch = () => {
    setSearchKeyword("");
    setCurrentKeyword("");
    setPage(1);
  };

  const handleSubmit = async () => {
    if (!newContent.trim()) {
      message.warning("请输入问题内容");
      return;
    }

    if (!token) {
      message.warning("请先登录后再提问");
      navigate("/login");
      return;
    }

    try {
      const res = await api.post(
        "/questions",
        { content: newContent },
        { headers: authHeaders }
      );

      const newQuestion = res.data;
      setSubmittedQuestions((prev) => [newQuestion, ...prev]);
      setNewContent("");
      message.success("提问成功");

      fetchQuestions(currentKeyword);
    } catch (error) {
      message.error("提问失败");
    }
  };

  const updateQuestionState = (itemId, updates) => {
    const updater = (list) =>
      list.map((q) => (q.id === itemId ? { ...q, ...updates } : q));
    setQuestions(updater);
    setSubmittedQuestions(updater);
  };

  const handleLike = async (itemId) => {
    if (!token) {
      message.warning("请先登录后再点赞");
      navigate("/login");
      return;
    }

    try {
      const res = await api.post(
        `/questions/${itemId}/like`,
        {},
        { headers: authHeaders }
      );
      updateQuestionState(itemId, {
        liked_by_me: res.data.liked,
        like_count: res.data.like_count,
      });
      message.success(res.data.msg);
    } catch (error) {
      const msg = error?.response?.data?.detail || "点赞失败";
      message.error(msg);
    }
  };

  const handleFavorite = async (itemId) => {
    if (!token) {
      message.warning("请先登录后再收藏");
      navigate("/login");
      return;
    }

    try {
      const res = await api.post(
        `/questions/${itemId}/favorite`,
        {},
        { headers: authHeaders }
      );
      updateQuestionState(itemId, {
        favorited_by_me: res.data.favorited,
        favorite_count: res.data.favorite_count,
      });
      message.success(res.data.msg);
    } catch (error) {
      message.error("收藏失败");
    }
  };

  const handleCommentChange = (id, value) => {
    setCommentInputs((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  const handleCommentSubmit = async (id) => {
    const content = commentInputs[id];

    if (!content || !content.trim()) {
      message.warning("请输入评论内容");
      return;
    }

    if (!token) {
      message.warning("请先登录后再评论");
      navigate("/login");
      return;
    }

    try {
      await api.post(
        `/questions/${id}/comments`,
        { content },
        { headers: authHeaders }
      );
      message.success("评论成功");
      setCommentInputs((prev) => ({
        ...prev,
        [id]: "",
      }));
      fetchQuestions(currentKeyword);
    } catch (error) {
      message.error("评论失败");
    }
  };

  const highlightText = (text, keyword) => {
    if (!text) return "";
    if (!keyword) return text;

    const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = text.split(new RegExp(`(${escapedKeyword})`, "gi"));

    return parts.map((part, index) =>
      part.toLowerCase() === keyword.toLowerCase() ? (
        <span
          key={index}
          style={{
            backgroundColor: "#fff3bf",
            color: "#d9480f",
            padding: "0 4px",
            borderRadius: 6,
            fontWeight: 700,
          }}
        >
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  const renderQuestionCard = (q, isHistory = false) => (
    <Card
      key={q.id}
      hoverable
      style={{
        borderRadius: 18,
        marginBottom: 20,
        border: "1px solid #eef2f7",
        boxShadow: "0 10px 28px rgba(15, 23, 42, 0.05)",
        textAlign: "center",
      }}
      bodyStyle={{
        padding: "28px 26px",
      }}
    >
      <div
        style={{
          fontSize: 18,
          lineHeight: 2,
          color: "#0f172a",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          marginBottom: 18,
          fontWeight: 500,
        }}
      >
        {highlightText(q.content, currentKeyword)}
      </div>

      <div
        style={{
          marginBottom: 14,
          color: "#64748b",
          fontSize: 14,
        }}
      >
        用户：{highlightText(q.username || "匿名用户", currentKeyword)} ·{" "}
        {q.created_at
          ? String(q.created_at).replace("T", " ").slice(0, 19)
          : isHistory
          ? "刚刚发布"
          : "社区内容"}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: 24,
          flexWrap: "wrap",
          marginBottom: 18,
          color: "#475569",
          fontSize: 14,
        }}
      >
        <span>回答数：{q.answer_count ?? 0}</span>
        <span>点赞数：{q.like_count ?? 0}</span>
        <span>评论数：{q.comment_count ?? 0}</span>
        <span>收藏数：{q.favorite_count ?? 0}</span>
      </div>

      <Space size="middle" wrap style={{ marginBottom: 18 }}>
        <Button
          icon={q.liked_by_me ? <LikeFilled /> : <LikeOutlined />}
          type={q.liked_by_me ? "primary" : "default"}
          size="middle"
          style={{ borderRadius: 10 }}
          onClick={() => handleLike(q.id)}
        >
          {q.liked_by_me ? "已点赞" : "点赞"}（{q.like_count ?? 0}）
        </Button>

        <Button
          icon={<MessageOutlined />}
          size="middle"
          style={{ borderRadius: 10 }}
          onClick={() => navigate(`/question/${q.id}`)}
        >
          详情回答
        </Button>

        <Button
          icon={q.favorited_by_me ? <StarFilled /> : <StarOutlined />}
          type={q.favorited_by_me ? "primary" : "default"}
          size="middle"
          style={{ borderRadius: 10 }}
          onClick={() => handleFavorite(q.id)}
        >
          {q.favorited_by_me ? "已收藏" : "收藏"}（{q.favorite_count ?? 0}）
        </Button>
      </Space>

      <div
        style={{
          width: "100%",
          maxWidth: 560,
          margin: "0 auto",
        }}
      >
        <Input.TextArea
          rows={3}
          placeholder="写下你的评论..."
          value={commentInputs[q.id] || ""}
          onChange={(e) => handleCommentChange(q.id, e.target.value)}
          style={{
            marginBottom: 12,
            textAlign: "center",
            fontSize: 15,
            borderRadius: 12,
          }}
        />
        <Button
          type="primary"
          style={{ borderRadius: 10, paddingInline: 28 }}
          onClick={() => handleCommentSubmit(q.id)}
        >
          评论
        </Button>
      </div>
    </Card>
  );

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 1180,
        margin: "0 auto",
        padding: "30px 18px 60px",
      }}
    >
      <Card
        style={{
          borderRadius: 26,
          border: "none",
          boxShadow: "0 18px 50px rgba(15, 23, 42, 0.08)",
          background:
            "linear-gradient(135deg, #ffffff 0%, #f8fbff 55%, #eef6ff 100%)",
          marginBottom: 34,
          overflow: "hidden",
        }}
        bodyStyle={{
          padding: "50px 28px",
          textAlign: "center",
        }}
      >
        <Title
          level={2}
          style={{
            marginBottom: 10,
            fontWeight: 700,
            color: "#0f172a",
          }}
        >
          AI 智能问答社区
        </Title>

        <Paragraph
          style={{
            fontSize: 17,
            color: "#475569",
            marginBottom: 30,
          }}
        >
          遇到问题，立即提问，让 AI 和社区一起回答你
        </Paragraph>

        <div
          style={{
            width: "100%",
            maxWidth: 820,
            margin: "0 auto",
          }}
        >
          <Input.TextArea
            placeholder="请输入你的问题内容..."
            rows={6}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            style={{
              fontSize: 17,
              borderRadius: 18,
              textAlign: "center",
              padding: 18,
              marginBottom: 18,
              boxShadow: "0 8px 24px rgba(59, 130, 246, 0.06)",
            }}
          />

          <Button
            type="primary"
            size="large"
            onClick={handleSubmit}
            style={{
              height: 48,
              minWidth: 180,
              borderRadius: 14,
              fontSize: 16,
              fontWeight: 600,
              boxShadow: "0 10px 24px rgba(24, 144, 255, 0.25)",
            }}
          >
            提交问题
          </Button>
        </div>
      </Card>

      <Card
        style={{
          borderRadius: 22,
          border: "1px solid #eef2f7",
          boxShadow: "0 10px 30px rgba(15, 23, 42, 0.05)",
          marginBottom: 28,
        }}
        bodyStyle={{ padding: "28px 24px" }}
      >
        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <Space align="center">
            <HistoryOutlined style={{ fontSize: 22, color: "#2563eb" }} />
            <Title level={3} style={{ margin: 0 }}>
              我的提问记录
            </Title>
          </Space>
          <Text style={{ color: "#64748b", fontSize: 15 }}>
            你刚刚提交的问题会优先展示在这里
          </Text>
        </div>

        <Divider style={{ marginTop: 8, marginBottom: 24 }} />

        {submittedQuestions.length === 0 ? (
          <Empty description="你还没有提交过问题" />
        ) : (
          submittedQuestions.map((q) => renderQuestionCard(q, true))
        )}
      </Card>

      <Card
        style={{
          borderRadius: 22,
          border: "1px solid #eef2f7",
          boxShadow: "0 10px 30px rgba(15, 23, 42, 0.05)",
        }}
        bodyStyle={{ padding: "28px 24px" }}
      >
        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <Space align="center">
            <FireOutlined style={{ fontSize: 22, color: "#f97316" }} />
            <Title level={3} style={{ margin: 0 }}>
              社区问题
            </Title>
          </Space>
          <Text style={{ color: "#64748b", fontSize: 15 }}>
            浏览社区中大家正在讨论的问题
          </Text>
        </div>

        <Divider style={{ marginTop: 8, marginBottom: 24 }} />

        <div
          style={{
            maxWidth: 760,
            margin: "0 auto 28px",
            textAlign: "center",
          }}
        >
          <Input
            size="large"
            placeholder="搜索问题内容..."
            prefix={<SearchOutlined />}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onPressEnter={handleSearch}
            style={{
              height: 46,
              borderRadius: 14,
              marginBottom: 14,
            }}
          />

          <Space wrap>
            <Button
              type="primary"
              icon={<SearchOutlined />}
              onClick={handleSearch}
              style={{ borderRadius: 10 }}
            >
              搜索
            </Button>

            <Button
              icon={<ReloadOutlined />}
              onClick={handleResetSearch}
              style={{ borderRadius: 10 }}
            >
              清空搜索
            </Button>
          </Space>

          {currentKeyword && (
            <div style={{ marginTop: 14 }}>
              <Text style={{ color: "#64748b" }}>当前搜索关键词：</Text>
              <Text strong style={{ color: "#1677ff", marginLeft: 6 }}>
                {currentKeyword}
              </Text>
            </div>
          )}
        </div>

        {questions.length === 0 ? (
          <Empty description={currentKeyword ? "没有搜索到相关问题" : "暂无社区问题"} />
        ) : (
          <>
            {questions.map((q) => renderQuestionCard(q, false))}

            <Pagination
              current={page}
              pageSize={pageSize}
              total={total}
              onChange={(p) => setPage(p)}
              style={{
                textAlign: "center",
                marginTop: 30,
              }}
            />
          </>
        )}
      </Card>
    </div>
  );
}