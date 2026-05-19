import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";

function toTitleCase(str) {
  if (!str) return "";
  return str
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

const difficultyConfig = {
  Easy: {
    classes: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    dot: "bg-emerald-400",
  },
  Medium: {
    classes: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    dot: "bg-amber-400",
  },
  Hard: {
    classes: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    dot: "bg-rose-400",
  },
};

// ─── Skeleton Loading Card ────────────────────────────────────────────────────
const SkeletonCard = ({ delay = 0 }) => (
  <motion.div
    className="glass-card rounded-xl p-5 animate-pulse"
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, delay }}
  >
    <div className="flex justify-between items-start mb-4">
      <div className="h-5 bg-white/10 rounded-md w-2/3" />
      <div className="h-5 bg-white/10 rounded-full w-14" />
    </div>
    <div className="h-3 bg-white/[0.07] rounded w-1/4 mb-2" />
    <div className="flex gap-2 mb-4">
      <div className="h-6 bg-white/[0.07] rounded w-16" />
      <div className="h-6 bg-white/[0.07] rounded w-20" />
      <div className="h-6 bg-white/[0.07] rounded w-14" />
    </div>
    <div className="mt-4 pt-4 border-t border-white/10 flex justify-end">
      <div className="h-8 bg-white/10 rounded-lg w-28" />
    </div>
  </motion.div>
);

// ─── Facet Pills ──────────────────────────────────────────────────────────────
const FacetPills = ({ facets }) => {
  if (!facets) return null;
  const allFacets = [
    ...facets.difficulty.map((d) => ({ label: toTitleCase(d), type: "difficulty" })),
    ...facets.topics.map((t) => ({ label: toTitleCase(t), type: "topic" })),
    ...facets.companies.map((c) => ({ label: toTitleCase(c), type: "company" })),
  ];
  if (allFacets.length === 0) return null;

  const textColors = {
    difficulty: "text-purple-300",
    topic: "text-blue-300",
    company: "text-cyan-300",
  };

  return (
    <motion.div
      className="mb-5 flex flex-wrap items-center gap-2"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <span className="text-xs text-slate-300 font-medium uppercase tracking-wider mr-1">
        Applied:
      </span>
      {allFacets.map((f) => (
        <span
          key={`${f.type}-${f.label}`}
          className={`px-2.5 py-0.5 text-xs font-medium rounded-full glass ${textColors[f.type]}`}
          style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }}
        >
          {f.label}
        </span>
      ))}
    </motion.div>
  );
};

