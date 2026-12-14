# agent.md — Infinite Minesweeper

This guide provides essential context, commands, architecture conventions, and guardrails for AI coding agents and contributors working in `infinite-minesweeper`.

---

## 1. What This Project Does

**Infinite Minesweeper** is a browser-based puzzle game built with Angular. Instead of a single bounded board, the game world is composed of dynamically generated, connected **8×8 cell grids (chunks)** that expand infinitely as the player explores outward.

### Core Gameplay & Features
- **Chunked Infinite World**: Starts with origin chunk `(0, 0)` unlocked and its 8 immediate neighbors generated in a locked state. Revealing an edge/border path into an adjacent chunk unlocks that chunk (`Board.unlockGrid`) and generates its surrounding chunks (`Board.createAdjacentGrids`).
- **Cross-Chunk Mine & Flood Mechanics**:
  - Adjacent mine counts (`Grid.countAdjacentMines`) and flag/exploded-mine counts (`Grid.countAdjacentFlagsAndExplodedMines`) span across chunk borders and corners via `Grid.getNeighboringGridCells`.
  - Left-clicking an unrevealed safe cell triggers iterative flood-fill (`Grid.revealArea`) across connected chunks.
  - Left-clicking a revealed numbered cell whose adjacent flags + exploded mines match `cell.adjacentMines` triggers **chording** (`Grid.revealAdjacentHiddenCells`).
  - Right-clicking (`contextmenu`) toggles a flag (`Cell.toggleFlag`) on unrevealed cells.
- **Lives, Scoring & End States**:
  - Players start with **3 lives** (`HomeComponent.lives`) and **0 score**.
  - Revealing safe cells awards `10` points per cell (`result.revealedCells * 10`).
  - Hitting a mine costs 1 life; at `0` lives, all mines across all generated grids are revealed and `HomeComponent.gameOver` becomes `true`.
  - Revealing every safe cell across all currently generated grids sets `HomeComponent.gameWon = true`.
- **Camera Pan & Zoom**:
  - Dragging on the board or over locked chunks pans the world (`cameraX`, `cameraY`).
  - Mouse wheel or HUD `+`/`−` buttons zoom between `0.75×` and `2.00×` in `0.1` increments.
- **SSR / Prerendering**: Configured with `@angular/ssr` and an Express 5 server entry (`src/server.ts`) with `RenderMode.Prerender`.

---

## 2. Tech Stack & Key Libraries

| Category | Technology / Package | Version / Details |
| :--- | :--- | :--- |
| **Framework** | `@angular/core`, `@angular/common`, `@angular/router`, `@angular/forms`, `@angular/platform-browser` | `^21.2.0` (Standalone components, Signals, `@if` / `@for` control flow) |
| **SSR & Server** | `@angular/ssr` (`^21.2.19`), `@angular/platform-server` (`^21.2.0`), `express` (`^5.1.0`) | Node Express SSR + prerendering (`src/server.ts`) |
| **Language** | `typescript` | `~5.9.2` (`target: ES2022`, `module: preserve`, `strict: true`) |
| **Build & CLI** | `@angular/cli`, `@angular/build` (`@angular/build:application`) | `^21.2.19` |
| **Testing** | `vitest` (`^4.0.8`), `jsdom` (`^28.0.0`) | Executed via `@angular/build:unit-test` |
| **Formatting** | `prettier` (`^3.8.1`), `.editorconfig` | Single quotes, 2-space indent, `printWidth: 100` |
| **Reactive / Helpers** | `rxjs` (`~7.8.0`), `tslib` (`^2.3.0`) | Bundled with Angular |
| **Package Manager** | `npm` | `npm@11.7.0` |
| **External Icon Asset** | Iconify SVG URL | `https://api.iconify.design/mdi/mine.svg?color=%23000` (used in `home-component.html`) |

---

## 3. Repository Structure

