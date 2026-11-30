import { Routes } from '@angular/router';
import { authGuard } from './auth.guard';
import { Callback } from './callback/callback';
import { Home } from './home/home';
import { Profile } from './profile/profile';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'profile', component: Profile, canActivate: [authGuard] },
  { path: 'callback', component: Callback },
  { path: '**', redirectTo: '' },
];
