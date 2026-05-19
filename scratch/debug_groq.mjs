import Groq from "groq-sdk";
import dotenv from "dotenv";
dotenv.config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const tests = [
  "tough problems on the topics which we explore all possibilities",
  "problems where one node points to the other sequentially",
  "find the best solution by breaking problem into sub-problems",
  "problems where we check each element against all others",
];

async function test(query) {
  const prompt = `Extract and return only the following in exactly 4 lines. If no value is found for a line, return only "none".
Difficulty level only if mentioned in query, strictly classify in easy/medium/hard (comma-separated/none)
Relevant DSA topic inferred from the semantic meaning of the query in a DSA/LeetCode context, use official LeetCode singular topic names (comma-separated/none). For example: "explore all possibilities" = Backtracking, "one node points to another" = Linked List, "shortest path" = Graph, "divide and conquer" = Divide and Conquer.
Associated companies only if mentioned (comma-separated/none)
Return query after correcting grammatical/spelling mistakes.
If a word is confusing or hyperbolic (e.g. "monstrous"), ignore it and extract facets from the rest of the query.
Strictly no other text, explanations, or deviations.
Respond directly with only the requested information.
Query: "${query}"`;

  const chatCompletion = await groq.chat.completions.create({
    messages: [{ role: "user", content: prompt }],
    model: "llama-3.3-70b-versatile",
    temperature: 0.1,
  });

  console.log(`\nQuery: "${query}"`);
  console.log("Response:", chatCompletion.choices[0]?.message?.content);
}

(async () => { for (const q of tests) await test(q); })();
