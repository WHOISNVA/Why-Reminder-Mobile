import { File } from "expo-file-system";
import { API_URL } from "@/lib/config";
import {
  absoluteUrl,
  extractSessionCookie,
  loadSessionCookie,
  saveSessionCookie,
  sessionAuthHeaders,
} from "@/lib/sessionCookie";
import type { PublicUser, Reminder, ReminderInput } from "@/shared/types";
import type { ProgramData } from "@/lib/program";

export { absoluteUrl, mediaUrl } from "@/lib/media";

const REQUEST_TIMEOUT_MS = 10_000;

type AuthResponse = PublicUser & { sessionToken?: string };

function captureCookies(res: Response) {
  const mirrored = res.headers.get("x-session-cookie");
  const raw =
    mirrored ||
    res.headers.get("set-cookie") ||
    ((res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie?.() ?? []).join(",") ||
    null;
  const sid = extractSessionCookie(raw) || (mirrored && mirrored.includes("=") ? mirrored : null);
  if (sid) void saveSessionCookie(sid.startsWith("connect.sid=") ? sid : `connect.sid=${sid}`);
}

async function captureAuthSession(body: AuthResponse, res: Response) {
  captureCookies(res);
  if (body.sessionToken) {
    await saveSessionCookie(
      body.sessionToken.startsWith("connect.sid=")
        ? body.sessionToken
        : `connect.sid=${body.sessionToken}`,
    );
  }
}

function stripSessionToken(body: AuthResponse): PublicUser {
  const { sessionToken: _ignored, ...user } = body;
  return user;
}

export async function clearSession() {
  await saveSessionCookie(null);
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  formData?: FormData;
  on401?: "throw" | "returnNull";
  timeoutMs?: number;
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiError(408, `Request timed out talking to ${API_URL}`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function apiFetch(path: string, options: RequestOptions = {}) {
  const cookie = await loadSessionCookie();
  const headers: Record<string, string> = {
    ...sessionAuthHeaders(cookie),
  };
  if (options.body !== undefined && !options.formData) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetchWithTimeout(
    absoluteUrl(path),
    {
      method: options.method ?? (options.body || options.formData ? "POST" : "GET"),
      headers,
      body: options.formData
        ? options.formData
        : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
    },
    options.timeoutMs ?? REQUEST_TIMEOUT_MS,
  );

  captureCookies(res);

  if (res.status === 401 && options.on401 === "returnNull") {
    return null;
  }

  if (!res.ok) {
    let message = res.statusText || "Request failed";
    try {
      const data = await res.json();
      if (data?.message) message = data.message;
    } catch {
      // keep statusText
    }
    throw new ApiError(res.status, message);
  }

  return res;
}

export async function apiJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const res = await apiFetch(path, options);
  if (!res) return null as T;
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function getMe() {
  try {
    return await apiJson<PublicUser | null>("/api/auth/me", {
      on401: "returnNull",
      timeoutMs: 6_000,
    });
  } catch {
    return null;
  }
}

export async function login(body: { username: string; password: string }) {
  const res = await apiFetch("/api/auth/login", { method: "POST", body });
  if (!res) throw new ApiError(401, "Sign in required");
  const data = (await res.json()) as AuthResponse;
  await captureAuthSession(data, res);
  return stripSessionToken(data);
}

export async function register(body: {
  firstName: string;
  lastName: string;
  username: string;
  password: string;
}) {
  const res = await apiFetch("/api/auth/register", { method: "POST", body });
  if (!res) throw new ApiError(401, "Sign in required");
  const data = (await res.json()) as AuthResponse;
  await captureAuthSession(data, res);
  return stripSessionToken(data);
}

export async function logout() {
  try {
    await apiFetch("/api/auth/logout", { method: "POST", timeoutMs: 4_000 });
  } finally {
    await clearSession();
  }
}

export async function fetchReminders(params?: { category?: string; search?: string }) {
  const query = new URLSearchParams();
  if (params?.category && params.category !== "all") query.set("category", params.category);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query}` : "";
  return apiJson<Reminder[]>(`/api/reminders${suffix}`);
}

async function appendUploadFile(
  form: FormData,
  file: { uri: string; name: string; type: string },
) {
  // Expo SDK 58's fetch (winter) rejects RN's legacy `{ uri, name, type }` parts with
  // "Unsupported FormDataPart implementation". Use expo-file-system's File (a Blob).
  const upload = new File(file.uri);
  if (!upload.exists) {
    throw new ApiError(400, "Selected file is no longer available. Choose it again.");
  }
  form.append("file", upload, file.name || upload.name || "upload.jpg");
}

export async function saveReminder(input: ReminderInput, id?: number) {
  const form = new FormData();
  form.append("title", input.title);
  form.append("category", input.category);
  form.append("contentType", input.contentType);
  if (input.content !== undefined) form.append("content", input.content);
  if (input.youtubeUrl !== undefined) form.append("youtubeUrl", input.youtubeUrl);
  if (input.emotion) form.append("emotion", input.emotion);
  if (input.backgroundColor) form.append("backgroundColor", input.backgroundColor);
  if (input.file) {
    await appendUploadFile(form, input.file);
  }

  try {
    return await apiJson<Reminder>(id ? `/api/reminders/${id}` : "/api/reminders", {
      method: id ? "PUT" : "POST",
      formData: form,
      // Uploads need more headroom than ordinary JSON calls.
      timeoutMs: input.file ? 60_000 : 15_000,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      throw new ApiError(401, "Session expired. Sign out and sign in again, then retry.");
    }
    throw error;
  }
}

export async function deleteReminder(id: number) {
  return apiJson<{ message: string }>(`/api/reminders/${id}`, { method: "DELETE" });
}

export async function fetchProgram() {
  return apiJson<{ program: unknown | null }>("/api/program");
}

export async function putProgram(program: ProgramData) {
  return apiJson<{ ok: boolean }>("/api/program", {
    method: "PUT",
    body: { program },
  });
}

export async function programChat(payload: {
  focus: string;
  messages: { role: "user" | "assistant"; content: string }[];
  program: ProgramData;
}) {
  return apiJson<{ reply: string; program: unknown }>("/api/program/chat", {
    method: "POST",
    body: payload,
  });
}

export async function programMoment(payload: {
  program: ProgramData;
  why?: string;
  step?: string;
  reminderTitle?: string;
  reminderText?: string;
}) {
  return apiJson<{ reply: string }>("/api/program/moment", {
    method: "POST",
    body: payload,
  });
}
