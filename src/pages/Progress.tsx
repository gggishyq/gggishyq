import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChartLine, Sparkles } from "lucide-react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { apiRequest } from "@/api/http";

type Day = { date: string; minutes: number };

export default function Progress() {
  const [days, setDays] = useState<Day[]>([]);
  const [skills, setSkills] = useState<{
    vocab: { total: number; correct: number; accuracy: number };
    grammar: { total: number; correct: number; accuracy: number };
    listening: { total: number; correct: number; accuracy: number };
    speaking: { total: number; correct: number; accuracy: number };
  } | null>(null);
  const [review, setReview] = useState<Array<{ id: string; mode: string; prompt: string; lastWrongAt: string }>>([]);

  useEffect(() => {
    let cancel = false;
    (async () => {
      const [c, s, r] = await Promise.all([
        apiRequest<{ days: Day[] }>("/api/progress/calendar"),
        apiRequest<any>("/api/progress/skills"),
        apiRequest<{ items: Array<{ id: string; mode: string; prompt: string; lastWrongAt: string }> }>(
          "/api/progress/review",
        ),
      ]);
      if (cancel) return;
      setDays(c.days);
      setSkills(s as any);
      setReview(r.items);
    })();
    return () => {
      cancel = true;
    };
  }, []);

  const maxMinutes = useMemo(() => Math.max(10, ...days.map((d) => d.minutes)), [days]);

  const items = useMemo(() => {
    if (!skills) return [];
    return [
      { key: "词汇", v: skills.vocab.accuracy, total: skills.vocab.total },
      { key: "语法", v: skills.grammar.accuracy, total: skills.grammar.total },
      { key: "听力", v: skills.listening.accuracy, total: skills.listening.total },
      { key: "口语", v: skills.speaking.accuracy, total: skills.speaking.total },
    ];
  }, [skills]);

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
        <div className="display-font text-2xl font-bold">学习进度追踪</div>
        <div className="mt-1 text-sm text-white/65">日历、技能维度与错题复习队列</div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone="a0">
            <CalendarDays className="h-3.5 w-3.5" />
            近 30 天
          </Badge>
          <Badge tone="a1">
            <ChartLine className="h-3.5 w-3.5" />
            正确率
          </Badge>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="display-font text-lg font-bold">学习日历</div>
            <Badge>分钟</Badge>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-2">
            {days.map((d) => {
              const p = Math.min(1, d.minutes / maxMinutes);
              const bg = `rgba(var(--a-0), ${0.08 + p * 0.28})`;
              const border = `rgba(var(--a-0), ${0.12 + p * 0.25})`;
              return (
                <div
                  key={d.date}
                  className="rounded-xl border px-2 py-2 text-[10px] text-white/70"
                  style={{ background: bg, borderColor: border }}
                  title={`${d.date}：${d.minutes} 分钟`}
                >
                  <div className="font-medium text-white/80">{d.date.slice(5)}</div>
                  <div className="mt-1">{d.minutes}m</div>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div className="display-font text-lg font-bold">技能维度</div>
              <Badge tone="a1">最近作答</Badge>
            </div>
            <div className="mt-4 space-y-3">
              {items.map((it) => (
                <div key={it.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-white/70">
                    <div className="font-medium text-white/85">{it.key}</div>
                    <div>{Math.round(it.v * 100)}% · {it.total} 次</div>
                  </div>
                  <div className="h-2 rounded-full bg-white/10">
                    <div
                      className="h-2 rounded-full bg-[rgb(var(--a-1))]"
                      style={{ width: `${Math.round(it.v * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div className="display-font text-lg font-bold">复习队列</div>
              <Badge tone="a0">
                <Sparkles className="h-3.5 w-3.5" />
                错题优先
              </Badge>
            </div>
            <div className="mt-3 space-y-2">
              {review.map((r) => (
                <div key={r.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center gap-2">
                    <Badge>{r.mode}</Badge>
                    <div className="text-xs text-white/55">{r.lastWrongAt.slice(0, 10)}</div>
                  </div>
                  <div className="mt-2 text-sm text-white/80">{r.prompt}</div>
                </div>
              ))}
              {review.length === 0 ? <div className="text-sm text-white/60">暂无错题，继续保持</div> : null}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

