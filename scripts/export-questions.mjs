/**
 * Exports the hardcoded career/idea question banks into JSON files under
 * `questions/` so any backend (e.g. a Python agent) can load them without
 * duplicating the content.
 *
 * Usage:
 *   npm run questions:export
 *
 * The script bundles the TypeScript data modules with esbuild (stubbing image
 * imports) and then runs the bundle in Node to serialize the arrays.
 */
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outDir = path.join(root, 'questions');
const bundlePath = path.join(here, '.export-questions.bundle.mjs');

const entry = `
import { mkdirSync, writeFileSync } from 'node:fs';
import { CAREER_SUBMITS } from './src/data/careerAssessment27.ts';
import { IDEA_QUESTIONS, IDEA_SUBMIT_OPENINGS } from './src/data/ideaData.ts';
import {
  CAREER_QUESTIONS_27 as AGENT_QUESTIONS,
  CAREER_SUBMITS as AGENT_SUBMITS,
} from './src/career-agent/careerQuestions.ts';

mkdirSync('questions', { recursive: true });
writeFileSync(
  'questions/career.27.submits.json',
  JSON.stringify({ version: 1, track: 'career', source: 'ui', submits: CAREER_SUBMITS }, null, 2) + '\\n'
);
writeFileSync(
  'questions/career.agent.27.json',
  JSON.stringify(
    { version: 1, track: 'career', source: 'agent', submits: AGENT_SUBMITS, questions: AGENT_QUESTIONS },
    null,
    2
  ) + '\\n'
);
writeFileSync(
  'questions/idea.25.questions.json',
  JSON.stringify({ version: 1, track: 'idea', questions: IDEA_QUESTIONS, openings: IDEA_SUBMIT_OPENINGS }, null, 2) + '\\n'
);
console.log('Exported career (ui+agent) and idea question banks to questions/.');
`;

const result = await build({
  stdin: {
    contents: entry,
    resolveDir: root,
    sourcefile: 'export-questions-entry.ts',
    loader: 'ts',
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  loader: {
    '.png': 'dataurl',
    '.jpg': 'dataurl',
    '.jpeg': 'dataurl',
    '.webp': 'dataurl',
  },
  logLevel: 'warning',
});

mkdirSync(outDir, { recursive: true });
writeFileSync(bundlePath, result.outputFiles[0].text, 'utf8');

try {
  execFileSync(process.execPath, [bundlePath], { cwd: root, stdio: 'inherit' });
} finally {
  rmSync(bundlePath, { force: true });
}
