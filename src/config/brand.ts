/**
 * Brand Configuration
 * ===================
 *
 * Edit this file to monitor your own brand on AI answer engines.
 *
 * All prompt generation, analysis, and dashboard copy read from this single
 * source of truth. Nothing else needs to change when you fork the project.
 */

export interface BrandConfig {
  /**
   * The brand name the analyzer will look for in AI responses.
   * Example: 'Acme Corp', 'Stripe', 'OpenAI'.
   */
  name: string;

  /**
   * One-line description of what your brand does. Injected into prompt
   * generation so the LLM understands product context.
   * Example: 'a project management SaaS for small teams'.
   */
  description: string;

  /**
   * Target market / language context. Influences how the LLM generates
   * prompts and interprets sentiment.
   * Example: 'English-speaking SMB owners in North America'.
   */
  targetMarket: string;

  /**
   * Seed keywords — the topics you want to measure visibility on. Each
   * keyword is expanded into 4 intent-specific prompts during seed.
   */
  keywords: Array<{
    keyword: string;
    category: string;
  }>;
}

/**
 * Default configuration — a generic software-product example.
 * Replace every field with your own brand before seeding.
 */
export const brand: BrandConfig = {
  name: 'YourBrand',
  description: 'a software product (replace with your brand description)',
  targetMarket: 'English-speaking users worldwide',
  keywords: [
    { keyword: 'project management software', category: 'Product' },
    { keyword: 'team collaboration tool', category: 'Product' },
    { keyword: 'task tracking app', category: 'Service' },
    { keyword: 'remote team software', category: 'Service' },
  ],
};
