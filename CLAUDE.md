# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run type-check` - Run TypeScript type checking

## Architecture Overview

This is a Next.js 14 application using the App Router pattern:

- **app/layout.js**: Root layout component that defines the HTML structure and imports global styles
- **app/globals.css**: Tailwind CSS configuration with @tailwind directives for base, components, and utilities
- **tailwind.config.js**: Tailwind configuration with content paths set to scan all files in app directory
- **next.config.js**: Enables App Router experimental feature
- **app/api/chat/route.js**: API endpoint that handles chat requests by forwarding them to Cloudflare Workers AI

The application uses environment variables (from .env.local) to authenticate with Cloudflare's API:
- CLOUDFLARE_ACCOUNT_ID: Cloudflare account identifier
- CLOUDFLARE_API_TOKEN: API token for authentication

The chat API endpoint:
- Accepts POST requests with messages and model parameters
- Forwards requests to Cloudflare's AI API endpoint
- Handles response parsing for multiple possible response formats
- Returns structured JSON responses to the frontend

## Important Notes

- The .env.local file contains sensitive Cloudflare credentials and should never be committed to version control
- The API endpoint supports multiple response formats from Cloudflare AI models
- This application uses the App Router (app directory) rather than the Pages Router (pages directory)
- Tailwind CSS is configured to scan all files in the app directory for class names

## Development Workflow

1. Install dependencies: `npm install`
2. Set up .env.local with Cloudflare credentials
3. Start development server: `npm run dev`
4. Make changes to components in app/ directory
5. Test API endpoints at http://localhost:3000/api/chat
6. Build for production: `npm run build`
7. Test production build: `npm run start`

## Testing

- Unit tests: Not configured in this project
- Integration tests: Not configured in this project
- E2E tests: Not configured in this project

Note: This project does not include test files or test configuration. Add tests as needed for your development workflow.