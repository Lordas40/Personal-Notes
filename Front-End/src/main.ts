import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { registerLocaleData } from '@angular/common';
import localeLt from '@angular/common/locales/lt';

registerLocaleData(localeLt);
bootstrapApplication(App, appConfig).catch((err) => console.error(err));
