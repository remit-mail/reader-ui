import{j as e}from"./iframe-CupnK-LR.js";import{A as a}from"./account-service-toggles-BAimU5gt.js";import{B as y}from"./button-DpGhY1ZP.js";import"./preload-helper-PPVm8Dsz.js";import"./calendar-plus-ufM5BQBV.js";import"./createLucideIcon-DFQQEYhr.js";import"./plus-D9iBd2RS.js";import"./account-service-choice-BSrmX6Jm.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./button-link-D9aA2oKO.js";import"./alert-CUDljE4a.js";import"./index-BFE4cMjq.js";import"./checkbox-OubiifJH.js";import"./minus-DX3fGSLu.js";import"./check-DbeHJhw9.js";import"./useRenderElement-B_Ug7toX.js";import"./useControlled-B6t5pF-q.js";import"./useButton-DZEnqrMk.js";import"./formatErrorMessage-ChoxhDD1.js";import"./visuallyHidden-BsIGJQ4u.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./reason-parts-FpouY41m.js";import"./useValueChanged-CsFUmF2L.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./switch-Bu55vzdp.js";const{expect:h,userEvent:w,within:u}=__STORYBOOK_MODULE_TEST__,te={title:"Playground/Shipped/Settings/Accounts/AccountServiceToggles",component:a,parameters:{layout:"padded",docs:{description:{component:`What an account is used for, on its settings screen (#1179). The switch asks;
the host confirms and commits.`}}},decorators:[s=>e.jsx("div",{className:"mx-auto max-w-sm rounded-xl border border-border bg-card p-4",children:e.jsx(s,{})})]},t=["Mail","Calendar"];function v({enabled:s,consented:n=t,offered:g=t,onRequestChange:f=()=>{}}){return e.jsx(a,{providerName:"Google",offered:g,enabled:s,consented:n,onRequestChange:f})}const o={render:()=>e.jsx(v,{enabled:t})},r={render:()=>e.jsx(v,{enabled:["Calendar"]})},i={render:()=>e.jsx(v,{enabled:["Mail"],consented:["Mail"]}),play:async({canvasElement:s})=>{const n=u(s);await h(n.getByRole("button",{name:"Add Google Calendar"})).toBeVisible(),await h(n.queryByRole("switch",{name:"Calendar"})).toBeNull()}},b={providerName:"Microsoft",offered:t,notes:{Calendar:"Remit doesn't show Microsoft events yet."},onRequestChange:()=>{}},c={render:()=>e.jsxs("div",{className:"space-y-6",children:[e.jsx(a,{...b,enabled:t,consented:t}),e.jsx(a,{...b,enabled:["Mail"],consented:t}),e.jsx(a,{...b,enabled:["Mail"],consented:["Mail"]})]}),play:async({canvasElement:s})=>{await h(u(s).getAllByText("Remit doesn't show Microsoft events yet.")).toHaveLength(3)}},d={render:()=>e.jsx(v,{enabled:t}),play:async({canvasElement:s})=>{const g=u(s).getByRole("switch",{name:"Mail"});await w.click(g),await h(g).toBeChecked()}},l={render:()=>e.jsxs(e.Fragment,{children:[e.jsx(a,{providerName:"Fastmail",offered:["Mail"],enabled:["Mail"],consented:["Mail"],onRequestChange:()=>{}}),e.jsx("p",{className:"border-t border-border pt-2 text-xs text-faint",children:"This account connects over IMAP, which carries mail and nothing else. There is nothing to switch."})]})},m={render:()=>e.jsx(a,{providerName:"Google",offered:t,enabled:t,consented:t,calendarActions:e.jsx(y,{variant:"secondary",className:"mt-2",children:"Choose calendars"}),onRequestChange:()=>{}})},p={render:()=>e.jsx(a,{providerName:"Google",offered:t,enabled:t,consented:t,disabled:!0,onRequestChange:()=>{}}),play:async({canvasElement:s})=>{const n=u(s);await h(n.getByRole("switch",{name:"Mail"})).toHaveAttribute("aria-disabled","true")}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: () => <Toggles enabled={bothServices} />
}`,...o.parameters?.docs?.source},description:{story:"Both services on: the state a new account starts in.",...o.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: () => <Toggles enabled={["Calendar"]} />
}`,...r.parameters?.docs?.source},description:{story:`Mail off. The switch is the only thing that changed — the account keeps its
place and its stored mail, which the other surfaces say for themselves.`,...r.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <Toggles enabled={["Mail"]} consented={["Mail"]} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", {
      name: "Add Google Calendar"
    })).toBeVisible();
    await expect(canvas.queryByRole("switch", {
      name: "Calendar"
    })).toBeNull();
  }
}`,...i.parameters?.docs?.source},description:{story:`The provider doesn't share the calendar yet. That takes a sign-in, so there is
a button and no switch.`,...i.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  render: () => <div className="space-y-6">
            <AccountServiceToggles {...microsoft} enabled={bothServices} consented={bothServices} />
            <AccountServiceToggles {...microsoft} enabled={["Mail"]} consented={bothServices} />
            <AccountServiceToggles {...microsoft} enabled={["Mail"]} consented={["Mail"]} />
        </div>,
  play: async ({
    canvasElement
  }) => {
    await expect(within(canvasElement).getAllByText("Remit doesn't show Microsoft events yet.")).toHaveLength(3);
  }
}`,...c.parameters?.docs?.source},description:{story:`A service that does something else at this provider says so itself: while it
is on, while it is off, and before it is added.`,...c.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  render: () => <Toggles enabled={bothServices} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const mail = canvas.getByRole("switch", {
      name: "Mail"
    });
    await userEvent.click(mail);
    await expect(mail).toBeChecked();
  }
}`,...d.parameters?.docs?.source},description:{story:`Pressing a running service asks to switch it off. Nothing moves on screen:
the host raises the confirmation and owns the change.`,...d.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: () => <>
            <AccountServiceToggles providerName="Fastmail" offered={["Mail"]} enabled={["Mail"]} consented={["Mail"]} onRequestChange={() => {}} />
            <p className="border-t border-border pt-2 text-xs text-faint">
                This account connects over IMAP, which carries mail and nothing else.
                There is nothing to switch.
            </p>
        </>
}`,...l.parameters?.docs?.source},description:{story:`An IMAP account. It has mail and nothing else, so there is nothing to
switch — the border below is the whole render.`,...l.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  render: () => <AccountServiceToggles providerName="Google" offered={bothServices} enabled={bothServices} consented={bothServices} calendarActions={<Button variant="secondary" className="mt-2">
                    Choose calendars
                </Button>} onRequestChange={() => {}} />
}`,...m.parameters?.docs?.source},description:{story:"What a person can do with a calendar that is on sits under it.",...m.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: () => <AccountServiceToggles providerName="Google" offered={bothServices} enabled={bothServices} consented={bothServices} disabled onRequestChange={() => {}} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("switch", {
      name: "Mail"
    })).toHaveAttribute("aria-disabled", "true");
  }
}`,...p.parameters?.docs?.source},description:{story:"A change is in flight: neither switch takes a press until it lands.",...p.parameters?.docs?.description}}};const se=["BothOn","MailOff","CalendarNeedsConsent","OwnNote","AsksBeforeItMoves","ImapAccount","WithCalendarActions","Saving"];export{d as AsksBeforeItMoves,o as BothOn,i as CalendarNeedsConsent,l as ImapAccount,r as MailOff,c as OwnNote,p as Saving,m as WithCalendarActions,se as __namedExportsOrder,te as default};
