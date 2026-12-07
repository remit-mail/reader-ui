import{j as e,r as w}from"./iframe-DcQUd8TX.js";import{A as j}from"./avatar-B_WiomlC.js";import{I as y}from"./intelligence-panel-BFNhjwPq.js";import{R as T}from"./refresh-button-BMXcBfAv.js";import{S as R}from"./shell-top-bar-DhRhJOUO.js";import{b as v,C as k,e as b,k as N}from"./MessageToolbar-6iwoglqb.js";import{I as C}from"./info-BM0eFF_l.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-IyxL_b2c.js";import"./category-presentation-4vprz89G.js";import"./bell-off-DoWmuMEO.js";import"./createLucideIcon-cebxmw7o.js";import"./sparkles-6BVoC7Xf.js";import"./star-DImUQykP.js";import"./x-BQ0EIaQU.js";import"./badge-CR_UsMk8.js";import"./button-BBLZgXZ0.js";import"./calendar-days-BvElqgM_.js";import"./reply-CJoL35ku.js";import"./calendar-event-chip-Bx-haMjZ.js";import"./calendar-color-CqvBY603.js";import"./globe-K37jBVn1.js";import"./mail-BrYjS5O1.js";import"./repeat-2uSzHqLw.js";import"./calendar-failure-note-euoNT4hr.js";import"./triangle-alert-D3TypQHQ.js";import"./calendar-invite-card-DhH5wBk6.js";import"./check-BqAyOwhW.js";import"./clock-Bp6dQE1-.js";import"./map-pin-CMyDo7I7.js";import"./trash-zoajb397.js";import"./attendee-row-DVHiSbt-.js";import"./minus-8khfSVPl.js";import"./calendar-clash-strip-CIzRtZv9.js";import"./calendar-parse-badge-kRpXwKoi.js";import"./file-text-COXiiiRf.js";import"./calendar-slot-offers-RJu-6KyQ.js";import"./calendar-suggestion-list-CTB5OByg.js";import"./event-suggestion-card-Dk3tRDI7.js";import"./plus-DotRTQVk.js";import"./blocked-reason-Dhiqqjai.js";import"./enums-GT5Spijy.js";import"./segmented-control-Chc7mj38.js";import"./circle-alert-CGF2Gdx6.js";import"./refresh-cw-DsSOs__s.js";import"./bug-bdpyx45H.js";import"./attention-dot-BybemKz_.js";import"./app-top-bar-DXtAHXUk.js";import"./menu-CtlB5Zov.js";import"./app-shell-types-0TYf3IEo.js";import"./dialog-B6Sm3tI5.js";import"./overlay-scope-CzL74yMH.js";import"./keymap-dispatch-DTaqnLKC.js";import"./use-modal-focus-DCx9g8B5.js";import"./dialog-backdrop-vq31R1vt.js";import"./search-chip-input-D5H2VDic.js";import"./search-5Lkui7R1.js";import"./mail-action-toolbar-jSy_2AUD.js";import"./folder-input-Bgoaw3Uf.js";import"./reply-all-BUJQ9iY-.js";import"./keymap-CyS2Ww4t.js";import"./react-query.gen-CXxwWB4H.js";import"./client.gen-84yaupxO.js";import"./ErrorState-mGhwBDsX.js";import"./folder-tree-picker-DtohygTd.js";import"./folder-tree-lS__Eg2V.js";import"./folder-row-bgQQ3aOr.js";import"./chevron-right-DWX2szMI.js";import"./folder-DpA49CCS.js";import"./input-5ojh7mnW.js";import"./new-folder-action-C9AZVH0Q.js";import"./new-folder-form-VNv7W-Uk.js";import"./field-label-BZXZYHBl.js";import"./popover-menu-B5fxXjoH.js";import"./index-CsGyoAsy.js";import"./index-CcGK8Ayw.js";import"./useCreateMailbox-D8x6AADk.js";import"./mailbox-name-CfEfTTjc.js";import"./useMutation-BYrMMOWv.js";import"./useTranslation-gGs3xbI3.js";import"./useMediaQuery-BxM-mKPN.js";import"./use-match-media-A4L6YQ7p.js";const f={data:{suggestions:[],day:[],dayLabel:""},actions:{onAddInvite:()=>{},onDeclineInvite:()=>{},onOfferOtherTimes:()=>{},onToggleSlot:()=>{},onAddSuggestion:()=>{},onDismissSuggestion:()=>{},onSelectEvent:()=>{}}},{expect:o,userEvent:l,within:d}=__STORYBOOK_MODULE_TEST__,lt={title:"Mail/Intelligence panel",parameters:{layout:"centered",docs:{description:{component:`The intelligence drawer below the desktop tier (#777, #778).

There is no fourth pane here: the rail is a full-screen drawer over the open
message, so it belongs to the thread it was opened for and to nothing else.
It is modal, so it opens only when the reader asks — a DKIM mismatch shows
the banner and leaves the message alone. A drawer that opened itself would
put a scrim over the message, and the reader's next tap would land on the
scrim rather than on Back.

The rule is the app's own: \`useIntelligenceDrawer\` is the hook the phone and
mid-width panes both run on.`}}}},E=390,O=720,S=1100,I=640,B={sender:{name:"Mondial Relay",email:"delivery.notice.4421@gmail.example",trust:"unknown",firstSeenLabel:"today",inboundCount:1,replyCount:0},category:{value:"automated"},spamAction:"reportSpam"},r=[{id:"msg-parcel",from:"Mondial Relay",subject:"Your parcel could not be delivered",body:"We attempted to deliver your parcel today and nobody was home. Pay the outstanding €2.40 redelivery fee within 24 hours."},{id:"msg-standup",from:"Alex Rivera",subject:"Standup moved to 10:15",body:"Pushing today's standup back fifteen minutes — the room is taken until then."}],u=()=>{const[a,t]=w.useState(r[0]?.id),s=r.find(i=>i.id===a),n=v(s?.id??null);return e.jsxs("div",{className:"flex flex-col gap-2",children:[e.jsxs("div",{className:"flex flex-col overflow-hidden rounded-lg border border-line bg-canvas",style:{width:E,height:O,transform:"translateZ(0)"},children:[s?e.jsxs(e.Fragment,{children:[e.jsxs("header",{className:"flex items-center gap-1 border-b border-line px-2 py-2",children:[e.jsx("button",{type:"button","aria-label":"Back",onClick:()=>t(void 0),className:"inline-flex size-11 items-center justify-center rounded-md text-fg hover:bg-surface-raised",children:e.jsx(k,{className:"size-5"})}),e.jsx("h1",{className:"min-w-0 flex-1 truncate text-sm font-semibold text-fg",children:s.subject}),e.jsx("button",{type:"button","aria-label":"Message details",onClick:n.toggle,className:"inline-flex size-11 items-center justify-center rounded-md text-fg hover:bg-surface-raised",children:e.jsx(C,{className:"size-5"})})]}),e.jsxs("div",{className:"min-h-0 flex-1 overflow-y-auto px-4 py-3 text-sm text-fg",children:[e.jsx("p",{className:"mb-2 text-2xs text-fg-subtle",children:s.from}),e.jsx("p",{children:s.body})]})]}):e.jsx("ul",{className:"flex flex-col",children:r.map(i=>e.jsx("li",{children:e.jsxs("button",{type:"button",onClick:()=>t(i.id),className:"flex w-full flex-col items-start gap-0.5 border-b border-line px-4 py-3 text-left hover:bg-surface-raised",children:[e.jsx("span",{className:"text-sm font-semibold text-fg",children:i.from}),e.jsx("span",{className:"text-sm text-fg-muted",children:i.subject})]})},i.id))}),e.jsx(b,{isOpen:n.isOpen,onClose:n.close,ariaLabel:"Message details",side:"right",children:e.jsx(y,{data:B,calendar:f,hideCloseButton:!0})})]}),e.jsx("p",{className:"font-mono text-2xs text-fg-subtle",children:`/mail/inbox${s?`/${s.id}`:""}`})]})},x=async a=>{await l.click(d(a).getByLabelText("Message details"))},c={render:()=>e.jsx(u,{}),play:async({canvasElement:a})=>{const t=d(a);await o(t.queryByRole("dialog")).toBeNull(),await o(t.getByLabelText("Back")).toBeVisible()}},m={render:()=>e.jsx(u,{}),play:async({canvasElement:a})=>{await x(a),await o(d(a).getByRole("dialog")).toBeVisible()}},p={tags:["!dev"],render:()=>e.jsx(u,{}),play:async({canvasElement:a})=>{const t=d(a);await x(a),await o(t.getByRole("dialog")).toBeVisible(),await l.click(t.getAllByLabelText("Close menu")[1]),await o(t.queryByRole("dialog")).toBeNull(),await l.click(t.getByLabelText("Back")),await l.click(t.getByText("Standup moved to 10:15")),await o(t.queryByRole("dialog")).toBeNull(),await o(t.getByText("/mail/inbox/msg-standup")).toBeVisible()}},D=()=>{const a=v(r[0]?.id??null),[t,s]=w.useState("");return e.jsxs("div",{className:"flex flex-col overflow-hidden rounded-lg border border-line bg-canvas",style:{width:S,height:I,transform:"translateZ(0)"},children:[e.jsx(R,{search:{value:t,scope:"global",onChange:s,onClear:()=>s(""),onClearQuery:()=>s(""),onRemoveChip:()=>{}},onCompose:()=>{},onReportBug:()=>{},onOpenSettings:()=>{},refreshControl:e.jsx(T,{state:"idle",label:"Refresh all accounts",onRefresh:()=>{}}),account:e.jsx(j,{name:"Reader Example",email:"reader@example.com",size:"sm"})}),e.jsx(N,{hasThread:!0,intelligenceOpen:a.isOpen,canToggleIntelligence:!0,onToggleIntelligence:a.toggle}),e.jsxs("div",{className:"min-h-0 flex-1 overflow-y-auto px-5 py-4 text-sm text-fg",children:[e.jsx("h1",{className:"text-lg font-semibold leading-snug",children:r[0]?.subject}),e.jsx("p",{className:"mt-1 text-2xs text-fg-subtle",children:r[0]?.from}),e.jsx("p",{className:"mt-4 max-w-2xl",children:r[0]?.body})]}),e.jsx(b,{isOpen:a.isOpen,onClose:a.close,ariaLabel:"Message details",side:"right",children:e.jsx(y,{data:B,calendar:f,hideCloseButton:!0})})]})},h={tags:["!dev"],render:()=>e.jsx(D,{}),play:async({canvasElement:a})=>{const t=d(a);await l.click(t.getByRole("button",{name:"Show intelligence sidebar"}));const s=t.getByRole("dialog",{name:"Message details"});await o(s).toBeVisible(),await o(s).not.toContainElement(t.getByRole("button",{name:"Hide intelligence sidebar"}));const n=d(s).getAllByLabelText("Close menu")[1];await o(n).toBeVisible(),await l.click(n),await o(t.queryByRole("dialog",{name:"Message details"})).toBeNull(),await o(t.getByRole("button",{name:"Show intelligence sidebar"})).toHaveAttribute("aria-pressed","false")}},g={name:"Open Over Thread (dark)",parameters:{theme:"dark"},render:()=>e.jsx(u,{}),play:async({canvasElement:a})=>{await x(a)}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  render: () => <PhoneReader />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("dialog")).toBeNull();
    await expect(canvas.getByLabelText("Back")).toBeVisible();
  }
}`,...c.parameters?.docs?.source},description:{story:`The warned message as it opens: the banner's own wording, and nothing over
it. A mismatch is what the panel explains, never a reason to cover the
message with it — a scrim there takes the reader's next tap, Back included.`,...c.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  render: () => <PhoneReader />,
  play: async ({
    canvasElement
  }) => {
    await openDetails(canvasElement);
    await expect(within(canvasElement).getByRole("dialog")).toBeVisible();
  }
}`,...m.parameters?.docs?.source},description:{story:"The drawer over the message it was opened for.",...m.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <PhoneReader />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await openDetails(canvasElement);
    await expect(canvas.getByRole("dialog")).toBeVisible();

    // The scrim carries the same name as the header's close button and comes
    // first in the drawer, so the visible control is the second of the two.
    await userEvent.click(canvas.getAllByLabelText("Close menu")[1]);
    await expect(canvas.queryByRole("dialog")).toBeNull();
    await userEvent.click(canvas.getByLabelText("Back"));
    await userEvent.click(canvas.getByText("Standup moved to 10:15"));
    await expect(canvas.queryByRole("dialog")).toBeNull();
    await expect(canvas.getByText("/mail/inbox/msg-standup")).toBeVisible();
  }
}`,...p.parameters?.docs?.source},description:{story:`Dismissed, and gone for the next message too: the drawer is held against the
thread it was opened for, so nothing carries it forward.`,...p.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <MidWidthReader />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Show intelligence sidebar"
    }));
    const drawer = canvas.getByRole("dialog", {
      name: "Message details"
    });
    await expect(drawer).toBeVisible();

    // The toggle stays in the toolbar the drawer covers. Nothing lifts it over
    // the surface it opened, so a press aimed at it reaches the drawer.
    await expect(drawer).not.toContainElement(canvas.getByRole("button", {
      name: "Hide intelligence sidebar"
    }));

    // The header's X, not the scrim that shares its name: the second of the
    // two, and the one a reader can see.
    const close = within(drawer).getAllByLabelText("Close menu")[1];
    await expect(close).toBeVisible();
    await userEvent.click(close);
    await expect(canvas.queryByRole("dialog", {
      name: "Message details"
    })).toBeNull();
    await expect(canvas.getByRole("button", {
      name: "Show intelligence sidebar"
    })).toHaveAttribute("aria-pressed", "false");
  }
}`,...h.parameters?.docs?.source},description:{story:`The toggle the drawer covers. It is the only way into this surface for a
message with no warning on it, so the drawer lands on it — and stays there:
the toggle is the way in and nothing else. Getting back out is the drawer's
own job, and its X sits clear of the toggle to do it (#747).`,...h.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "Open Over Thread (dark)",
  parameters: {
    theme: "dark"
  },
  render: () => <PhoneReader />,
  play: async ({
    canvasElement
  }) => {
    await openDetails(canvasElement);
  }
}`,...g.parameters?.docs?.source},description:{story:"The drawer over the dark theme.",...g.parameters?.docs?.description}}};const dt=["Closed","OpenOverThread","DismissedAndNotCarried","CoveredToggle","OpenOverThreadDark"];export{c as Closed,h as CoveredToggle,p as DismissedAndNotCarried,m as OpenOverThread,g as OpenOverThreadDark,dt as __namedExportsOrder,lt as default};
