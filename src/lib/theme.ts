/**
 * GoFox CRM — Centralized Enterprise Theme & Typography Engine
 * Single source of truth for 8 enterprise themes, typography customization,
 * density, radius, and display scaling.
 */

export type ThemeId =
  | 'black_signature'
  | 'executive_dark'
  | 'executive_light'
  | 'slate_professional'
  | 'modern_minimal'
  | 'oceanic_blue'
  | 'emerald_finance'
  | 'graphite_studio'

export type ColorMode = 'black' | 'light' | 'system'
export type Density = 'compact' | 'comfortable' | 'spacious'
export type Radius = 'sm' | 'md' | 'lg' | 'xl'
export type FontFamily = 'inter' | 'roboto' | 'manrope' | 'jakarta' | 'dmsans' | 'opensans' | 'system'
export type FontSizeScale = 'compact' | 'small' | 'default' | 'comfortable' | 'large'
export type FontWeightScale = 'regular' | 'medium' | 'semibold' | 'bold'
export type LineHeightScale = 'compact' | 'normal' | 'relaxed'
export type LetterSpacingScale = 'tight' | 'normal' | 'wide'
export type SidebarStyle = 'match_theme' | 'dark' | 'light'

export interface ThemePreset {
  id: ThemeId
  name: string
  subtitle: string
  accentColor: string
  accentHover: string
  bgCanvas: string
  bgSidebar: string
  bgSurface: string
  bgActive: string
  borderColor: string
  textPrimary: string
  textSecondary: string
  isDark: boolean
  description: string
  palette: string[]
}