// ─── Problem Card ─────────────────────────────────────────────────────────────
const ProblemCard = ({ problem, index }) => {
  const difficulty = toTitleCase(problem.difficulty);
  const config = difficultyConfig[difficulty] || difficultyConfig.Medium;
  const leetcodeUrl =
    problem.url ||
    `https://leetcode.com/problems/${problem.title.toLowerCase().split(" ").join("-")}`;

  return (
    <motion.div
      className="glass-card rounded-xl p-5 hover:bg-white/[0.08] transition-all duration-200 group"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.04, 0.4) }}
      layout
    >
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-base font-semibold text-white pr-4 transition-colors">
          {toTitleCase(problem.title)}
        </h3>
        {problem.difficulty && (
          <span
            className={`flex-shrink-0 flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${config.classes}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
            {difficulty}
          </span>
        )}
      </div>

      {problem.topics && problem.topics.length > 0 && (
        <div className="mb-3">
          <div className="flex flex-wrap gap-1.5">
            {problem.topics.map((t, idx) => {
              const topicColors = [
                "bg-blue-500/20 text-blue-300 border-blue-500/30",
                "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
                "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
                "bg-teal-500/20 text-teal-300 border-teal-500/30",
                "bg-violet-500/20 text-violet-300 border-violet-500/30",
                "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
              ];
              return (
                <span
                  key={t}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border ${topicColors[idx % topicColors.length]}`}
                >
                  {toTitleCase(t)}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {problem.companies && problem.companies.length > 0 && (
        <div className="mb-3">
          <div className="flex flex-wrap gap-1.5">
            {problem.companies.slice(0, 5).map((c, idx) => {
              const companyColors = [
                "bg-orange-500/20 text-orange-300 border-orange-500/30",
                "bg-amber-500/20 text-amber-300 border-amber-500/30",
                "bg-rose-500/20 text-rose-300 border-rose-500/30",
                "bg-pink-500/20 text-pink-300 border-pink-500/30",
                "bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/30",
              ];
              return (
                <span
                  key={c}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border ${companyColors[idx % companyColors.length]}`}
                >
                  {toTitleCase(c)}
                </span>
              );
            })}
            {problem.companies.length > 5 && (
              <span className="px-2 py-0.5 text-xs text-slate-300 rounded-md border border-white/[0.08]">
                +{problem.companies.length - 5} more
              </span>
            )}
          </div>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
        <a
          href={leetcodeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600/90 text-white rounded-lg text-sm font-semibold hover:bg-blue-500 active:scale-95 transition-all shadow-[0_2px_12px_rgba(59,130,246,0.4)]"
        >
          Solve
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 7h10v10" /><path d="M7 17 17 7" />
          </svg>
        </a>
      </div>
    </motion.div>
  );
};

// ─── Empty State ──────────────────────────────────────────────────────────────
const POPULAR_SEARCHES = [
  "Easy Array",
  "Hard Dynamic Programming",
  "Google Medium",
  "Binary Tree",
  "Sliding Window",
  "Backtracking Hard",
];

const EmptyState = ({ onSearch }) => (
  <motion.div
    className="text-center py-12"
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
  >
    <div className="text-4xl mb-3">🔍</div>
    <p className="text-white font-medium mb-1">No problems found</p>
    <p className="text-slate-300 text-sm mb-6">Try a different query or explore popular searches:</p>
    <div className="flex flex-wrap justify-center gap-2">
      {POPULAR_SEARCHES.map((s) => (
        <button
          key={s}
          onClick={() => onSearch(s)}
          className="px-3 py-1.5 text-sm text-slate-200 rounded-full hover:text-white transition-all duration-200 glass"
        >
          {s}
        </button>
      ))}
    </div>
  </motion.div>
);

// ─── Pagination Component ─────────────────────────────────────────────────────
const Pagination = ({ current, total, onPageChange }) => {
  if (total <= 1) return null;

  const pages = [];
  const delta = 3;
  const range = [];

  for (let i = Math.max(2, current - delta); i <= Math.min(total - 1, current + delta); i++) {
    range.push(i);
  }

  if (current - delta > 2) range.unshift("...");
  if (current + delta < total - 1) range.push("...");

  range.unshift(1);
  if (total > 1) range.push(total);

  return (
    <div className="flex items-center justify-center gap-2 mt-10 mb-6">
      <button
        onClick={() => onPageChange(current - 1)}
        disabled={current === 1}
        className="p-2 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>

      <div className="flex items-center gap-1">
        {range.map((p, i) => (
          p === "..." ? (
            <span key={`ellipsis-${i}`} className="px-3 py-1.5 text-slate-300">...</span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              className={`min-w-[40px] h-10 rounded-lg text-sm font-medium transition-all ${current === p
                  ? "bg-blue-600/90 text-white shadow-[0_2px_12px_rgba(59,130,246,0.4)]"
                  : "text-slate-200 hover:bg-white/10 glass"
                }`}
            >
              {p}
            </button>
          )
        ))}
      </div>

      <button
        onClick={() => onPageChange(current + 1)}
        disabled={current === total}
        className="p-2 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
    </div>
  );
};

// ─── Main Result Component ────────────────────────────────────────────────────
const ITEMS_PER_PAGE = 10;

export default function Result({ isSearching, isError, result, onSearch, executionTime, source }) {
  const [currentPage, setCurrentPage] = useState(1);
  const containerRef = useRef(null);

  // Reset page when search results change
  useEffect(() => {
    setCurrentPage(1);
  }, [result]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    // Scroll to the results container top
    if (containerRef.current) {
      containerRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (isSearching) {
    return (
      <div className="space-y-4">
        {[0, 1, 2, 3].map((i) => (
          <SkeletonCard key={i} delay={i * 0.06} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <motion.div
        className="text-center py-12"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="text-4xl mb-3">⚠️</div>
        <p className="text-rose-300 font-semibold">Something went wrong.</p>
        <p className="text-slate-300 text-sm mt-1">Please try again in a moment.</p>
      </motion.div>
    );
  }

  if (!result) {
    return (
      <motion.p
        className="text-center text-slate-300 mt-12 text-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        Start by searching for a problem above. Try{" "}
        <span className="text-white italic">"easy binary search from Amazon"</span>.
      </motion.p>
    );
  }

  if (result.result.length === 0) {
    return <EmptyState onSearch={onSearch} />;
  }

  const totalPages = Math.ceil(result.result.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedResults = result.result.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return (
    <div ref={containerRef} className="scroll-mt-24">
      <div className="flex items-center justify-between mb-2">
        <FacetPills facets={result.facets} />
      </div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-slate-300 text-sm">
          Showing <span className="text-white font-semibold">{startIndex + 1}</span>-
          <span className="text-white font-semibold">{Math.min(startIndex + ITEMS_PER_PAGE, result.result.length)}</span> of{" "}
          <span className="text-white font-semibold">{result.result.length}</span> problems
        </p>
        {executionTime != null && source && (
          <motion.span
            key={executionTime}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full glass ${source === "Cache Hit"
                ? "text-emerald-300"
                : source === "Direct Match"
                  ? "text-violet-300"
                  : source === "Rule-Based"
                    ? "text-blue-300"
                    : "text-amber-300"
              }`}
            title={`Query processed by: ${source}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
            {executionTime < 1000
              ? `${executionTime} ms`
              : `${(executionTime / 1000).toFixed(2)} s`}
            <span className="opacity-50">·</span>
            {source}
          </motion.span>
        )}
      </div>

      <div className="space-y-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            {paginatedResults.map((problem, index) => (
              <ProblemCard
                key={`${problem.title}-${index}`}
                problem={problem}
                index={index}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      <Pagination
        current={currentPage}
        total={totalPages}
        onPageChange={handlePageChange}
      />
    </div>
  );
}