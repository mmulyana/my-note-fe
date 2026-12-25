import { assetUrl } from "@/lib/urls";
import { bellIcon, renderBadges } from "@/components/editor/task-badges-dom";
import { reminderCountdown } from "@/lib/reminder";
import Prism from "prismjs";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-tsx";
import "prismjs/components/prism-json";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-python";
import "prismjs/components/prism-markdown";
import "prismjs/components/prism-sql";
import "prismjs/components/prism-yaml";
import "prismjs/components/prism-go";
import "prismjs/components/prism-rust";
import "prismjs/components/prism-java";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import "prismjs/components/prism-csharp";
import "prismjs/components/prism-ruby";

const ALIASES: Record<string, string> = {
  js: "javascript",
  jsx: "jsx",
  ts: "typescript",
  tsx: "tsx",
  py: "python",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  yml: "yaml",
  html: "markup",
  xml: "markup",
  svg: "markup",
  golang: "go",
  rs: "rust",
  md: "markdown",
  "c++": "cpp",
  cc: "cpp",
  "c#": "csharp",
  cs: "csharp",
  rb: "ruby",
};

const escapeHtml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function highlightCode(code: string, language: string): string {
  const key = (language || "").trim().toLowerCase();
  const name = ALIASES[key] ?? key;
  const grammar = Prism.languages[name];
  return grammar ? Prism.highlight(code, grammar, name) : escapeHtml(code);
}

const previewCache = new Map<string, string>();

// note: card previews are plain saved HTML with no editor node view, so highlight their code blocks here
export function highlightPreviewHtml(html: string, coverPath?: string): string {
  const hasCode = html.includes("<pre");
  const hasTaskMeta = html.includes("data-priority") || html.includes("data-deadline") || html.includes("data-tags");
  const hasReminder = html.includes('data-type="reminder"');
  const hasUpload = html.includes("data-attachment-id");
  if (!hasCode && !hasTaskMeta && !hasReminder && !hasUpload) return html;
  const cacheKey = `${coverPath ?? ""}|${html}`;
  // note: sisa waktu reminder bergantung pada jam sekarang, jadi hasilnya tidak boleh di-cache
  const cached = hasReminder ? undefined : previewCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const doc = new DOMParser().parseFromString(html, "text/html");
  // note: dibuang di sini, bukan lewat CSS, karena gambar yang disembunyikan CSS tetap diunduh browser
  doc.querySelectorAll("img[data-attachment-id]").forEach((img) => {
    if (coverPath && img.getAttribute("data-path") === coverPath) {
      img.remove();
      return;
    }
    const thumb = assetUrl(img.getAttribute("data-thumb"));
    if (thumb) img.setAttribute("src", thumb);
    img.setAttribute("loading", "lazy");
  });
  doc.querySelectorAll<HTMLElement>('li[data-type="taskItem"]').forEach((li) => {
    const priority = li.getAttribute("data-priority") ?? "";
    const deadline = li.getAttribute("data-deadline");
    const tags = (li.getAttribute("data-tags") ?? "").split(",").filter(Boolean);
    if (!priority && !deadline && tags.length === 0) return;
    li.appendChild(
      renderBadges(priority, deadline, li.getAttribute("data-checked") === "true", true, tags),
    );
  });
  const now = new Date();
  doc.querySelectorAll<HTMLElement>('div[data-type="reminder"]').forEach((el) => {
    const countdown = reminderCountdown(
      el.getAttribute("data-date") ?? "",
      el.getAttribute("data-time") ?? "",
      now,
    );
    const title = el.getAttribute("data-title") || "Reminder";

    const main = document.createElement("span");
    main.className = "rich-reminder-title";
    main.textContent = title;
    el.replaceChildren(bellIcon(), main);

    if (countdown) {
      const count = document.createElement("span");
      count.className = "rich-reminder-count";
      count.textContent = `${countdown.value} ${countdown.unit}`.trim();
      el.appendChild(count);
      if (countdown.overdue) el.setAttribute("data-overdue", "true");
    }
  });
  doc.querySelectorAll("pre > code").forEach((code) => {
    const language =
      Array.from(code.classList)
        .find((c) => c.startsWith("language-"))
        ?.slice("language-".length) ?? "";
    code.innerHTML = highlightCode(code.textContent ?? "", language);
    code.parentElement?.classList.add("code-hl");
  });

  const result = doc.body.innerHTML;
  if (!hasReminder) previewCache.set(cacheKey, result);
  return result;
}

export interface CodeToken {
  length: number;
  className: string | null;
}

export function tokenizeCode(code: string, language: string): CodeToken[] {
  const key = (language || "").trim().toLowerCase();
  const name = ALIASES[key] ?? key;
  const grammar = Prism.languages[name];
  if (!grammar) return [{ length: code.length, className: null }];

  const out: CodeToken[] = [];
  const walk = (
    stream: string | Prism.Token | Array<string | Prism.Token>,
    inherited: string,
  ): void => {
    if (typeof stream === "string") {
      out.push({ length: stream.length, className: inherited || null });
    } else if (Array.isArray(stream)) {
      for (const s of stream) walk(s, inherited);
    } else {
      const aliases = Array.isArray(stream.alias)
        ? stream.alias
        : stream.alias
          ? [stream.alias]
          : [];
      const cls = [inherited, "token", stream.type, ...aliases]
        .filter(Boolean)
        .join(" ");
      walk(stream.content, cls);
    }
  };
  walk(Prism.tokenize(code, grammar), "");
  return out;
}

export const CODE_LANGUAGES = [
  "javascript",
  "typescript",
  "jsx",
  "tsx",
  "python",
  "go",
  "rust",
  "java",
  "cpp",
  "csharp",
  "ruby",
  "json",
  "bash",
  "shell",
  "sql",
  "yaml",
  "markdown",
  "css",
  "html",
  "text",
] as const;
