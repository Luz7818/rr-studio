import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { readUploadPayload, sectionizeAndSanitize } from "@/lib/parse";
import { isLlmConfigured } from "@/lib/llm";
import { getApiContext } from "@/lib/auth";
import { getPlanInfo, getLlmUsed, localPlanInfo, FREE_LLM_MONTHLY_LIMIT } from "@/lib/quota";
import type { Project } from "@/lib/types";

export async function GET() {
  const actx = await getApiContext();
  if (!actx.ok) return actx.res;

  const projects = await actx.ctx.store.list(actx.ctx.userId);
  const plan = actx.ctx.saas ? await getPlanInfo(actx.ctx.userId) : localPlanInfo(projects);
  const llmUsed = actx.ctx.saas ? await getLlmUsed(actx.ctx.userId) : 0;

  return NextResponse.json({
    llmConfigured: isLlmConfigured(),
    saas: actx.ctx.saas,
    plan,
    llmUsed,
    llmLimit: plan.limit === null ? null : FREE_LLM_MONTHLY_LIMIT,
    projects: projects.map((p) => ({
      id: p.id,
      title: p.title,
      status: p.status,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      fileName: p.meta.fileName,
      sections: p.sections.length,
      redactions: p.sanitize.redactions,
      critiqueCount: p.critique?.items.length ?? 0,
      reviewCount: p.reviews?.length ?? 0,
    })),
  });
}

export async function POST(req: NextRequest) {
  const actx = await getApiContext();
  if (!actx.ok) return actx.res;

  // SaaS 模式下执行免费额度检查(1 篇/自然月;Pro/Lab 无限)
  if (actx.ctx.saas) {
    const plan = await getPlanInfo(actx.ctx.userId);
    if (plan.limit !== null && plan.used >= plan.limit) {
      return NextResponse.json(
        {
          error: `免费版每月限 ${plan.limit} 篇稿件(本月已用 ${plan.used})。升级 Pro 解锁无限额度,见定价页。`,
          plan,
        },
        { status: 403 },
      );
    }
  }

  try {
    const uploaded = await readUploadPayload(req);
    if (!uploaded.ok) {
      return NextResponse.json({ error: uploaded.error }, { status: uploaded.status });
    }
    const { rawText, title, targetJournal, fileName } = uploaded.payload;

    if (!rawText.trim()) {
      return NextResponse.json({ error: "未提供有效的稿件内容" }, { status: 400 });
    }

    const parsed = sectionizeAndSanitize(rawText);
    if (parsed.sections.length === 0) {
      return NextResponse.json({ error: "解析后未得到有效内容,请检查文件" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const project: Project = {
      id: randomUUID(),
      title: title.trim() || parsed.title,
      createdAt: now,
      updatedAt: now,
      status: "uploaded",
      sections: parsed.sections,
      sanitize: {
        redactions: parsed.redactions,
        details: parsed.details,
        removedAuthorBlock: parsed.authorBlockRemoved,
      },
      meta: { fileName, targetJournal: targetJournal.trim() || undefined, language: "en" },
    };
    await actx.ctx.store.save(actx.ctx.userId, project);

    return NextResponse.json({ project }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "解析失败" }, { status: 500 });
  }
}
