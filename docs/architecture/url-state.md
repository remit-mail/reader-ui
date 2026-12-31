# URL state rules

URL state is anything the app reads back out of the address bar: the path, the query string and the fragment. No fact lives in more than one of the three, and which tier holds it is decided by what the fact does, not by what is convenient at the call site. The path decides which components mount, so "opened" and "rendered" are one fact and no code arbitrates between them.

## R1. Path: which view

Which list, which thread, which message, which surface. A path matches one thing at a time, so two surfaces cannot both claim the same pane. Choosing a view is a navigation, and the route mounts the component.

## R2. Query: sub-state that modifies the current view

`q`, filters, the wizard step (`wizard` / `wizardFrom`), and the text a reply opens on (`body`), which the address drops once the first autosave holds it in the draft. Test: if this changed and the mounted component set stayed identical, it is query.

## R3. Fragment: the open panel, nothing else

No identity, no payload, no selection, no focus target. A closed literal union: `intelligence`, `nav`, `shortcuts` or `add-calendar`.

The fragment names one panel, because every panel lies over the page and the second would cover the first. Anything else in the fragment opens nothing.

Panels are written by `replace`: a panel over the current view is not a place, so Back belongs to the message the reader came from. On Android, Back closes an open sheet first, through the browser's own close request, and adds nothing to the history. A browser without a close request, such as Safari on an iPhone, leaves the page and its sheet together. A panel that fills a phone's screen looks like a page, so in every browser Back closes it and shows what was under it, whether the address names the panel or not. On the first page of a tab, that page goes into the history below its panel, or Back would leave the app. A navigation drops the fragment, from the page left behind as well, so Back does not reopen what going somewhere dismissed. The search mirror keeps it, because a query does not leave the view.

How wide a pane is and whether the sidebar is folded are device preferences. They live in local storage and never in the address.

## R4. One owner per fact

If it is in the path it is not in the query, and anything derivable from the path is not stored at all. A query param that compensates for a missing path segment is the smell, and the segment is the fix.

## R5. Path for exclusive state, blob for the last mile

Anything mutually exclusive is a path segment, because sibling routes cannot both match. Fine-grained sub-state that genuinely combines may travel as a zod-validated JSON blob in the query, such as a list view's filter set. The blob never names the surface on screen; the moment it decides what gets mounted, the arbiter is back.

## R6. A transient selection is never URL state

A modal carrying a transient selection never goes in the fragment: `#confirm-delete` reloads into "Move 12 messages to Trash" with an empty selection. Test: if the overlay's own copy is computed from in-memory data, it is not URL state at any tier.

Qualifies for the fragment: the message details, the folder or calendar sheet, the shortcuts sheet and the form that adds a calendar, which the union names, and the filter sheet's open/closed state (its values are query) once something reads it — a name in the union with no renderer behind it is a panel that opens nothing. The form opens empty on a cold load. What is typed in it stays in the memory of the tab and never reaches the address or the browser's storage, because a calendar's address is its password. Does not qualify: the bulk-delete confirm, the move picker, row action menus, the selection wizard's selection, the self-update overlay, the fatal-error and quarantine dialogs, the delete-account, folder and label confirms, and the compose discard confirm.

## R7. One schema

Any JSON in the URL validates against the same zod schema its domain already uses: import it and `z.infer` the type. Never hand-write a second shape for the URL, because a URL-only copy drifts from the domain it mirrors and the read site pays for it with a cast.

## The route shape

`/mail/<list>/<thread>/<message>`, where the first segment is the list you are browsing, not the thread's home folder. `/mail/inbox/<thread>/<message>` is legal, because threads are opened from the unified inbox and from search while living in another folder.

Lists are `inbox`, `flagged`, `outbox`, `label/<labelId>` and `<mailboxId>`. Mailbox ids are UUIDs and TanStack matches literals first, so there is no collision. `inbox` is the unified inbox, and an old `/mail/brief` address redirects to the same place under `/mail/inbox`. A label is one list across every account, so it is a path segment like a mailbox rather than a query param, and search inside it sends `labelId` with `query` to the same listing.

