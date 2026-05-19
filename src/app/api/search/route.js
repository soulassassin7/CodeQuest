import { NextResponse } from "next/server";
import Groq from "groq-sdk";

import problemData from "@/lib/problem-data.json";
import { interpretQuery } from "@/lib/interpreter.mjs";
import { canonicalMap } from "@/lib/dictionary.mjs";
import { performance } from "perf_hooks";

import { removeStopwords, eng } from "stopword";
import pluralize from "pluralize";

// Prevent pluralize from ruining acronyms
pluralize.addUncountableRule('dfs');
pluralize.addUncountableRule('bfs');

const searchCacheV3 = new Map();
const CACHE_MAX_SIZE = 200;

// Normalizes query for better cache hit rate using professional NLP libraries
function normalizeQuery(query) {
  if (!query) return "";
  
  // Custom domain-specific words to ignore (standard English words are handled by 'stopword')
  const domainStopWords = ["problem", "problems", "question", "questions", "topic", "concept", "solve", "using", "describe", "list", "show", "find"];
  
  // 1. Lowercase and split by non-word characters
  const rawWords = query.toLowerCase().split(/[^a-z0-9]+/);
  
  // 2. Remove standard English stopwords + our domain stopwords
  const meaningfulWords = removeStopwords(rawWords, [...eng, ...domainStopWords]);

  
  // 3. Apply canonical mappings (synonyms like 'tough' -> 'hard', 'dfs' -> 'depth-first search')
  // 4. Flatten multi-word results (e.g. 'depth-first search' -> ['depth', 'first', 'search'])
  // 5. Singularize all words (e.g., "arrays" -> "array")
  // 6. Sort to make it order-independent
  return meaningfulWords
    .filter(word => word.length > 0)
    .flatMap(word => {
      const canonical = canonicalMap[word.toLowerCase()];
      if (canonical) console.log(`Normalizer: Mapping "${word}" -> "${canonical}"`);
      const value = canonical ? canonical.toLowerCase() : word;
      return value.split(/[^a-z0-9]+/); 
    })

    .map(word => pluralize.singular(word))
    .filter(word => word.length > 0)
    .sort()
    .join(" ");
}





async function groqResponseToQuery({ query }) {
  if (process.env.MOCK_SEARCH === "1") {
    return [["easy"], ["binary search"], ["google"], [query]];
  }

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  const prompt = `Extract and return only the following in exactly 4 lines. If no value is found for a line, return only "none".
Difficulty level only if mentioned in query, strictly classify in easy/medium/hard (comma-separated/none)
Relevant DSA topic inferred from the semantic meaning of the query in a DSA/LeetCode context, use official LeetCode singular topic names (comma-separated/none). For example: "explore all possibilities" = Backtracking, "one node points to another" = Linked List, "shortest path" = Graph, "divide and conquer" = Divide and Conquer.
Associated companies only if mentioned (comma-separated/none)
Return query after correcting grammatical/spelling mistakes.
If a word is confusing or hyperbolic (e.g. "monstrous"), ignore it and extract facets from the rest of the query.
Strictly no other text, explanations, or deviations.
Respond directly with only the requested information.

Query: "${query}"`;



  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.3-70b-versatile",
      temperature: 0.1,
    });

    const responseText = chatCompletion.choices[0]?.message?.content || "";
    const responseLines = responseText.split("\n").filter(l => l.trim().length > 0);

    return responseLines.map((line, index) => {
      if (index === 3) return [line.trim()];
      return line
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter((e) => e && e !== "none");
    });


  } catch (err) {
    console.error("Groq API Error:", err);
    return [[], [], [], [query]];
  }
}


