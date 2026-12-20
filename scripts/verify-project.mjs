import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");
const exists = (relative) => fs.existsSync(path.join(root, relative));
const require = createRequire(import.meta.url);
let ts;
try { ts = require("typescript"); }
catch {
  try { ts = require("/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript"); }
  catch { throw new Error("TypeScript is needed for source parsing. Run npm install first."); }
}

const requiredFiles = [
  "package.json", "tsconfig.json", "next.config.ts", ".env.example", "README.md",
  "PROJECT_BLUEPRINT.md", "IMPLEMENTATION_PLAN.md", "PROGRESS.md", "ARCHITECTURE.md",
  "DATABASE_SCHEMA.md", "DESIGN_SYSTEM.md", "TEST_REPORT.md", "DECISIONS.md",
  "supabase/config.toml", "supabase/migrations/202612200001_initial_schema.sql",
  "src/app/layout.tsx", "src/app/app/layout.tsx", "src/middleware.ts",
  "src/app/api/data/[resource]/route.ts", "src/app/api/ai/route.ts",
  "src/app/api/quiz/attempt/route.ts", "src/app/api/papers/route.ts",
  "src/app/reset-password/page.tsx", "src/lib/domain/grades.ts"
];
for (const file of requiredFiles) assert.ok(exists(file), `Missing required file: ${file}`);


// Resolve every local source import so a missing file is caught without installed packages.
const sourceFiles = [];
function collectSourceFiles(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) collectSourceFiles(full);
    else if (/\.(ts|tsx)$/.test(entry.name)) sourceFiles.push(full);
  }
}
collectSourceFiles(path.join(root, "src"));
for (const file of sourceFiles) {
  const source = fs.readFileSync(file, "utf8");
  for (const match of source.matchAll(/from\s+["'](@\/[^"']+|\.{1,2}\/[^"']+)["']/g)) {
    const specifier = match[1];
    const base = specifier.startsWith("@/") ? path.join(root, "src", specifier.slice(2)) : path.resolve(path.dirname(file), specifier);
    const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, path.join(base, "index.ts"), path.join(base, "index.tsx")];
    assert.ok(candidates.some((candidate) => fs.existsSync(candidate)), `Unresolved local import in ${path.relative(root, file)}: ${specifier}`);
  }
}

const packageJson = JSON.parse(read("package.json"));
const tsconfig = JSON.parse(read("tsconfig.json"));
assert.equal(packageJson.name, "scholar-os");
assert.ok(packageJson.dependencies.next && packageJson.dependencies.react && packageJson.dependencies["@supabase/ssr"]);
assert.equal(tsconfig.compilerOptions.strict, true);
assert.ok(!exists(".env.local"), "Secret-bearing local environment file must not be packaged.");

let sourceFileCount = 0;
let syntaxErrors = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".d.ts")) {
      sourceFileCount++;
      const result = ts.transpileModule(fs.readFileSync(full, "utf8"), {
        fileName: full,
        reportDiagnostics: true,
        compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.Preserve }
      });
      for (const diagnostic of result.diagnostics ?? []) {
        syntaxErrors.push(`${path.relative(root, full)}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, " ")}`);
      }
    }
  }
}
walk(path.join(root, "src"));
assert.deepEqual(syntaxErrors, [], `TypeScript/TSX syntax errors:\n${syntaxErrors.join("\n")}`);

