import{j as e,r as y}from"./iframe-CupnK-LR.js";import{A as m,a as b}from"./account-service-choice-BSrmX6Jm.js";import{B as w}from"./button-DpGhY1ZP.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./button-link-D9aA2oKO.js";import"./alert-CUDljE4a.js";import"./index-BFE4cMjq.js";import"./checkbox-OubiifJH.js";import"./minus-DX3fGSLu.js";import"./check-DbeHJhw9.js";import"./useRenderElement-B_Ug7toX.js";import"./useControlled-B6t5pF-q.js";import"./useButton-DZEnqrMk.js";import"./formatErrorMessage-ChoxhDD1.js";import"./visuallyHidden-BsIGJQ4u.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./reason-parts-FpouY41m.js";import"./useValueChanged-CsFUmF2L.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";const{expect:d,userEvent:C,within:h}=__STORYBOOK_MODULE_TEST__,$={title:"Design System/Settings/AccountServiceChoice",component:m,parameters:{layout:"padded",docs:{description:{component:`What an account is used for, asked once before the provider's page so that
its consent matches the pick (#1178).`}}},decorators:[t=>e.jsx("div",{className:"mx-auto max-w-sm rounded-xl border border-border bg-card p-4",children:e.jsx(t,{})})]},l=["Mail","Calendar"];function p({initial:t,offered:o=l}){const[u,g]=y.useState(t),[f,x]=y.useState(!1),v=u.length===0;return e.jsxs("div",{className:"space-y-3",children:[e.jsx(m,{offered:o,selected:u,onChange:g,error:f&&v?b:void 0}),e.jsx(w,{onClick:()=>x(v),children:"Continue"})]})}const r={render:()=>e.jsx(p,{initial:l})},a={args:{offered:l,selected:l,onChange:()=>{},notes:{Calendar:"Remit doesn't show Microsoft events yet."}},play:async({canvasElement:t})=>{await d(h(t).getByRole("checkbox",{name:"Calendar"})).toHaveAccessibleDescription("Remit doesn't show Microsoft events yet.")}},n={render:()=>e.jsx(p,{initial:["Calendar"]})},s={render:()=>e.jsx(p,{initial:[]}),play:async({canvasElement:t})=>{const o=h(t);await d(o.queryByRole("alert")).toBeNull(),await C.click(o.getByRole("button",{name:"Continue"})),await d(o.getByRole("alert")).toHaveTextContent("Tick Mail, Calendar or both.")}},i={render:()=>e.jsxs(e.Fragment,{children:[e.jsx(m,{offered:["Mail"],selected:["Mail"],onChange:()=>{}}),e.jsx("p",{className:"border-t border-border pt-2 text-xs text-faint",children:"Nothing above this line: a provider with only mail has nothing to choose."})]})},c={render:()=>e.jsx(p,{initial:[],offered:["Mail"]}),play:async({canvasElement:t})=>{const o=h(t);await C.click(o.getByRole("button",{name:"Continue"})),await d(o.getByRole("alert")).toHaveTextContent("Tick Mail, Calendar or both.")}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: () => <LiveChoice initial={bothServices} />
}`,...r.parameters?.docs?.source},description:{story:"A provider that has both. Both on is the default a host arrives with.",...r.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    offered: bothServices,
    selected: bothServices,
    onChange: () => {},
    notes: {
      Calendar: "Remit doesn't show Microsoft events yet."
    }
  },
  play: async ({
    canvasElement
  }) => {
    await expect(within(canvasElement).getByRole("checkbox", {
      name: "Calendar"
    })).toHaveAccessibleDescription("Remit doesn't show Microsoft events yet.");
  }
}`,...a.parameters?.docs?.source},description:{story:"A service that does something else at this provider says so itself.",...a.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: () => <LiveChoice initial={["Calendar"]} />
}`,...n.parameters?.docs?.source},description:{story:"Calendar only — the Outlook account kept for its calendar and nothing else.",...n.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <LiveChoice initial={[]} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("alert")).toBeNull();
    await userEvent.click(canvas.getByRole("button", {
      name: "Continue"
    }));
    await expect(canvas.getByRole("alert")).toHaveTextContent("Tick Mail, Calendar or both.");
  }
}`,...s.parameters?.docs?.source},description:{story:`Neither ticked. Continue says what is wrong instead of going quiet, and its
host refuses to submit the empty set.`,...s.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <>
            <AccountServiceChoice offered={["Mail"]} selected={["Mail"]} onChange={() => {}} />
            <p className="border-t border-border pt-2 text-xs text-faint">
                Nothing above this line: a provider with only mail has nothing to
                choose.
            </p>
        </>
}`,...i.parameters?.docs?.source},description:{story:`A provider that only has mail. The rows are absent, not a disabled row —
the border below is the whole render.`,...i.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  render: () => <LiveChoice initial={[]} offered={["Mail"]} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Continue"
    }));
    await expect(canvas.getByRole("alert")).toHaveTextContent("Tick Mail, Calendar or both.");
  }
}`,...c.parameters?.docs?.source},description:{story:`One service on offer and none picked. There is nothing to tick, so the
refusal is the whole render — the host's Continue must not go quiet.`,...c.parameters?.docs?.description}}};const ee=["BothServices","OwnNote","CalendarOnly","NeitherSelected","MailOnlyProvider","MailOnlyProviderRefused"];export{r as BothServices,n as CalendarOnly,i as MailOnlyProvider,c as MailOnlyProviderRefused,s as NeitherSelected,a as OwnNote,ee as __namedExportsOrder,$ as default};
