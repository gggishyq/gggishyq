import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, Circle, Sparkles, XCircle } from "lucide-react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import { apiRequest } from "@/api/http";
import type { AttemptFeedback, AttemptResult, PracticeItem, PracticeMode } from "@/types/api";

function modeLabel(mode: PracticeMode): string {
  if (mode === "grammar") return "语法练习";
  if (mode === "listening") return "听力训练";
  if (mode === "speaking") return "口语跟读";
  return "单词记忆";
}

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

export default function Practice() {
  const { mode } = useParams();
  const navigate = useNavigate();
  const query = useQuery();
  const lessonId = query.get("lessonId") ?? undefined;
  const courseId = query.get("courseId") ?? undefined;

  const practiceMode = (mode as PracticeMode) ?? "word";
  const [item, setItem] = useState<PracticeItem | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState<string>("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [feedback, setFeedback] = useState<AttemptFeedback | null>(null);
  const [explainOpen, setExplainOpen] = useState(false);
  const [explain, setExplain] = useState<string>("");

  const loadNext = async () => {
    setPending(true);
    setPicked(null);
    setTyped("");
    setResult(null);
    setFeedback(null);
    try {
      const q = new URLSearchParams();
      q.set("mode", practiceMode);
      if (lessonId) q.set("lessonId", lessonId);
      if (courseId) q.set("courseId", courseId);
      const data = await apiRequest<{ item: PracticeItem }>(`/api/practice/next?${q.toString()}`);
      setItem(data.item);
    } finally {
      setPending(false);
    }
  };

  useEffect(() => {
    loadNext();
  }, [practiceMode, lessonId, courseId]);

  const choices = item?.choices ?? [];
  const isChoiceMode = choices.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-sm text-white/60">互动式学习模块</div>
          <div className="display-font mt-1 text-2xl font-bold">{modeLabel(practiceMode)}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone="a0">即时反馈</Badge>
            <Badge tone="a1">错题优先</Badge>
            {lessonId ? <Badge>来自课时</Badge> : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => navigate(-1)}>
            返回
          </Button>
          <Button onClick={() => loadNext()} disabled={pending}>
            下一题
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_0.6fr]">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="display-font text-lg font-bold">题目</div>
            <Badge>{item?.difficulty ?? 1}</Badge>
          </div>
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm leading-relaxed text-white/85">
            {item?.prompt ?? (pending ? "加载中…" : "暂无题目")}
          </div>

          {isChoiceMode ? (
            <div className="mt-4 grid gap-2">
              {choices.map((c) => {
                const active = picked === c;
                return (
                  <button
                    key={c}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm transition ${
                      active ? "border-white/30 bg-white/10" : "border-white/10 bg-white/5 hover:bg-white/10"
                    }`}
                    onClick={() => setPicked(c)}
                  >
                    <div className="min-w-0 text-white/85">{c}</div>
                    {active ? <CheckCircle2 className="h-4 w-4 text-[rgb(var(--a-0))]" /> : <Circle className="h-4 w-4 text-white/40" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              <div className="text-xs font-medium text-white/70">你的答案</div>
              <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="输入你的答案（演示）" />
              <div className="text-xs text-white/55">口语跟读可在下一步接入录音与语音评分。</div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              disabled={!item || pending || (isChoiceMode ? !picked : !typed.trim())}
              onClick={async () => {
                if (!item) return;
                setPending(true);
                try {
                  const r = await apiRequest<{ result: AttemptResult; feedback: AttemptFeedback }>(
                    "/api/practice/attempts",
                    {
                    method: "POST",
                    body: JSON.stringify({
                      practiceItemId: item.id,
                        choice: isChoiceMode ? picked : undefined,
                        text: !isChoiceMode ? typed : undefined,
                        spentMs: 12000,
                    }),
                    },
                  );
                  setResult(r.result);
                  setFeedback(r.feedback);
                  setExplain(r.feedback.explanation);
                  setExplainOpen(true);
                } catch {
                } finally {
                  setPending(false);
                }
              }}
            >
              提交
            </Button>
            <Button
              variant="outline"
              disabled={!item}
              onClick={() => {
                setExplain("提交后可获得是否正确与解析。");
                setExplainOpen(true);
              }}
            >
              查看解析
            </Button>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="display-font text-lg font-bold">阶段反馈</div>
            <div className="mt-3 text-sm text-white/70">
              {result ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[rgb(var(--a-0))]" />
                    <div className="font-medium text-white">已记录一次作答</div>
                  </div>
                  <div className="text-xs text-white/55">正确数 {result.correctCount}/{result.totalCount}，得分 {result.score}</div>
                </div>
              ) : (
                <div className="text-xs text-white/55">提交后将展示正确/错误反馈、解析与弱项归因。</div>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <div className="display-font text-lg font-bold">练习策略</div>
            <div className="mt-3 text-sm text-white/70">
              系统优先抽取最近错题，其次随机补齐覆盖度。推荐模块会根据正确率提示优先练习方向。
            </div>
          </Card>
        </div>
      </div>

      <Modal open={explainOpen} title="解析" onClose={() => setExplainOpen(false)}>
        {feedback ? (
          <div className="mb-3 flex items-center gap-2 text-sm">
            {feedback.isCorrect ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-[rgb(var(--a-0))]" />
                <div className="font-medium text-white">回答正确</div>
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 text-[rgb(var(--bad))]" />
                <div className="font-medium text-white">回答不正确</div>
              </>
            )}
          </div>
        ) : null}
        <div className="text-sm text-white/75">{explain}</div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setExplainOpen(false)}>
            关闭
          </Button>
          <Button onClick={() => { setExplainOpen(false); loadNext(); }}>
            下一题
          </Button>
        </div>
      </Modal>
    </div>
  );
}
