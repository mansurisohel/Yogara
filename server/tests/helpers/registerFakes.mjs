import { register } from 'node:module';
register('./fakeLoader.mjs', import.meta.url);
