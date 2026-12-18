// lib/api/Categories.api.ts
import { API } from "@/lib/axios";

/* ============================================================
   TYPES
   ============================================================ */

export type Category = { _id: string; name: string; slug?: string };

export type AdminCategory = {
  _id: string;
  name: string;
  slug: string;
  image: string;
  parentId: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CategoryListMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type CategoryListResult = {
  data: AdminCategory[];
  meta: CategoryListMeta;
};

export type CategoryListParams = {
  page?: number;
  limit?: number;
  search?: string;
  parentId?: string;
  rootOnly?: boolean;
};

/* ============================================================
   HELPERS
   ============================================================ */

const pickList = (value: unknown): unknown[] | null => {
  if (Array.isArray(value)) return value;

  if (value && typeof value === "object") {
    const inner = (value as { data?: unknown }).data;
    if (Array.isArray(inner)) return inner;

    const nested = pickList(inner);
    if (nested) return nested;
  }

  return null;
};

const isListResult = (value: unknown): value is CategoryListResult =>
  !!value &&
  typeof value === "object" &&
  Array.isArray((value as CategoryListResult).data) &&
  (value as CategoryListResult).meta !== null &&
  typeof (value as CategoryListResult).meta === "object";

/**
 * Accepts every shape we might receive, from either a standard axios
 * response OR an interceptor-unwrapped body:
 *   1. { data: [...], meta: {...} }                    → direct result
 *   2. AxiosResponse<{ data: [...], meta: {...} }>     → standard axios
 *   3. [...]                                            → bare array (meta lost)
 * Throws only if nothing usable is found.
 */
const pickResult = (input: unknown): CategoryListResult => {
  // 1. already the result
  if (isListResult(input)) return input;

  // 2. wrapped in AxiosResponse
  const body = (input as { data?: unknown } | null)?.data;
  if (isListResult(body)) return body;

  // 3. bare array — synthesize meta so the UI still shows the rows
  const arr = pickList(input);
  if (arr) {
    return {
      data: arr as AdminCategory[],
      meta: {
        total: arr.length,
        page: 1,
        limit: arr.length,
        totalPages: 1,
      },
    };
  }

  // Debug hint (dev only)
  if (process.env.NODE_ENV !== "production") {
    // eslint-disable-next-line no-console
    console.error("[categories.api] unexpected response:", input);
  }
  throw new Error("Unexpected categories response");
};

/* ============================================================
   DROPDOWN LIST (max 100 — backend cap)
   ============================================================ */

export const getCategoriesApi = (
  signal?: AbortSignal,
): Promise<AdminCategory[]> =>
  API.get("/categories", { params: { limit: 100 }, signal }).then(
    (res) => (pickList(res.data) ?? []) as AdminCategory[],
  );

/* ============================================================
   PAGINATED LIST
   ============================================================ */

export const getCategoryListApi = (
  params: CategoryListParams,
  signal?: AbortSignal,
): Promise<CategoryListResult> => {
  // build params explicitly — never send `undefined` as a value
  const query: Record<string, unknown> = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
  };
  if (params.search) query.search = params.search;
  if (params.rootOnly) query.rootOnly = true;
  if (params.parentId) query.parentId = params.parentId;

  return API.get("/categories", { params: query, signal }).then((res) =>
    // pass `res` (not `res.data`) — safe for both standard and unwrapped axios
    pickResult(res),
  );
};

/* ============================================================
   MUTATIONS (multipart)
   ============================================================ */

export const createCategoryApi = (formData: FormData) =>
  API.post("/categories", formData).then((res) => res.data);

export const updateCategoryApi = (id: string, formData: FormData) =>
  API.patch(`/categories/${encodeURIComponent(id)}`, formData).then(
    (res) => res.data,
  );

export const deleteCategoryApi = (id: string) =>
  API.delete(`/categories/${encodeURIComponent(id)}`).then((res) => res.data);
