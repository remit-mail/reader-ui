import{j as n}from"./iframe-wrmODriB.js";import{a as h,b as g,c as u,C as y}from"./message-row-TrDoU868.js";import"./preload-helper-PPVm8Dsz.js";import"./category-presentation-DSVhe8pq.js";import"./cn-9uPUWyqs.js";import"./folder-role-Bj_clm3I.js";import"./folder-tree-DSOoVelb.js";import"./inbox-FgrH2rNO.js";import"./createLucideIcon-r-G-k1tZ.js";import"./file-text-D1BRCAQg.js";import"./send-l2_KIt0c.js";import"./archive-AistZemy.js";import"./octagon-alert-BtD9B7wH.js";import"./trash-BOTUFfr_.js";import"./star-Da6V-JXp.js";import"./label-chip-Db1DwYpC.js";import"./label-color-BDJ-ZUeE.js";import"./badge-BQFo9QPS.js";import"./index-BFE4cMjq.js";import"./useRenderElement-j4MJjc1F.js";import"./message-settlement-CVrvNF00.js";import"./failure-alert-CNfo3E6S.js";import"./button-link-DiBkZBzz.js";import"./button-C3pL_-zL.js";import"./useButton-4f5BQkbv.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-B-HMsB2R.js";import"./triangle-alert-_kawEMNS.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./cloud-off-X50Nc-GB.js";import"./sender-avatar-DI4QIa4_.js";import"./avatar-DJohDZqT.js";import"./useTimeout-CCzm40A2.js";import"./useOnMount-Cq9AWpC8.js";import"./spam-row-marker-CZhrgbiJ.js";import"./paperclip-Cc_b6X-y.js";import"./check-C2zXITCu.js";const{expect:m,within:c}=__STORYBOOK_MODULE_TEST__,oe={title:"Design System/Mail/Message row",parameters:{layout:"padded"}},p=e=>new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"numeric",hour12:e}).format(new Date(2026,8,25,22,45)),l=[p(!0),p(!1),"Wednesday","Sep 25, 2025"],d=[["Compact",h,g],["Comfortable",u,y]],o={render:()=>n.jsx("div",{className:"w-66 space-y-4",children:d.map(([e,a,r])=>n.jsx("section",{"aria-label":e,children:l.map(t=>n.jsx("div",{"data-row":!0,className:a({}),children:n.jsx(r,{thread:{id:t,accountId:"a1",fromName:"Alexandra Riverstone",fromEmail:"alex@example.com",subject:"Q3 planning notes",snippet:"Pushed the deck to the shared drive.",timeLabel:t,hasAttachment:!0}})},t))},e))}),play:async({canvasElement:e})=>{for(const[a]of d){const r=c(e).getByRole("region",{name:a});for(const t of l){const s=c(r).getByText(t),i=document.createRange();i.selectNodeContents(s),await m(i.getClientRects()).toHaveLength(1);const w=s.closest("[data-row]");await m(i.getBoundingClientRect().right).toBeLessThanOrEqual(w?.getBoundingClientRect().right??0)}}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source},description:{story:"The time keeps to one line, inside the row, in the narrowest list: 280px, less its padding.",...o.parameters?.docs?.description}}};const ne=["TimeInANarrowList"];export{o as TimeInANarrowList,ne as __namedExportsOrder,oe as default};