Each list is a layout route whose component renders `MailShell`: the list, and `reading={<Outlet/>}` beside it. The detail surface is a child route of the list it was opened from, so co-location comes from the router.

```
/mail                                     redirect to /mail/inbox
/mail/inbox                               list layout, reading={<Outlet/>}
  $threadId                               thread open
    $messageId                            that message expanded and scrolled to
      $mode/{-$outboxMessageId}           reply | reply-all | forward
  compose/{-$outboxMessageId}             writing a message, on that draft once saved
/mail/flagged
/mail/label/$labelId                      one label across every account
  $threadId                               thread open
    $messageId                            that message expanded and scrolled to
      $mode/{-$outboxMessageId}           reply | reply-all | forward
  compose/{-$outboxMessageId}             writing a message, on that draft once saved
/mail/outbox
  draft/$outboxMessageId                  reading an outbox message
/mail/$mailboxId
  $threadId                               thread open
    $messageId                            that message expanded and scrolled to
      $mode/{-$outboxMessageId}           reply | reply-all | forward
  compose/{-$outboxMessageId}             writing a message, on that draft once saved
```

`compose` is a sibling of the thread route, so navigating there unmatches the thread in the same transition. No clearing code, no ordering, and a composer over an open thread is unrepresentable.

`compose/<outboxMessageId>` writes a draft and `outbox/draft/<outboxMessageId>` reads an outbox message: two surfaces over one entity are two addresses, and "Edit as draft" is the move from one to the other. The draft is an optional segment of the compose route rather than a child of it, because the first autosave adopts the id it just created while the reader is still typing, and a change of From gives a saved draft another one — a child route would unmount the composer mid-sentence, where a param arriving is only a rewritten address. Every list carries the segment for that reason, not just the two a draft can be opened from.

`$mode` sits under the message, so a reply cannot exist without a source and the thread stays matched behind it. That is what "the reply at the head of the conversation" is. The mode is validated as a path param rather than written as three literal routes, because the three differ in what the composer opens on and not in what the address mounts. Its draft is an optional segment for the same reason compose's is, and it makes the reply survive a reload: the writing comes back on the draft it was writing to instead of starting a second one beside it.

The message route mounts the reading pane itself rather than handing it to an index route, so opening a reply matches a child without remounting the conversation underneath it. Nothing is mounted by the `$mode` route: the composer belongs inside the thread, and on a phone the thread is the single pane with no reading `Outlet` to fill, so the conversation reads the reply off the address — the move the shell already makes for compose.

## Enforcement

Router imports live in `src/routes/**` and `src/routing/**`. Everywhere else `Link`, `useNavigate`, `useSearch`, `useParams`, `useLocation`, `useRouterState` and `useRouter` are a lint error, so a component cannot grow a second opinion about the address.

What the rest of the app gets instead is a hook per intent — open a conversation, close it, start a message, run a search everywhere or in one folder, go to a section — resolved against the list the address is browsing. A component says what it wants; which route that is, and which params it needs, is one decision in one place, checked against the generated route tree.

## FAQ

**Why not `?action=compose&compose:replyTo=<messageId>`?** A query param combines with anything, so compose open and thread open become expressible at once and something has to choose between them. The `compose:` namespacing is itself the tell that the query is carrying hierarchy. With reply as a child route, `replyTo` disappears and the source is the path.

**Why not an optional `{-$mailboxId}` segment?** The installed router supports it, but it collapses the unified inbox and a mailbox into one route with one component, and the component branches on whether it received a mailboxId: the arbiter, one level down. An optional segment is fine where its presence changes nothing about what mounts — `compose/{-$outboxMessageId}` is one surface either way, and the id is what it is writing to rather than which view this is.

**Is `?data={...}` allowed anywhere?** For last-mile detail that legitimately combines, validated against the domain's own zod schema. Never to name what is on screen: a bag holds any combination, so illegal states become representable again and the app has to parse and branch to decide what mounts.
