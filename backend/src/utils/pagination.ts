export interface Pagination {
  page: number;
  limit: number;
  skip: number;
}

export const firstString = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  return undefined;
};

const positiveInt = (value: unknown, fallback: number): number => {
  const parsed = Number.parseInt(firstString(value) ?? '', 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
};

export const getPagination = (query: Record<string, unknown>, defaultLimit = 20): Pagination => {
  const page = positiveInt(query.page, 1);
  const limit = Math.min(positiveInt(query.limit, defaultLimit), 100);

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

export const buildPageMeta = (pagination: Pagination, total: number) => ({
  page: pagination.page,
  limit: pagination.limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
});
