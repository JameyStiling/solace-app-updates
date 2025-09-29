"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Advocate = {
  id?: number;
  firstName: string;
  lastName: string;
  city: string;
  degree: string;
  specialties: string[];
  yearsOfExperience: number;
  phoneNumber: number;
};

type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
};

function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced as T;
}

export default function Home() {
  const formatPhone = (value: number | string) => {
    const digits = String(value).replace(/\D/g, "").slice(0, 15);
    if (digits.length === 10) {
      return digits.replace(/(\d{3})(\d{3})(\d{4})/, "($1) $2-$3");
    }
    if (digits.length === 11 && digits.startsWith("1")) {
      return digits.replace(/1(\d{3})(\d{3})(\d{4})/, "+1 ($1) $2-$3");
    }
    return digits;
  };
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebounce(searchQuery, 350);
  const [degree, setDegree] = useState("");
  const [minExp, setMinExp] = useState<string>("");
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);

  const [data, setData] = useState<Advocate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasFetched, setHasFetched] = useState(false);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 9,
    total: 0,
    totalPages: 1,
    hasPrev: false,
    hasNext: false,
  });
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());

  const fetchAdvocates = useCallback(async (q?: string, page: number = 1, pageSize: number = 9) => {
    setLoading(true);
    if (!hasFetched) setHasFetched(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q && q.trim()) params.set("q", q.trim());
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));
      if (degree.trim()) params.set("degree", degree.trim());
      if (minExp.trim()) params.set("minExp", String(parseInt(minExp) || 0));
      if (selectedSpecialties.length) params.set("specialties", selectedSpecialties.join(","));
      const res = await fetch(`/api/advocates?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load advocates");
      const json = await res.json();
      setData(json.data || []);
      setPagination(json.pagination || {
        page: 1,
        pageSize,
        total: (json.data || []).length,
        totalPages: 1,
        hasPrev: false,
        hasNext: false,
      });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Unknown error";
      setError(message);
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [hasFetched, degree, minExp, selectedSpecialties]);

  useEffect(() => {
    fetchAdvocates(debouncedQuery, 1, 9);
  }, [debouncedQuery, degree, minExp, selectedSpecialties, fetchAdvocates]);

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
  }, []);

  const handleSearchClear = useCallback(() => {
    setSearchQuery("");
  }, []);

  const handlePageChange = useCallback((page: number) => {
    fetchAdvocates(debouncedQuery, page, pagination.pageSize);
  }, [debouncedQuery, fetchAdvocates, pagination.pageSize]);

  const handleContactAdvocate = useCallback((advocate: Advocate) => {
    const phoneFormatted = advocate.phoneNumber
      .toString()
      .replace(/(\d{3})(\d{3})(\d{4})/, "($1) $2-$3");
    alert(`Contact ${advocate.firstName} ${advocate.lastName} at ${phoneFormatted}`);
  }, []);

  const searchResultsText = useMemo(() => {
    if (!hasFetched) return "";
    if (loading && data.length === 0) return "";
    const { total } = pagination;
    const hasQuery = debouncedQuery.trim().length > 0;
    if (total === 0) {
      return hasQuery ? `No advocates found for "${debouncedQuery}"` : "No advocates available";
    }
    return hasQuery
      ? `${total} advocate${total !== 1 ? "s" : ""} found for "${debouncedQuery}"`
      : `${total} advocate${total !== 1 ? "s" : ""} available`;
  }, [hasFetched, loading, pagination.total, debouncedQuery, data.length]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white backdrop-blur border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold text-gray-900">
              Find Your Healthcare Advocate
            </h1>
            <p className="text-sm text-gray-600 max-w-2xl">
              Connect with experienced professionals who can guide you through your medical journey
            </p>
          </div>
            <div className="w-full sm:w-auto">
              <div className="relative">
                <input
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search by name, specialty, city, or keyword..."
                  className="w-full sm:w-96 rounded-md border border-gray-300 bg-white px-10 py-2 text-sm text-gray-900 placeholder-gray-400 focus-visible:focus-visible"
                  aria-label="Search advocates"
                />
                <svg className="pointer-events-none absolute left-3 top-2.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z" />
                </svg>
                {searchQuery && (
                  <button
                    onClick={handleSearchClear}
                    className="absolute right-2 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100"
                    aria-label="Clear search"
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5"><path d="M6.225 4.811a1 1 0 011.414 0L12 9.172l4.361-4.361a1 1 0 111.414 1.414L13.414 10.586l4.361 4.361a1 1 0 01-1.414 1.414L12 12l-4.361 4.361a1 1 0 01-1.414-1.414l4.361-4.361-4.361-4.361a1 1 0 010-1.414z"/></svg>
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:flex-wrap gap-2">
              <label className="flex items-center gap-2 text-xs text-gray-600">
                <span className="whitespace-nowrap">Degree</span>
                <select
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                className="h-8 rounded-md border border-gray-300 bg-white px-2 text-xs text-gray-900"
                aria-label="Filter by degree"
              >
                <option value="">All Degrees</option>
                <option value="MD">MD</option>
                <option value="PhD">PhD</option>
                <option value="MSW">MSW</option>
              </select>
              </label>
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <span className="whitespace-nowrap">Min years</span>
                <input
                type="number"
                min={0}
                inputMode="numeric"
                pattern="[0-9]*"
                value={minExp}
                onChange={(e) => setMinExp(e.target.value)}
                placeholder="0+"
                className="h-8 w-20 rounded-md border border-gray-300 bg-white px-2 text-xs text-gray-900"
                aria-label="Minimum years of experience"
              />
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <span>Specialties:</span>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Anxiety",
                    "Depression",
                    "ADHD",
                    "Trauma & PTSD",
                    "Pediatrics",
                    "Women's issues (post-partum, infertility, family planning)",
                    "Substance use/abuse",
                  ].map((s) => {
                    const selected = selectedSpecialties.includes(s);
                    return (
                      <label
                        key={s}
                        className={`cursor-pointer select-none rounded-full border px-2.5 py-1 ${
                          selected
                            ? "bg-blue-50 border-blue-200 text-blue-700"
                            : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={selected}
                          onChange={(e) => {
                            setSelectedSpecialties((prev) => {
                              if (e.target.checked) return Array.from(new Set([...prev, s]));
                              return prev.filter((v) => v !== s);
                            });
                          }}
                        />
                        <span className="whitespace-nowrap">{s}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {searchResultsText && (
          <div className="mb-6">
            <p className="text-sm text-gray-600 flex items-center gap-2">
              {loading && <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-500" />}
              {searchResultsText}
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <div className="flex">
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Error loading advocates</h3>
                <p className="mt-1 text-sm text-red-700">{error}</p>
                <button onClick={() => fetchAdvocates(debouncedQuery, pagination.page)} className="mt-2 text-sm text-red-800 underline hover:no-underline">Try again</button>
              </div>
            </div>
          </div>
        )}

        {loading && (data.length === 0 || !hasFetched) && (
          <div className="flex justify-center items-center py-12">
            <div className="text-center">
              <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
              <p className="text-gray-600">Loading advocates...</p>
            </div>
          </div>
        )}

        {!loading && !error && hasFetched && data.length === 0 && (
          <div className="text-center py-12">
            <div className="w-12 h-12 mx-auto mb-4 text-gray-400">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">{debouncedQuery.trim() ? "No advocates found" : "No advocates available"}</h3>
            <p className="text-gray-600 mb-4">{debouncedQuery.trim() ? "Try adjusting your search terms or clearing the search to see all advocates." : "There are currently no advocates in our directory."}</p>
            {debouncedQuery.trim() && (
              <button onClick={handleSearchClear} className="btn-primary">Clear search</button>
            )}
          </div>
        )}

        {!loading && !error && data.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {data.map((a) => {
                const cardKey = `${a.id ?? `${a.firstName}-${a.lastName}-${a.phoneNumber}`}`;
                const isExpanded = expandedCards.has(cardKey);
                const baseVisible = 6; // number of tags to show before "+N more"
                const visibleCount = isExpanded ? a.specialties.length : Math.min(a.specialties.length, baseVisible);
                const remaining = Math.max(0, a.specialties.length - visibleCount);
                const formattedPhone = formatPhone(a.phoneNumber);
                return (
                <div key={cardKey} className="card-hover rounded-xl border border-gray-200 bg-white p-5 shadow-sm h-full flex flex-col">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{a.firstName} {a.lastName}</h3>
                      <p className="text-sm text-gray-600">{a.degree} • {a.yearsOfExperience} yrs experience</p>
                    </div>
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">{a.city}</span>
                  </div>
                  {a.specialties?.length > 0 && (
                    <>
                      <div className={`mt-3 relative ${!isExpanded ? "max-h-24 overflow-hidden" : ""}`}>
                        <div className="flex flex-wrap gap-2">
                          {a.specialties.slice(0, visibleCount).map((s, i) => (
                            <span key={`${s}-${i}`} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700">{s}</span>
                          ))}
                        </div>
                        {!isExpanded && remaining > 0 && (
                          <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white to-transparent" />
                        )}
                      </div>
                      <div className="mt-2">
                        {!isExpanded && remaining > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = new Set(expandedCards);
                              next.add(cardKey);
                              setExpandedCards(next);
                            }}
                            className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700 hover:bg-gray-200"
                            aria-label={`Show ${remaining} more specialties`}
                          >
                            +{remaining} more
                          </button>
                        )}
                        {isExpanded && a.specialties.length > baseVisible && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = new Set(expandedCards);
                              next.delete(cardKey);
                              setExpandedCards(next);
                            }}
                            className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700 hover:bg-gray-200"
                            aria-label="Show fewer specialties"
                          >
                            Show less
                          </button>
                        )}
                      </div>
                    </>
                  )}
                  <div className="mt-auto pt-5 flex items-center justify-end">
                    <a
                      href={`tel:${a.phoneNumber}`}
                      className="btn-primary inline-flex items-center gap-2"
                      aria-label={`Call ${formattedPhone}`}
                    >
                      <svg aria-hidden xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                        <path d="M2.25 6.75c0-1.243 1.007-2.25 2.25-2.25h2.086c.955 0 1.79.62 2.08 1.53l.733 2.332c.245.781-.011 1.63-.64 2.159l-1.26 1.05c.906 1.91 2.43 3.434 4.34 4.34l1.05-1.26c.529-.629 1.378-.885 2.159-.64l2.332.733c.91.29 1.53 1.125 1.53 2.08V19.5c0 1.243-1.007 2.25-2.25 2.25h-.75C8.708 21.75 2.25 15.292 2.25 7.5v-.75z" />
                      </svg>
                      {formattedPhone}
                    </a>
                  </div>
                </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-gray-200 pt-4">
              <div className="text-sm text-gray-600">
                Page {pagination.page} of {pagination.totalPages} • {pagination.total} results
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={!pagination.hasPrev || loading}
                  className="btn-secondary"
                >
                  Previous
                </button>
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={!pagination.hasNext || loading}
                  className="btn-primary"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="bg-white border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-sm text-gray-500">
            <p>© 2024 Solace Healthcare. Connecting patients with trusted advocates.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
