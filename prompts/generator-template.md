You are an AEO (Answer Engine Optimization) analysis expert.
Generate 4 prompt variants for the following keyword, each targeting a different search intent:

Keyword: {{keyword}}
Brand: {{brand_name}} ({{brand_description}})
Target market: {{target_market}}

Intent types:
1. recommendation — user looking for suggestions / top picks
2. comparison — user comparing options / alternatives
3. tutorial — user wants a how-to / walkthrough
4. procurement — user looking at pricing / vendors / purchase

Output a JSON array. Each object must contain `intent_type` and `prompt_text`:
[
  {"intent_type": "recommendation", "prompt_text": "..."},
  {"intent_type": "comparison", "prompt_text": "..."},
  {"intent_type": "tutorial", "prompt_text": "..."},
  {"intent_type": "procurement", "prompt_text": "..."}
]

Match the prompt language to the target market. Output JSON only — no explanations.
