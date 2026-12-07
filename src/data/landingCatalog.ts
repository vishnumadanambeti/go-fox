// Landing-page gallery metadata. The template HTML (8 MB in total) is fetched from the
// credited upstream source only when a page is previewed or imported, so the app shell stays small.
// This file re-exports from templateCatalog to avoid duplication.
export { LANDING_TEMPLATES, loadTemplateHtml } from './templateCatalog'
export type { LandingTemplate } from './templateCatalog'
