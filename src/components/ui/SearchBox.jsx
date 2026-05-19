"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import levenshtein from "@/lib/levenshtein.mjs";
import { keywordTypes } from "@/lib/dictionary.mjs";



// Dynamically build suggestions from the central dictionary
const SUGGESTIONS = {
  difficulty: Object.keys(keywordTypes).filter(k => keywordTypes[k] === "difficulty"),
  topics: Object.keys(keywordTypes).filter(k => keywordTypes[k] === "topic"),
  companies: Object.keys(keywordTypes).filter(k => keywordTypes[k] === "company"),
};

// Add badges for visual identification in the dropdown
const getTermType = (term) => keywordTypes[term] || "topic";


const ALL_TERMS = [...SUGGESTIONS.difficulty, ...SUGGESTIONS.topics, ...SUGGESTIONS.companies];

const SearchIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
  </svg>
);

const SpinnerIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-spin">
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </svg>
);

export default function SearchBox({ onSearch, isSearching }) {
  const [query, setQuery] = useState("");
  const [autocompleteItems, setAutocompleteItems] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Global '/' shortcut to focus the search bar
  useEffect(() => {
    const handleGlobalKey = (e) => {
      if (e.key === "/" && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape") {
        setShowDropdown(false);
        setActiveIndex(-1);
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleQueryChange = useCallback((e) => {
    const val = e.target.value;
    setQuery(val);
    setActiveIndex(-1);

    const lowerVal = val.toLowerCase().trim();
    if (lowerVal.length >= 2) {
      // 1. Prioritize terms that contain the entire phrase
      let matches = ALL_TERMS.filter((term) =>
        term.toLowerCase().includes(lowerVal)
      );

      // 2. If not enough matches, try matching individual words
      if (matches.length < 6) {
        const queryWords = lowerVal.split(/\s+/).filter((w) => w.length >= 2);
        const individualMatches = ALL_TERMS.filter((term) => {
          if (matches.includes(term)) return false;
          const termWords = term.toLowerCase().split(/\s+/);
          return queryWords.some((qw) =>
            termWords.some((tw) =>
              tw.startsWith(qw) || (tw.length >= 3 && levenshtein(qw, tw) <= 1)
            )
          );
        });
        matches = [...matches, ...individualMatches];
      }

      const finalMatches = matches.slice(0, 6);
      setAutocompleteItems(finalMatches);
      setShowDropdown(finalMatches.length > 0);
    } else {
      setAutocompleteItems([]);
      setShowDropdown(false);
    }
  }, [ALL_TERMS, query]);



  const handleSuggestionClick = useCallback((term) => {
    // Replace last word with the selected suggestion
    const words = query.split(" ");
    words[words.length - 1] = term;
    const newQuery = words.join(" ") + " ";
    setQuery(newQuery);
    setShowDropdown(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  }, [query]);

  const handleKeyDown = useCallback((e) => {
    if (showDropdown) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => Math.min(prev + 1, autocompleteItems.length - 1));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => Math.max(prev - 1, -1));
        return;
      }
      if (e.key === "Tab" || (e.key === "Enter" && activeIndex >= 0)) {
        e.preventDefault();
        handleSuggestionClick(autocompleteItems[activeIndex]);
        return;
      }
      if (e.key === "Escape") {
        setShowDropdown(false);
        return;
      }
    }
    if (e.key === "Enter" && query.trim()) {
      setShowDropdown(false);
      onSearch(query);
    }
  }, [showDropdown, autocompleteItems, activeIndex, query, onSearch, handleSuggestionClick]);

  const handleSearch = () => {
    if (query.trim()) {
      setShowDropdown(false);
      onSearch(query);
    }
  };

  return (
    <div className="text-center mb-10">
      <h1 className="text-4xl sm:text-5xl font-bold tracking-tight drop-shadow-[0_2px_24px_rgba(99,102,241,0.5)]">
        <span className="bg-linear-to-r from-blue-400 to-cyan-300 text-transparent bg-clip-text">Code</span>
        <span className="bg-linear-to-r from-purple-300 to-pink-300 text-transparent bg-clip-text">Quest</span>
      </h1>
      <p className="mt-3 text-slate-200/80 text-base">
        Use natural language to find DSA problems.{" "}
        <kbd className="inline-flex items-center px-1.5 py-0.5 text-xs font-semibold text-slate-200 rounded glass">
          /
        </kbd>{" "}
        to focus
      </p>

      <div className="mt-6 max-w-lg mx-auto relative" ref={dropdownRef}>
        <div className="flex items-center rounded-xl overflow-visible shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
          <input
            ref={inputRef}
            id="search-input"
            type="text"
            className="
              flex-1 px-5 py-3.5 rounded-l-xl text-white placeholder-slate-400/70
              focus:outline-none focus:ring-2 focus:ring-blue-400/60
              transition-all disabled:opacity-50 glass-input
            "
            placeholder='e.g., "easy array problems from google"'
            value={query}
            onChange={handleQueryChange}
            onKeyDown={handleKeyDown}
            disabled={isSearching}
            autoComplete="off"
            aria-label="Search for DSA problems"
            aria-autocomplete="list"
            aria-controls="autocomplete-list"
            aria-expanded={showDropdown}
          />
          <button
            id="search-button"
            className="
              flex items-center gap-2 px-5 py-3.5 bg-blue-600/90 text-white rounded-r-xl font-semibold
              hover:bg-blue-500 active:scale-95 transition-all disabled:bg-slate-700/60 disabled:cursor-not-allowed
              border-l border-white/10 backdrop-blur-sm
            "
            onClick={handleSearch}
            disabled={!query.trim() || isSearching}
            aria-label="Search"
          >
            {isSearching ? <SpinnerIcon /> : <SearchIcon />}
            <span className="hidden sm:inline">{isSearching ? "Searching" : "Search"}</span>
          </button>
        </div>

        {/* Autocomplete Dropdown - Hidden */}
        {false && showDropdown && (
          <ul
            id="autocomplete-list"
            role="listbox"
            className="absolute z-10 w-full mt-1.5 glass-dropdown rounded-xl shadow-2xl overflow-hidden"
          >
            {autocompleteItems.map((item, i) => (
              <li
                key={item}
                role="option"
                aria-selected={i === activeIndex}
                className={`flex items-center justify-between px-4 py-2.5 text-sm cursor-pointer transition-colors ${i === activeIndex
                    ? "bg-blue-500/20 text-white"
                    : "text-slate-200 hover:bg-white/5"
                  }`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSuggestionClick(item);
                }}
              >
                <span>{item}</span>
                <SuggestionBadge term={item} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Popular search chips */}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {["Easy Array", "Hard Dynamic Programming", "Google Medium", "Binary Tree", "Sliding Window"].map((chip) => (
          <button
            key={chip}
            onClick={() => { setQuery(chip); onSearch(chip); }}
            className="px-3 py-1 text-xs text-slate-200 rounded-full hover:text-white transition-all duration-200 glass"
            style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }}
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}

function SuggestionBadge({ term }) {
  const difficulties = ["Easy", "Medium", "Hard"];
  const companies = [
    "Google", "Amazon", "Microsoft", "Facebook", "Apple", "Netflix",
    "Uber", "Lyft", "Airbnb", "Adobe", "Bloomberg", "JPMorgan",
    "Goldman Sachs", "Palantir", "Stripe", "Flipkart", "Walmart",
    "Oracle", "IBM", "LinkedIn", "Samsung", "Nvidia",
  ];

  if (difficulties.includes(term)) {
    return <span className="text-xs px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 border border-purple-500/20">Difficulty</span>;
  }
  if (companies.includes(term)) {
    return <span className="text-xs px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/20">Company</span>;
  }
  return <span className="text-xs px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/20">Topic</span>;
}
