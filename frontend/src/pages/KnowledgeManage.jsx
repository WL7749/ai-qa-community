import { useEffect, useState } from "react";
import {
  Card,
  Typography,
  Upload,
  Button,
  List,
  Empty,
  message,
  Space,
  Tag,
  Popconfirm,
} from "antd";
import {
  UploadOutlined,
  DeleteOutlined,
  FileTextOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FileExcelOutlined,
  FolderOpenOutlined,
} from "@ant-design/icons";
import api from "../api";

const { Title, Paragraph, Text } = Typography;

export default function KnowledgeManage() {
  const token = localStorage.getItem("token");
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  const authHeaders = token
    ? { Authorization: `Bearer ${token}` }
    : {};

  const fetchFiles = async () => {
    try {
      const res = await api.get("/knowledge", {
        headers: authHeaders,
      });
      setFiles(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      message.error("获取知识库文件列表失败");
    }
  };

  useEffect(() => {
    if (token) {
      fetchFiles();
    }
  }, []);

  const beforeUpload = (file) => {
    const allowedTypes = [".md", ".docx", ".xlsx", ".pdf"];
    const lowerName = file.name.toLowerCase();
    const isAllowed = allowedTypes.some((ext) => lowerName.endsWith(ext));

    if (!isAllowed) {
      message.error("仅支持上传 .md、.docx、.xlsx、.pdf 文件");
      return Upload.LIST_IGNORE;
    }

    return true;
  };

  const handleUpload = async ({ file }) => {
    if (!token) {
      message.warning("请先登录后再上传知识库文件");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);

      await api.post("/knowledge/upload", formData, {
        headers: {
          ...authHeaders,
          "Content-Type": "multipart/form-data",
        },
      });

      message.success("知识库文件上传成功");
      fetchFiles();
    } catch (error) {
      message.error("上传失败");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!token) {
      message.warning("请先登录后再删除知识库文件");
      return;
    }

    try {
      await api.delete(`/knowledge/${id}`, {
        headers: authHeaders,
      });
      message.success("删除成功");
      fetchFiles();
    } catch (error) {
      message.error("删除失败");
    }
  };

  const getFileIcon = (filename = "") => {
    const name = filename.toLowerCase();

    if (name.endsWith(".pdf")) {
      return <FilePdfOutlined style={{ color: "#ef4444", fontSize: 20 }} />;
    }
    if (name.endsWith(".docx")) {
      return <FileWordOutlined style={{ color: "#2563eb", fontSize: 20 }} />;
    }
    if (name.endsWith(".xlsx")) {
      return <FileExcelOutlined style={{ color: "#16a34a", fontSize: 20 }} />;
    }
    return <FileTextOutlined style={{ color: "#64748b", fontSize: 20 }} />;
  };

  const getFileTag = (filename = "") => {
    const name = filename.toLowerCase();

    if (name.endsWith(".pdf")) return <Tag color="red">PDF</Tag>;
    if (name.endsWith(".docx")) return <Tag color="blue">DOCX</Tag>;
    if (name.endsWith(".xlsx")) return <Tag color="green">XLSX</Tag>;
    if (name.endsWith(".md")) return <Tag color="default">MD</Tag>;
    return <Tag>FILE</Tag>;
  };

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 1120,
        margin: "0 auto",
        padding: "10px 0 40px",
      }}
    >
      {/* 顶部说明区 */}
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
          padding: "36px 28px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 74,
            height: 74,
            margin: "0 auto 16px",
            borderRadius: 22,
            background: "linear-gradient(135deg, #1677ff 0%, #69b1ff 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 12px 28px rgba(22, 119, 255, 0.28)",
          }}
        >
          <FolderOpenOutlined style={{ fontSize: 32, color: "#fff" }} />
        </div>

        <Title level={2} style={{ marginBottom: 10 }}>
          知识库管理
        </Title>

        <Paragraph
          style={{
            color: "#64748b",
            fontSize: 15,
            maxWidth: 680,
            margin: "0 auto 24px",
          }}
        >
          支持上传和管理 .md、.docx、.xlsx、.pdf 文件，用于扩展社区知识内容与 AI 问答能力
        </Paragraph>

        <Upload
          customRequest={handleUpload}
          showUploadList={false}
          beforeUpload={beforeUpload}
          accept=".md,.docx,.xlsx,.pdf"
        >
          <Button
            type="primary"
            icon={<UploadOutlined />}
            size="large"
            loading={uploading}
            style={{
              height: 48,
              minWidth: 190,
              borderRadius: 14,
              fontSize: 16,
              fontWeight: 600,
              boxShadow: "0 10px 24px rgba(24, 144, 255, 0.22)",
            }}
          >
            上传知识库文件
          </Button>
        </Upload>
      </Card>

      {/* 文件列表 */}
      <Card
        style={{
          borderRadius: 22,
          border: "1px solid #eef2f7",
          boxShadow: "0 10px 28px rgba(15, 23, 42, 0.05)",
        }}
        bodyStyle={{ padding: "26px 22px" }}
      >
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <Title level={3} style={{ marginBottom: 6 }}>
            已上传文件
          </Title>
          <Text style={{ color: "#64748b" }}>
            在这里查看并删除当前知识库中的文件
          </Text>
        </div>

        {files.length === 0 ? (
          <Empty description="暂无知识库文件" />
        ) : (
          <List
            dataSource={files}
            renderItem={(item) => (
              <List.Item>
                <Card
                  hoverable
                  style={{
                    width: "100%",
                    borderRadius: 18,
                    boxShadow: "0 8px 22px rgba(15, 23, 42, 0.04)",
                    border: "1px solid #f1f5f9",
                  }}
                  bodyStyle={{
                    padding: "20px 18px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 16,
                      flexWrap: "wrap",
                    }}
                  >
                    <Space size="middle" wrap>
                      {getFileIcon(item.filename)}
                      <div>
                        <div
                          style={{
                            fontSize: 16,
                            fontWeight: 600,
                            color: "#0f172a",
                            marginBottom: 6,
                          }}
                        >
                          {item.filename}
                        </div>
                        <Space wrap>
                          {getFileTag(item.filename)}
                          <Text style={{ color: "#94a3b8", fontSize: 13 }}>
                            {item.created_at
                              ? String(item.created_at).replace("T", " ").slice(0, 19)
                              : "未知时间"}
                          </Text>
                        </Space>
                      </div>
                    </Space>

                    <Popconfirm
                      title="确认删除这个文件吗？"
                      okText="确认"
                      cancelText="取消"
                      onConfirm={() => handleDelete(item.id)}
                    >
                      <Button
                        danger
                        icon={<DeleteOutlined />}
                        style={{ borderRadius: 10 }}
                      >
                        删除
                      </Button>
                    </Popconfirm>
                  </div>
                </Card>
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
}