export interface ThemeConfig {
  themeId: ThemeId
  mode: ColorMode
  displayScale: number
  density: Density
  radius: Radius
  font: FontFamily
  fontSize: FontSizeScale
  fontWeight: FontWeightScale
  lineHeight: LineHeightScale
  letterSpacing: LetterSpacingScale
  sidebar: SidebarStyle
  customAccent?: string
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'black_signature',
    name: 'Black Signature',
    subtitle: 'Pure Black & Charcoal Enterprise',
    accentColor: '#FF5A1F',
    accentHover: '#E54F17',
    bgCanvas: '#111111',
    bgSidebar: '#171717',
    bgSurface: '#181818',
    bgActive: '#303030',
    borderColor: '#303030',
    textPrimary: '#FFFFFF',
    textSecondary: '#A3A3A3',
    isDark: true,
    description: 'Pure black canvas (#111111), charcoal sidebar (#171717), #181818 cards, and GoFox Orange primary actions.',
    palette: ['#111111', '#171717', '#181818', '#303030', '#FF5A1F'],
  },
  {
    id: 'executive_dark',
    name: 'Executive Dark',
    subtitle: 'High-Contrast Obsidian Navy',
    accentColor: '#FF5A1F',
    accentHover: '#E54F17',
    bgCanvas: '#090D16',
    bgSidebar: '#0E1422',
    bgSurface: '#111726',
    bgActive: '#1E293B',
    borderColor: '#1E293B',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    isDark: true,
    description: 'Deep obsidian navy surfaces engineered for executive clarity and extended dark-room sessions.',
    palette: ['#090D16', '#0E1422', '#111726', '#1E293B', '#FF5A1F'],
  },
  {
    id: 'executive_light',
    name: 'Executive Light',
    subtitle: 'Signature Enterprise Porcelain',
    accentColor: '#FF5A1F',
    accentHover: '#E54F17',
    bgCanvas: '#F7F8FA',
    bgSidebar: '#FFFFFF',
    bgSurface: '#FFFFFF',
    bgActive: '#FFF4ED',
    borderColor: '#E6EAF0',
    textPrimary: '#172033',
    textSecondary: '#697586',
    isDark: false,
    description: 'Crisp porcelain canvas, pure white cards, authoritative navy text, and soft orange active highlights.',
    palette: ['#F7F8FA', '#FFFFFF', '#E6EAF0', '#172033', '#FF5A1F'],
  },
  {
    id: 'slate_professional',
    name: 'Slate Professional',
    subtitle: 'Financial Operations Architecture',
    accentColor: '#2563EB',
    accentHover: '#1D4ED8',
    bgCanvas: '#F1F5F9',
    bgSidebar: '#F8FAFC',
    bgSurface: '#FFFFFF',
    bgActive: '#EFF6FF',
    borderColor: '#CBD5E1',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    isDark: false,
    description: 'Cool slate canvas with crisp sapphire accents and structured borders for high-clarity data grids.',
    palette: ['#F1F5F9', '#FFFFFF', '#CBD5E1', '#0F172A', '#2563EB'],
  },
  {
    id: 'modern_minimal',
    name: 'Modern Minimal',
    subtitle: 'Monolith Precision Workspace',
    accentColor: '#5E6AD2',
    accentHover: '#4B55C4',
    bgCanvas: '#FBFBFC',
    bgSidebar: '#F7F8F9',
    bgSurface: '#FFFFFF',
    bgActive: '#EEF0FD',
    borderColor: '#E4E6EB',
    textPrimary: '#12151C',
    textSecondary: '#64748B',
    isDark: false,
    description: 'Ultra-refined hairline borders, balanced negative space, and electric indigo active markers.',
    palette: ['#FBFBFC', '#FFFFFF', '#E4E6EB', '#12151C', '#5E6AD2'],
  },
  {
    id: 'oceanic_blue',
    name: 'Oceanic Blue',
    subtitle: 'Pacific High-Growth Marine',
    accentColor: '#0284C7',
    accentHover: '#0369A1',
    bgCanvas: '#F0F9FF',
    bgSidebar: '#F8FAFC',
    bgSurface: '#FFFFFF',
    bgActive: '#E0F2FE',
    borderColor: '#BAE6FD',
    textPrimary: '#082F49',
    textSecondary: '#475569',
    isDark: false,
    description: 'Clean marine-tinted canvas paired with electric azure accents for modern cloud teams.',
    palette: ['#F0F9FF', '#FFFFFF', '#BAE6FD', '#082F49', '#0284C7'],
  },
  {
    id: 'emerald_finance',
    name: 'Emerald Finance',
    subtitle: 'Revenue & Capital Growth',
    accentColor: '#059669',
    accentHover: '#047857',
    bgCanvas: '#F0FDF4',
    bgSidebar: '#F8FAFC',
    bgSurface: '#FFFFFF',
    bgActive: '#ECFDF5',
    borderColor: '#BBF7D0',
    textPrimary: '#064E3B',
    textSecondary: '#475569',
    isDark: false,
    description: 'Fresh botanical emerald accents and crisp white surfaces built around revenue milestones.',
    palette: ['#F0FDF4', '#FFFFFF', '#BBF7D0', '#064E3B', '#059669'],
  },
  {
    id: 'graphite_studio',
    name: 'Graphite Studio',
    subtitle: 'Industrial Matte Charcoal',
    accentColor: '#E11D48',
    accentHover: '#BE123C',
    bgCanvas: '#18181B',
    bgSidebar: '#1F1F23',
    bgSurface: '#27272A',
    bgActive: '#3F3F46',
    borderColor: '#3F3F46',
    textPrimary: '#FAFAFA',
    textSecondary: '#A1A1AA',
    isDark: true,
    description: 'Matte zinc-graphite dark surfaces with crisp crimson highlights for high-velocity sales.',
    palette: ['#18181B', '#1F1F23', '#27272A', '#3F3F46', '#E11D48'],
  },
]

