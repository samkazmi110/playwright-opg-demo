import { AxeNode } from './axeNode.type';

export type AxeViolation = {
  id: string;
  impact: string | null;
  help: string;
  helpUrl: string;
  description?: string;
  nodes: AxeNode[];
};
