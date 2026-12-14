export type CodeLanguage = 'typescript' | 'rust' | 'css' | 'json' | 'other';

export interface LanguageStatItem {
  readonly language: CodeLanguage;
  readonly label: string;
  readonly color: string;
  readonly files: number;
  readonly loc: number;
  readonly percentage: number;
}

export interface LargestFileEntry {
  readonly filePath: string;
  readonly loc: number;
  readonly language: CodeLanguage;
}

export interface LanguageStats {
  readonly generatedAt: string;
  readonly totalFiles: number;
  readonly totalLoc: number;
  readonly items: readonly LanguageStatItem[];
  readonly topLargestFiles?: readonly LargestFileEntry[];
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
  /** 同模組輔助檔案（相對路徑或資料夾前綴，如 `src/shell/`），用於消除重構時 UNTRACKED 雜訊 */
  readonly trackedPaths?: readonly string[];
}

export type ArchitectureRegistry = readonly MacroModuleEntry[];

export type GitFingerprint =
  | {
      readonly status: 'available';
      readonly branch: string;
      readonly shortCommit: string;
      readonly dirty: boolean;
    }
  | {
      readonly status: 'unknown';
      readonly reason: string;
    };

export type DriftStatus =
  | { readonly kind: 'clean' }
  | {
      readonly kind: 'drifted';
      readonly untracked: readonly string[];
      readonly missing: readonly string[];
    };

export interface DriftReport {
  readonly checkedAt: string;
  readonly trackedCount: number;
  readonly scannedCount: number;
  readonly status: DriftStatus;
}

export interface TechStackVersions {
  readonly react: string;
  readonly vite: string;
  readonly tauri: string;
}

export type HealthSnapshot =
  | { readonly status: 'not_run' }
  | {
      readonly status: 'available';
      readonly commit: string;
      readonly generatedAt: string;
      readonly eslintErrors: number;
      readonly eslintWarnings: number;
      readonly vitestFiles: number;
      readonly vitestPassed: number;
      readonly vitestFailed: number;
      readonly verifyDurationSec: number;
      readonly verifyPassed: boolean;
    };

export interface DevInspectorVirtualMeta {
  readonly generatedAt: string;
  readonly git: GitFingerprint;
  readonly languageStats: LanguageStats;
  readonly scannedFiles: readonly string[];
  readonly techStack: TechStackVersions;
  readonly healthSnapshot?: HealthSnapshot;
}

export interface AiStateReportInput {
  readonly generatedAt: string;
  readonly git: GitFingerprint;
  readonly languageStats: LanguageStats;
  readonly drift: DriftReport;
  readonly registry: ArchitectureRegistry;
  readonly techStack: TechStackVersions;
  readonly healthSnapshot?: HealthSnapshot;
  readonly runtimeSummary: {
    readonly activeToolId: string;
    readonly activePaneCount: number;
    readonly registeredToolCount: number;
    readonly canvasMetricsLabel?: string;
  };
}
