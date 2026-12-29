import { SavedSearchInput } from '../../domain/saved-search.model';
export function savedSearchRequest(input: SavedSearchInput): SavedSearchInput {
  return { name: input.name.trim(), query: input.query.trim(), location: input.location.trim(),
    salaryMin: input.salaryMin, salaryMax: input.salaryMax,
    currency: input.currency.trim().toUpperCase(),employmentType:input.employmentType??null,workMode:input.workMode??null,sort:input.sort??'NEWEST',
    inAppEnabled:input.inAppEnabled??true,emailEnabled:input.emailEnabled??false,emailFrequency:input.emailFrequency??'IMMEDIATE' };
}
