import{j as e}from"./iframe-wrmODriB.js";import{A as p}from"./account-service-toggles-BJGel_kc.js";import{B as w}from"./button-C3pL_-zL.js";import"./preload-helper-PPVm8Dsz.js";import"./account-service-choice-Cr6uEF6d.js";import"./failure-alert-CNfo3E6S.js";import"./cn-9uPUWyqs.js";import"./button-link-DiBkZBzz.js";import"./alert-B-HMsB2R.js";import"./index-BFE4cMjq.js";import"./triangle-alert-_kawEMNS.js";import"./createLucideIcon-r-G-k1tZ.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./checkbox-Ji7W9gzL.js";import"./minus-CNt3r8oI.js";import"./check-C2zXITCu.js";import"./useRenderElement-j4MJjc1F.js";import"./useControlled-DINU6rKk.js";import"./useButton-4f5BQkbv.js";import"./formatErrorMessage-ChoxhDD1.js";import"./visuallyHidden-BsIGJQ4u.js";import"./useLabelableId-DZG7i3L4.js";import"./reason-parts-_Kal8T7D.js";import"./useAriaLabelledBy-CWhCa0DB.js";import"./useValueChanged-BhDj7db-.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./field-DB9wt-GR.js";import"./switch-CIG1SoSE.js";const{expect:v,userEvent:x,within:b}=__STORYBOOK_MODULE_TEST__,$={title:"Design System/Settings/AccountServiceToggles",component:p,parameters:{layout:"padded",docs:{description:{component:`What an account is used for, on its settings screen (#1179). The switch asks;
the host confirms and commits.`}}},decorators:[r=>e.jsx("div",{className:"mx-auto max-w-sm rounded-xl border border-border bg-card p-4",children:e.jsx(r,{})})]},a=["Mail","Calendar"];function n({enabled:r,consented:t=a,offered:h=a,keepsMail:f,onRequestChange:y=()=>{}}){return e.jsx(p,{providerName:"Google",offered:h,enabled:r,consented:t,keepsMail:f,onRequestChange:y})}const s={render:()=>e.jsx(n,{enabled:a})},g={render:()=>e.jsx(n,{enabled:["Calendar"]})},o={render:()=>e.jsx(n,{enabled:["Calendar"],keepsMail:!0})},u={render:()=>e.jsx(n,{enabled:["Mail"]})},i={render:()=>e.jsx(n,{enabled:["Mail"],consented:["Mail"]}),play:async({canvasElement:r})=>{const t=b(r);await v(t.getByRole("switch",{name:"Calendar"})).not.toBeChecked(),await v(t.getByText("Off. To turn it on, you sign in with Google.")).toBeVisible()}},c={render:()=>e.jsx(n,{enabled:a}),play:async({canvasElement:r})=>{const h=b(r).getByRole("switch",{name:"Mail"});await x.click(h),await v(h).toBeChecked()}},d={render:()=>e.jsxs(e.Fragment,{children:[e.jsx(p,{providerName:"Fastmail",offered:["Mail"],enabled:["Mail"],consented:["Mail"],onRequestChange:()=>{}}),e.jsx("p",{className:"border-t border-border pt-2 text-xs text-faint",children:"This account connects over IMAP, which carries mail and nothing else. There is nothing to switch."})]})},l={render:()=>e.jsx(p,{providerName:"Google",offered:a,enabled:a,consented:a,calendarActions:e.jsx(w,{variant:"secondary",className:"mt-2",children:"Choose calendars"}),onRequestChange:()=>{}})},m={render:()=>e.jsx(p,{providerName:"Google",offered:a,enabled:a,consented:a,disabled:!0,onRequestChange:()=>{}}),play:async({canvasElement:r})=>{const t=b(r);await v(t.getByRole("switch",{name:"Mail"})).toHaveAttribute("aria-disabled","true")}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <Toggles enabled={bothServices} />
}`,...s.parameters?.docs?.source},description:{story:"Both services on: the state a new account starts in.",...s.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  render: () => <Toggles enabled={["Calendar"]} />
}`,...g.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: () => <Toggles enabled={["Calendar"]} keepsMail />
}`,...o.parameters?.docs?.source},description:{story:"Remit couldn't reach the mailbox, so its copy of the mail stays.",...o.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  render: () => <Toggles enabled={["Mail"]} />
}`,...u.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <Toggles enabled={["Mail"]} consented={["Mail"]} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("switch", {
      name: "Calendar"
    })).not.toBeChecked();
    await expect(canvas.getByText("Off. To turn it on, you sign in with Google.")).toBeVisible();
  }
}`,...i.parameters?.docs?.source},description:{story:`The provider doesn't share the calendar yet. That takes a sign-in, and the
line under it says so.`,...i.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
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
}`,...c.parameters?.docs?.source},description:{story:`Pressing a running service asks to switch it off. Nothing moves on screen:
the host raises the confirmation and owns the change.`,...c.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  render: () => <>
            <AccountServiceToggles providerName="Fastmail" offered={["Mail"]} enabled={["Mail"]} consented={["Mail"]} onRequestChange={() => {}} />
            <p className="border-t border-border pt-2 text-xs text-faint">
                This account connects over IMAP, which carries mail and nothing else.
                There is nothing to switch.
            </p>
        </>
}`,...d.parameters?.docs?.source},description:{story:`An IMAP account. It has mail and nothing else, so there is nothing to
switch — the border below is the whole render.`,...d.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: () => <AccountServiceToggles providerName="Google" offered={bothServices} enabled={bothServices} consented={bothServices} calendarActions={<Button variant="secondary" className="mt-2">
                    Choose calendars
                </Button>} onRequestChange={() => {}} />
}`,...l.parameters?.docs?.source},description:{story:"What a person can do with a calendar that is on sits under it.",...l.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  render: () => <AccountServiceToggles providerName="Google" offered={bothServices} enabled={bothServices} consented={bothServices} disabled onRequestChange={() => {}} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("switch", {
      name: "Mail"
    })).toHaveAttribute("aria-disabled", "true");
  }
}`,...m.parameters?.docs?.source},description:{story:"A change is in flight: neither switch takes a press until it lands.",...m.parameters?.docs?.description}}};const ee=["BothOn","MailOff","MailOffAndKept","CalendarOff","CalendarNeedsConsent","AsksBeforeItMoves","ImapAccount","WithCalendarActions","Saving"];export{c as AsksBeforeItMoves,s as BothOn,i as CalendarNeedsConsent,u as CalendarOff,d as ImapAccount,g as MailOff,o as MailOffAndKept,m as Saving,l as WithCalendarActions,ee as __namedExportsOrder,$ as default};
