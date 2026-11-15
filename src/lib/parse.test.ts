import { describe, expect, it } from "vitest";
import { MAX_UPLOAD_MB, readUploadPayload, sectionize, sectionizeAndSanitize } from "./parse";

const run = (body: string) => sectionize(body);

describe("sectionize", () => {
  it("按 IMRaD 标题切分章节", () => {
    const r = run("My Paper\n\nAbstract\nShort summary.\n\n1. Introduction\nWe study X.\n\n2. Methods\nWe do Y.");
    expect(r.sections.map((s) => s.heading)).toEqual(["Abstract", "Introduction", "Methods"]);
    expect(r.title).toBe("My Paper");
  });

  it("支持 IEEE 编号标题与罗马数字", () => {
    const r = run("T\n\nI. INTRODUCTION\nbody one\n\nII. RESULTS\nbody two");
    expect(r.sections.map((s) => s.heading)).toEqual(["Introduction", "Results"]);
  });

  it("修复 PDF 断词(conges-\\ntion)", () => {
    const r = run("T\n\n1. Introduction\nUrban conges-\ntion is costly.");
    expect(r.sections[0].text).toContain("congestion");
  });

  it("行内式 Abstract—body 正确切出", () => {
    const r = run("T\n\nAbstract—This paper studies a problem with enough body text after the dash to count.");
    expect(r.sections).toHaveLength(1);
    expect(r.sections[0].heading).toBe("Abstract");
    expect(r.sections[0].text).toContain("This paper studies");
  });

  it("标题页(作者/单位)整体排除且 authorBlockRemoved 为真", () => {
    const r = run("My Paper\n\nAlice Smith\nSome University\n\n1. Introduction\nbody here");
    expect(r.title).toBe("My Paper");
    expect(r.authorBlockRemoved).toBe(true);
    expect(r.sections.map((s) => s.heading)).toEqual(["Introduction"]);
    expect(JSON.stringify(r.sections)).not.toContain("Alice Smith");
  });

  it("单行标题页不算作者块", () => {
    const r = run("My Paper\n\n1. Introduction\nbody");
    expect(r.authorBlockRemoved).toBe(false);
  });

  it("同名章节自动合并(拆页重复标题)", () => {
    const r = run("T\n\n1. Introduction\nfirst part\n\n1. Introduction\nsecond part");
    expect(r.sections).toHaveLength(1);
    expect(r.sections[0].text).toContain("first part");
    expect(r.sections[0].text).toContain("second part");
  });

  it("References / Appendix / Acknowledgments 也按标题切出", () => {
    const r = run("T\n\n1. Introduction\nbody\n\nReferences\n[1] Someone.\n\nAppendix\nextra");
    expect(r.sections.map((s) => s.heading)).toEqual(["Introduction", "References", "Appendix"]);
  });

  it("无任何标题时整文作为 Manuscript 单节", () => {
    const r = run("Just some text without headings.\nAnother line.");
    expect(r.sections).toHaveLength(1);
    expect(r.sections[0].heading).toBe("Manuscript");
    expect(r.authorBlockRemoved).toBe(false);
  });

  it("正文行即使包含 Abstract 字样也不误切(超长行不走标题规则)", () => {
    const long = `T\n\n1. Introduction\n${"In this section the word abstract appears mid-sentence and the line keeps going well past the heading length limit. ".repeat(2)}`;
    const r = run(long);
    expect(r.sections.map((s) => s.heading)).toEqual(["Introduction"]);
  });
});

describe("sectionizeAndSanitize(切分 + 逐节脱敏聚合,上传路由共用口径)", () => {
  it("含邮箱/基金号样例返回脱敏 sections 且 details 聚合正确", () => {
    const r = sectionizeAndSanitize(
      "My Paper\n\n1. Introduction\nContact alice@example.edu for the data.\n\n2. Methods\nSupported by grant no. 123456.",
    );
    expect(r.sections.map((s) => s.heading)).toEqual(["Introduction", "Methods"]);
    expect(r.sections[0].text).toContain("[EMAIL]");
    expect(r.sections[0].text).not.toContain("alice@example.edu");
    expect(r.details.EMAIL).toBe(1);
    expect(r.details.GRANT).toBeGreaterThanOrEqual(1);
    expect(r.redactions).toBe(Object.values(r.details).reduce((a, b) => a + b, 0));
  });

  it("title 与 authorBlockRemoved 透传 sectionize 结果", () => {
    const r = sectionizeAndSanitize("My Paper\n\nAlice Smith\nSome University\n\n1. Introduction\nbody here");
    expect(r.title).toBe("My Paper");
    expect(r.authorBlockRemoved).toBe(true);
    expect(JSON.stringify(r.sections)).not.toContain("Alice Smith");
  });
});

describe("readUploadPayload(multipart/JSON 取文 + MAX_UPLOAD_MB 闸,上传路由共用)", () => {
  it("JSON text 载荷解析出 text/title/targetJournal", async () => {
    const req = new Request("http://localhost/api/projects", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "Manuscript body", title: "T", targetJournal: "J" }),
    });
    const r = await readUploadPayload(req);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.payload.rawText).toBe("Manuscript body");
      expect(r.payload.title).toBe("T");
      expect(r.payload.targetJournal).toBe("J");
      expect(r.payload.fileName).toBeUndefined();
    }
  });

  it("multipart 小文件走 extractTextFromFile 并带出 fileName", async () => {
    const form = new FormData();
    form.set("title", "T2");
    form.set("file", new File(["txt content"], "paper.txt", { type: "text/plain" }));
    const req = new Request("http://localhost/api/projects", { method: "POST", body: form });
    const r = await readUploadPayload(req);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.payload.rawText).toBe("txt content");
      expect(r.payload.fileName).toBe("paper.txt");
    }
  });

  it("超限 multipart 返回明确错误(ok:false,状态 400)", async () => {
    const form = new FormData();
    form.set("file", new File([new ArrayBuffer(MAX_UPLOAD_MB * 1024 * 1024 + 1)], "big.pdf"));
    const req = new Request("http://localhost/api/projects", { method: "POST", body: form });
    const r = await readUploadPayload(req);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.status).toBe(400);
      expect(r.error).toContain(`${MAX_UPLOAD_MB}MB 上限`);
    }
  });
});
