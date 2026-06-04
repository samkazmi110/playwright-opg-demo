export type ElementDebugDetails = {
  selector: string;
  count: number;
  sampleElements: Array<{
    tag: string;
    id: string | null;
    className: string | null;
    role: string | null;
    ariaLabel: string | null;
    text: string;
    html: string;
  }>;
};
