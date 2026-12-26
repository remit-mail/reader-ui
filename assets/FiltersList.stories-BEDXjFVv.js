import{r as k,j as v}from"./iframe-CupnK-LR.js";import{F as I}from"./FiltersList-g04Cnvbt.js";import"./preload-helper-PPVm8Dsz.js";import"./label-chip-D8mFnXnb.js";import"./cn-9uPUWyqs.js";import"./label-color-BDJ-ZUeE.js";import"./badge-BS4pm0_1.js";import"./index-BFE4cMjq.js";import"./useRenderElement-B_Ug7toX.js";import"./button-DpGhY1ZP.js";import"./useButton-DZEnqrMk.js";import"./formatErrorMessage-ChoxhDD1.js";import"./trash-PLN4anYc.js";import"./createLucideIcon-DFQQEYhr.js";import"./format-Dt3FAV2-.js";import"./enums-DnN4MaBU.js";import"./organize-model-DB7GeDZB.js";const{expect:h,fireEvent:S,userEvent:y,waitFor:M,within:N}=__STORYBOOK_MODULE_TEST__,T=Date.parse("2026-09-25T12:00:00Z"),Y={title:"Playground/Shipped/Settings/Filters/FiltersList",component:I,parameters:{layout:"padded"},decorators:[e=>v.jsx("div",{className:"mx-auto max-w-md",children:v.jsx(e,{})})],args:{mailboxName:e=>e==="mbx-invoices"?"Invoices":void 0,labelById:new Map,onEdit:()=>{},onDelete:()=>{},onToggle:()=>{},onRunNow:()=>{},now:T}},t=e=>({filterId:"flt-1",accountConfigId:"acc-1",name:"Invoices",scope:"Standing",state:"Active",disabledReason:"None",ruleChangedAt:0,actionChangedAt:0,matchOperator:"And",literalClauses:[{field:"From",value:"billing@example.com"}],actionLabelId:"None",actionMailboxId:"mbx-invoices",createdAt:0,updatedAt:0,priority:0,stop:!1,rule:{version:1,test:{test:"allof",tests:[]}},...e}),l=(e,r={})=>[t({state:"Disabled",disabledReason:e,...r})],d={args:{filters:[t({})]}},c={args:{filters:l("UserDisabled")}},m={args:{filters:l("AwaitingFolder",{actionMailboxId:"None"})}},u={args:{filters:l("FolderCreateFailed",{actionMailboxId:"None"})}},p={args:{filters:l("FolderMissing",{actionMailboxId:"mbx-deleted"})}},g={args:{filters:l("UserDisabled"),togglingFilterId:"flt-1"}},f={args:{filters:[t({})],runFilterId:"flt-1",runStatus:{kind:"running"}}},F={args:{filters:[t({})],runFilterId:"flt-1",runStatus:{kind:"done",matched:3,applied:3,remaining:0,isContinued:!1}}},b={args:{filters:[t({})],runFilterId:"flt-1",runStatus:{kind:"done",matched:0,applied:0,remaining:0,isContinued:!1}}},o={args:{filters:[t({})],runFilterId:"flt-1",runStatus:{kind:"done",matched:500,applied:500,remaining:320,isContinued:!1}}},w={args:{...o.args,filters:[t({}),t({filterId:"flt-2"})]},globals:{viewport:{value:"mobile",isRotated:!1}}},i={name:"Delete, double press",tags:["!dev"],args:{filters:["First","Second","Third"].map(e=>t({filterId:e,name:e}))},render:e=>{const[r,n]=k.useState(e.filters);return v.jsx(I,{...e,filters:r,onDelete:a=>n(s=>s.filter(x=>x.filterId!==a))})},play:async({canvasElement:e})=>{const r=N(e),n=s=>r.getByRole("button",{name:`Delete filter ${s}`}),a=s=>M(()=>h(r.queryByText(s)).toBeNull());await S.click(n("First"),{detail:1}),await a("First"),await S.click(n("Second"),{detail:2}),n("Third").focus(),await y.keyboard("{Enter}"),await a("Third"),await h(r.getByText("Second")).toBeVisible(),await S.click(n("Second"),{detail:1}),await a("Second")}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    filters: [makeFilter({})]
  }
}`,...d.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    filters: disabled("UserDisabled")
  }
}`,...c.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    filters: disabled("AwaitingFolder", {
      actionMailboxId: "None"
    })
  }
}`,...m.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  args: {
    filters: disabled("FolderCreateFailed", {
      actionMailboxId: "None"
    })
  }
}`,...u.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    filters: disabled("FolderMissing", {
      actionMailboxId: "mbx-deleted"
    })
  }
}`,...p.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    filters: disabled("UserDisabled"),
    togglingFilterId: "flt-1"
  }
}`,...g.parameters?.docs?.source}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: {
    filters: [makeFilter({})],
    runFilterId: "flt-1",
    runStatus: {
      kind: "running"
    }
  }
}`,...f.parameters?.docs?.source}}};F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  args: {
    filters: [makeFilter({})],
    runFilterId: "flt-1",
    runStatus: {
      kind: "done",
      matched: 3,
      applied: 3,
      remaining: 0,
      isContinued: false
    }
  }
}`,...F.parameters?.docs?.source}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  args: {
    filters: [makeFilter({})],
    runFilterId: "flt-1",
    runStatus: {
      kind: "done",
      matched: 0,
      applied: 0,
      remaining: 0,
      isContinued: false
    }
  }
}`,...b.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    filters: [makeFilter({})],
    runFilterId: "flt-1",
    runStatus: {
      kind: "done",
      matched: 500,
      applied: 500,
      remaining: 320,
      isContinued: false
    }
  }
}`,...o.parameters?.docs?.source}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  args: {
    ...RunNowMoreMayMatch.args,
    filters: [makeFilter({}), makeFilter({
      filterId: "flt-2"
    })]
  },
  globals: {
    viewport: {
      value: "mobile",
      isRotated: false
    }
  }
}`,...w.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  name: "Delete, double press",
  tags: ["!dev"],
  args: {
    filters: ["First", "Second", "Third"].map(name => makeFilter({
      filterId: name,
      name
    }))
  },
  render: args => {
    const [filters, setFilters] = useState(args.filters);
    return <FiltersList {...args} filters={filters} onDelete={filterId => setFilters(held => held.filter(f => f.filterId !== filterId))} />;
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const deleteButton = (name: string) => canvas.getByRole("button", {
      name: \`Delete filter \${name}\`
    });
    const gone = (name: string) => waitFor(() => expect(canvas.queryByText(name)).toBeNull());
    await fireEvent.click(deleteButton("First"), {
      detail: 1
    });
    await gone("First");
    await fireEvent.click(deleteButton("Second"), {
      detail: 2
    });
    deleteButton("Third").focus();
    await userEvent.keyboard("{Enter}");
    await gone("Third");
    await expect(canvas.getByText("Second")).toBeVisible();
    await fireEvent.click(deleteButton("Second"), {
      detail: 1
    });
    await gone("Second");
  }
}`,...i.parameters?.docs?.source},description:{story:"The second click of a double press lands on the filter that moved up, and leaves it.",...i.parameters?.docs?.description}}};const Z=["Active","TurnedOffByUser","AwaitingFolder","FolderCreateFailed","FolderMissing","Toggling","RunNowRunning","RunNowDone","RunNowMatchedNothing","RunNowMoreMayMatch","OnThePhone","DeleteDoublePress"];export{d as Active,m as AwaitingFolder,i as DeleteDoublePress,u as FolderCreateFailed,p as FolderMissing,w as OnThePhone,F as RunNowDone,b as RunNowMatchedNothing,o as RunNowMoreMayMatch,f as RunNowRunning,g as Toggling,c as TurnedOffByUser,Z as __namedExportsOrder,Y as default};
