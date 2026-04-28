import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronRight, Play } from "lucide-react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { apiRequest } from "@/api/http";
import type { CourseDetail } from "@/types/api";

export default function CourseDetail() {
  const { id } = useParams();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancel = false;
    (async () => {
      setLoading(true);
      try {
        const data = await apiRequest<{ course: CourseDetail }>(`/api/courses/${id}`, { auth: false });
        if (cancel) return;
        setCourse(data.course);
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [id]);

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="a0">{course?.language === "en" ? "英语" : course?.language === "ja" ? "日语" : "韩语"}</Badge>
          <Badge tone="a1">{course?.levelCode ?? "—"}</Badge>
        </div>
        <div className="display-font mt-3 text-2xl font-bold">{course?.title ?? (loading ? "加载中…" : "课程不存在")}</div>
        {course?.description ? <div className="mt-2 text-sm text-white/65">{course.description}</div> : null}
        {course?.lessons?.[0] ? (
          <div className="mt-4">
            <Link to={`/learn/${course.lessons[0].id}`}>
              <Button>
                <Play className="h-4 w-4" />
                开始学习
              </Button>
            </Link>
          </div>
        ) : null}
      </div>

      <Card className="p-5">
        <div className="display-font text-lg font-bold">课程大纲</div>
        <div className="mt-3 space-y-2">
          {course?.lessons?.map((l) => (
            <Link
              key={l.id}
              to={`/learn/${l.id}`}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm hover:bg-white/10"
            >
              <div className="min-w-0">
                <div className="font-medium text-white">{l.order}. {l.title}</div>
                <div className="text-xs text-white/55">沉浸式学习 + 对应练习</div>
              </div>
              <ChevronRight className="h-4 w-4 text-white/60" />
            </Link>
          ))}
          {!loading && course?.lessons?.length === 0 ? (
            <div className="text-sm text-white/60">暂无课时</div>
          ) : null}
        </div>
      </Card>
    </div>
  );
}

