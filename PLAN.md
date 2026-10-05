# Localia Web — Project Plan

## Purpose

Localia is a platform where businesses create and publish digital catalogs
of products or services.

Main hierarchy:

Business
└── Catalog
└── Category
└── Item

Main owner workflow:

Create Business
→ Create Catalog
→ Create Category
→ Create Items
→ Publish Business
→ Share Business

---

## Stack

- Angular
- TypeScript
- Standalone Components
- Angular Router
- Signals
- Reactive Forms
- CSS / SCSS

Backend:

Spring Boot Localia API

Do not connect business/domain operations directly to the database.

---

## Angular Conventions

Use the existing Angular naming convention:

- *.component.ts
- *.component.html
- *.component.css

Component classes end in:

Component

Do not rename existing components to simplified naming conventions.

Use standalone Angular APIs.

Prefer signals for component async state where appropriate.

Avoid ChangeDetectorRef.detectChanges() as a permanent state-management
solution.

---

## Project Structure

Main feature areas:

src/app/features/

- auth
- business
- catalog
- category
- dashboard
- item
- public-catalog

Core application infrastructure belongs under:

src/app/core/

Shared reusable UI/utilities belong under:

src/app/shared/

Keep the existing feature-based architecture.

Do not perform large folder restructures unless explicitly requested.

---

## Authentication

Google Sign-In is used only to authenticate with the Localia backend.

Flow:

Google Sign-In
→ Google credential
→ Localia API
→ Localia JWT
→ authenticated Angular session

AuthService centralizes authentication/session behavior.

The auth interceptor attaches the Localia JWT to protected API requests.

Do not attach Localia JWT to /auth/** when the existing interceptor excludes it.

authGuard protects authenticated routes.

guestGuard prevents authenticated users from unnecessarily returning to login.

Angular guards provide UX protection only.
Backend security is authoritative.

---

## Authenticated Layout

Authenticated screens use the common authenticated layout.

Main sidebar concepts:

- Dashboard
- Mi negocio
- Catálogos
- Crear negocio
- Configuración (only when implemented)

Active sidebar state must follow the current route.

Do not show two navigation items as active simultaneously.

---

## Business Context

BusinessContextService stores the selected business.

selectedBusinessId is signal-based.

The selected business may be persisted in sessionStorage.

Do not automatically select the first Business unless explicitly required.

Business URLs should synchronize the selected Business context.

Logout clears Business context.

Dashboard and business creation must not incorrectly overwrite the current
context.

---

## Dashboard

Dashboard is a summary and quick-action home.

It is NOT the primary administration workspace.

Current main sections:

- Así de simple
- Mi negocio

Do not restore the removed dashboard hero/carousel unless explicitly requested.

Business cards can navigate to business administration.

---

## Business Administration

"Mi negocio" is the Business hub.

It contains:

- business information
- catalog summary
- publication controls
- sharing controls

Typical routes:

/business/create

/business/:businessId

/business/:businessId/edit

Use reactive route params.

Do not rely on snapshot.paramMap for routed components that may remain mounted
while route parameters change.

---

## Catalog Administration

Catalogs are the direct catalog work area.

Routes include:

/business/:businessId/catalogs

/business/:businessId/catalogs/create

/business/:businessId/catalogs/:catalogId

/business/:businessId/catalogs/:catalogId/edit

CatalogDetailComponent is the main catalog workspace.

Catalogs contain Categories.

Categories contain Items.

---

## Category Administration

Routes include creation and editing inside the complete Business/Catalog
hierarchy.

CategorySectionComponent is reusable.

Category UI should react when its input/category changes.

---

## Item Administration

Items represent products or services.

Create/edit forms support concepts such as:

- name
- description
- regular price
- promotional price
- unit
- availability
- featured
- display order
- image

Promotional price is optional.

Unit is optional and should be descriptive when provided.

---

## Images

Users must upload images through the Localia backend.

Angular must NOT receive or use privileged Supabase credentials.

Image flow:

Angular
→ multipart/form-data
→ Spring Boot
→ Supabase Storage

Current image model:

- one Business logo
- one main image per Item

Supported formats:

- JPEG
- PNG
- WEBP

Maximum size:

5 MB

Frontend image upload UX should eventually support:

- file selection
- image preview
- loading state
- validation/error feedback
- replacing existing image

Do not ask users to manually enter image URLs.

---

## Public Experience

There is ONE primary QR per Business.

The QR points to:

/{businessSlug}

Do not generate a primary QR per Catalog.

Public Business root:

/{businessSlug}

It displays the active catalogs available for that Business.

Public Catalog:

/{businessSlug}/catalog/{catalogId}

It displays categories and their items.

Public Catalog should allow returning to the Business root.

More specific public routes must be declared before:

:businessSlug

Future example:

:businessSlug/catalog/:catalogId/item/:itemId

---

## Sharing

Business sharing belongs primarily in BusinessDetailComponent.

Share URL:

/{businessSlug}

Features may include:

- copy public URL
- open public Business
- download Business QR

Catalog direct links may exist, but the Business QR is the primary sharing
mechanism.

---

## Routing Rules

Authenticated routes live inside the authenticated layout.

Public routes live outside it.

Ordering matters.

Example:

business/create

must appear before:

business/:businessId

Public specific routes must appear before:

:businessSlug

Fixed public routes added in the future must also appear before the generic
business slug route.

---

## API Services

Keep HTTP communication inside Angular services.

Examples:

- AuthService
- BusinessService
- CatalogService
- CategoryService
- ItemService

Components should not duplicate API URL construction unnecessarily.

Reuse existing models/interfaces.

Do not create duplicate DTO models in different folders.

---

## State Management

Prefer simple Angular state appropriate for the MVP.

Use signals where they improve asynchronous state handling.

Avoid introducing a large global state library unless the application
actually requires it.

Typical component state:

- loading
- error
- data

Prevent stale route data when navigating between resources using the same
component.

---

## Buttons

Global button styles exist for:

.primary-button
.secondary-button

Base visual styles belong in global styles.

Do not duplicate global button appearance in individual component CSS.

Component CSS may still control layout-specific properties such as:

- width
- margin
- positioning
- flex behavior
- alignment

Do not redesign unrelated button types.

---

## UI Principles

Localia should remain:

- simple
- clean
- responsive
- mobile friendly
- easy for non-technical business owners

Avoid unnecessary administrative complexity.

Prioritize the workflow:

Business
→ Catalog
→ Category
→ Item
→ Publish
→ Share

Use breadcrumbs where navigation depth benefits from them.

---

## Development Rules

Before modifying code:

1. Read this PLAN.md.
2. Inspect only files relevant to the requested feature.
3. Reuse existing services/components/styles.

During implementation:

- Make the smallest coherent change.
- Do not perform unrelated refactoring.
- Do not rename unrelated files/components.
- Do not create helper scripts unless explicitly requested.
- Do not modify the Spring Boot backend from this repository.
- Preserve existing routes and behavior unless explicitly requested.
- Reuse existing models/services.
- Avoid duplicate code.
- Keep the implementation appropriate for the current MVP.

After implementation:

- run the Angular build
- fix compilation errors caused by the change

Do not produce a long implementation report unless explicitly requested.
