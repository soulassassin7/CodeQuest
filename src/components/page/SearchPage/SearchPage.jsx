"use client";
import { useState, useCallback } from "react";
import SearchBox from "@/components/ui/SearchBox";
import Result from "@/components/ui/Result";

export default function SearchPage() {
  const [searchState, setSearchState] = useState({
    isSearching: false,
    isError: false,
    result: null,
    executionTime: null,
    source: null,
  });
  const [isClearing, setIsClearing] = useState(false);

  const handleClearCache = async () => {
    setIsClearing(true);
    try {
      await fetch("/api/search", { method: "DELETE" });
      // Simple feedback
      const btn = document.getElementById('clear-cache-btn');
      if (btn) {
        const originalText = btn.innerHTML;
        btn.innerHTML = 'Cleared!';
        setTimeout(() => { btn.innerHTML = originalText; }, 2000);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsClearing(false);
    }
  };

  const handleSearch = useCallback(async (query) => {
    if (!query?.trim()) return;
    setSearchState({ isSearching: true, isError: false, result: null, executionTime: null, source: null });
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      if (!response.ok) throw new Error("API request failed");
      const data = await response.json();
      setSearchState({
        isSearching: false,
        isError: false,
        result: data,
        executionTime: data.executionTime ?? null,
        source: data.source ?? null,
      });
    } catch (error) {
      console.error(error);
      setSearchState({ isSearching: false, isError: true, result: null, executionTime: null, source: null });
    }
  }, []);

  return (
    <div className="min-h-screen w-full">
      {/* Top Right Clear Cache Button */}
      <div className="fixed top-5 right-6 z-50">
        <button
          id="clear-cache-btn"
          onClick={handleClearCache}
          disabled={isClearing}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-200 rounded-full transition-all duration-200 disabled:opacity-50 glass"
          style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.4)' }}
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Clear Cache
        </button>
      </div>

      <main className="max-w-3xl mx-auto px-4 pt-20 sm:pt-24 pb-16 relative">
        <SearchBox onSearch={handleSearch} isSearching={searchState.isSearching} />
        <Result {...searchState} onSearch={handleSearch} />
      </main>
    </div>
  );
}