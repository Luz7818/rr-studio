import { extractText } from "unpdf";
import mammoth from "mammoth";
import { sanitizeText } from "./sanitize";
import type { Section } from "./types";

/** 上传文件大小上限(MB),前端 Uploader 与 API 路由双侧共用同一数值 */
export const MAX_UPLOAD_MB = 30;

/**
 * 常见 IMRaD 章节标题。行内匹配(整行只有标题,或 IEEE 风格编号标题)。
 */
const HEADING_RULES: Array<{ re: RegExp; heading: string }> = [
  { re: /^abstract\b[\s.:—–-]*$/i, heading: "Abstract" },
  { re: /^(keywords?|index terms)\b[\s.:—–-]*.*$/i, heading: "Keywords" },
  { re: /^(?:(?:[ivxlcdm]+|\d+)\s*[.):]?\s+)?introduction\b[\s.:—–-]*$/i, heading: "Introduction" },
  { re: /^(?:(?:[ivxlcdm]+|\d+)\s*[.):]?\s+)?background\b[\s.:—–-]*$/i, heading: "Introduction" },
  { re: /^(?:(?:[ivxlcdm]+|\d+)\s*[.):]?\s+)?related works?\b[\s.:—–-]*$/i, heading: "Related Work" },
  { re: /^(?:(?:[ivxlcdm]+|\d+)\s*[.):]?\s+)?literature (?:review|overview)\b[\s.:—–-]*$/i, heading: "Related Work" },
  {
    re: /^(?:(?:[ivxlcdm]+|\d+)\s*[.):]?\s+)?(?:materials? and methods?|methodology|methods?|experimental (?:setup|section|program)|study design)\b[\s.:—–-]*$/i,
    heading: "Methods",
  },
  { re: /^(?:(?:[ivxlcdm]+|\d+)\s*[.):]?\s+)?results?\b[\s.:—–-]*$/i, heading: "Results" },
  { re: /^(?:(?:[ivxlcdm]+|\d+)\s*[.):]?\s+)?results? and discussion\b[\s.:—–-]*$/i, heading: "Results and Discussion" },
  { re: /^(?:(?:[ivxlcdm]+|\d+)\s*[.):]?\s+)?discussion\b[\s.:—–-]*$/i, heading: "Discussion" },
  { re: /^(?:(?:[ivxlcdm]+|\d+)\s*[.):]?\s+)?conclusions?\b[\s.:—–-]*$/i, heading: "Conclusion" },
  { re: /^limitations\b[\s.:—–-]*$/i, heading: "Limitations" },
  { re: /^acknowledgeme?nts?\b[\s.:—–-]*$/i, heading: "Acknowledgments" },
  { re: /^(references?|bibliography)\b[\s.:—–-]*$/i, heading: "References" },
  { re: /^(appendix|appendices|supplementary materials?)\b[\s.:—–-]*$/i, heading: "Appendix" },
];

export interface ParseResult {
  title: string;
  sections: Section[];
  /** 标题页(作者/单位所在部分)是否被整体排除 */
  authorBlockRemoved: boolean;
}

function guessTitle(frontLines: string[]): string {
  const first = frontLines.map((l) => l.trim()).find((l) => l.length > 0);
  if (!first) return "未命名稿件";
  const cleaned = first.replace(/^title\s*[:.]\s*/i, "").trim();
  return cleaned.slice(0, 300) || "未命名稿件";
}

function makeSection(id: string, heading: string, text: string): Section | null {
  const cleaned = text.replace(/\n{3,}/g, "\n\n").trim();
  if (!cleaned) return null;
  return { id, heading, text: cleaned, chars: cleaned.length };
}

/**
 * 将纯文本稿件切分为章节;Abstract 之前的标题页(含作者/单位)不进入存储文本。
 */
