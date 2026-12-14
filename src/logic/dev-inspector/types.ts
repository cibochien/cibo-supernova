export type CodeLanguage = 'typescript' | 'rust' | 'css' | 'json' | 'other';

export interface LanguageStatItem {
  readonly language: CodeLanguage;
  readonly label: string;
  readonly color: string;
  readonly files: number;
  readonly loc: number;
  readonly percentage: number;
}

export interface LanguageStats {
  readonly generatedAt: string;
  readonly totalFiles: number;
  readonly totalLoc: number;
  readonly items: readonly LanguageStatItem[];
}

export interface PopoverExplanation {
  readonly summary: string;
  readonly tradeoff: string;
}

export interface MicroComponentEntry {
  readonly id: string;
  readonly name: string;
  readonly filePath: string;
  readonly language: CodeLanguage;
  readonly dataStructure: string;
  readonly timeComplexity: string;
  readonly spaceComplexity: string;
  readonly explanation: PopoverExplanation;
}

export type LiveStatusKind =
  | { readonly kind: 'static'; readonly label: string }
  | { readonly kind: 'readonly-shell'; readonly metricKey: 'activePanes' | 'registeredTools' };

export interface MacroModuleEntry {
  readonly id: string;
  readonly name: string;
  readonly primaryLanguage: CodeLanguage;
  readonly dataStructure: string;
  readonly timeComplexity: string;
  readonly spaceComplexity: string;
  readonly liveStatus: LiveStatusKind;
  readonly explanation: PopoverExplanation;
  readonly microComponents: readonly MicroComponentEntry[];
}

export type ArchitectureRegistry = readonly MacroModuleEntry[];
