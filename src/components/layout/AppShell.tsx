import { Outlet, Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  ChartLine,
  Flame,
  GraduationCap,
  Home,
  LogOut,
  MessagesSquare,
  Sparkles,
  User,
} from "lucide-react";
import { useEffect } from "react";
import { useTheme } from "@/hooks/useTheme";
import { useAuthStore } from "@/store/authStore";
import NavItem from "@/components/layout/NavItem";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function AppShell({ variant }: { variant?: "public" | "app" }) {
  const { isDark, toggleTheme } = useTheme();
  const auth = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    auth.hydrate();
  }, []);

  const showApp = variant !== "public";

  return (
    <div className="bg-cockpit grain min-h-full">
      <div className="mx-auto flex min-h-full max-w-[1280px] gap-4 p-4">
        {showApp ? (
          <aside className="hidden w-[280px] flex-none lg:block">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur">
              <Link to="/dashboard" className="flex items-center gap-3 px-2 py-2">
                <div className="grid h-10 w-10 place-items-center rounded-2xl border border-white/10 bg-white/5">
                  <Sparkles className="h-5 w-5 text-[rgb(var(--a-0))]" />
                </div>
                <div className="min-w-0">
                  <div className="display-font truncate text-lg font-bold">LangLab</div>
                  <div className="truncate text-xs text-white/55">沉浸式学习工作台</div>
                </div>
              </Link>

              <div className="mt-3 space-y-1">
                <NavItem to="/dashboard" icon={<Home className="h-4 w-4" />} label="仪表盘" />
                <NavItem to="/courses" icon={<BookOpen className="h-4 w-4" />} label="课程体系" />
                <NavItem
                  to="/practice/word"
                  icon={<GraduationCap className="h-4 w-4" />}
                  label="练习中心"
                />
                <NavItem to="/progress" icon={<ChartLine className="h-4 w-4" />} label="进度追踪" />
                <NavItem to="/community" icon={<MessagesSquare className="h-4 w-4" />} label="社区" />
                <NavItem to="/profile" icon={<User className="h-4 w-4" />} label="成就与设置" />
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{auth.user?.displayName ?? "未登录"}</div>
                    <div className="truncate text-xs text-white/55">{auth.user?.email ?? "登录后同步进度"}</div>
                  </div>
                  <Flame className="h-4 w-4 text-[rgb(var(--a-1))]" />
                </div>
                <div className="mt-3 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => toggleTheme()}
                  >
                    {isDark ? "暗色" : "亮色"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn("flex-1", !auth.user && "opacity-50")}
                    disabled={!auth.user}
                    onClick={() => {
                      auth.logout();
                      navigate("/");
                    }}
                  >
                    <LogOut className="h-4 w-4" />
                    退出
                  </Button>
                </div>
              </div>
            </div>
          </aside>
        ) : null}

        <main className="min-w-0 flex-1">
          {!showApp ? (
            <header className="mb-4 flex items-center justify-between rounded-3xl border border-white/10 bg-white/5 px-5 py-4 backdrop-blur">
              <Link to="/" className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-2xl border border-white/10 bg-white/5">
                  <Sparkles className="h-5 w-5 text-[rgb(var(--a-0))]" />
                </div>
                <div className="display-font text-lg font-bold">LangLab</div>
              </Link>
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={() => toggleTheme()}>
                  {isDark ? "暗色" : "亮色"}
                </Button>
                {auth.user ? (
                  <Button variant="outline" onClick={() => navigate("/dashboard")}>
                    进入工作台
                  </Button>
                ) : (
                  <>
                    <Button variant="ghost" onClick={() => navigate("/auth/login")}>
                      登录
                    </Button>
                    <Button onClick={() => navigate("/auth/register")}>注册</Button>
                  </>
                )}
              </div>
            </header>
          ) : null}

          <Outlet />
        </main>
      </div>
    </div>
  );
}

