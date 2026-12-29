import { jobFilterParams,jobFiltersFromParams,jobSearchError } from './job-search.rules';
import { JobFilter } from './job.model';

describe('shared job search rules and URL state',()=>{
  it('validates bounds, text lengths, currencies and sorting without dropping zero',()=>{
    const invalid:JobFilter[]=[{q:'x'.repeat(151)},{location:'x'.repeat(101)},{salaryMin:-1},{salaryMax:-1},{salaryMin:1.5},{salaryMax:2147483648},{salaryMin:NaN},{salaryMin:2,salaryMax:1,currency:'THB'},
      {currency:'123'},{currency:'TH'},{salaryMin:0},{salaryMax:0},{sort:'SALARY_HIGH'},{sort:'SALARY_LOW'}];
    for(const filters of invalid)expect(jobSearchError(filters)).not.toBeNull();
    for(const filters of [{},{q:'java',location:'Bangkok'},{salaryMin:0,salaryMax:0,currency:'thb'},{salaryMin:0,currency:'THB'},{salaryMax:0,currency:'USD'},{currency:'THB',sort:'SALARY_HIGH'},{currency:'USD',sort:'SALARY_LOW'}] as JobFilter[])expect(jobSearchError(filters)).toBeNull();
  });
  it('round-trips every filter through URL parameters',()=>{
    const input:JobFilter={q:' java%_ ',location:' Bangkok ',salaryMin:0,salaryMax:50000,currency:' thb ',employmentType:'CONTRACT',workMode:'REMOTE',sort:'SALARY_HIGH',postedWithinDays:7,page:2,size:8};
    const encoded=jobFilterParams(input);
    const params=new URLSearchParams(Object.entries(encoded).filter((entry):entry is [string,string|number]=>entry[1]!==null).map(([key,value])=>[key,String(value)]));
    const parsed=jobFiltersFromParams(params);
    expect(parsed.error).toBeNull();expect(parsed.filters).toEqual({...input,q:'java%_',location:'Bangkok',currency:'THB'});
    expect(jobFilterParams({})).toEqual({q:null,location:null,salaryMin:null,salaryMax:null,currency:null,employmentType:null,workMode:null,sort:null,postedWithinDays:null,page:null});
    expect(jobFilterParams({sort:'NEWEST',q:'',currency:''})['sort']).toBeNull();
  });
  it('rejects invalid URL options and malformed numbers instead of broadening results',()=>{
    for(const query of ['employmentType=BAD','workMode=BAD','sort=BAD','postedWithinDays=14','salaryMin=nope','salaryMax=-1','sort=SALARY_LOW','q='+'x'.repeat(151)])expect(jobFiltersFromParams(new URLSearchParams(query)).error).not.toBeNull();
    const defaults=jobFiltersFromParams(new URLSearchParams('salaryMin=&page=1.5'));
    expect(defaults.error).toBeNull();expect(defaults.filters).toMatchObject({salaryMin:null,salaryMax:null,page:0,employmentType:null,workMode:null,sort:'NEWEST'});
    for(const query of ['','page=-2','page=nope','page=Infinity','employmentType=&workMode=&sort='])expect(jobFiltersFromParams(new URLSearchParams(query)).filters.page).toBe(0);
    expect(jobFiltersFromParams(new URLSearchParams('employmentType=FULL_TIME&workMode=HYBRID&sort=OLDEST')).error).toBeNull();
  });
});
