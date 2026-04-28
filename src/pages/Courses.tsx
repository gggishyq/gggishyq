import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Filter, Languages } from "lucide-react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { apiRequest } from "@/api/http";
import type { Course, Language } from "@/types/api";

const languages: Array<{ label: string; value: Language }> = [
  { label: "英语", value: "en" },
  { label: "日语", value: "ja" },
  { label: "韩语", value: "ko" },
];

export default function Courses() {
  const [language, setLanguage] = useState<Language | "all">("all");
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancel = false;
    (async () => {
      setLoading(true);
      try {
        const q = language === "all" ? "" : `?language=${language}`;
        const data = await apiRequest<{ courses: Course[] }>(`/api/courses${q}`, { auth: false });
        if (cancel) return;
        setCourses(data.courses);
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [language]);

  const grouped = useMemo(() => {
    const m = new Map<string, Course[]>();
    for (const c of courses) {
      const key = `${c.language}:${c.levelCode}`;
      m.set(key, [...(m.get(key) ?? []), c]);
    }
    return Array.from(m.entries()).map(([key, list]) => ({ key, list }));
  }, [courses]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur md:flex-row md:items-center md:justify-between">
        <div>
          <div className="display-font text-2xl font-bold">课程体系</div>
          <div className="mt-1 text-sm text-white/65">选择语种与等级，进入分级课程目录</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>
            <Filter className="h-3.5 w-3.5" />
            语种筛选
          </Badge>
          <div className="flex rounded-2xl border border-white/10 bg-white/5 p-1">
            <button
              className={`rounded-xl px-3 py-2 text-xs transition ${
                language === "all" ? "bg-white/10 text-white" : "text-white/70 hover:text-white"
              }`}
              onClick={() => setLanguage("all")}
            >
              全部
            </button>
            {languages.map((l) => (
              <button
                key={l.value}
                className={`rounded-xl px-3 py-2 text-xs transition ${
                  language === l.value ? "bg-white/10 text-white" : "text-white/70 hover:text-white"
                }`}
                onClick={() => setLanguage(l.value)}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? <div className="text-sm text-white/60">加载中…</div> : null}

      <div className="grid gap-4 md:grid-cols-2">
        {courses.map((c) => (
          <Card key={c.id} className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Badge tone="a0">
                    <Languages className="h-3.5 w-3.5" />
                    {c.language === "en" ? "英语" : c.language === "ja" ? "日语" : "韩语"}
                  </Badge>
                  <Badge tone="a1">{c.levelCode}</Badge>
                </div>
                <div className="display-font mt-3 truncate text-lg font-bold">{c.title}</div>
                <div className="mt-2 text-sm text-white/65">{c.description}</div>
                <div className="mt-4 flex items-center gap-2 text-xs text-white/55">
                  <BookOpen className="h-4 w-4" />
                  {c.lessonCount} 课时
                </div>
              </div>
              <Link to={`/courses/${c.id}`}>
                <Button variant="outline">查看</Button>
              </Link>
            </div>
          </Card>
        ))}
      </div>

      {!loading && courses.length === 0 ? (
        <Card className="p-8 text-center text-white/60">暂无课程数据</Card>
      ) : null}
    </div>
  );
}

