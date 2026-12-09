import { Routes } from '@angular/router';
import { PaletteChoice } from './pages/palette-choice';

export const routes: Routes = [
  // Tijdelijk: het kleurenpalet kiezen. Verdwijnt zodra het palet gekozen is.
  { path: 'paletten', component: PaletteChoice },
  { path: '', redirectTo: 'paletten', pathMatch: 'full' },
];
