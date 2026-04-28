import { useEffect, useState } from "react";
import { Award, Crown, ShieldCheck } from "lucide-react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { apiRequest } from "@/api/http";
import { useAuthStore } from "@/store/authStore";
import type { Achievement } from "@/types/api";

export default function Profile() {
  const auth = useAuthStore();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [leaderboard, setLeaderboard] = useState<Array<{ id: string; displayName: string; points: number }>>([]);

  useEffect(() => {
    let cancel = false;
    (async () => {
      const [a, l] = await Promise.all([
        apiRequest<{ achievements: Achievement[] }>("/api/achievements"),
        apiRequest<{ users: Array<{ id: string; displayName: string; points: number }> }>("/api/achievements/leaderboard", {
          auth: false,
        }),
      ]);
      if (cancel) return;
      setAchievements(a.achievements);
      setLeaderboard(l.users);
    })();
    return () => {
      cancel = true;
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur md:flex-row md:items-center md:justify-between">
        <div>
          <div className="display-font text-2xl font-bold">成就与设置</div>
          <div className="mt-1 text-sm text-white/65">用可见的进步，换可持续的动力</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone="a0">
              <ShieldCheck className="h-3.5 w-3.5" />
              已登录
            </Badge>
            <Badge>{auth.user?.email}</Badge>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              auth.logout();
              window.location.href = "/";
            }}
          >
            退出登录
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="display-font text-lg font-bold">徽章成就</div>
            <Badge tone="a1">{achievements.filter((a) => a.unlocked).length}/{achievements.length}</Badge>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {achievements.map((a) => (
              <div
                key={a.id}
                className={`rounded-2xl border p-4 ${a.unlocked ? "border-[rgba(var(--a-0),0.25)] bg-[rgba(var(--a-0),0.08)]" : "border-white/10 bg-white/5"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Award className={`h-4 w-4 ${a.unlocked ? "text-[rgb(var(--a-0))]" : "text-white/40"}`} />
                      <div className="font-semibold text-white/90">{a.name}</div>
                      <Badge tone={a.unlocked ? "a0" : "neutral"}>{a.points}</Badge>
                    </div>
                    <div className="mt-2 text-sm text-white/65">{a.description}</div>
                  </div>
                  {a.unlocked ? <Badge tone="a0">已解锁</Badge> : <Badge>未解锁</Badge>}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="display-font text-lg font-bold">排行榜</div>
            <Badge tone="a1">
              <Crown className="h-3.5 w-3.5" />
              TOP
            </Badge>
          </div>
          <div className="mt-4 space-y-2">
            {leaderboard.map((u, idx) => (
              <div key={u.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="flex items-center gap-3">
                  <Badge tone={idx === 0 ? "a1" : idx === 1 ? "a0" : "neutral"}>#{idx + 1}</Badge>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white/90">{u.displayName}</div>
                    <div className="text-xs text-white/55">{u.points} 分</div>
                  </div>
                </div>
                <div className="text-xs text-white/55">综合积分</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

