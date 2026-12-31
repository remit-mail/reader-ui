# Storybook structure

Two Storybooks. A story's package decides which one holds it, and the root of its title says what it shows.

| Storybook     | Holds                                | Stories in                                  | Config                       | On Pages                                                                      |
| ------------- | ------------------------------------ | ------------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------- |
| Design System | The components and tokens            | `packages/ui`                               | `packages/ui/.storybook`     | [`/design-system/`](https://remit-mail.github.io/reader-ui/design-system/)    |
| Designs       | The app's screens, built or proposed | `packages/designs`, `packages/web-client`   | `packages/designs/.storybook` | [`/designs/`](https://remit-mail.github.io/reader-ui/designs/)               |

Both share the viewports, the theme switch and the test setup in `packages/ui/.storybook`. Only Designs has MSW, because only screens talk to the API.

Every push to main publishes both, with a page at the root that links them. A pull request preview publishes the same under `/pr/<number>/<sha>/` when someone with write access ticks the box in its Storybook comment. It is deleted when the pull request closes.

## Design first

A design-system change ships its `packages/ui` story in the same PR. Build product UI changes (a new screen or flow, or a visible change to one) against a design Matthijs approved before implementation begins.

1. **Propose.** A pull request adds the design to `packages/designs/src/<area>/<screen>/` with the `proposed` tag. Its preview is for review while the pull request is open. It merges with the tag.
2. **Approve.** Matthijs approves in a comment on the issue. The comment gives the design's story URL on main, `https://remit-mail.github.io/reader-ui/designs/?path=/story/<story id>`, and the main commit it approves. A preview URL can't stand there, because the preview is deleted.
3. **Ship.** The pull request that builds the screen links the design and the approval comment. It replaces the design and its fixtures with the screen's route story, as [Graduation](#graduation) says.

Use one page per component or screen with 3–6 visible variants. Tag test-only states `!dev`.

## Design-system roots

`packages/ui` stories sit here, and only they do: one component per file.

- `Primitives`, `Overlays`, `Feedback`, `Layout` and `Text editing` hold the general components.
- `Design System/<group>/<component>` holds the parts of one area of the app, such as `Design System/Mail/Message row`. The MCP pages are here too, because their stories sit beside them in `packages/ui`.

A component no web-client source mounts carries the `proposed` tag, so the tag marks what is not live yet.

## Designs roots

`App`, `Sign in`, `Onboarding`, `Mail`, `Calendar`, `Settings` and `MCP` hold the screens. The title is `<area>/<screen>`, and a screen with several pages adds a level, such as `Settings/Accounts/Mail age`.

A design of a screen nobody has built yet sits where the built screen will sit:

```
packages/designs/src/mail/snoozed/
  snoozed.design.tsx     the screen, built from @remit/ui
  snoozed.stories.tsx    its states
  fixtures.ts            its data, with fixed ids
```

Its stories carry the `proposed` tag in their meta:

```ts
const meta = {
	title: "Mail/Snoozed",
	tags: ["proposed"],
} satisfies Meta;
```

`packages/designs` depends on `"@remit/ui": "*"`, which npm resolves to the workspace package. There is no pinned version, so a design always shows today's design system, and a change that breaks a design fails the type check or the story suite in its own pull request.

## Graduation

The PR that ships a screen replaces its proposed design with a route story under the same title, so the approval's link keeps its story id where the story keeps its export name. The same PR drops the `proposed` tag from the ui parts it now uses.

An MCP page is the exception: it ships from `packages/ui`, so its design under `MCP` becomes a story under `Design System/MCP`, in the other Storybook and with a new story id.

## The check

A story fails when its title sits outside its package's roots or when its meta has no literal `title`. The design-system roots are for `packages/ui` only, and the Designs roots for `packages/designs` and web-client only.

The check can't tell a proposed design from a `packages/designs` story of a built screen, so nothing fails when a design there lacks the `proposed` tag.

A `packages/ui` story also fails when its `proposed` tag disagrees with web-client. The check follows every value import of `@remit/ui` in web-client source, less stories, tests, fixtures and `test-support`, through the package exports to a ui module, then through that module's own imports. A story whose component is reached must not carry the tag; one whose component is not reached must. The component is the story's sibling module, or every ui module the story imports when it has none. Comments, strings and type-only imports do not count.

The graph sees imports, not props: a state behind a prop web-client never passes counts as mounted.

## The web-client story frame

A route story mounts the real app, not a copy of its shell. `AppStory` in `packages/web-client/src/mocks/story-frame` builds the app router on a memory history at the story's `url`, with its own query client. The route's loaders and queries run against MSW: `mailHandlers(mailWorld())` answers the API from fixture accounts, folders, threads, message bodies and outbox messages, and an `/api/*` request without a handler fails with a 501 that names it. Requests outside `/api` pass through untouched.

```tsx
const meta = {
	title: "Mail/Outbox",
	component: AppStory,
	args: { url: "/mail/outbox" },
	parameters: { msw: { handlers: mailHandlers(mailWorld()) } },
} satisfies Meta<typeof AppStory>;
```

A state is a different world (`mailWorld({ outbox: [] })`), a handler option (`withholdCounts`, `pageSize`, `holdLaterPages`, `draftSave`, `send`, `search`, `config`), a different address or a play step, never a prop the app does not have. Fixture times sit on a fixed clock. A phone story sets `globals: { viewport: { value: "mobile" } }`, because the shell reads its tier off the viewport.

The frame takes the `authProvider` a deployment composes, as `mountApp` does: `cognitoAuthProvider` or `betterAuthProvider` for the sign-in screens, `signedInAs(email)` for a screen that reads the session. `withRuntimeConfig` in a story's `beforeEach` sets the deployment config a state depends on, such as `tlsMode` or a Cognito user pool, and restores it afterwards.

## The designs fence

Biome keeps a design in `packages/designs/src` built from shipped parts. `noRestrictedImports` lets it import `@remit/ui`, `@remit/test-dom`, the web-client story frame (`@/mocks/story-frame`), and a relative path inside the package itself, and nothing else: no other `@remit` package, no other `@/` path, no relative path out of the package. The `plugins/no-raw-landmarks.grit` rule bans a raw `aside`, `header` or `nav` there, so a design takes its shell from `AppShell` and `AppSidebar` and a message's header from `ExpandedMessage` instead of drawing copies.
