import{r as I,j as v}from"./iframe-AD56Mv96.js";import{F as x}from"./FiltersList-Bah1Gz91.js";import"./preload-helper-PPVm8Dsz.js";import"./label-chip-CUzwFYmY.js";import"./cn-9uPUWyqs.js";import"./label-color-F84bjOiV.js";import"./badge-C298_RRD.js";import"./button-CQZoAGh1.js";import"./trash-CRfAZrR2.js";import"./createLucideIcon-B59oU-0Y.js";import"./format-CoGNgaeh.js";import"./organize-model-DquRSsEP.js";const{expect:S,fireEvent:w,userEvent:k,waitFor:T,within:D}=__STORYBOOK_MODULE_TEST__,N=Date.parse("2026-09-25T12:00:00Z"),P={title:"Settings/Filters/FiltersList",component:x,parameters:{layout:"padded"},decorators:[e=>v.jsx("div",{className:"mx-auto max-w-md",children:v.jsx(e,{})})],args:{mailboxName:e=>e==="mbx-invoices"?"Invoices":void 0,labelById:new Map,onEdit:()=>{},onDelete:()=>{},onToggle:()=>{},onRunNow:()=>{},now:N}},t=e=>({filterId:"flt-1",accountConfigId:"acc-1",name:"Invoices",scope:"Standing",state:"Active",disabledReason:"None",ruleChangedAt:0,actionChangedAt:0,matchOperator:"And",literalClauses:[{field:"From",value:"billing@example.com"}],actionLabelId:"None",actionMailboxId:"mbx-invoices",createdAt:0,updatedAt:0,priority:0,stop:!1,rule:{version:1,test:{test:"allof",tests:[]}},...e}),l=(e,r={})=>[t({state:"Disabled",disabledReason:e,...r})],d={args:{filters:[t({})]}},c={args:{filters:l("UserDisabled")}},m={args:{filters:l("AwaitingFolder",{actionMailboxId:"None"})}},u={args:{filters:l("FolderCreateFailed",{actionMailboxId:"None"})}},p={args:{filters:l("FolderMissing",{actionMailboxId:"mbx-deleted"})}},g={args:{filters:l("UserDisabled"),togglingFilterId:"flt-1"}},f={args:{filters:[t({})],runFilterId:"flt-1",runStatus:{kind:"running"}}},o={args:{filters:[t({})],runFilterId:"flt-1",runStatus:{kind:"done",matched:3,applied:3}}},F={args:{filters:[t({})],runFilterId:"flt-1",runStatus:{kind:"done",matched:0,applied:0}}},b={args:{...o.args,filters:[t({}),t({filterId:"flt-2"})]},globals:{viewport:{value:"mobile",isRotated:!1}}},i={name:"Delete, double press",tags:["!dev"],args:{filters:["First","Second","Third"].map(e=>t({filterId:e,name:e}))},render:e=>{const[r,a]=I.useState(e.filters);return v.jsx(x,{...e,filters:r,onDelete:n=>a(s=>s.filter(h=>h.filterId!==n))})},play:async({canvasElement:e})=>{const r=D(e),a=s=>r.getByRole("button",{name:`Delete filter ${s}`}),n=s=>T(()=>S(r.queryByText(s)).toBeNull());await w.click(a("First"),{detail:1}),await n("First"),await w.click(a("Second"),{detail:2}),a("Third").focus(),await k.keyboard("{Enter}"),await n("Third"),await S(r.getByText("Second")).toBeVisible(),await w.click(a("Second"),{detail:1}),await n("Second")}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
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
}`,...f.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    filters: [makeFilter({})],
    runFilterId: "flt-1",
    runStatus: {
      kind: "done",
      matched: 3,
      applied: 3
    }
  }
}`,...o.parameters?.docs?.source}}};F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  args: {
    filters: [makeFilter({})],
    runFilterId: "flt-1",
    runStatus: {
      kind: "done",
      matched: 0,
      applied: 0
    }
  }
}`,...F.parameters?.docs?.source}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  args: {
    ...RunNowDone.args,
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
}`,...b.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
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
}`,...i.parameters?.docs?.source},description:{story:"The second click of a double press lands on the filter that moved up, and leaves it.",...i.parameters?.docs?.description}}};const q=["Active","TurnedOffByUser","AwaitingFolder","FolderCreateFailed","FolderMissing","Toggling","RunNowRunning","RunNowDone","RunNowMatchedNothing","OnThePhone","DeleteDoublePress"];export{d as Active,m as AwaitingFolder,i as DeleteDoublePress,u as FolderCreateFailed,p as FolderMissing,b as OnThePhone,o as RunNowDone,F as RunNowMatchedNothing,f as RunNowRunning,g as Toggling,c as TurnedOffByUser,q as __namedExportsOrder,P as default};
