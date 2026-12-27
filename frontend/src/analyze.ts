export type Analysis = {
  text: string;
  pages: number;
  skills: string[];
  education: string[];
  projects: string[];
  unreadable_pages: number[];
};
export async function analyze(file: File): Promise<Analysis> {
  if (
    !file.name.toLowerCase().endsWith(".pdf") ||
    (file.type && file.type !== "application/pdf")
  )
    throw Error("Choose a PDF file.");
  if (!file.size || file.size > 5 * 1024 * 1024)
    throw Error("Choose a nonempty PDF up to 5 MiB.");
  if (import.meta.env.VITE_BROWSER_ONLY === "true")
    return (await import("./browserPDF")).readPDF(file);
  const response = await fetch("/api/resumes/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/pdf" },
    body: file,
    cache: "no-store",
  }).catch(() => {
    throw Error(
      "Cannot reach the analyzer. Check your connection and try again.",
    );
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result)
    throw Error(
      typeof result?.detail === "string"
        ? result.detail
        : "Analysis unavailable. Try again later.",
    );
  return result;
}