```text
infinite-minesweeper/
├── .editorconfig                 # 2-space indent, UTF-8, single quotes in TS
├── .prettierrc                   # Prettier config (printWidth: 100, singleQuote: true, Angular HTML parser)
├── .vscode/
│   ├── extensions.json           # Recommends angular.ng-template
│   ├── launch.json               # Chrome debug configs (ng serve / ng test)
│   ├── mcp.json                  # Angular CLI MCP server definition
│   └── tasks.json                # Background npm start / test tasks
├── angular.json                  # Angular workspace config, budgets, SSR & unit-test builders
├── package.json                  # Dependencies & npm scripts
├── tsconfig.json                 # Base strict TypeScript & Angular compiler options
├── tsconfig.app.json             # App compilation config (includes node types, excludes *.spec.ts)
├── tsconfig.spec.json            # Test compilation config (includes vitest/globals)
├── public/
│   └── favicon.ico
└── src/
    ├── index.html                # Root HTML shell (<app-root>)
    ├── main.ts                   # Browser bootstrap (bootstrapApplication)
    ├── main.server.ts            # SSR bootstrap
    ├── server.ts                 # Express 5 SSR server & AngularNodeAppEngine handler
    ├── styles.css                # Global stylesheet
    └── app/
        ├── app.ts                # Root App component (<router-outlet />)
        ├── app.html              # Root template
        ├── app.css               # Root styles
        ├── app.spec.ts           # Root component unit tests
        ├── app.config.ts         # Browser providers (router, client hydration with event replay)
        ├── app.config.server.ts  # Merged SSR providers (provideServerRendering)
        ├── app.routes.ts         # Client routes ('' -> HomeComponent)
        ├── app.routes.server.ts  # Server routes ('**' -> RenderMode.Prerender)
        ├── models/
        │   ├── board.model.ts                  # Static world state (Board.grids), chunk unlocking & iterators
        │   ├── grid.model.ts                   # Chunk logic: mine placement, neighbor lookup, reveal/flood/chord
        │   ├── cell.model.ts                   # Cell state (isMine, isRevealed, isFlagged, adjacentMines) + legacy static helpers
        │   └── neighboring-grid-cell.model.ts  # NeighborGridCells type definition
        └── www/
            └── home-component/
                ├── home-component.ts           # Main game UI, camera pan/zoom, HUD & click/flag handlers
                ├── home-component.html         # HUD, world container, @for grid/cell rendering, end-game overlay
                ├── home-component.css          # Retro Minesweeper cell styling, HUD, locked chunk overlay
                └── home-component.spec.ts      # Component + cross-grid flood reveal unit tests
```

---

## 4. Commands for Running, Building, Linting & Testing

### Install & Run
```bash
# Install dependencies
npm install

# Start local dev server (http://localhost:4200/)
npm start

# Watch-mode development build
npm run watch
```

### Build & SSR Serve
```bash
# Production build (outputs browser + server bundles to dist/infinite-minesweeper/)
npm run build

# Run the built SSR Node/Express server (defaults to http://localhost:4000, or $PORT)
npm run serve:ssr:infinite-minesweeper
```

### Testing
Tests use **Vitest** via `@angular/build:unit-test` (`jsdom` environment):
```bash
# Interactive / watch mode
npm test

# Single CI-style run (exits after completion)
npx ng test --watch=false
```
> **Current Test Baseline Note:** All 4 tests in `src/app/www/home-component/home-component.spec.ts` pass, while `src/app/app.spec.ts` currently has 1 failing scaffold test (`should render title`, which queries an `<h1>` containing `'Hello, infinite-minesweeper'` that was replaced by `<router-outlet />` in `src/app/app.html`).

### Type-Checking, Linting & Formatting
> **No ESLint or `npm run lint` script is configured** in `package.json` or `angular.json`.

Use TypeScript and Prettier directly:
```bash
# Type-check application source
npx tsc --noEmit -p tsconfig.app.json

# Type-check test specs
npx tsc --noEmit -p tsconfig.spec.json

# Check formatting on specific files you edited
npx prettier --check path/to/file.ts path/to/file.html

# Format specific files you edited
npx prettier --write path/to/file.ts path/to/file.html
```

---

## 5. Naming Conventions & Architectural Patterns

### File & Symbol Naming
- **Models**: `kebab-case.model.ts` under `src/app/models/` (`board.model.ts`, `grid.model.ts`, `cell.model.ts`, `neighboring-grid-cell.model.ts`).
- **Page / Feature Components**: Placed under `src/app/www/<component-name>/` with matching `<name>.ts`, `<name>.html`, `<name>.css`, and `<name>.spec.ts` (e.g., `home-component`, class `HomeComponent`, selector `app-home-component`).
- **Root App Files**: Angular 21 suffix-less style (`app.ts`, `app.html`, `app.css`, `app.spec.ts`, class `App`).
- **Commits**: Conventional Commits style (`feat:`, `style:`, `test:`, `fix:`).

### Code & Angular Patterns
- **Standalone Components Only**: No `NgModule`s; list dependencies directly in `@Component({ imports: [...] })`.
- **Modern Template Control Flow**: Use `@for (...; track ...)` and `@if (...)` instead of structural directives (`*ngFor`, `*ngIf`).
- **Strict TypeScript**:
  - `strict: true`, `noImplicitReturns: true`, `noImplicitOverride: true`, `noFallthroughCasesInSwitch: true`, and `noPropertyAccessFromIndexSignature: true`.
  - Use `import type { ... }` for type-only imports (e.g., `NeighborGridCells`).
  - Use `readonly` for component layout/zoom constants (`cellSizePx`, `cellGapPx`, `minZoom`, `maxZoom`, etc.).
