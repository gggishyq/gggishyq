import { useEffect, useMemo, useState } from "react";
import { MessageCircle, Plus, ThumbsUp } from "lucide-react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { apiRequest } from "@/api/http";
import { useAuthStore } from "@/store/authStore";

type Topic = { id: string; name: string };
type Post = {
  id: string;
  topicId: string;
  author: { id: string; displayName: string };
  title: string;
  content: string;
  likeCount: number;
  commentCount: number;
  createdAt: string;
};

export default function Community() {
  const auth = useAuthStore();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topicId, setTopicId] = useState<string | "all">("all");
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  const [newOpen, setNewOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newTopic, setNewTopic] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentsFor, setCommentsFor] = useState<Post | null>(null);
  const [comments, setComments] = useState<
    Array<{ id: string; postId: string; author: { id: string; displayName: string }; content: string; createdAt: string }>
  >([]);
  const [commentText, setCommentText] = useState("");

  useEffect(() => {
    (async () => {
      const t = await apiRequest<{ topics: Topic[] }>("/api/community/topics", { auth: false });
      setTopics(t.topics);
      setNewTopic(t.topics[0]?.id ?? "");
    })();
  }, []);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (topicId !== "all") q.set("topicId", topicId);
      const data = await apiRequest<{ posts: Post[] }>(`/api/community/posts?${q.toString()}`, { auth: false });
      setPosts(data.posts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, [topicId]);

  const topicName = useMemo(() => {
    const t = topics.find((x) => x.id === topicId);
    return t?.name ?? "全部话题";
  }, [topics, topicId]);

  const openComments = async (post: Post) => {
    setCommentsFor(post);
    setCommentsOpen(true);
    const data = await apiRequest<{ comments: any[] }>(`/api/community/posts/${post.id}/comments`, { auth: false });
    setComments(data.comments);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur md:flex-row md:items-center md:justify-between">
        <div>
          <div className="display-font text-2xl font-bold">社区交流</div>
          <div className="mt-1 text-sm text-white/65">打卡、提问、挑战，让学习更有回声</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone="a0">{topicName}</Badge>
            <Badge tone="a1">{posts.length} 帖</Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setTopicId("all");
            }}
          >
            全部
          </Button>
          {topics.slice(0, 3).map((t) => (
            <Button key={t.id} variant="ghost" onClick={() => setTopicId(t.id)}>
              {t.name}
            </Button>
          ))}
          <Button
            onClick={() => {
              setError(null);
              if (!auth.user) {
                setError("登录后才能发帖");
                return;
              }
              setNewOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            发帖
          </Button>
        </div>
      </div>

      {error ? <div className="rounded-2xl border border-[rgba(var(--bad),0.35)] bg-[rgba(var(--bad),0.08)] px-5 py-4 text-sm">{error}</div> : null}

      {loading ? <div className="text-sm text-white/60">加载中…</div> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {posts.map((p) => (
          <Card key={p.id} className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{topics.find((t) => t.id === p.topicId)?.name ?? "话题"}</Badge>
                  <div className="text-xs text-white/55">{p.createdAt.slice(0, 10)}</div>
                </div>
                <div className="display-font mt-3 truncate text-lg font-bold">{p.title}</div>
                <div className="mt-2 max-h-20 overflow-hidden text-sm text-white/70">{p.content}</div>
                <div className="mt-3 text-xs text-white/55">by {p.author.displayName}</div>
              </div>
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    if (!auth.user) {
                      setError("登录后才能点赞");
                      return;
                    }
                    await apiRequest(`/api/community/posts/${p.id}/like`, { method: "POST" });
                    await loadPosts();
                  }}
                >
                  <ThumbsUp className="h-4 w-4" />
                  {p.likeCount}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => openComments(p)}>
                  <MessageCircle className="h-4 w-4" />
                  {p.commentCount}
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {!loading && posts.length === 0 ? <Card className="p-8 text-center text-white/60">暂无帖子</Card> : null}

      <Modal
        open={newOpen}
        title="发布帖子"
        onClose={() => setNewOpen(false)}
      >
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="text-xs font-medium text-white/70">话题</div>
            <div className="flex flex-wrap gap-2">
              {topics.map((t) => (
                <button
                  key={t.id}
                  className={`rounded-full border px-3 py-1 text-xs transition ${
                    newTopic === t.id ? "border-white/25 bg-white/10 text-white" : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10"
                  }`}
                  onClick={() => setNewTopic(t.id)}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-xs font-medium text-white/70">标题</div>
            <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="一句话说清你的问题/进展" />
          </div>
          <div className="space-y-2">
            <div className="text-xs font-medium text-white/70">内容</div>
            <textarea
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              className="min-h-32 w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/85 outline-none focus:border-white/20 focus:ring-2 focus:ring-[rgb(var(--a-0))]/25"
              placeholder="描述更具体一点：你在学什么？遇到什么卡点？"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNewOpen(false)}>
              取消
            </Button>
            <Button
              onClick={async () => {
                setError(null);
                try {
                  await apiRequest("/api/community/posts", {
                    method: "POST",
                    body: JSON.stringify({ topicId: newTopic, title: newTitle, content: newContent }),
                  });
                  setNewTitle("");
                  setNewContent("");
                  setNewOpen(false);
                  await loadPosts();
                } catch (e: any) {
                  setError(e?.error?.message ?? e?.message ?? "发帖失败");
                }
              }}
              disabled={!newTopic || !newTitle.trim() || !newContent.trim()}
            >
              发布
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={commentsOpen}
        title={commentsFor ? `评论：${commentsFor.title}` : "评论"}
        onClose={() => setCommentsOpen(false)}
        className="max-w-2xl"
      >
        <div className="space-y-3">
          <div className="space-y-2">
            {comments.map((c) => (
              <div key={c.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-center justify-between text-xs text-white/55">
                  <div>{c.author.displayName}</div>
                  <div>{c.createdAt.slice(0, 10)}</div>
                </div>
                <div className="mt-2 text-sm text-white/80">{c.content}</div>
              </div>
            ))}
            {comments.length === 0 ? <div className="text-sm text-white/60">暂无评论</div> : null}
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-xs font-medium text-white/70">发表评论</div>
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className="mt-2 min-h-24 w-full rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/85 outline-none focus:border-white/20 focus:ring-2 focus:ring-[rgb(var(--a-0))]/25"
              placeholder={auth.user ? "写点什么…" : "登录后可评论"}
              disabled={!auth.user}
            />
            <div className="mt-3 flex justify-end">
              <Button
                disabled={!auth.user || !commentText.trim() || !commentsFor}
                onClick={async () => {
                  if (!commentsFor) return;
                  await apiRequest(`/api/community/posts/${commentsFor.id}/comments`, {
                    method: "POST",
                    body: JSON.stringify({ content: commentText }),
                  });
                  setCommentText("");
                  await openComments(commentsFor);
                  await loadPosts();
                }}
              >
                发布评论
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
