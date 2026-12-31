# Opt-in app shell

A host enables the shell with `webClientPreset({ entry, runtimeConfig, commit,
pwa: { enabled: true, manifestOverrides: { name: "My mail" } } })`. Such a host
also installs `vite-plugin-pwa`, an optional peer dependency. The preset
keeps its plugins, public directory, installation icons and credentialed manifest
link. Manifest id, start URL and scope stay `/`; the Vite base must be `/`.
`updateMode: "managed"` still disables the self-host updater UI.

The packed package includes the compiled worker. `injectManifest` builds one
root `/sw.js` without imports. Registration is manual in `mountApp`, with scope
`/` and no plugin reload code. The runtime config is a Rollup asset, emitted
before precache generation. Hosts that copy runtime assets after building must
move that work to the awaited `pwa.beforePrecache(outDir)` hook. Every output
file except source maps, the worker and the `ON_DEMAND` list in `plugin.ts` must appear in the
revisioned precache; missing or oversized entries fail the build. The composer
fetches the spellcheck engine and dictionaries online. The HTML entry is `/`,
because Cloudflare canonicalizes `/index.html` with a redirect.

Navigations read the shell cache first. API, content, uploads, Access, OAuth,
authentication and `reauth=1` navigations reach the network. No runtime response
cache is installed. Failed or redirected precache downloads fail installation.
Hosts with server-rendered pages add `pwa.navigationDenylist: ["/consent",
"/device", "/apps"]`. This optional `readonly string[]` is baked into `sw.js`;
each rooted pathname excludes itself and its descendants, while built-in
exclusions remain in force. Navigations whose final path segment has a file
extension also reach the network, preserving server responses for missing
assets. Regular asset fetches still use the precache.
Hosts must serve worker/manifest MIME types, prevent missing-static-file SPA
fallback, and configure Access bypass paths themselves.

A browser takes the worker only over https with a certificate that it trusts.
Where it doesn't, the app never asks about offline mail, and Settings → Advanced
says what is missing: https, or trust in the certificate when `tlsMode` is
`internal`. The tab then falls back to the one reload for a missing script that
a build without the shell has.

Registration, installation and update failures leave the online app running.
The coordinator catches its background promises and records one warning per
document in telemetry and the recent-errors report, without opening a banner
or the fatal overlay. Installation failure after registration resolves is
detected from the installing worker's state; retiring an installed worker is
not an installation failure.

# What a release changes

Two builds that differ only in the commit and the build time have the same
scripts under the same names; only `config.js` and `sw.js` differ. The preset
ends `config.js` with
`window.__REMIT_CONFIG__.build = { commit, release, time, entry }`, where `entry`
is the address of the page's own entry script. `release` is the tag of the reader
release that the host is made of, as the host passes it to the preset. Settings
and bug reports link it, and without one they show the commit without a link.
A host that serves its own values adds them to the built `config.js` and keeps
that line. Nothing else may put the commit, the release or the time in a script:
every other script names the one that changed, so all of them get a new name.

A page and its `config.js` are two requests, and a release can land between
them. The page takes the build from `config.js` only when `entry` is the script
it runs. Otherwise it has no known build, counts as behind, and reloads once.
Without that check it would take itself for the new release and keep the old
scripts.

What every page needs from npm sits in a chunk of its own, `libraries`, so a
change to the app leaves it in place. `aws-rum-web` loads only when `config.js`
sets `rum.appMonitorId`, and the precache leaves it out.

A new worker asks for every file with `cache: "no-cache"`. The server answers 304
for a file the browser still holds, so an unchanged script is not downloaded
again. This needs an `ETag` on static files, which Cloudflare sends.

# Update and U2 contracts

The new worker takes over without asking the tabs, and each tab reloads itself
once its own work is safe. A tab that has unsaved work or is suspended keeps
its document and holds back no other tab. No vote can replace this: an open
mail is an `about:srcdoc` frame of the app's origin, which `matchAll()` returns
as a client and which never answers. A tab with unsaved work does not ask for the
takeover itself, because a takeover drops a page that the Back button could still
restore.

A tab blocks its own reload while a composer, a calendar draft, a wizard, a
filter editor or the account form is open, while a field holds text the user
typed, and while a React Query mutation, a bulk run or a folder delete is going.
A search does not count once the address holds it. Draft saves also own blockers from
scheduling through queueing and settlement, even after the composer closes. A
surface that keeps writing outside its fields calls `useHoldUpdates()`.

The browser switches workers once the old one has no request open, which a
background refresh can delay. Chrome waits at most five minutes. The tabs stay
usable meanwhile, and a page that loads then still gets the old build.
Chrome also holds back every worker update until a visible page has come to
rest, or for three minutes after the browser starts.

