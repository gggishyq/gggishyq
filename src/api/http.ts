import { useAuthStore } from "@/store/authStore";

export type ApiError = {
  code: string;
  message: string;
  details?: unknown;
};

export async function apiRequest<T>(
  input: string,
  init?: RequestInit & { auth?: boolean },
): Promise<T> {
  const token = useAuthStore.getState().accessToken;
  const headers = new Headers(init?.headers);
  if (!headers.has("content-type") && init?.body) {
    headers.set("content-type", "application/json");
  }
  if ((init?.auth ?? true) && token) {
    headers.set("authorization", `Bearer ${token}`);
  }

  const res = await fetch(input, { ...init, headers });
  const json = (await res.json().catch(() => null)) as any;

  if (!res.ok) {
    const error = (json?.error ?? { code: "HTTP_ERROR", message: "请求失败" }) as ApiError;
    if (res.status === 401) {
      useAuthStore.getState().logout();
    }
    throw Object.assign(new Error(error.message), { status: res.status, error });
  }

  return (json?.data ?? json) as T;
}

