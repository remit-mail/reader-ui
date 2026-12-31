# reader-ui

The user interface of [remit reader](https://github.com/remit-mail/reader): the component library, the web client and the two Storybooks that render them.

| Package                  | Published | Holds                                                                  |
| ------------------------ | --------- | ---------------------------------------------------------------------- |
| `@remit/ui`              | yes       | Components, design tokens, the rich-text editor and the MCP pages      |
| `@remit/web-client`      | yes       | The app shell, auth shells, runtime config and the vite preset        |
| `@remit/web-client-dist` | yes       | The built web client, ready to serve                                   |
| `@remit/designs`         | no        | The Designs Storybook: the screens of the app, built and proposed      |
| `@remit/test-dom`        | no        | Browser globals for the unit-test processes                            |

```bash
npm ci
npm run storybook:design-system   # port 6008: the components and tokens of @remit/ui
npm run storybook:designs         # port 6007: the screens of the app
```

Main publishes both at <https://remit-mail.github.io/reader-ui/>.

`AGENTS.md` holds the rules, the scripts and how a change reaches reader.

Hosts composing `mountApp` from `@remit/web-client/shell` can pass
`peopleDestinationUrl?: string` (for example, `https://login.example.com/admin`).
Settings → People then links to that URL, and visiting `/settings/people` redirects
there without mounting or querying self-host People. When omitted, the existing
self-host People panel and its availability check apply.