export async function POST(request) {
  const t0 = performance.now();

  try {
    const body = await request.json();
    const query = body["query"];

    // Check cache with normalized key
    const cacheKey = normalizeQuery(query);
    if (cacheKey && searchCacheV3.has(cacheKey)) {
      const t1 = performance.now();
      const execMs = parseFloat((t1 - t0).toFixed(2));
      console.log(`Cache-Hit [${cacheKey}] executionTime:`, execMs, "ms");
      const cached = searchCacheV3.get(cacheKey);
      return NextResponse.json({ ...cached, executionTime: execMs, source: "Cache Hit" });
    }

    if (!query) {
      return NextResponse.json({ result: [], facets: {} }, { status: 400 });
    }

    // ── Layer 1: Rule-based Parser (Fast and free) ────────────────────────────
    const ruleBasedResult = interpretQuery(query);
    let facets = {
      difficulty: ruleBasedResult.difficulty.map(d => d.toLowerCase()),
      topics: ruleBasedResult.topics.map(t => t.toLowerCase()),
      companies: ruleBasedResult.companies.map(c => c.toLowerCase()),
    };

    let effectiveQuery = query;
    let isGeminiUsed = false;

    // A query is "complex" if it has significant descriptive text left after keyword extraction
    const wordsLeft = ruleBasedResult.remainingQuery.split(/\s+/).filter(Boolean).length;
    const isQueryComplex = wordsLeft > 2; // e.g., "linear nodes pointing to the next"
    const foundAnyFacets = facets.difficulty.length > 0 || facets.topics.length > 0 || facets.companies.length > 0;

    if (!foundAnyFacets || isQueryComplex) {
      // ── Layer 2: Direct Title Match (exact / substring) ─────────────────────
      // Rule-based found nothing useful — before paying the Groq cost, try a
      // fast title scan. Handles cases like "two sum", "kth largest", etc.
      // Rank: exact full match → starts-with → general substring.
      const lq = query.trim().toLowerCase();
      const exactMatches      = problemData.filter(p => p.title.toLowerCase() === lq);
      const startsWithMatches = exactMatches.length === 0
        ? problemData.filter(p => p.title.toLowerCase().startsWith(lq))
        : [];
      const substringMatches  = exactMatches.length === 0 && startsWithMatches.length === 0
        ? problemData.filter(p => p.title.toLowerCase().includes(lq))
        : [];

      const directHits = [...exactMatches, ...startsWithMatches, ...substringMatches];

      if (directHits.length > 0) {
        const t1 = performance.now();
        const execMs = parseFloat((t1 - t0).toFixed(2));
        console.log(`Direct-Match [${lq}] executionTime:`, execMs, "ms");

        const directResult = directHits.map(({ description, ...rest }) => rest);
        const directPayload = { result: directResult, facets: { difficulty: [], topics: [], companies: [] } };

        if (cacheKey) {
          if (searchCacheV3.size >= CACHE_MAX_SIZE) {
            searchCacheV3.delete(searchCacheV3.keys().next().value);
          }
          searchCacheV3.set(cacheKey, directPayload);
        }

        return NextResponse.json({ ...directPayload, executionTime: execMs, source: "Direct Match" });
      }
      // ────────────────────────────────────────────────────────────────────────

      // ── Layer 3: Groq API fallback (semantic intent) ─────────────────────────
      isGeminiUsed = true;
      const groqResponseArray = await groqResponseToQuery({ query });
      const [difficultyArr, topicsArr, companiesArr, correctedQueryArr] = groqResponseArray;

      // Merge facets (rule-based + Groq)
      facets = {
        difficulty: [...new Set([...facets.difficulty, ...difficultyArr.map(d => d.toLowerCase())])],
        topics: [...new Set([...facets.topics, ...topicsArr.map(t => t.toLowerCase())])],
        companies: [...new Set([...facets.companies, ...companiesArr.map(c => c.toLowerCase())])],
      };
      effectiveQuery = correctedQueryArr[0] || query;
    }

    const hasFacets =
      facets.difficulty.length ||
      facets.topics.length ||
      facets.companies.length;

    // 2. Filtering
    let searchResult = [...problemData];

    if (facets.difficulty.length > 0) {
      searchResult = searchResult.filter((p) =>
        facets.difficulty.some((d) => p.difficulty.toLowerCase() === d)
      );
    }

    if (facets.topics.length > 0) {
      searchResult = searchResult.filter((p) =>
        facets.topics.every((t) =>
          p.topics.some((pt) => pt.toLowerCase() === t)
        )
      );
    }

    if (facets.companies.length > 0) {
      searchResult = searchResult.filter((p) =>
        facets.companies.every((c) =>
          p.companies.some((pc) => pc.toLowerCase() === c)
        )
      );
    }

    if (!hasFacets) {
      searchResult = problemData.filter((p) =>
        p.title.toLowerCase().includes(effectiveQuery.toLowerCase())
      );
    }

    const finalResult = searchResult.map(({ description, ...rest }) => rest);

    const t1 = performance.now();
    const execMs = parseFloat((t1 - t0).toFixed(2));
    const versionLabel = isGeminiUsed ? "Groq Fallback" : "Rule-Based";
    console.log(`${versionLabel} executionTime:`, execMs, "ms");

    // Cached payload does NOT include timing so every cache hit can attach fresh timing
    const cachePayload = { result: finalResult, facets: facets };
    const responsePayload = { ...cachePayload, executionTime: execMs, source: versionLabel };

    // Store in cache (evict oldest entry if at capacity)
    if (cacheKey) {
      if (searchCacheV3.size >= CACHE_MAX_SIZE) {
        searchCacheV3.delete(searchCacheV3.keys().next().value);
      }
      searchCacheV3.set(cacheKey, cachePayload);
    }

    return NextResponse.json(responsePayload);
  } catch (error) {
    const t1 = performance.now();
    console.log("Groq-Version executionTime (error):", (t1 - t0).toFixed(2), "ms");


    console.error("Search API Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE() {
  searchCacheV3.clear();
  console.log("Cache cleared manually via API.");
  return NextResponse.json({ message: "Cache cleared successfully" });
}
