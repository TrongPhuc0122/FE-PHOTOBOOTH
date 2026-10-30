export type PageResult<T> = {
  data: T[];
  index: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export type ResolvedPagedData<T, TV extends Record<string, number>> = {
  pageResult: PageResult<T>;
  totalValue: TV;
};