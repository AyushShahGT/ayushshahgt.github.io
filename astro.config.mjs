// @ts-check
import { defineConfig } from 'astro/config';

// SITE_URL and BASE_PATH are set automatically by the GitHub Actions workflow
// (.github/workflows/deploy.yml). For local dev you can leave them unset.
//   User site    (repo named <you>.github.io): BASE_PATH = "/"
//   Project site (any other repo name):        BASE_PATH = "/<repo-name>"
export default defineConfig({
  site: process.env.SITE_URL || 'https://example.github.io',
  base: process.env.BASE_PATH || '/',
});
