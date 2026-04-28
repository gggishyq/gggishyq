import { ArrowRight, AudioLines, Brain, Languages, MessageCircle, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { useAuthStore } from "@/store/authStore";

export default function Landing() {
  const auth = useAuthStore();

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-7 backdrop-blur">
        <div className="absolute -right-20 -top-20 h-[320px] w-[320px] rounded-full bg-[rgba(var(--a-0),0.14)] blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-[280px] w-[280px] rounded-full bg-[rgba(var(--a-1),0.10)] blur-3xl" />

        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="a0">多语种</Badge>
            <Badge tone="a1">沉浸式</Badge>
            <Badge>分级课程</Badge>
            <Badge>社区激励</Badge>
          </div>

          <h1 className="display-font mt-4 text-3xl font-bold leading-tight md:text-5xl">
            把语言学习做成一间可持续使用的工作台
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/70 md:text-base">
            课程分级清晰、练习形式多样（词汇/语法/听力/口语）、进度与弱项可视化、推荐下一步行动，并用社区与成就把动力留住。
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            {auth.user ? (
              <Link to="/dashboard">
                <Button size="lg">
                  进入学习工作台 <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/auth/register">
                  <Button size="lg">
                    立即开始 <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/auth/login">
                  <Button size="lg" variant="outline">
                    登录继续
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl border border-white/10 bg-white/5">
              <Languages className="h-5 w-5 text-[rgb(var(--a-0))]" />
            </div>
            <div className="display-font text-lg font-bold">分级课程体系</div>
          </div>
          <p className="mt-3 text-sm text-white/70">
            英语 A 系列、日语 N 系列、韩语 TOPIK 等级映射，课时颗粒度稳定，适合快速上手与长期坚持。
          </p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl border border-white/10 bg-white/5">
              <Brain className="h-5 w-5 text-[rgb(var(--a-1))]" />
            </div>
            <div className="display-font text-lg font-bold">互动式练习</div>
          </div>
          <p className="mt-3 text-sm text-white/70">
            单词记忆、语法练习、听力训练、口语跟读四种模式统一入口，形成“学习-练习-反馈-复习”的闭环。
          </p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl border border-white/10 bg-white/5">
              <Sparkles className="h-5 w-5 text-[rgb(var(--a-0))]" />
            </div>
            <div className="display-font text-lg font-bold">激励与社区</div>
          </div>
          <p className="mt-3 text-sm text-white/70">
            经验与徽章的即时反馈 + 学习打卡话题 + 排行榜，让学习从孤独的任务变成可分享的进步。
          </p>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <AudioLines className="h-5 w-5 text-[rgb(var(--a-0))]" />
            <div className="text-sm font-semibold">沉浸式学习间</div>
          </div>
          <p className="mt-3 text-sm text-white/70">
            每一课以对话/例句为中心，关键表达高亮，随时切到对应练习模式；完成后自动记录进度并推荐下一步。
          </p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <MessageCircle className="h-5 w-5 text-[rgb(var(--a-1))]" />
            <div className="text-sm font-semibold">社区交流</div>
          </div>
          <p className="mt-3 text-sm text-white/70">
            按话题聚合（打卡/语法求助/口语挑战），支持发帖、评论、点赞，用社交反馈提升学习粘性。
          </p>
        </Card>
      </section>
    </div>
  );
}

