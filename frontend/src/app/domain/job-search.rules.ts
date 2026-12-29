import { employmentTypes, jobSorts, workModes, JobFilter, EmploymentType, WorkMode, JobSort } from './job.model';

export function jobSearchError(value: JobFilter): string | null {
  if ((value.q?.trim().length ?? 0) > 150 || (value.location?.trim().length ?? 0) > 100) return 'Keep keywords within 150 characters and location within 100.';
  if ([value.salaryMin,value.salaryMax].some(amount => amount != null && (!Number.isInteger(amount) || amount < 0 || amount > 2147483647))) return 'Salary must be a whole number from 0 to 2147483647.';
  if (value.salaryMin != null && value.salaryMax != null && value.salaryMin > value.salaryMax) return 'Minimum salary cannot exceed maximum salary.';
  const currency=value.currency?.trim() ?? '';
  if (currency && !/^[a-zA-Z]{3}$/.test(currency)) return 'Enter a three-letter salary currency, such as THB.';
  if (!currency && (value.salaryMin != null || value.salaryMax != null || value.sort === 'SALARY_HIGH' || value.sort === 'SALARY_LOW')) return 'Select a currency for salary filters or salary sorting.';
  return null;
}

/** Reject invalid URL options explicitly instead of silently displaying broader results. */
export function jobFiltersFromParams(params: {get(name:string):string|null}): {filters: JobFilter; error: string|null} {
  const type=params.get('employmentType'),mode=params.get('workMode'),sort=params.get('sort');
  const filters:JobFilter={q:params.get('q')??'',location:params.get('location')??'',currency:params.get('currency')??'',
    salaryMin:amount(params.get('salaryMin')),salaryMax:amount(params.get('salaryMax')),page:Math.max(0,Number(params.get('page'))||0),size:8};
  if (type && !employmentTypes.includes(type as EmploymentType)) return {filters,error:'Choose a valid employment type.'};
  if (mode && !workModes.includes(mode as WorkMode)) return {filters,error:'Choose a valid work mode.'};
  if (sort && !jobSorts.includes(sort as JobSort)) return {filters,error:'Choose a valid sort order.'};
  const posted = amount(params.get('postedWithinDays'));
  if (posted != null && posted !== 1 && posted !== 7 && posted !== 30) return {filters,error:'Choose a valid posted date range.'};
  filters.postedWithinDays = posted;
  filters.employmentType=(type||null) as EmploymentType|null;
  filters.workMode=(mode||null) as WorkMode|null;filters.sort=(sort||'NEWEST') as JobSort;
  if (!Number.isInteger(filters.page)) filters.page=0;
  return {filters,error:jobSearchError(filters)};
}

export function jobFilterParams(filters:JobFilter):Record<string,string|number|null> {
  return {q:filters.q?.trim()||null,location:filters.location?.trim()||null,salaryMin:filters.salaryMin??null,salaryMax:filters.salaryMax??null,
    currency:filters.currency?.trim().toUpperCase()||null,employmentType:filters.employmentType||null,workMode:filters.workMode||null,
    sort:filters.sort&&filters.sort!=='NEWEST'?filters.sort:null,postedWithinDays:filters.postedWithinDays??null,page:filters.page||null};
}

function amount(value:string|null):number|null { return value===null||value.trim()===''?null:Number(value); }
