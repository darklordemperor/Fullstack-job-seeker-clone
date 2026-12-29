import { Routes } from '@angular/router';
import { provideEmployerRepositories } from '../../core/di/employer.providers';

export const employerRoutes: Routes = [
  {
    path: '',
    providers: [provideEmployerRepositories()],
    children: [
      { path: 'messages', loadComponent: () => import('../messages/messages.component').then(m => m.MessagesComponent) },
      { path: 'candidates', loadComponent: () => import('./candidates/candidates.component').then(m => m.CandidatesComponent) },
      { path: 'jobs/:id/edit', loadComponent: () => import('./post-job/post-job.component').then(m => m.PostJobComponent) },
      { path: 'analytics', loadComponent: () => import('./analytics/analytics.component').then(m => m.AnalyticsComponent) },
      { path: 'interviews/:id/scorecard', loadComponent: () => import('./scorecard/scorecard.component').then(m => m.ScorecardComponent) },
      { path: 'interviews', loadComponent: () => import('../interviews/interviews.component').then(m => m.InterviewsComponent) },
      { path: 'dashboard', loadComponent: () => import('./dashboard/dashboard.component').then((m) => m.EmployerDashboardComponent) },
      { path: 'post-job', loadComponent: () => import('./post-job/post-job.component').then((m) => m.PostJobComponent) },
      { path: 'manage-jobs', loadComponent: () => import('./manage-jobs/manage-jobs.component').then((m) => m.ManageJobsComponent) },
      { path: 'applicants/:id', loadComponent: () => import('./applicants/applicants.component').then((m) => m.ApplicantsComponent) },
      { path: 'team', loadComponent: () => import('./team/team.component').then((m) => m.EmployerTeamComponent) },
      { path: 'settings', loadComponent: () => import('./settings/settings.component').then((m) => m.EmployerSettingsComponent) },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
];
