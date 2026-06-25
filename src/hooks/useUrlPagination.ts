import { useSearchParams } from 'react-router-dom';

const DEFAULT_PAGE_SIZE = 5;
const MAX_PAGE_SIZE = 100;

const readBoundedNumber = (
  value: string | null,
  fallback: number,
  min: number,
  max: number
) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(Math.trunc(parsed), min), max);
};

export const useUrlPagination = (totalItems: number) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const pageSize = readBoundedNumber(
    searchParams.get('pageSize'),
    DEFAULT_PAGE_SIZE,
    1,
    MAX_PAGE_SIZE
  );
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = readBoundedNumber(searchParams.get('page'), 1, 1, totalPages);
  const startIndex = (page - 1) * pageSize;
  const endIndex = startIndex + pageSize;

  const updateParams = (updates: Record<string, string>) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      Object.entries(updates).forEach(([key, value]) => next.set(key, value));
      return next;
    });
  };

  const setPage = (nextPage: number) => {
    updateParams({ page: String(Math.min(Math.max(nextPage, 1), totalPages)) });
  };

  const setPageSize = (nextPageSize: number) => {
    const boundedPageSize = Math.min(Math.max(Math.trunc(nextPageSize), 1), MAX_PAGE_SIZE);
    updateParams({ page: '1', pageSize: String(boundedPageSize) });
  };

  return {
    page,
    pageSize,
    totalPages,
    startIndex,
    endIndex,
    setPage,
    setPageSize,
  };
};

