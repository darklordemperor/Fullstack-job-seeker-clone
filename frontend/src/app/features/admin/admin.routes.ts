import { Routes } from '@angular/router';
import { provideAdminRepositories } from '../../core/di/admin.providers';

export const adminRoutes: Routes = [
  {
    path: '',
    providers: [provideAdminRepositories()],
    children: [
      { path: 'jobs', loadComponent: () => import('./jobs/jobs.component').then(m => m.AdminJobsComponent) },
      { path: 'dashboard', loadComponent: () => import('./dashboard/dashboard.component').then((m) => m.AdminDashboardComponent) },
      { path: 'users', loadComponent: () => import('./users/users.component').then((m) => m.UsersComponent) },
      { path: 'applications', loadComponent: () => import('./applications/applications.component').then((m) => m.AdminApplicationsComponent) },
      { path: 'audit', loadComponent: () => import('./audit/audit.component').then((m) => m.AdminAuditComponent) },
      { path: 'reports', loadComponent: () => import('./reports/reports.component').then((m) => m.AdminReportsComponent) },
      { path: 'announcements', loadComponent: () => import('./announcements/announcements.component').then((m) => m.AdminAnnouncementsComponent) },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
];
