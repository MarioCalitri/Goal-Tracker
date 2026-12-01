import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { WeightHistoryComponent } from './components/weight-history/weight-history.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'history', canActivate: [authGuard], component: WeightHistoryComponent },
  // Dashboard and setup routes can be added by their owners
  { path: '**', redirectTo: 'login' },
];
