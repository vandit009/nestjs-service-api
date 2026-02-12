export interface ServiceQueryParams {
  page?: number;
  limit?: number;
  sortBy?: 'id' | 'name';
  order?: 'ASC' | 'DESC';
  name?: string;
  version?: string;
  description?: string;
  exact_match?: string;
}
