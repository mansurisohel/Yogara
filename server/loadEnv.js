// This file MUST be imported before anything else.
// It loads environment variables from .env into process.env.
// In ES modules, import statements are hoisted, so dotenv.config()
// must live in its own module to guarantee it runs before env.js validation.
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '.env') });
