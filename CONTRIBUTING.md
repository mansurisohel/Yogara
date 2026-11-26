# Contributing to Yogara

Thank you for your interest in contributing! Here's how to get started.

## Getting Started

1. **Fork** the repository and clone your fork.
2. Create a new branch from `main`:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Follow the setup instructions in the [README](README.md#quick-start-local-development).

## Development Workflow

1. Make your changes in a feature branch.
2. Run the tests to make sure nothing is broken:
   ```bash
   cd server && npm test
   cd client && npm test
   ```
3. Commit with a clear, descriptive message.
4. Push to your fork and open a Pull Request.

## Code Style

- Use ES module syntax (`import`/`export`).
- Follow the existing code patterns and naming conventions.
- Keep components small and focused.

## Reporting Issues

- Use the [GitHub Issues](../../issues) tab.
- Include steps to reproduce, expected behaviour, and actual behaviour.
- Include your Node.js version and OS.

## Security

If you discover a security vulnerability, please **do not** open a public issue. Email the maintainer directly instead.
