import { isDevMode } from '@angular/core';

const URL_API_CONFIGURADA = isDevMode()
  ? 'http://localhost:3000'
  : 'https://backend-fawn-rho-1oso2ceq80.vercel.app/';

export const URL_API = URL_API_CONFIGURADA.replace(/\/+$/, '');
