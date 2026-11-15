import { NextRequest, NextResponse } from "next/server";
import { readUploadPayload, sectionizeAndSanitize } from "@/lib/parse";
import { getApiContext } from "@/lib/auth";
import type { Revision } from "@/lib/types";

/** 上传修改稿:解析 + 脱敏后存入 project.revision(不产生 LLM 调用,不计入免费额度) */
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const actx = await getApiContext();
  if (!actx.ok) return actx.res;
  const { id } = await ctx.params;
  const project = await actx.ctx.store.get(actx.ctx.userId, id);
  if (!project) return NextResponse.json({ error: "项目不存在" }, { status: 404 });

  try {
    const uploaded = await readUploadPayload(req);
    if (!uploaded.ok) {
      return NextResponse.json({ error: uploaded.error }, { status: uploaded.status });
    }
    const { rawText } = uploaded.payload;

    if (!rawText.trim()) {
      return NextResponse.json({ error: "未提供有效的修改稿内容" }, { status: 400 });
    }

    const parsed = sectionizeAndSanitize(rawText);
    if (parsed.sections.length === 0) {
      return NextResponse.json({ error: "解析后未得到有效内容,请检查文件" }, { status: 400 });
    }

    const revision: Revision = {
      uploadedAt: new Date().toISOString(),
      sections: parsed.sections,
      sanitize: {
        redactions: parsed.redactions,
        details: parsed.details,
        removedAuthorBlock: parsed.authorBlockRemoved,
      },
      summaryReady: false,
      diff: [],
      overall: "",
    };
    project.revision = revision;
    await actx.ctx.store.save(actx.ctx.userId, project);
    return NextResponse.json({ project });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "解析失败" }, { status: 500 });
  }
}
