import db from "../../../db";
import { advocates } from "../../../db/schema";
import { advocateData } from "../../../db/seed/advocates";
import { and, ilike, or, sql } from "drizzle-orm";

type AdvocateRecord = {
  id?: number;
  firstName: string;
  lastName: string;
  city: string;
  degree: string;
  specialties: string[];
  yearsOfExperience: number;
  phoneNumber: number;
};

const DEFAULT_PAGE_SIZE = 9;
const MAX_PAGE_SIZE = 9;

function normalizeQueryParam(value: string | null): string {
  return (value || "").trim();
}

function toInt(value: string | null, fallback: number): number {
  const n = Number.parseInt(value || "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function filterInMemory(
  items: AdvocateRecord[],
  q: string,
  page: number,
  pageSize: number,
  opts?: { minExp?: number; degree?: string; specialties?: string[] }
) {
  const query = q.toLowerCase();
  const filteredByText = query
    ? items.filter((a) => {
        const specialtiesJoined = (a.specialties || []).join(" ").toLowerCase();
        return (
          a.firstName.toLowerCase().includes(query) ||
          a.lastName.toLowerCase().includes(query) ||
          a.city.toLowerCase().includes(query) ||
          a.degree.toLowerCase().includes(query) ||
          specialtiesJoined.includes(query)
        );
      })
    : items;

  const filtered = filteredByText.filter((a) => {
    if (opts?.minExp != null && a.yearsOfExperience < opts.minExp) return false;
    if (opts?.degree && !a.degree.toLowerCase().includes(opts.degree.toLowerCase())) return false;
    if (opts?.specialties && opts.specialties.length > 0) {
      const set = new Set((a.specialties || []).map((s) => s.toLowerCase()));
      const ok = opts.specialties.some((s) => set.has(s.toLowerCase()));
      if (!ok) return false;
    }
    return true;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const offset = (safePage - 1) * pageSize;
  const data = filtered.slice(offset, offset + pageSize);

  return {
    data,
    pagination: {
      page: safePage,
      pageSize,
      total,
      totalPages,
      hasPrev: safePage > 1,
      hasNext: safePage < totalPages,
    },
  };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = normalizeQueryParam(searchParams.get("q"));
  const page = toInt(searchParams.get("page"), 1);
  const requestedPageSize = toInt(searchParams.get("pageSize"), DEFAULT_PAGE_SIZE);
  const pageSize = Math.min(requestedPageSize, MAX_PAGE_SIZE);
  const minExpParam = searchParams.get("minExp");
  const minExp = minExpParam ? Math.max(0, Number.parseInt(minExpParam, 10) || 0) : undefined;
  const degree = normalizeQueryParam(searchParams.get("degree"));
  const specialtiesParam = normalizeQueryParam(searchParams.get("specialties"));
  const specialties = specialtiesParam
    ? specialtiesParam.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const hasDb = Boolean(process.env.DATABASE_URL);

  if (!hasDb) {
    const result = filterInMemory(
      advocateData,
      q,
      page,
      pageSize,
      { minExp, degree, specialties }
    );
    return Response.json(result, { status: 200 });
  }

  try {
    const qLike = q ? `%${q}%` : undefined;
    const textFilters = qLike
      ? or(
          ilike(advocates.firstName, qLike),
          ilike(advocates.lastName, qLike),
          ilike(advocates.city, qLike),
          ilike(advocates.degree, qLike),
          sql<boolean>`(${advocates.specialties}::text ILIKE ${qLike})`
        )
      : undefined;

    const degreeFilter = degree ? ilike(advocates.degree, degree) : undefined;
    const minExpFilter = typeof minExp === "number" ? sql<boolean>`(${advocates.yearsOfExperience} >= ${minExp})` : undefined;
    const specialtiesFilter = specialties.length
      ? and(
          ...specialties.map((s) => sql<boolean>`(${advocates.specialties}::text ILIKE ${`%${s}%`})`)
        )
      : undefined;

    const where = [textFilters, degreeFilter, minExpFilter, specialtiesFilter].filter(Boolean).length
      ? and(
          ...( [textFilters, degreeFilter, minExpFilter, specialtiesFilter].filter(Boolean) as any[] )
        )
      : undefined;

    const [{ count }] = (await db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(advocates)
      .where(where as any)) as { count: number }[];

    const total = count || 0;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const offset = (safePage - 1) * pageSize;

    const rows = (await db
      .select()
      .from(advocates)
      .where(where as any)
      .orderBy(advocates.lastName)
      .limit(pageSize)
      .offset(offset)) as AdvocateRecord[];

    return Response.json(
      {
        data: rows,
        pagination: {
          page: safePage,
          pageSize,
          total,
          totalPages,
          hasPrev: safePage > 1,
          hasNext: safePage < totalPages,
        },
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("/api/advocates error", err);
    // Fallback to in-memory if DB query fails
    const result = filterInMemory(advocateData, q, page, pageSize);
    return Response.json(result, { status: 200 });
  }
}


