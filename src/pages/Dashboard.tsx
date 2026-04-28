import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, Brain, ChartLine, Flame, Sparkles } from "lucide-react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { apiRequest } from "@/api/http";
import { useAuthStore } from "@/store/authStore";
import type { PracticeMode } from "@/types/api";

export default function Dashboard() {
  const auth = useAuthStore();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<{
    streakDays: number;
    todayMinutes: number;
    lastActiveCourse: { id: string; title: string } | null;
  } | null>(null);
  const [rec, setRec] = useState<{
    focusMode: PracticeMode;
    nextLessonId: string | null;
    courseId: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancel = false;
    (async () => {
      setLoading(true);
      try {
        const [o, r] = await Promise.all([
          apiRequest<{ streakDays: number; todayMinutes: number; lastActiveCourse: any }>("/api/progress/overview"),
          apiRequest<{ focusMode: PracticeMode; nextLessonId: string | null; courseId: string | null }>(
            "/api/recommend/next-step",
          ),
        ]);
        if (cancel) return;
        setOverview(o);
        setRec(r);
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  const focusTitle = useMemo(() => {
    const m = rec?.focusMode;
    if (m === "grammar") return "语法";
    if (m === "listening") return "听力";
    if (m === "speaking") return "口语";
    return "词汇";
  }, [rec?.focusMode]);

  if (!auth.user) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-sm text-white/60">欢迎回来</div>
          <div className="display-font mt-1 text-2xl font-bold">{auth.user.displayName}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone="a1">
              <Flame className="h-3.5 w-3.5" />
              连续 {overview?.streakDays ?? 0} 天
            </Badge>
            <Badge tone="a0">
              <ChartLine className="h-3.5 w-3.5" />
              今日 {overview?.todayMinutes ?? 0} 分钟
            </Badge>
            {overview?.lastActiveCourse ? <Badge>{overview.lastActiveCourse.title}</Badge> : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => navigate("/courses")}>
            <BookOpen className="h-4 w-4" />
            选课
          </Button>
          <Button
            onClick={() => {
              if (rec?.nextLessonId) navigate(`/learn/${rec.nextLessonId}`);
              else navigate("/courses");
            }}
          >
            <Sparkles className="h-4 w-4" />
            开始学习
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="display-font text-lg font-bold">今日任务</div>
            <Badge>自动生成</Badge>
          </div>
          <div className="mt-3 space-y-2 text-sm text-white/70">
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="min-w-0">
                <div className="font-medium text-white">学习 1 个课时</div>
                <div className="text-xs text-white/55">沉浸式学习间 + 关键表达</div>
              </div>
              <Badge tone="a0">+10</Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="min-w-0">
                <div className="font-medium text-white">练习 5 题</div>
                <div className="text-xs text-white/55">聚焦弱项：{focusTitle}</div>
              </div>
              <Badge tone="a1">+10</Badge>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="display-font text-lg font-bold">下一步推荐</div>
            <Badge tone="a1">个性化</Badge>
          </div>
          <div className="mt-3 space-y-3 text-sm text-white/70">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-center gap-3">
                <Brain className="h-4 w-4 text-[rgb(var(--a-1))]" />
                <div className="font-medium text-white">优先补弱：{focusTitle}</div>
              </div>
              <div className="mt-2 text-xs text-white/55">基于最近练习正确率与未练覆盖度计算</div>
              <div className="mt-3 flex gap-2">
                <Link to={`/practice/${rec?.focusMode ?? "word"}`}>
                  <Button size="sm">去练习</Button>
                </Link>
                {rec?.nextLessonId ? (
                  <Link to={`/learn/${rec.nextLessonId}`}>
                    <Button size="sm" variant="outline">
                      继续课程
                    </Button>
                  </Link>
                ) : null}
              </div>
            </div>
            {loading ? <div className="text-xs text-white/50">加载中…</div> : null}
          </div>
        </Card>
      </div>
    </div>
  );
}