const migration = read("supabase/migrations/202612200001_initial_schema.sql");
for (const marker of ["enable row level security", "auth.uid() = user_id", "paper-library", "one_active_session_per_user", "handle_new_user", "extracted_questions"]) {
  assert.ok(migration.includes(marker), `Migration missing security/data marker: ${marker}`);
assert.ok(migration.includes("drop policy if exists quiz_questions_select_own"), "Quiz answer keys must not be browser-selectable.");
assert.ok(migration.includes("revoke all on public.quiz_questions from anon, authenticated"), "Quiz answer-key table access must be revoked from browser roles.");
assert.ok(migration.includes("revoke all on public.ai_usage from anon, authenticated"), "AI usage ledger must not be browser-editable.");
}
const resourceRoute = read("src/app/api/data/[resource]/route.ts");
assert.ok(resourceRoute.includes("getAuthenticatedContext"));
assert.ok(resourceRoute.includes('.eq("user_id", auth.user.id)'));
assert.ok(resourceRoute.includes("parse") || resourceRoute.includes("safeParse"));
assert.ok(read("src/lib/validation/resources.ts").includes("paper_documents:"), "Paper documents must be available to the shared authenticated read/archive API.");
assert.ok(read("src/app/api/data/[resource]/[id]/route.ts").includes('resource !== "notifications"'), "Notifications do not have an updated_at column.");
const aiRoute = read("src/app/api/ai/route.ts");
assert.ok(aiRoute.includes("auth.user.id"));
assert.ok(aiRoute.includes("subjects") && aiRoute.includes("mistakes"));
assert.ok(!aiRoute.includes("NEXT_PUBLIC_AI_API_KEY"));
const quizRoute = read("src/app/api/quiz/attempt/route.ts");
assert.ok(quizRoute.includes("question.correct_answer"));
assert.ok(quizRoute.includes("mistake_records"));
assert.ok(quizRoute.includes("questions.some((question) => question.subject_id"));
assert.ok(quizRoute.includes("createAdminClient") && quizRoute.includes("admin.from(\"quiz_questions\")"));
assert.ok(quizRoute.includes("admin.from(\"quiz_attempts\")") && quizRoute.includes("admin.from(\"quiz_answers\")"));
assert.ok(read("src/app/api/quiz/generate/route.ts").includes("admin.from(\"quiz_questions\")"));
assert.ok(read("src/lib/server/ai.ts").includes("createAdminClient"));
assert.ok(read("src/app/api/quiz/generate/route.ts").includes("question.options.includes(question.correct_answer)"));
const paperRoute = read("src/app/api/papers/route.ts");
assert.ok(paperRoute.includes("%PDF-"));
assert.ok(paperRoute.includes("storage.from(bucket).upload"));

// Execute the real TypeScript grade module after transpiling it in-memory.
const gradeSource = read("src/lib/domain/grades.ts");
const gradeJs = ts.transpileModule(gradeSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const gradeModule = { exports: {} };
new Function("exports", "require", "module", gradeJs)(gradeModule.exports, require, gradeModule);
const { calculateGradeSummary, calculateScenarioGrade, estimateHistoricalTrend } = gradeModule.exports;

const weighted = calculateGradeSummary([
  { id: "a", title: "A", subject_id: "s", score: 80, max_score: 100, weight: 25, completed: true },
  { id: "b", title: "B", subject_id: "s", score: 90, max_score: 100, weight: 75, completed: true },
  { id: "c", title: "Future", subject_id: "s", score: null, max_score: null, weight: 50, completed: false }
]);
assert.equal(weighted.method, "weighted");
assert.equal(weighted.completedCount, 2);
assert.ok(Math.abs(weighted.percentage - 87.5) < 1e-9);

const simple = calculateGradeSummary([
  { id: "a", title: "A", subject_id: "s", score: 40, max_score: 50, weight: null, completed: true },
  { id: "b", title: "B", subject_id: "s", score: 90, max_score: 100, weight: null, completed: true }
]);
assert.equal(simple.method, "simple");
assert.equal(simple.percentage, 85);

const mixed = calculateGradeSummary([
  { id: "a", title: "A", subject_id: "s", score: 80, max_score: 100, weight: 20, completed: true },
  { id: "b", title: "B", subject_id: "s", score: 90, max_score: 100, weight: null, completed: true }
]);
assert.equal(mixed.method, "simple_incomplete_weights");
assert.equal(mixed.percentage, 85);

const scenario = calculateScenarioGrade(
  [{ id: "a", title: "A", subject_id: "s", score: 80, max_score: 100, weight: 40, completed: true }],
  [{ max_score: 100, projected_score: 90, weight: 60 }]
);
assert.equal(scenario.method, "weighted");
assert.equal(scenario.percentage, 86);

const trend = estimateHistoricalTrend([
  { id: "a", title: "A", subject_id: "s", assessment_date: "2026-01-01", score: 60, max_score: 100, weight: null, completed: true },
  { id: "b", title: "B", subject_id: "s", assessment_date: "2026-02-01", score: 70, max_score: 100, weight: null, completed: true },
  { id: "c", title: "C", subject_id: "s", assessment_date: "2026-03-01", score: 80, max_score: 100, weight: null, completed: true }
]);
assert.equal(trend.sampleSize, 3);
assert.equal(trend.percentage, 90);

console.log(`PASS: ${requiredFiles.length} required files present`);
console.log(`PASS: ${sourceFileCount} TypeScript/TSX source files parsed without syntax diagnostics`);
console.log(`PASS: ${sourceFiles.length} TypeScript/TSX files checked; all local imports resolve`);
console.log("PASS: schema/authentication/RLS, AI-context, quiz-persistence and PDF validation markers present");
console.log("PASS: weighted, simple, mixed-weight, scenario and historical-trend grade calculations");