export function sectionize(rawText: string): ParseResult {
  const text = rawText
    .replace(/\r\n?/g, "\n")
    // 修复 PDF 断词:`conges-\ntion` → `congestion`
    .replace(/(\p{L})-\n(\p{L})/gu, "$1$2")
    .replace(/\n{3,}/g, "\n\n");

  const lines = text.split("\n");
  const marks: Array<{ index: number; heading: string; sameLineBody?: string }> = [];

  lines.forEach((line, i) => {
    const t = line.trim();
    if (!t) return;
    if (t.length <= 90) {
      for (const rule of HEADING_RULES) {
        if (rule.re.test(t)) {
          marks.push({ index: i, heading: rule.heading });
          return;
        }
      }
    }
    // IEEE 行内式 "Abstract—This paper ..."
    const inline = t.match(/^abstract\b[:.\-—–]?\s*(.{40,})$/i);
    if (inline) marks.push({ index: i, heading: "Abstract", sameLineBody: inline[1] });
  });

  if (marks.length === 0) {
    const title = guessTitle(lines);
    const sec = makeSection(crypto.randomUUID(), "Manuscript", text);
    return { title, sections: sec ? [sec] : [], authorBlockRemoved: false };
  }

  const first = marks[0];
  const frontLines = lines.slice(0, first.index);
  const title = guessTitle(frontLines);
  const nonTitleFrontLines = frontLines.map((l) => l.trim()).filter((l) => l.length > 0).length;
  const authorBlockRemoved = nonTitleFrontLines > 1;

  const sections: Section[] = [];
  for (let k = 0; k < marks.length; k++) {
    const mark = marks[k];
    const end = k + 1 < marks.length ? marks[k + 1].index : lines.length;
    const body = mark.sameLineBody
      ? [mark.sameLineBody, ...lines.slice(mark.index + 1, end)].join("\n")
      : lines.slice(mark.index + 1, end).join("\n");
    const sec = makeSection(crypto.randomUUID(), mark.heading, body);
    if (sec) sections.push(sec);
  }

  // 同名章节合并(如拆页导致的重复标题)
  const merged: Section[] = [];
  for (const sec of sections) {
    const prev = merged[merged.length - 1];
    if (prev && prev.heading === sec.heading) {
      prev.text = `${prev.text}\n\n${sec.text}`;
      prev.chars = prev.text.length;
    } else {
      merged.push(sec);
    }
  }

  return { title, sections: merged, authorBlockRemoved };
}

export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const buf = Buffer.from(await file.arrayBuffer());
  if (name.endsWith(".pdf")) {
    const { text } = await extractText(new Uint8Array(buf), { mergePages: true });
    return text;
  }
  if (name.endsWith(".docx")) {
    const { value } = await mammoth.extractRawText({ buffer: buf });
    return value;
  }
  if (name.endsWith(".doc")) {
    throw new Error("暂不支持旧版 .doc,请另存为 .docx 或 PDF");
  }
  return buf.toString("utf8");
}

export interface UploadPayload {
  rawText: string;
  title: string;
  targetJournal: string;
  fileName?: string;
}

export type ReadUploadResult =
  | { ok: true; payload: UploadPayload }
  | { ok: false; status: number; error: string };

/**
 * 从上传请求体中取出稿件原文:multipart 走文件解析,否则按 JSON `{ text }` 读取。
 * 文件超过 MAX_UPLOAD_MB 时返回 ok:false(闸口单点收口,projects 与 revision 路由共用);
 * 其余取文错误(非法 JSON/不支持的格式)照常抛出,由路由 catch 统一转 500。
 */
export async function readUploadPayload(req: Request): Promise<ReadUploadResult> {
  const ct = req.headers.get("content-type") ?? "";
  if (ct.includes("multipart/form-data")) {
    const form = await req.formData();
    const title = String(form.get("title") ?? "");
    const targetJournal = String(form.get("targetJournal") ?? "");
    let rawText = "";
    let fileName: string | undefined;
    const file = form.get("file");
    if (file && typeof file === "object" && "arrayBuffer" in file) {
      const f = file as File;
      if (f.size > MAX_UPLOAD_MB * 1024 * 1024) {
        return {
          ok: false,
          status: 400,
          error: `文件超过 ${MAX_UPLOAD_MB}MB 上限,请拆分或压缩后上传`,
        };
      }
      fileName = f.name;
      rawText = await extractTextFromFile(f);
    }
    return { ok: true, payload: { rawText, title, targetJournal, fileName } };
  }
  const body = (await req.json()) as { text?: string; title?: string; targetJournal?: string };
  return {
    ok: true,
    payload: {
      rawText: String(body.text ?? ""),
      title: String(body.title ?? ""),
      targetJournal: String(body.targetJournal ?? ""),
    },
  };
}

export interface SanitizedParseResult {
  title: string;
  /** 已脱敏的章节(可直接入库) */
  sections: Section[];
  redactions: number;
  /** 全部章节脱敏明细聚合 */
  details: Record<string, number>;
  authorBlockRemoved: boolean;
}

/** sectionize 切分后逐节脱敏并聚合统计;projects 与 revision 路由共用同一口径 */
export function sectionizeAndSanitize(rawText: string): SanitizedParseResult {
  const parsed = sectionize(rawText);
  const sections: Section[] = [];
  const details: Record<string, number> = {};
  let redactions = 0;
  for (const sec of parsed.sections) {
    const { text, report } = sanitizeText(sec.text);
    redactions += report.redactions;
    for (const [k, v] of Object.entries(report.details)) {
      details[k] = (details[k] ?? 0) + v;
    }
    sections.push({ ...sec, text });
  }
  return { title: parsed.title, sections, redactions, details, authorBlockRemoved: parsed.authorBlockRemoved };
}