export const FONT_FAMILY_MAP: Record<FontFamily, string> = {
  inter: "'Inter', ui-sans-serif, system-ui, sans-serif",
  roboto: "'Roboto', ui-sans-serif, system-ui, sans-serif",
  manrope: "'Manrope', ui-sans-serif, system-ui, sans-serif",
  jakarta: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif",
  dmsans: "'DM Sans', ui-sans-serif, system-ui, sans-serif",
  opensans: "'Open Sans', ui-sans-serif, system-ui, sans-serif",
  system: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
}

export const FONT_SIZE_MAP: Record<FontSizeScale, string> = {
  compact: '12.5px',
  small: '13px',
  default: '14px',
  comfortable: '15px',
  large: '16px',
}

export const FONT_WEIGHT_MAP: Record<FontWeightScale, string> = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
}

export const LINE_HEIGHT_MAP: Record<LineHeightScale, string> = {
  compact: '1.35',
  normal: '1.5',
  relaxed: '1.65',
}

export const LETTER_SPACING_MAP: Record<LetterSpacingScale, string> = {
  tight: '-0.02em',
  normal: '0em',
  wide: '0.02em',
}

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  themeId: 'black_signature',
  mode: 'black',
  displayScale: 100,
  density: 'comfortable',
  radius: 'md',
  font: 'inter',
  fontSize: 'default',
  fontWeight: 'regular',
  lineHeight: 'normal',
  letterSpacing: 'normal',
  sidebar: 'match_theme',
}

const STORAGE_KEY = 'gofox:theme_engine_config'
const ZOOM_STORAGE_KEY = 'gofox:display_scale'

function normalizeThemeId(raw: unknown): ThemeId {
  if (typeof raw === 'string') {
    const found = THEME_PRESETS.find((p) => p.id === raw)
    if (found) return found.id
    if (raw === 'black' || raw === 'dark') return 'black_signature'
    if (raw === 'light' || raw === 'gofox') return 'executive_light'
  }
  return DEFAULT_THEME_CONFIG.themeId
}

export function resolvePreset(config: ThemeConfig): ThemePreset {
  if (config.mode === 'system' && typeof window !== 'undefined') {
    const sysDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true
    return THEME_PRESETS.find((p) => p.id === (sysDark ? 'black_signature' : 'executive_light')) ?? THEME_PRESETS[0]
  }
  return THEME_PRESETS.find((p) => p.id === config.themeId) ?? THEME_PRESETS[0]
}

