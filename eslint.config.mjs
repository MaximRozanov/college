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
    // Бэкенд лежит в этом же репозитории (папка college_cms): его venv
    // содержит тысячи чужих .js (Django admin, DRF, boto3). Линтим только
    // фронтенд — саму папку бэкенда и любые .venv целиком.
    "college_cms/**",
    "backend/**",
    "**/.venv/**",
  ]),
]);

export default eslintConfig;
