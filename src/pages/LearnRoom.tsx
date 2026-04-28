import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Headphones, Mic, NotebookPen, Sparkles } from "lucide-react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { apiRequest } from "@/api/http";
import type { Lesson, PracticeMode } from "@/types/api";

function modeLabel(mode: PracticeMode): string {
  if (mode === "grammar") return "语法";
  if (mode === "listening") return "听力";
  if (mode === "speaking") return "口语";
  return "词汇";
}

export default function LearnRoom() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [spentStart] = useState(() => Date.now());

  useEffect(() => {
    let cancel = false;
    (async () => {
      setLoading(true);
      try {
        const data = await apiRequest<{ lesson: Lesson }>(`/api/lessons/${lessonId}`, { auth: false });
        if (cancel) return;
        setLesson(data.lesson);
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [lessonId]);

  const quickModes: PracticeMode[] = useMemo(() => ["word", "grammar", "listening", "speaking"], []);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-sm text-white/60">沉浸式学习间</div>
          <div className="display-font mt-1 text-2xl font-bold">{lesson?.title ?? (loading ? "加载中…" : "课时不存在")}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {lesson?.content?.keyPoints?.map((k) => (
              <Badge key={k} tone="a0">
                <Sparkles className="h-3.5 w-3.5" />
                {k}
              </Badge>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={async () => {
              try {
                const spentMs = Math.max(0, Date.now() - spentStart);
                await apiRequest("/api/progress/lesson", {
                  method: "POST",
                  body: JSON.stringify({ lessonId, status: "started", spentMs }),
                });
              } finally {
                navigate("/dashboard");
              }
            }}
          >
            <NotebookPen className="h-4 w-4" />
            记为学习中
          </Button>
          <Button
            onClick={async () => {
              const spentMs = Math.max(0, Date.now() - spentStart);
              await apiRequest("/api/progress/lesson", {
                method: "POST",
                body: JSON.stringify({ lessonId, status: "completed", spentMs }),
              });
              navigate("/dashboard");
            }}
          >
            完成本课 <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="display-font text-lg font-bold">对话 / 例句</div>
            <Badge>可复制</Badge>
          </div>
          <pre className="mt-4 whitespace-pre-wrap rounded-2xl border border-white/10 bg-black/20 p-4 text-sm leading-relaxed text-white/80">
            {lesson?.content?.transcript ?? (loading ? "加载中…" : "")}
          </pre>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="display-font text-lg font-bold">一键进入练习</div>
            <div className="mt-3 grid gap-2">
              {quickModes.map((m) => (
                <Link key={m} to={`/practice/${m}?lessonId=${lessonId}`}>
                  <Button variant="outline" className="w-full justify-start">
                    {m === "listening" ? (
                      <Headphones className="h-4 w-4" />
                    ) : m === "speaking" ? (
                      <Mic className="h-4 w-4" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    {modeLabel(m)}
                  </Button>
                </Link>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <div className="display-font text-lg font-bold">连续学习</div>
            <div className="mt-3 text-sm text-white/70">
              课程详情页可按顺序进入下一课。此 Demo 先聚焦“学习-练习-进度-社区”的核心闭环。
            </div>
            <div className="mt-3">
              <Link to={`/courses/${lesson?.courseId ?? ""}`}>
                <Button variant="ghost">回到课程大纲</Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

