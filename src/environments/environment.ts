import { commonEnvironment } from './environment.common';

export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api',
  ...commonEnvironment,
};
