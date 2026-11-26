# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in Yogara, please report it responsibly:

1. **Do not** open a public GitHub issue.
2. Email the maintainer with a description of the vulnerability, steps to reproduce, and any potential impact.
3. Allow reasonable time for a fix before any public disclosure.

## Supported Versions

| Version | Supported |
|---------|-----------|
| 1.0.x   | ✅         |

## Security Best Practices for Deployers

- **Never commit `.env` files** or secrets to version control.
- Use `npm run generate:secrets` to create strong JWT secrets.
- Use **different** secrets for production and development.
- Keep dependencies up to date (`npm audit`).
- In production, set `NODE_ENV=production` — this enables stricter validation (e.g., rejects `localhost` database URIs).
- Restrict MongoDB Atlas network access to only your deployment IPs.