A host names its build in an `X-Remit-Build` header on every API answer, with
the value it passes to the preset as `commit`. The client compares it with the
build in `config.js`, so an open tab learns about a release from the requests it already
makes. Without the header the client reads `buildCommit` from a successful
config response, which an open tab rarely asks for. A tab that is behind
requests `registration.update()` on such an answer, at most once in ten minutes.
A failed request or a failed installation needs no retry of its own. The chunk
error handler requests a worker update through the same coordinator.
Config requests bypass HTTP cache; a stored reading never participates in that
comparison. The controlling worker reports its shell version so a stale document can recover safely even
when updating the already-current worker creates no waiting worker. Persisted
`pageshow` restarts waiting-worker checks immediately and resumes polling.

A tab reloads itself only after it has stored a claim for this pair of document
and worker versions in session storage, so it reloads once for each pair. The
network may serve the reload, as it does for `reauth=1`, so the same mismatch can
return. The tab then keeps the document it has until the worker changes.

The claim has two limits. A tab that cannot store it, because session storage is
full or unavailable, does not reload itself and moves to a new release when the
user reloads it. When a release is rolled back and the very same build is then
put back, a tab that followed both moves stays on the older build until the user
reloads it. A new build has a new build time, so it is not affected.

Chromium drops a page kept for the Back button as soon as any tab finds a new
worker. So a page that leaves with unsaved work puts a note of its own, with the
time, in local storage. For ten minutes, about as long as the browser keeps the
page, no open tab asks for a new worker or a takeover. A page that comes back
removes only its own note, because another page may still be away. A page load in
another tab can still find the release in that time, and the page is then lost.

A client from before the typed-text guard asks the worker an older question,
which this worker leaves unanswered. That client would reload on an answer, also
over a calendar draft or a filter. Such a tab keeps its build until the user
reloads it.

`@remit/web-client/pwa` exports `registerUpdateBlocker(() => boolean)` (returns
an unregister function), `isUpdatePrepared()` and `observeServerBuild(commit,
registration)`. U2 must register its pending storage writes, return current
synchronous state, and defer starting new writes while `isUpdatePrepared()` is
true. A host fetching config outside the shared client can call
`observeServerBuild` with a successful fresh response. Tenant identity, content
storage and persistence are deliberately independent of shell cache versions.
Shell caches are versioned by commit and build timestamp and retained across
activation so an older document can still read its chunks. Older caches are
removed only after every tab reports the current shell version; installing or
waiting caches are preserved.

# Verification and release

`npm run check:web-client-consumer` packs and installs both packages, checks
every generated asset against the worker manifest and runs Firefox and Chromium
against the packed build. Firefox checks installation, a rejected installation
with a usable app and one warning, and the unified inbox's one list and one count
request across controller changes. Chromium checks offline shell navigation and
lazy chunk downloads,
private endpoint exclusion, a release that changes no script, which reaches the
open tabs without sending one script again, a deployment to three tabs: one with a mail open,
one with an unsaved draft and one suspended with typed text, and at most one
reload per mismatch at `reauth=1` with working, full and unavailable session
storage. Unit tests cover typed text, navigation exclusions and version mismatch
requests. Chromium also opens the app with a trusted certificate, with one it
doesn't trust and over plain http, and checks the question, the sentence in
Settings and the move to a new version.

Merge only after `ci` passes. Tag that main commit with `ui-v*` to run Publish;
its content-hash gate publishes changed packages and the matching exact ui
version in web-client. The workflow log names the resulting npm versions. The
host then bumps its exact package pins. This chunk does not publish a release
or change a host.

# Session facade and sign-out

The app and its service worker share `sessionFetch()`. The app uses it for
API calls, `/content`, the image proxy, client error reports and uploads. The
facade attaches the configured provider token and combines the caller's signal
with the document's abort signal. Redirects are manual. An opaque redirect
becomes a 401 and follows the same renewal path as an HTTP 401. The worker
uses the origin's cookie session. Third-party autodiscovery uses its own
transport.

Hosts that offer offline mail supply `offline: { sessionUrl: "/api/session" }`
to `mountApp`. The endpoint must return a no-store JSON response with a
nonempty `partitionKey` and an `expiresAt` timestamp in Unix milliseconds
(or null when expiry is unavailable). Concurrent callers of `checkSession()`
share one read. A different partition triggers sign-out. The facade sends
`X-Requested-With: XMLHttpRequest` so Access can answer an expired session
with a 401.

For Cloudflare Access, the host supplies `AuthProvider.renewOnce` for the
existing top-level login round trip. Its `?reauth=1` URL bypasses the worker's
navigation cache. The first check of a page renews a session with less than
three days remaining. A refusal immediately after renewal signs out. A login
page reached by the round trip is the sign-in screen. Draft edits survive
renewal in tab storage under the draft id and the partition returned by
`checkSession()`.

A sign-out asks the server first, through `AuthProvider.signOut`. When that
rejects, one message says that the person is still signed in, and nothing else
happens: the browser keeps its downloads, and nothing tries again. Only after the
server has ended the session does the app stop the facade, broadcast
`remit:sign-out`, abort the document and cancel and clear the query cache before
unmounting React. Tabs unregister their service workers and close offline
database connections. The initiating tab attempts every IndexedDB and Cache
Storage deletion under the `remit-offline-storage` lock and clears local and
session storage. Each cleanup operation settles independently. Other tabs clear
their own session storage, and wait until the page of the initiating tab is gone.
Every tab then hard-navigates to `AuthProvider.signInUrl`. A session that the
server refused is over already, so there the cleanup comes first.

