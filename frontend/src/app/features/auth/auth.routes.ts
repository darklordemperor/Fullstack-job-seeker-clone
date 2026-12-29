import { Routes } from '@angular/router';

export const authRoutes: Routes = [
  {path:'forgot-password',data:{mode:'forgot'},loadComponent:()=>import('./account-security/account-security.component').then(m=>m.AccountSecurityComponent)},
  {path:'reset-password',data:{mode:'reset'},loadComponent:()=>import('./account-security/account-security.component').then(m=>m.AccountSecurityComponent)},
  {path:'verify-email',data:{mode:'verify'},loadComponent:()=>import('./account-security/account-security.component').then(m=>m.AccountSecurityComponent)},
  {
    path: 'login',
    loadComponent: () => import('./login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register-job-seeker',
    loadComponent: () => import('./register-job-seeker/register-job-seeker.component').then((m) => m.RegisterJobSeekerComponent),
  },
  {
    path: 'register-employer',
    loadComponent: () => import('./register-employer/register-employer.component').then((m) => m.RegisterEmployerComponent),
  },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
];
