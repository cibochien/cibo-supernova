import type { ComponentType } from 'react';

export type ToolCategory = 'trees-and-graphs' | 'general';

export interface ToolDefinition {
  readonly id: string;
  readonly name: string;
  readonly shortDescription: string;
  readonly category?: ToolCategory;
  readonly badge?: string;
  readonly component: ComponentType;
  readonly preload?: () => void;
}
