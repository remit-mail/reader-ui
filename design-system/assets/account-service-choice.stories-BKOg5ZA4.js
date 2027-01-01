import{j as e,r as h}from"./iframe-wrmODriB.js";import{A as l,a as b}from"./account-service-choice-Cr6uEF6d.js";import{B as f}from"./button-C3pL_-zL.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-CNfo3E6S.js";import"./cn-9uPUWyqs.js";import"./button-link-DiBkZBzz.js";import"./alert-B-HMsB2R.js";import"./index-BFE4cMjq.js";import"./triangle-alert-_kawEMNS.js";import"./createLucideIcon-r-G-k1tZ.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./checkbox-Ji7W9gzL.js";import"./minus-CNt3r8oI.js";import"./check-C2zXITCu.js";import"./useRenderElement-j4MJjc1F.js";import"./useControlled-DINU6rKk.js";import"./useButton-4f5BQkbv.js";import"./formatErrorMessage-ChoxhDD1.js";import"./visuallyHidden-BsIGJQ4u.js";import"./useLabelableId-DZG7i3L4.js";import"./reason-parts-_Kal8T7D.js";import"./useAriaLabelledBy-CWhCa0DB.js";import"./useValueChanged-BhDj7db-.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./field-DB9wt-GR.js";const{expect:d,userEvent:u,within:v}=__STORYBOOK_MODULE_TEST__,X={title:"Design System/Settings/AccountServiceChoice",component:l,parameters:{layout:"padded",docs:{description:{component:`What an account is used for, asked once before the provider's page so that
its consent matches the pick (#1178).`}}},decorators:[r=>e.jsx("div",{className:"mx-auto max-w-sm rounded-xl border border-border bg-card p-4",children:e.jsx(r,{})})]},y=["Mail","Calendar"];function c({initial:r,offered:t=y}){const[p,C]=h.useState(r),[x,g]=h.useState(!1),m=p.length===0;return e.jsxs("div",{className:"space-y-3",children:[e.jsx(l,{offered:t,selected:p,onChange:C,error:x&&m?b:void 0}),e.jsx(f,{onClick:()=>g(m),children:"Continue"})]})}const o={render:()=>e.jsx(c,{initial:y})},a={render:()=>e.jsx(c,{initial:["Calendar"]})},n={render:()=>e.jsx(c,{initial:[]}),play:async({canvasElement:r})=>{const t=v(r);await d(t.queryByRole("alert")).toBeNull(),await u.click(t.getByRole("button",{name:"Continue"})),await d(t.getByRole("alert")).toHaveTextContent("Tick Mail, Calendar or both.")}},i={render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{offered:["Mail"],selected:["Mail"],onChange:()=>{}}),e.jsx("p",{className:"border-t border-border pt-2 text-xs text-faint",children:"Nothing above this line: a provider with only mail has nothing to choose."})]})},s={render:()=>e.jsx(c,{initial:[],offered:["Mail"]}),play:async({canvasElement:r})=>{const t=v(r);await u.click(t.getByRole("button",{name:"Continue"})),await d(t.getByRole("alert")).toHaveTextContent("Tick Mail, Calendar or both.")}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: () => <LiveChoice initial={bothServices} />
}`,...o.parameters?.docs?.source},description:{story:"Both picked. A host starts with none, so a person makes the choice.",...o.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <LiveChoice initial={["Calendar"]} />
}`,...a.parameters?.docs?.source},description:{story:"Calendar only: an account kept for its calendar and nothing else.",...a.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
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
}`,...n.parameters?.docs?.source},description:{story:`Neither ticked. Continue says what is wrong instead of going quiet, and its
host refuses to submit the empty set.`,...n.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <>
            <AccountServiceChoice offered={["Mail"]} selected={["Mail"]} onChange={() => {}} />
            <p className="border-t border-border pt-2 text-xs text-faint">
                Nothing above this line: a provider with only mail has nothing to
                choose.
            </p>
        </>
}`,...i.parameters?.docs?.source},description:{story:`A provider that only has mail. The rows are absent, not a disabled row —
the border below is the whole render.`,...i.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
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
}`,...s.parameters?.docs?.source},description:{story:`One service on offer and none picked. There is nothing to tick, so the
refusal is the whole render — the host's Continue must not go quiet.`,...s.parameters?.docs?.description}}};const Z=["BothServices","CalendarOnly","NeitherSelected","MailOnlyProvider","MailOnlyProviderRefused"];export{o as BothServices,a as CalendarOnly,i as MailOnlyProvider,s as MailOnlyProviderRefused,n as NeitherSelected,Z as __namedExportsOrder,X as default};
