import { commonEnvironment } from './environment.common';

export const environment = {
  ...commonEnvironment,
  production: true,
  apiUrl: 'https://api.localia.com.ar/api',
  publicWebUrl: 'https://localia.com.ar',
};
