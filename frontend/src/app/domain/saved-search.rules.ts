import { SavedSearchInput } from './saved-search.model';
import { jobSearchError } from './job-search.rules';

export function savedSearchError(value: SavedSearchInput): string | null {
  if (!value.name.trim() || value.name.length > 80) return 'Enter a search name up to 80 characters.';
  const error=jobSearchError({...value,q:value.query});
  if(error)return error;
  if(!value.query.trim()&&!value.location.trim()&&value.salaryMin===null&&value.salaryMax===null&&!value.currency.trim()&&!value.employmentType&&!value.workMode)return 'Choose a keyword, location, salary, currency, employment type or work mode filter.';
  return null;
}
