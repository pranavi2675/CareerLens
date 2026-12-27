export const statuses = [
  "Applied",
  "Assessment",
  "Interview",
  "Selected",
  "Rejected",
] as const;
export type Stage = (typeof statuses)[number];
export type Entry = {
  company: string;
  role: string;
  applied: string;
  status: Stage;
  interview: string | null;
  link: string | null;
  score: number | null;
};
export type Application = Entry & { id: number };
export type Summary = {
  total: number;
  statuses: Record<Stage, number>;
  average: number | null;
  scored: number;
  upcoming: number;
  interviews: Application[];
  recent: Application[];
  activity: Record<string, number>;
};

export function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function formatDate(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-GB", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
export function request(path: string, method: "DELETE"): Promise<void>;
export function request<T>(
  path: string,
  method?: "GET" | "PUT" | "POST",
  body?: Entry,
): Promise<T>;
export async function request<T>(
  path: string,
  method = "GET",
  body?: Entry,
): Promise<T | void> {
  if (import.meta.env.VITE_BROWSER_ONLY === "true")
    return (await import("./browserStore")).localRecords(
      path,
      method,
      body,
    ) as T;
  const response = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    ...(body
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (!response.ok) {
    const detail = (await response.json().catch(() => null))?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : detail?.[0]?.msg || "Request failed. Check the API and try again.",
    );
  }
  return response.status === 204 ? undefined : response.json();
}
