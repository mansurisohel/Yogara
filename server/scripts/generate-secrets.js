#!/usr/bin/env node
// Prints two fresh, independent JWT secrets. Nothing is written to disk:
// copy the lines into server/.env (local) or your hosting dashboard (production).
import crypto from 'node:crypto';

const secret = () => crypto.randomBytes(64).toString('hex');

console.log('\n# Paste these into server/.env — or into your host\'s environment variables.');
console.log('# Generate DIFFERENT values for local and production.\n');
console.log(`JWT_SECRET=${secret()}`);
console.log(`JWT_REFRESH_SECRET=${secret()}\n`);
