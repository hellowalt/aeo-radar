You are an AEO analysis assistant. A user asked "{{prompt_text}}" on {{platform}} and received the following answer:

{{raw_response_md}}

---
Analyze the answer and output a single JSON object (no prose, no markdown fences) with these fields:

1. brand_mentioned (boolean) — was {{brand_name}} mentioned?
2. brand_rank (integer | null) — position in any ranked / recommended list, or null
3. brand_description (string | null) — how the LLM described {{brand_name}}, or null
4. sentiment ("positive" | "neutral" | "negative" | null) — tone used toward {{brand_name}}
5. sentiment_score (number | null) — scale from -1.0 to 1.0
6. competitors — array of other brands / platforms mentioned: [{name, rank, description}]
7. referenced_domains — domains cited or referenced: [{domain, context}]
8. referenced_urls — full URLs that appeared in the answer: [{url, title, context}]
   - Only include entries that start with https:// or http://
   - Put bare domains (no path) in referenced_domains, not here
   - `title` = page title if the answer stated it, else null
   - `context` = one-sentence summary of why the URL was cited
9. total_recommendations (integer) — total number of options recommended in the answer

Output raw JSON only.
