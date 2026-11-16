import { isDevMode } from '@angular/core';

export const URL_API = isDevMode()
  ? 'http://localhost:3000'
  : 'https://TU-BACKEND.vercel.app';
