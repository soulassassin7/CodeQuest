
import levenshtein from './levenshtein.mjs';
import { canonicalMap, keywordTypes, validKeywords } from './dictionary.mjs';

const TYPO_THRESHOLD = 1;

export function interpretQuery(rawQuery) {
  const originalTokens = rawQuery.toLowerCase().split(/\s+/).filter(Boolean);
  const correctedTokens = [];

  for (const token of originalTokens) {
    if (validKeywords.includes(token)) {
      correctedTokens.push(token); continue;
    }
    let minDistance = Infinity; let bestMatch = token;
    for (const keyword of validKeywords) {
      if (Math.abs(token.length - keyword.length) > 2) continue; 
      const distance = levenshtein(token, keyword);
      if (distance < minDistance) { minDistance = distance; bestMatch = keyword; }
    }
    // Only allow typo correction for words longer than 3 characters to avoid false positives like 'all' -> 'll'
    const isCorrectionAllowed = token.length > 3 && minDistance <= TYPO_THRESHOLD;
    correctedTokens.push(isCorrectionAllowed ? bestMatch : token);
  }


  let normalizedQuery = correctedTokens.map(t => canonicalMap[t] || t).join(' ');
  const facets = { difficulty: new Set(), topics: new Set(), companies: new Set() };

  const sortedKeywords = Object.keys(keywordTypes).sort((a, b) => b.length - a.length);
  let lowerNormalized = normalizedQuery.toLowerCase();

  for (const keyword of sortedKeywords) {
    const lowerKeyword = keyword.toLowerCase();
    
    // Escape keyword for regex and add word boundaries to prevent substring matching
    // e.g. preventing "street" from matching "tree"
    const escapedKeyword = lowerKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escapedKeyword}\\b`, 'i');

    if (regex.test(lowerNormalized)) {
      const type = keywordTypes[keyword];
      const canonicalValue = canonicalMap[lowerKeyword] || keyword;
      if (type === 'difficulty') facets.difficulty.add(canonicalValue);
      if (type === 'topic') facets.topics.add(canonicalValue);
      if (type === 'company') facets.companies.add(canonicalValue);

      
      // Remove it from both normalized strings
      lowerNormalized = lowerNormalized.replace(regex, '');
      normalizedQuery = normalizedQuery.replace(new RegExp(`\\b${escapedKeyword}\\b`, 'ig'), '');
    }
  }
  return {
    difficulty: [...facets.difficulty], 
    topics: [...facets.topics], 
    companies: [...facets.companies],
    remainingQuery: normalizedQuery.trim().split(/\s+/).filter(Boolean).join(' ')
  };
}