// Landing-page gallery metadata. The template HTML is fetched from the
// credited upstream source only when a page is previewed or imported, so the app shell stays small.
// Source: awesome-landing-pages (MIT) + swebsy/templates (MIT)

export type LandingTemplate = {
  id: string
  name: string
  industry: string
  description: string
  screenshot: string
  previewUrl: string
  sourceUrl: string
  license: string
  isFree: boolean
  htmlUrl: string
  css?: string
}

export const LANDING_TEMPLATES: LandingTemplate[] = [
  {
    "id": "apps-aisales",
    "name": "Aisales",
    "industry": "Mobile Apps",
    "description": "Aisales — free mobile apps landing page template (MIT).",
    "screenshot": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/apps/screenshots/aisales.png",
    "previewUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/apps/AISales/index.html",
    "sourceUrl": "https://github.com/PaulleDemon/awesome-landing-pages",
    "license": "MIT",
    "isFree": true,
    "htmlUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/apps/AISales/index.html",
  },
  {
    "id": "apps-chatorigin",
    "name": "Chatorigin",
    "industry": "Mobile Apps",
    "description": "Chatorigin — free mobile apps landing page template (MIT).",
    "screenshot": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/apps/screenshots/chat-origin.png",
    "previewUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/apps/chatorigin/index.html",
    "sourceUrl": "https://github.com/PaulleDemon/awesome-landing-pages",
    "license": "MIT",
    "isFree": true,
    "htmlUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/apps/chatorigin/index.html",
  },
  {
    "id": "apps-navigator",
    "name": "Navigator",
    "industry": "Mobile Apps",
    "description": "Navigator — free mobile apps landing page template (MIT).",
    "screenshot": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/apps/screenshots/navigator.png",
    "previewUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/apps/navigator/index.html",
    "sourceUrl": "https://github.com/PaulleDemon/awesome-landing-pages",
    "license": "MIT",
    "isFree": true,
    "htmlUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/apps/navigator/index.html",
  },
  {
    "id": "apps-traveler",
    "name": "Traveler",
    "industry": "Mobile Apps",
    "description": "Traveler — free mobile apps landing page template (MIT).",
    "screenshot": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/apps/screenshots/traveler.png",
    "previewUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/apps/traveler/index.html",
    "sourceUrl": "https://github.com/PaulleDemon/awesome-landing-pages",
    "license": "MIT",
    "isFree": true,
    "htmlUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/apps/traveler/index.html",
  },
  {
    "id": "law-lawfire",
    "name": "Lawfire",
    "industry": "Legal",
    "description": "Lawfire — free legal landing page template (MIT).",
    "screenshot": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/law/screenshots/law-fire.png",
    "previewUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/law/lawfire/index.html",
    "sourceUrl": "https://github.com/PaulleDemon/awesome-landing-pages",
    "license": "MIT",
    "isFree": true,
    "htmlUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/law/lawfire/index.html",
  },
  {
    "id": "law-lawgroup",
    "name": "Lawgroup",
    "industry": "Legal",
    "description": "Lawgroup — free legal landing page template (MIT).",
    "screenshot": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/law/screenshots/lawgroup.png",
    "previewUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/law/lawgroup/index.html",
    "sourceUrl": "https://github.com/PaulleDemon/awesome-landing-pages",
    "license": "MIT",
    "isFree": true,
    "htmlUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/law/lawgroup/index.html",
  },
  {
    "id": "ngo-project-africa",
    "name": "Project Africa",
    "industry": "Nonprofit",
    "description": "Project Africa — free nonprofit landing page template (MIT).",
    "screenshot": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/ngo/screenshots/project-africa.png",
    "previewUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/ngo/project-africa/index.html",
    "sourceUrl": "https://github.com/PaulleDemon/awesome-landing-pages",
    "license": "MIT",
    "isFree": true,
    "htmlUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/ngo/project-africa/index.html",
  },
  {
    "id": "others-carwash",
    "name": "Carwash",
    "industry": "Services",
    "description": "Carwash — free services landing page template (MIT).",
    "screenshot": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/others/screenshots/carwash.png",
    "previewUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/others/carwash/index.html",
    "sourceUrl": "https://github.com/PaulleDemon/awesome-landing-pages",
    "license": "MIT",
    "isFree": true,
    "htmlUrl": "https://raw.githubusercontent.com/PaulleDemon/awesome-landing-pages/main/src/others/carwash/index.html",
  },
]

// Helper function to load template HTML on demand
export async function loadTemplateHtml(templateId: string): Promise<string> {
  const template = LANDING_TEMPLATES.find(t => t.id === templateId)
  if (!template) {
    throw new Error(`Template not found: ${templateId}`)
  }
  
  const response = await fetch(template.htmlUrl)
  if (!response.ok) {
    throw new Error(`Failed to load template: ${response.statusText}`)
  }
  
  return response.text()
}
