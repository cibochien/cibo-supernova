import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const toolsRoot = path.join(__dirname, 'src', 'tools');

const toolDirs = fs.existsSync(toolsRoot)
  ? fs
      .readdirSync(toolsRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  : [];

const logicRestrictedPaths = [
  {
    name: 'react',
    message: 'logic/ 為純演算法層，禁止 import react。',
  },
  {
    name: 'react-dom',
    message: 'logic/ 為純演算法層，禁止 import react-dom。',
  },
];

const logicRestrictedPatterns = [
  {
    group: ['react/*', 'react-dom/*'],
    message: 'logic/ 為純演算法層，禁止 import React 相關套件。',
  },
  {
    group: ['../ui', '../ui/**', '**/ui', '**/ui/**'],
    message: 'logic/ 為純演算法層，禁止反向 import ui/ 檔案。',
  },
];

const toolIsolationConfigs = toolDirs.flatMap((currentTool) => {
  const otherTools = toolDirs.filter((name) => name !== currentTool);
  const crossToolPatterns =
    otherTools.length > 0
      ? [
          {
            group: otherTools.flatMap((other) => [
              `../${other}`,
              `../${other}/**`,
              `../../${other}`,
              `../../${other}/**`,
              `../../../${other}`,
              `../../../${other}/**`,
              `**/tools/${other}`,
              `**/tools/${other}/**`,
            ]),
            message:
              '嚴禁跨工具直接 import：各工具必須保持模組隔離，僅可透過 src/shell/ 或 src/tools/registry.ts 溝通。',
          },
        ]
      : [];

  return [
    {
      files: [`src/tools/${currentTool}/**/*.{ts,tsx}`],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: crossToolPatterns,
          },
        ],
      },
    },
    {
      files: [`src/tools/${currentTool}/logic/**/*.{ts,tsx}`],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            paths: logicRestrictedPaths,
            patterns: [...logicRestrictedPatterns, ...crossToolPatterns],
          },
        ],
      },
    },
  ];
});

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', 'public/**', 'src-tauri/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      'max-lines': ['warn', { max: 400, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['warn', { max: 150, skipBlankLines: true, skipComments: true }],
    },
  },
  ...toolIsolationConfigs,
  {
    files: ['src/logic/sandbox/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: logicRestrictedPaths,
          patterns: logicRestrictedPatterns,
        },
      ],
    },
  },
);