export function loadSavedThemeConfig(userId?: string | null): ThemeConfig {
  try {
    const raw = (userId && localStorage.getItem(`${STORAGE_KEY}:${userId}`)) || localStorage.getItem(STORAGE_KEY)
    const savedScale = localStorage.getItem(ZOOM_STORAGE_KEY)
    const scaleNum = savedScale ? Number(savedScale) : 100

    if (!raw) {
      const legacy = localStorage.getItem('gofox:theme')
      const themeId: ThemeId = legacy === 'light' ? 'executive_light' : 'black_signature'
      return {
        ...DEFAULT_THEME_CONFIG,
        themeId,
        mode: themeId === 'executive_light' ? 'light' : 'black',
        displayScale: scaleNum || 100,
      }
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const themeId = normalizeThemeId(parsed.themeId)
    const preset = THEME_PRESETS.find((p) => p.id === themeId) ?? THEME_PRESETS[0]
    const mode: ColorMode =
      parsed.mode === 'system' ? 'system' : preset.isDark ? 'black' : 'light'

    return {
      themeId,
      mode,
      displayScale: typeof parsed.displayScale === 'number' ? parsed.displayScale : scaleNum || 100,
      density: parsed.density === 'compact' || parsed.density === 'spacious' ? parsed.density : 'comfortable',
      radius: parsed.radius === 'sm' || parsed.radius === 'lg' || parsed.radius === 'xl' ? parsed.radius : 'md',
      font: parsed.font && String(parsed.font) in FONT_FAMILY_MAP ? (parsed.font as FontFamily) : 'inter',
      fontSize: parsed.fontSize && String(parsed.fontSize) in FONT_SIZE_MAP ? (parsed.fontSize as FontSizeScale) : 'default',
      fontWeight: parsed.fontWeight && String(parsed.fontWeight) in FONT_WEIGHT_MAP ? (parsed.fontWeight as FontWeightScale) : 'regular',
      lineHeight: parsed.lineHeight && String(parsed.lineHeight) in LINE_HEIGHT_MAP ? (parsed.lineHeight as LineHeightScale) : 'normal',
      letterSpacing: parsed.letterSpacing && String(parsed.letterSpacing) in LETTER_SPACING_MAP ? (parsed.letterSpacing as LetterSpacingScale) : 'normal',
      sidebar: parsed.sidebar === 'dark' || parsed.sidebar === 'light' ? parsed.sidebar : 'match_theme',
      customAccent: typeof parsed.customAccent === 'string' ? parsed.customAccent : undefined,
    }
  } catch {
    return DEFAULT_THEME_CONFIG
  }
}

export function saveThemeConfig(config: ThemeConfig, userId?: string | null): void {
  try {
    const serialized = JSON.stringify(config)
    localStorage.setItem(STORAGE_KEY, serialized)
    if (userId) localStorage.setItem(`${STORAGE_KEY}:${userId}`, serialized)
    const preset = resolvePreset(config)
    localStorage.setItem('gofox:theme', preset.isDark ? 'dark' : 'light')
    if (config.displayScale) {
      localStorage.setItem(ZOOM_STORAGE_KEY, config.displayScale.toString())
    }
  } catch {
    /* ignore storage quota limits */
  }
}

export function applyThemeToDom(config: ThemeConfig): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const body = document.body
  const preset = resolvePreset(config)
  const isDark = preset.isDark

  // Clear stale inline colors so CSS theme rules govern everything consistently
  for (const prop of ['--color-canvas', '--color-surface', '--color-sidebar', '--color-navy']) {
    root.style.removeProperty(prop)
  }

  root.setAttribute('data-theme', preset.id)
  root.setAttribute('data-density', config.density)
  root.setAttribute('data-radius', config.radius)
  root.setAttribute('data-font', config.font)
  root.setAttribute('data-sidebar', config.sidebar === 'match_theme' ? (isDark ? 'dark' : 'light') : config.sidebar)
  root.classList.toggle('dark', isDark)

  // Typography CSS tokens (global real-time application)
  root.style.setProperty('--app-font-family', FONT_FAMILY_MAP[config.font] || FONT_FAMILY_MAP.inter)
  root.style.setProperty('--app-font-size', FONT_SIZE_MAP[config.fontSize] || '14px')
  root.style.setProperty('--app-font-weight', FONT_WEIGHT_MAP[config.fontWeight] || '400')
  root.style.setProperty('--app-line-height', LINE_HEIGHT_MAP[config.lineHeight] || '1.5')
  root.style.setProperty('--app-letter-spacing', LETTER_SPACING_MAP[config.letterSpacing] || '0em')

  // Optional custom accent override
  if (config.customAccent) {
    root.style.setProperty('--color-accent', config.customAccent)
    root.style.setProperty('--color-accent-hover', config.customAccent)
    root.style.setProperty('--color-accent-soft', `${config.customAccent}20`)
  } else {
    root.style.removeProperty('--color-accent')
    root.style.removeProperty('--color-accent-hover')
    root.style.removeProperty('--color-accent-soft')
  }

  const scale = config.displayScale || 100
  const zoomFactor = scale / 100
  root.style.setProperty('--app-scale', zoomFactor.toString())
  root.style.setProperty('--app-scale-percent', `${scale}%`)

  if (body) {
    if (scale === 100) {
      body.style.zoom = ''
      body.style.minHeight = '100%'
    } else {
      body.style.zoom = zoomFactor.toString()
      body.style.minHeight = `${Math.round(100 / zoomFactor)}vh`
    }
  }
}