- **Formatting**: Single quotes (`'...'`), 2-space indentation, `printWidth: 100`, Angular HTML template parser for `.html` files.
- **Coordinate System & Chunk Iteration**:
  - Chunks are indexed by integer `(gridRow, gridCol)` in `Board.grids: Record<number, Record<number, Grid>>` (coordinates can be negative, zero, or positive).
  - Use `Board.rows`, `Board.getColumnsFor(colsRecord)`, or `Board.allGrids` to iterate deterministically rather than raw `Object.keys` on sparse negative/positive keys.
  - World pixel position of a chunk is computed in `HomeComponent.syncRenderedGrids()` as `left = grid.gridCol * chunkWidthPx`, `top = grid.gridRow * chunkHeightPx`.
- **Cross-Grid Neighbor Mapping**:
  - `Grid.getNeighboringGridCells(row, col, allGrids)` isolates boundary logic (top, bottom, left, right, and 4 diagonal corners) and returns `NeighborGridCells[]`.
  - `Grid.revealArea` uses an explicit stack (`Array<[number, number, Grid]>`) and a `"gridRow,gridCol,row,col"` `Set<string>` to flood-fill across chunk boundaries safely.
- **Current Global-State Coupling (Important Context)**:
  - `Board` uses static fields/methods (`Board.grids`, `Board.init()`, `Board.unlockGrid()`).
  - `HomeComponent` stores `lives`, `gameOver`, and `gameWon` as `static` properties, and `Grid.revealAdjacentHiddenCells` mutates `HomeComponent.lives` and `HomeComponent.gameOver` directly. Keep this coupling in mind when editing either class or writing tests.

---

## 6. The "Do Nots"

1. **Do NOT use legacy Angular syntax or NgModules**
   - Avoid `*ngIf`, `*ngFor`, and `NgModule` declarations; follow Angular 21 standalone component + `@if`/`@for` conventions.
2. **Do NOT write recursive flood-fill**
   - Never convert `Grid.revealArea` from an iterative stack to recursion—cross-chunk flood fills on an infinite board can overflow the call stack.
3. **Do NOT break cross-grid boundary checks**
   - Any logic inspecting neighbors (mine counts, flag counts, flood fill, chording) must handle both same-grid cells and `getNeighboringGridCells(...)` for edge (`row === 0`, `row === rows - 1`, `col === 0`, `col === cols - 1`) and corner cells.
4. **Do NOT rely on raw `Object.keys` insertion order for `Board.grids`**
   - Negative chunk coordinates (`-1`, `-2`) are not ordered numerically by `Object.keys`. Always use `Board.rows`, `Board.getColumnsFor`, or `Board.allGrids`.
5. **Do NOT desynchronize chunk geometry constants between TS and CSS**
   - `HomeComponent` calculates `chunkWidthPx` and `chunkHeightPx` from `cellSizePx = 32`, `cellGapPx = 2`, `chunkPaddingPx = 4`, `containerBorderPx = 2`, `cellRows = 8`, `cellCols = 8`. Changing `.row`, `.cell`, or `.grid-container` sizing/padding/borders in `home-component.css` without updating those TS constants will cause overlapping or gapped chunks.
6. **Do NOT ignore SSR / Prerender constraints**
   - `src/app/app.routes.server.ts` prerenders `**` via `@angular/ssr`. Do not access browser-only globals (`window`, `document`, `localStorage`, DOM constructors) at module scope or unconditionally during SSR initialization.
7. **Do NOT ignore `noPropertyAccessFromIndexSignature`**
   - Index-signature properties (e.g., `process.env['PORT']` in `src/server.ts`) must use bracket notation.
8. **Do NOT leak static state across unit tests**
   - Because `Board.grids` and `HomeComponent.lives` / `gameOver` / `gameWon` are static, tests must reset game state (`component.resetGame()` or `Board.init()`) or supply isolated `allGrids` maps.
9. **Do NOT use `Cell`'s legacy static board methods for multi-grid gameplay**
   - `Cell.createBoard`, `Cell.revealArea`, `Cell.revealAdjacentHiddenCells`, `Cell.countAdjacentFlags`, etc. in `cell.model.ts` are single-board helpers unused by `HomeComponent` / `Grid`. Multi-grid logic belongs in `Grid` and `Board`.
10. **Do NOT run `npx prettier --write .` over the whole repo unnecessarily**
    - Existing files have formatting drift against `.prettierrc`; format only files you touch unless performing an intentional formatting-only change.
11. **Do NOT blow bundle budgets or add temporary hosts to config**
    - Production budgets in `angular.json` cap initial bundle at `500kB` warn / `1MB` error and component styles at `4kB` warn / `8kB` error. Do not commit personal tunnel URLs (such as temporary `ngrok` hosts in `allowedHosts`) or unapproved dependencies.
