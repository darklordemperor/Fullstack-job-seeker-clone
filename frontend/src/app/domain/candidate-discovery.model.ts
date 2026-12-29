export interface DiscoveredCandidate {
  id: string;
  displayName: string;
  location: string | null;
  summary: string;
  skills: string[];
}
export interface CandidateFilters { q: string; location: string; skill: string; }
