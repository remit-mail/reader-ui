import{j as n}from"./iframe-wrmODriB.js";import{c,C as d}from"./category-presentation-DSVhe8pq.js";import{F as g}from"./filter-sheet-C1scMXVE.js";import{C as b,c as u}from"./message-row-TrDoU868.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./use-match-media-BpMfV3et.js";import"./drawer-row-zvwcLLQM.js";import"./badge-BQFo9QPS.js";import"./index-BFE4cMjq.js";import"./useRenderElement-j4MJjc1F.js";import"./side-panel-B4Yx6fUG.js";import"./stateAttributesMapping-D--T85Cb.js";import"./useButton-4f5BQkbv.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./overlay-scope-CbKwjTvH.js";import"./notice-place-DAi8IUt5.js";import"./RightPanel-BdzWwm40.js";import"./button-C3pL_-zL.js";import"./pane-CLwQT48q.js";import"./createLucideIcon-r-G-k1tZ.js";import"./x-ceSAjDBL.js";import"./Sheet-CdfZaET2.js";import"./FloatingRootStore-BA21whmY.js";import"./reason-parts-_Kal8T7D.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./useTimeout-CCzm40A2.js";import"./useControlled-DINU6rKk.js";import"./DialogTitle-fEnEoRqh.js";import"./inertValue-BmLeUZ14.js";import"./useScrollLock-Cejt4QBI.js";import"./store-BBjBW6EH.js";import"./clamp-DyuOe9kr.js";import"./scrollable-Dj0svvp-.js";import"./composite-DDjo2qYd.js";import"./DialogRoot-DAF3UKF_.js";import"./funnel-CTxWzSPC.js";import"./folder-role-Bj_clm3I.js";import"./folder-tree-DSOoVelb.js";import"./inbox-FgrH2rNO.js";import"./file-text-D1BRCAQg.js";import"./send-l2_KIt0c.js";import"./archive-AistZemy.js";import"./octagon-alert-BtD9B7wH.js";import"./trash-BOTUFfr_.js";import"./star-Da6V-JXp.js";import"./label-chip-Db1DwYpC.js";import"./label-color-BDJ-ZUeE.js";import"./message-settlement-CVrvNF00.js";import"./failure-alert-CNfo3E6S.js";import"./button-link-DiBkZBzz.js";import"./alert-B-HMsB2R.js";import"./triangle-alert-_kawEMNS.js";import"./circle-alert-BJYr61ie.js";import"./cloud-off-X50Nc-GB.js";import"./sender-avatar-DI4QIa4_.js";import"./avatar-DJohDZqT.js";import"./spam-row-marker-CZhrgbiJ.js";import"./paperclip-Cc_b6X-y.js";import"./check-C2zXITCu.js";const h={id:"unread",label:"Unread"},y={id:"flagged",label:"Starred"},f={id:"attachment",label:"Has attachment"};function C(){return{categories:[...c],filters:[h,y,f]}}const{expect:s,within:p}=__STORYBOOK_MODULE_TEST__,_e={title:"Design System/Mail/Category presentation",parameters:{layout:"padded"}},r="bg-secondary",m=[["Personal","bg-link/10"],["Unclassified",r],["Transactional","bg-success/10"],["Newsletter",r],["Marketing",r],["Social","bg-warning/10"],["Automated",r],["Cold outreach",r]],a={render:()=>n.jsx("div",{className:"h-96 w-96 border border-border",children:n.jsx(g,{categories:[...c],filters:C().filters,selectedCategory:"all",activeFilters:new Set,expanded:!0,onSelectCategory:()=>{},onToggleFilter:()=>{},onExpandedChange:()=>{},onClear:()=>{}})}),play:async({canvasElement:e})=>{const o=p(p(e).getByRole("group",{name:"Categories"}));await s(o.getAllByRole("button").map(t=>t.textContent)).toEqual(["All",...m.map(([t])=>t)]);for(const[t,l]of m)await s(o.getByText(t)).toHaveClass(l)}},i={render:()=>n.jsx("div",{className:"max-w-md border border-border",children:d.map(({category:e})=>n.jsx("div",{className:u({}),children:n.jsx(b,{thread:{id:e,fromName:"Alice Example",subject:"Subject",snippet:"Snippet",timeLabel:"09:00",isRead:!0,category:e}})},e))}),play:async({canvasElement:e})=>{const o=p(e);await s(o.queryByText("Personal")).toBeNull();for(const[t,l]of m.slice(1))await s(o.getByText(t)).toHaveClass(l)}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <div className="h-96 w-96 border border-border">
            <FilterSheet categories={[...categoryChips]} filters={inboxFilterConfig().filters} selectedCategory="all" activeFilters={new Set<string>()} expanded onSelectCategory={() => undefined} onToggleFilter={() => undefined} onExpandedChange={() => undefined} onClear={() => undefined} />
        </div>,
  play: async ({
    canvasElement
  }) => {
    const chips = within(within(canvasElement).getByRole("group", {
      name: "Categories"
    }));
    await expect(chips.getAllByRole("button").map(chip => chip.textContent)).toEqual(["All", ...AGREED.map(([label]) => label)]);
    for (const [label, colour] of AGREED) {
      await expect(chips.getByText(label)).toHaveClass(colour);
    }
  }
}`,...a.parameters?.docs?.source},description:{story:`The chip row: All, then the categories in the order the reader meets them.
A chip and the badge it filters for read alike.`,...a.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <div className="max-w-md border border-border">
            {CATEGORY_PRESENTATION.map(({
      category
    }) => <div key={category} className={comfortableRowClass({})}>
                    <ComfortableRowBody thread={{
        id: category,
        fromName: "Alice Example",
        subject: "Subject",
        snippet: "Snippet",
        timeLabel: "09:00",
        isRead: true,
        category
      }} />
                </div>)}
        </div>,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText("Personal")).toBeNull();
    for (const [label, colour] of AGREED.slice(1)) {
      await expect(canvas.getByText(label)).toHaveClass(colour);
    }
  }
}`,...i.parameters?.docs?.source},description:{story:"The badge on a message row. Personal mail is the default and carries none.",...i.parameters?.docs?.description}}};const Fe=["ChipRow","RowBadge"];export{a as ChipRow,i as RowBadge,Fe as __namedExportsOrder,_e as default};
