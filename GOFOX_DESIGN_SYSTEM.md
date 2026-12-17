# GoFox Design System & Navigation Specification

## Visual Tokens (`src/styles.css` & `src/lib/theme.ts`)
- **Global Toolbar**: White surface with a subtle slate border, dark slate text, compact utility controls, and GoFox orange for the primary create action. This follows the supplied screen reference.
- **Workspace Navigation**: `#FFFFFF` surface, slate text, subtle slate borders, and active colors driven by `--color-accent` / `--color-accent-soft` so the selected theme is respected. Nested module destinations use a light divider and indentation.
- **Workspace Surface**: `#F8FAFC` (canvas), `#FFFFFF` (cards & drawers), subtle `border-line` borders.
- **Brand Accents**: `#FF5A1F` (default GoFox Orange primary), `#FF9A62` (highlight), `#35CE97` (good), `#F1B94D` (warn), `#EF747C` (danger). Users can choose alternate theme accents.
- **Shared Reusable Primitives (`src/components/ui.tsx` & `src/components/ContextPanel.tsx`)**:
  - `Button`, `Badge`, `StatusBadge`, `BrandCheckbox`, `Card`, `CardHeader`, `Modal`, `Drawer`, `ConfirmDialog`, `PageHeader`, `EmptyState`, `ErrorState`, `Spinner`, `TableSkeleton`, `ContextPanelDrawer`.

## Navigation Architecture (`src/lib/nutshell-nav.tsx`)
The desktop sidebar and mobile drawer share 14 destinations: `Explore`, `Home`, `Companies`, `Leads`, `Contacts`, `Lists`, `Marketing`, `Sales`, `Support`, `Reports`, `Automations`, `Integrations`, `GoFox AI`, and `Settings`. Marketing and sales destinations expand as nested groups. The active module opens automatically; the desktop sidebar can collapse, and the global toolbar provides search and quick-create actions.

The application uses one light hierarchical sidebar rather than a separate dark primary rail plus contextual secondary sidebar. The command bar is white, the workspace is a light neutral canvas, and nested destinations use a clear active state and indentation.
