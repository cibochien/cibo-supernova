import type { ComponentType } from 'react';

export interface ToolDefinition {
  readonly id: string;
  readonly name: string;
  readonly shortDescription: string;
  readonly badge?: string;
  readonly component: ComponentType;
}
