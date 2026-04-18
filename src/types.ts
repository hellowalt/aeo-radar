export interface CrawlResult {
  promptId: number;
  llmPlatform: LLMPlatform;
  rawResponseMd: string | null;
  screenshotPath: string | null;
  status: 'success' | 'failed';
  errorMessage?: string;
}

export interface AnalysisResult {
  brand_mentioned: boolean;
  brand_rank: number | null;
  brand_description: string | null;
  sentiment: 'positive' | 'neutral' | 'negative' | null;
  sentiment_score: number | null;
  competitors: Array<{ name: string; rank: number | null; description: string }>;
  referenced_domains: Array<{ domain: string; context: string }>;
  referenced_urls: Array<{ url: string; title: string | null; context: string }>;
  total_recommendations: number;
}

export const LLM_PLATFORMS = ['chatgpt'] as const;
export type LLMPlatform = typeof LLM_PLATFORMS[number];