A host whose sign-out is a navigation, as on Access, checks in `signOut` that its
server answers, and submits the form in `AuthProvider.afterSignOut`, which takes
the place of opening `signInUrl`. Host code can import the facade from
`@remit/web-client/session`.

When the app starts and `/sw.js` answers 404, the host went back to a release
from before the service worker. The browser then removes its downloads and its
worker, and reloads into the app of that release.

# Durable reading (U2)

The offline boundary renders the app immediately and starts the runtime in an
effect after the render commits. Interactive sign-in and reset routes use the provider's
`SessionGate`. The path alone selects those routes; `reauth=1` does not. A bound reading GET waits for the local partition only. Saves
and synchronization continue in the background.
The page banner sits above the boundary, so a session check that fails at
startup shows there while downloaded mail stays readable.

A browser that keeps mail treats a server that gives no answer as no connection,
also when it says that it is online. The session check decides: a request that
fails, one that takes longer than four seconds, and an answer of 500 or more all
count as no answer. A 5xx comes from a proxy in front of a server that is down, or
from a server that can't look up who is signed in. The page then tells React
Query that it is offline, ends the reads that wait, asks the worker for saved mail
alone (`X-Remit-Saved`), and refuses every other request at once, so nothing goes
out later. A write that is already out keeps waiting for its own answer.

An open page asks for the session again after five seconds, doubles that wait each
time and stops after ten asks. Coming back to the tab or a device that is online
again asks at once and starts the count again. A refused request asks too, at most
once in five seconds. An answer for the same partition ends this state. A 401 is
an answer and signs out.

Another request that fails waits for that check before its caller hears of it.
Saved mail that the worker returns waits for it too, so a person whose session
ended sees none.

Successful protected API and `/content/*` responses must carry the
server-derived `X-Remit-Partition` value. The worker returns cached reading
responses when the network fails. It stores successful reads under the captured
partition and generation, and checks that binding under the storage lock
before writing. The `/downloads` page lists the stored message descriptors
through the worker. The list leaves out `body`, the text of an email; the stored
descriptor keeps it, also when a later descriptor of the same part comes without
it. Config, settings, mutations, drafts, exports and
credentials stay out of the downloads store.

Mail parts use stable same-origin `/content/*` paths. Authorization query
parameters stay out of the cache key so refreshed links reuse saved bytes.
Only complete 200 responses with the expected MIME type and tenant are
admitted, and `no-store` responses remain online-only. A part opens before its
save completes, and a failed save shows the offline error banner. Shell cache
versions and the offline storage format are independent. Removing downloads
clears that device's mail store and reloads the document.

# Periodic refresh (U4)

Periodic refresh uses a same-origin API URL and cookie authentication. After
the foreground session check, an eligible Chromium installation registers
`remit-refresh` with a minimum interval of 24 hours. Chromium schedules
each run. Settings → Advanced can turn it off for this device.

Each job checks the session and reads the newest Inbox page per account.
Successful message descriptors and renderable bodies join Downloads, and
existing Inbox query results stay intact. A body that came with its descriptor
is not downloaded again. A 401 ends the job and unregisters
the tag. The next page checks and renews the session.


# In-app installation

Only PWA-enabled builds capture `beforeinstallprompt`. The auth shell keeps the
one-use event until the mail navigation's Install app button is pressed. Safari
instead offers Share → Add to Home Screen on iPhone/iPad (including iPadOS's Mac
user agent), or File → Add to Dock on macOS Safari 17+. Other browsers show no option.
Standalone display mode, iOS's `navigator.standalone`, and `appinstalled` hide it.
Dismissal uses the device-local `remit.installDismissed` key; Settings → Advanced
can clear it. Chromium still needs a fresh browser eligibility event after its
native prompt has been consumed. There is no server preference or worker change.

# External images (U2b)

Cloudflare sets `externalImageProxyUrl: "/api/image-proxy"` in runtime config
(or the preset's `runtimeConfig`). The optional URL must be same-origin and have
no query string or fragment. With no setting, the renderer keeps its existing
direct-image behavior. The host accepts a POST with the complete absolute image
URL in a `text/plain;charset=UTF-8` body, same-origin credentials and manual
redirects. Destination queries stay in the body and in the binary storage key,
never in the proxy request URL.

Only explicit load-once permission or sender trust starts these requests; blocked
senders never do. Permitted image sources, including srcset, posters and CSS URLs,
are replaced with local object URLs after the full response is read. Only complete
200 image responses with matching `X-Remit-Partition` are admitted (SVG is refused,
as in the host contract). The offline runtime stores blobs in the authenticated
partition/generation namespace under `JSON.stringify(["external-image", resolvedRemoteUrl])`;
a reopened message creates fresh object URLs from those bytes. Failed refreshes
retain the previous bytes, and storage failures remain visible.
