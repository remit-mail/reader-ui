import{j as n}from"./iframe-CupnK-LR.js";import{c,C as d}from"./category-presentation-BH8V4nx6.js";import{i as g}from"./filter-presets-CT5HsFhi.js";import{F as b}from"./filter-sheet-XePTzA75.js";import{C as u,c as h}from"./message-row-DagY3tIA.js";import"./preload-helper-PPVm8Dsz.js";import"./funnel-C-3lvMgl.js";import"./createLucideIcon-DFQQEYhr.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-BWoFgwen.js";import"./row-keyboard-4SpR8O0u.js";import"./use-match-media-jCA04E1P.js";import"./drawer-row-iEJsBesW.js";import"./badge-BS4pm0_1.js";import"./index-BFE4cMjq.js";import"./useRenderElement-B_Ug7toX.js";import"./side-panel-BKVDYsmJ.js";import"./useTransitionStatus-CWLIKhNz.js";import"./useButton-DZEnqrMk.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./overlay-scope-CKKTfPOi.js";import"./notice-place-CvJ6_FIs.js";import"./RightPanel-BFk7Dsp0.js";import"./button-DpGhY1ZP.js";import"./pane-CLwQT48q.js";import"./x-B7EjNfBT.js";import"./Sheet-KXT8gwS-.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./useControlled-B6t5pF-q.js";import"./DialogTitle-BkIqNdg-.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./composite-f_NqReR6.js";import"./DialogRoot-CwcdkncA.js";import"./check-DbeHJhw9.js";import"./paperclip-DBKEoxQ8.js";import"./shield-alert-BFeROg7C.js";import"./star-oWyN1JBF.js";import"./triangle-alert-DZtnsUo5.js";import"./folder-role-BoP6c2Q2.js";import"./archive-D-ophUrp.js";import"./file-text-CH2L6TZi.js";import"./inbox-3JSwJdT_.js";import"./mails-Dax8ydRD.js";import"./octagon-alert-C2oE7ED4.js";import"./send-DRfk1elR.js";import"./trash-PLN4anYc.js";import"./folder-tree-lS__Eg2V.js";import"./label-chip-D8mFnXnb.js";import"./label-color-BDJ-ZUeE.js";import"./message-settlement-CmiWZave.js";import"./cloud-off-BNKGc_7E.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./button-link-D9aA2oKO.js";import"./alert-CUDljE4a.js";import"./sender-avatar-BdEYjS5N.js";import"./avatar-DLrUXdg2.js";import"./spam-row-marker-Dqevu4Ll.js";const{expect:s,within:m}=__STORYBOOK_MODULE_TEST__,Oe={title:"Design System/Mail/Category presentation",parameters:{layout:"padded"}},r="bg-secondary",l=[["Personal","bg-link/10"],["Unclassified",r],["Transactional","bg-success/10"],["Newsletter",r],["Marketing",r],["Social","bg-warning/10"],["Automated",r],["Cold outreach",r]],a={render:()=>n.jsx("div",{className:"h-96 w-96 border border-border",children:n.jsx(b,{categories:[...c],filters:g().filters,selectedCategory:"all",activeFilters:new Set,expanded:!0,onSelectCategory:()=>{},onToggleFilter:()=>{},onExpandedChange:()=>{},onClear:()=>{}})}),play:async({canvasElement:e})=>{const o=m(m(e).getByRole("group",{name:"Categories"}));await s(o.getAllByRole("button").map(t=>t.textContent)).toEqual(["All",...l.map(([t])=>t)]);for(const[t,p]of l)await s(o.getByText(t)).toHaveClass(p)}},i={render:()=>n.jsx("div",{className:"max-w-md border border-border",children:d.map(({category:e})=>n.jsx("div",{className:h({}),children:n.jsx(u,{thread:{id:e,fromName:"Alice Example",subject:"Subject",snippet:"Snippet",timeLabel:"09:00",isRead:!0,category:e}})},e))}),play:async({canvasElement:e})=>{const o=m(e);await s(o.queryByText("Personal")).toBeNull();for(const[t,p]of l.slice(1))await s(o.getByText(t)).toHaveClass(p)}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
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
}`,...i.parameters?.docs?.source},description:{story:"The badge on a message row. Personal mail is the default and carries none.",...i.parameters?.docs?.description}}};const De=["ChipRow","RowBadge"];export{a as ChipRow,i as RowBadge,De as __namedExportsOrder,Oe as default};
