import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { WeightHistoryComponent } from './components/weight-history/weight-history.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { GoalWizardComponent } from './goal-wizard/goal-wizard.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'history', component: WeightHistoryComponent, canActivate: [authGuard] },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'setup', component: GoalWizardComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'login' },
];
