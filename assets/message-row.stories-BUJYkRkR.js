import{j as n}from"./iframe-CupnK-LR.js";import{a as h,b as g,c as u,C as y}from"./message-row-DagY3tIA.js";import"./preload-helper-PPVm8Dsz.js";import"./category-presentation-BH8V4nx6.js";import"./check-DbeHJhw9.js";import"./createLucideIcon-DFQQEYhr.js";import"./paperclip-DBKEoxQ8.js";import"./shield-alert-BFeROg7C.js";import"./star-oWyN1JBF.js";import"./triangle-alert-DZtnsUo5.js";import"./cn-9uPUWyqs.js";import"./folder-role-BoP6c2Q2.js";import"./archive-D-ophUrp.js";import"./file-text-CH2L6TZi.js";import"./inbox-3JSwJdT_.js";import"./mails-Dax8ydRD.js";import"./octagon-alert-C2oE7ED4.js";import"./send-DRfk1elR.js";import"./trash-PLN4anYc.js";import"./folder-tree-lS__Eg2V.js";import"./label-chip-D8mFnXnb.js";import"./label-color-BDJ-ZUeE.js";import"./badge-BS4pm0_1.js";import"./index-BFE4cMjq.js";import"./useRenderElement-B_Ug7toX.js";import"./message-settlement-CmiWZave.js";import"./cloud-off-BNKGc_7E.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./x-B7EjNfBT.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./useButton-DZEnqrMk.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./sender-avatar-BdEYjS5N.js";import"./avatar-DLrUXdg2.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./spam-row-marker-Dqevu4Ll.js";const{expect:m,within:c}=__STORYBOOK_MODULE_TEST__,re={title:"Design System/Mail/Message row",parameters:{layout:"padded"}},p=e=>new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"numeric",hour12:e}).format(new Date(2026,8,25,22,45)),l=[p(!0),p(!1),"Wednesday","Sep 25, 2025"],d=[["Compact",h,g],["Comfortable",u,y]],o={render:()=>n.jsx("div",{className:"w-66 space-y-4",children:d.map(([e,r,a])=>n.jsx("section",{"aria-label":e,children:l.map(t=>n.jsx("div",{"data-row":!0,className:r({}),children:n.jsx(a,{thread:{id:t,accountId:"a1",fromName:"Alexandra Riverstone",fromEmail:"alex@example.com",subject:"Q3 planning notes",snippet:"Pushed the deck to the shared drive.",timeLabel:t,hasAttachment:!0}})},t))},e))}),play:async({canvasElement:e})=>{for(const[r]of d){const a=c(e).getByRole("region",{name:r});for(const t of l){const s=c(a).getByText(t),i=document.createRange();i.selectNodeContents(s),await m(i.getClientRects()).toHaveLength(1);const w=s.closest("[data-row]");await m(i.getBoundingClientRect().right).toBeLessThanOrEqual(w?.getBoundingClientRect().right??0)}}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: () => <div className="w-66 space-y-4">
            {DENSITIES.map(([density, rowClass, RowBody]) => <section key={density} aria-label={density}>
                    {TIMES.map(timeLabel => <div key={timeLabel} data-row className={rowClass({})}>
                            <RowBody thread={{
          id: timeLabel,
          accountId: "a1",
          fromName: "Alexandra Riverstone",
          fromEmail: "alex@example.com",
          subject: "Q3 planning notes",
          snippet: "Pushed the deck to the shared drive.",
          timeLabel,
          hasAttachment: true
        }} />
                        </div>)}
                </section>)}
        </div>,
  play: async ({
    canvasElement
  }) => {
    for (const [density] of DENSITIES) {
      const rows = within(canvasElement).getByRole("region", {
        name: density
      });
      for (const label of TIMES) {
        const time = within(rows).getByText(label);
        const lines = document.createRange();
        lines.selectNodeContents(time);
        await expect(lines.getClientRects()).toHaveLength(1);
        const row = time.closest("[data-row]");
        await expect(lines.getBoundingClientRect().right).toBeLessThanOrEqual(row?.getBoundingClientRect().right ?? 0);
      }
    }
  }
}`,...o.parameters?.docs?.source},description:{story:"The time keeps to one line, inside the row, in the narrowest list: 280px, less its padding.",...o.parameters?.docs?.description}}};const ae=["TimeInANarrowList"];export{o as TimeInANarrowList,ae as __namedExportsOrder,re as default};
