import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { detect } from "./browserMatch";
GlobalWorkerOptions.workerSrc = worker;
export async function readPDF(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-")
    throw Error("Choose a valid PDF.");
  const task = getDocument({
    data: bytes,
    useWasm: false,
  });
  const doc = await task.promise.catch(async (e) => {
    await task.destroy();
    throw Error(
      e.name === "PasswordException"
        ? "Remove the PDF password first."
        : "Cannot read this PDF.",
    );
  });
  try {
    if (doc.numPages > 10) throw Error("Choose a PDF with at most 10 pages.");
    const pages: string[] = [];
    let size = 0;
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const { items } = await page.getTextContent();
      const part = items
        .map((t) => ("str" in t ? t.str + (t.hasEOL ? "\n" : " ") : ""))
        .join("")
        .trim();
      size += part.length;
      if (size > 100000) throw Error("Choose a shorter résumé.");
      pages.push(part);
    }
    const text = pages.join("\n\n").trim();
    if (!text)
      throw Error("No readable text. Run OCR or export a text-based PDF.");
    const lines = text.split("\n");
    return {
      text,
      pages: pages.length,
      skills: detect(text),
      education: lines
        .filter((l) =>
          /\b(university|college|bachelor|master|b\.?tech|m\.?tech|b\.?sc|m\.?sc|phd|cgpa)\b/i.test(
            l,
          ),
        )
        .slice(0, 6),
      projects: lines
        .filter((l) =>
          /\b(project|built|developed|implemented|deployed|designed)\b/i.test(
            l,
          ),
        )
        .slice(0, 6),
      unreadable_pages: pages.flatMap((p, i) => (p ? [] : [i + 1])),
    };
  } finally {
    await task.destroy();
  }
}
