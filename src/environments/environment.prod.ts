import { commonEnvironment } from './environment.common';

export const environment = {
  production: true,
  apiUrl: 'https://api.localia.com.ar/api',
  ...commonEnvironment,
};
