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
    // 데모 영상(Remotion) 프로젝트는 따로 관리한다
    "video/**",
    // OpenNext 빌드 산출물
    ".open-next/**",
    // Liquid Glass UI 원본 파일(수정 금지, 원본 그대로 복사한 외부 코드)
    "src/components/liquid-glass/**",
  ]),
]);

export default eslintConfig;
