import { commonEnvironment } from './environment.common';

export const environment = {
  ...commonEnvironment,
  production: false,
  apiUrl: 'http://localhost:8080/api',
  publicWebUrl: 'http://localhost:4200',
};
