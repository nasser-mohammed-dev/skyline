import { Routes } from '@angular/router';

import { Home } from './pages/home/home';
import { Forecast } from './pages/forecast/forecast';


export const routes: Routes = [
  { path: '', component: Home, title: 'Skyline - Weather' },
  { path: 'city/:lat/:lon', component: Forecast, title: 'Skyline - Forecast' },
  { path: '**', redirectTo: '' },
];
