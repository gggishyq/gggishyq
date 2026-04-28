import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import { apiRequest } from "@/api/http";
import { useAuthStore } from "@/store/authStore";

export default function AuthLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useAuthStore();
  const [email, setEmail] = useState("demo@example.com");
  const [password, setPassword] = useState("password");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const from = useMemo(() => {
    return (location.state as any)?.from as string | undefined;
  }, [location.state]);

  return (
    <div className="mx-auto max-w-lg">
      <Card className="overflow-hidden">
        <div className="border-b border-white/10 bg-white/5 px-6 py-5">
          <div className="display-font text-2xl font-bold">登录</div>
          <div className="mt-1 text-sm text-white/65">继续你的学习工作台</div>
        </div>
        <form
          className="space-y-4 p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setPending(true);
            setError(null);
            try {
              const data = await apiRequest<{ user: any; accessToken: string }>("/api/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
                auth: false,
              });
              auth.setSession(data.user, data.accessToken);
              navigate(from ?? "/dashboard", { replace: true });
            } catch (err: any) {
              setError(err?.error?.message ?? err?.message ?? "登录失败");
            } finally {
              setPending(false);
            }
          }}
        >
          <div className="space-y-2">
            <label className="text-xs font-medium text-white/70">邮箱</label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-white/70">密码</label>
            <Input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="至少 6 位"
            />
          </div>

          {error ? <div className="rounded-xl border border-[rgba(var(--bad),0.35)] bg-[rgba(var(--bad),0.08)] px-4 py-3 text-sm">{error}</div> : null}

          <div className="flex items-center justify-between gap-3">
            <div className="text-sm text-white/65">
              还没有账号？{" "}
              <Link className="text-[rgb(var(--a-0))] hover:underline" to="/auth/register">
                去注册
              </Link>
            </div>
            <Button disabled={pending} type="submit">
              {pending ? "登录中…" : "登录"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

