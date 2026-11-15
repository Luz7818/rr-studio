import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // 动态工作流的会话草稿/运行脚本(.dwf.ts/.mjs),非产品源码;
    // 不忽略会把 no-unused-expressions 等告警计进基线,冲掉 AGENTS.md 的「0 告警 0 错误」
    ".zcode/**",
  ]),
]);

export default eslintConfig;
