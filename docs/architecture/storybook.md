# Storybook structure

One Storybook, `packages/workbench/.storybook`, holds the Design System and Playground roots. It also holds the Designs roots during the migration. `npm-scripts/check-storybook-titles.mjs` enforces the roots from `test:scripts`.

## Design first

A design-system change ships its `packages/ui` story in the same PR. Build product UI changes (a new screen or flow, or a visible change to one) against a design Matthijs approved before implementation begins.

Until main publishes the Designs Storybook, the builder's PR links the approved design and Matthijs's approval comment on the issue the PR closes. For a design in main's published Storybook, the approval comment gives the story URL and the main commit SHA it approves. For a recall artifact, the comment gives the versioned artifact URL.

Use one page per component or screen with 3–6 visible variants. Tag test-only states `!dev`.

## Design System

`Design System/<group>/<component>` holds `packages/ui` stories only: one component per file. It sorts first. A component no web-client source mounts carries the `proposed` tag, so the tag marks what is not live yet.

## Playground

`Playground/Shipped/<route>` holds what the app ships: `packages/web-client` stories, and `packages/ui` compositions a web-client route mounts.

`Playground/Proposed/<feature>` holds screens nobody has built yet: `packages/workbench` prototypes, and `packages/ui` compositions no route mounts. Every story here carries the `proposed` tag in its meta:

```ts
const meta = {
	title: "Playground/Proposed/Drafts",
	tags: ["proposed"],
} satisfies Meta;
```

## Graduation

The PR that ships a route moves its story to `Playground/Shipped/<route>` in web-client. The same PR deletes the workbench prototype and drops the `proposed` tag from the ui parts it now uses.

## The check

A story fails when its title sits outside its package's roots, when its meta has no literal `title`, or when a `Playground/Proposed` story lacks the `proposed` tag. The allowed roots are `Playground/Shipped` for web-client, `Playground/Proposed` for workbench, all roots for ui, and, during the Designs migration, the Designs roots `App`, `Sign in`, `Onboarding`, `Mail`, `Calendar`, `Settings` and `MCP` in every package.

A `packages/ui` story also fails when its `proposed` tag disagrees with web-client. The check follows every value import of `@remit/ui` in web-client source, less stories, tests, fixtures and `test-support`, through the package exports to a ui module, then through that module's own imports. A story whose component is reached must not carry the tag; one whose component is not reached must. The component is the story's sibling module, or every ui module the story imports when it has none. Comments, strings and type-only imports do not count.

The graph sees imports, not props: a state behind a prop web-client never passes counts as mounted.

## The web-client story frame

A `Playground/Shipped` route story mounts the real app, not a copy of its shell. `AppStory` in `packages/web-client/src/mocks/story-frame` builds the app router on a memory history at the story's `url`, with its own query client. The route's loaders and queries run against MSW: `mailHandlers(mailWorld())` answers the API from fixture accounts, folders, threads, message bodies and outbox messages, and an `/api/*` request without a handler fails with a 501 that names it. Requests outside `/api` pass through untouched.

```tsx
const meta = {
	title: "Playground/Shipped/Mail/Outbox",
	component: AppStory,
	args: { url: "/mail/outbox" },
	parameters: { msw: { handlers: mailHandlers(mailWorld()) } },
} satisfies Meta<typeof AppStory>;
```

A state is a different world (`mailWorld({ outbox: [] })`), a handler option (`withholdCounts`, `pageSize`, `holdLaterPages`, `draftSave`, `send`, `search`, `config`), a different address or a play step, never a prop the app does not have. Fixture times sit on a fixed clock. A phone story sets `globals: { viewport: { value: "mobile" } }`, because the shell reads its tier off the viewport.

The frame takes the `authProvider` a deployment composes, as `mountApp` does: `cognitoAuthProvider` or `betterAuthProvider` for the sign-in screens, `signedInAs(email)` for a screen that reads the session. `withRuntimeConfig` in a story's `beforeEach` sets the deployment config a state depends on, such as `tlsMode` or a Cognito user pool, and restores it afterwards.

## The workbench fence

Biome keeps a `packages/workbench/src` prototype built from shipped parts. `noRestrictedImports` lets it import `@remit/ui`, `@remit/test-dom`, the web-client story frame (`@/mocks/story-frame`), and a relative path inside the package itself, and nothing else: no other `@remit` package, no other `@/` path, no relative path out of the package. The `plugins/no-raw-landmarks.grit` rule bans a raw `aside`, `header` or `nav` there, so a prototype takes its nav and rail from `ProposedShell` and its headers from `PaneHeader` or `ExpandedMessage` instead of drawing copies.
