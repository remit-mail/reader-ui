import{j as n,H as o}from"./iframe-AD56Mv96.js";import{Q as L}from"./client-Cwpb_6sy.js";import{Q as H}from"./sidebar-BgDK1pOp.js";import{h as r}from"./index-Vewnw1e0.js";import{E as U,R as D,B as _,F as z}from"./FilterEditorSurface-D9Gm5uB2.js";import{d as X}from"./delay-C13LBEVJ.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-B59oU-0Y.js";import"./client.gen-84yaupxO.js";import"./client-error-beacon-7ByDG_p0.js";import"./app-info-CsR34Rhj.js";import"./network-error-DXb2C41y.js";import"./api-DcCm-flr.js";import"./useHoldUpdates-B2LrPQVz.js";import"./button-CQZoAGh1.js";import"./cn-9uPUWyqs.js";import"./getPseudoElementBounds-Dfu7tt5e.js";import"./FloatingRootStore-DovCMPBO.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./visuallyHidden-BI2aS7uD.js";import"./useTimeout-yBjmUrok.js";import"./index-BhfCnihb.js";import"./with-selector-CU324WWs.js";import"./useScrollLock-CWDnd4AD.js";import"./useValueChanged-DtAD1_3y.js";import"./select-Dte8XZFl.js";import"./chevron-down-TJalW0cz.js";import"./check-DNgOmhZJ.js";import"./ItemIndicator-CAYfonMY.js";import"./useLabelableId-CWQraR-Z.js";import"./clamp-DyuOe9kr.js";import"./usePositioner-CPTzMfe3.js";import"./ToolbarRootContext-BOZ0Tk6v.js";import"./composite-D-OLORHE.js";import"./format-CoGNgaeh.js";import"./category-presentation-CaSbieOE.js";import"./bug-report-Cpj-U-AF.js";import"./notice-place-Bq3TARh6.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-DdOTyQdv.js";import"./button-link-DI_7Fy9u.js";import"./failure-alert-B9we_8_c.js";import"./circle-alert-Bo5rHl5H.js";import"./triangle-alert-BvnZVvgo.js";import"./x-CbrOED-o.js";import"./alert-D-Qc31Jr.js";import"./error-banner-context-Bltqi20m.js";import"./error-banners-DHdy7NpO.js";import"./error-classifier-CS1jy8Vc.js";import"./loader-circle-Dq9IqyMI.js";import"./folder-tree-picker-BUdCqJcc.js";import"./search-DUY0oCOL.js";import"./folder-tree-Y07aGoe0.js";import"./chevron-right-C23SHoMI.js";import"./folder-7_EDrP_h.js";import"./field-Dtgfc3eO.js";import"./label-DCMQuIp2.js";import"./input-DF_Z54Qk.js";import"./input-group-D81Jc0ev.js";import"./side-panel-A2rf_AFF.js";import"./overlay-scope-BRJUvppS.js";import"./pane-DQf28WVc.js";import"./Sheet-Bre8yzsM.js";import"./store-YZjvI25G.js";import"./scrollable-BdVRJQ9z.js";import"./DialogRoot-C1980faS.js";import"./useTranslation-fpQlfJdI.js";import"./folder-roles-OMVn8lW8.js";import"./plus-g42FnU5p.js";import"./suggest-combobox-B9JnjCgO.js";import"./combobox-CrkyKyGc.js";import"./getHighlightReason-qDOFoZg3.js";import"./stringifyLocale-BMPUsiav.js";import"./label-chip-CUzwFYmY.js";import"./label-color-F84bjOiV.js";import"./badge-C298_RRD.js";import"./useCompositeItem-BH112nKR.js";import"./empty-Bqh69nJE.js";import"./organize-model-DquRSsEP.js";const{expect:t,userEvent:c,waitFor:I,within:A}=__STORYBOOK_MODULE_TEST__,P="acc-1",Q=[{id:"mbx-inbox",label:"Inbox",path:"INBOX"},{id:"mbx-archive",label:"Archive",path:"INBOX/Archive"},{id:"mbx-receipts",label:"Receipts",path:"INBOX/Receipts"},{id:"mbx-travel",label:"Travel",path:"INBOX/Travel"},{id:"mbx-travel-receipts",label:"Receipts",path:"INBOX/Travel/Receipts"},{id:"mbx-trash",label:"Trash",path:"INBOX/Prullenbak"}],J=[{id:"lbl-receipts",name:"Receipts",color:"Blue"},{id:"lbl-travel",name:"Travel",color:"Green"}],V=(e={})=>({filterId:"f-1",accountConfigId:P,name:"Receipts",scope:"Standing",state:"Active",disabledReason:"None",ruleChangedAt:0,actionChangedAt:0,matchOperator:"And",literalClauses:[{field:"From",value:"receipts@stripe.com"},{field:"Subject",value:"invoice"}],actionLabelId:"None",actionMailboxId:"mbx-receipts",createdAt:0,updatedAt:0,priority:0,stop:!1,rule:{version:1,test:{test:"allof",tests:[]}},...e});function W(){return new L({defaultOptions:{queries:{retry:!1},mutations:{retry:!1}}})}function N({filter:e}){return n.jsx(H,{client:W(),children:n.jsx(U,{children:n.jsx(D,{children:n.jsx(_,{children:n.jsx(z,{accountId:P,filter:e,folders:Q,labels:J,onClose:()=>{}})})})})})}const ht={title:"Settings/Filters",parameters:{layout:"fullscreen"}},a={name:"Edit Standing Rule",render:()=>n.jsx(N,{filter:V()})},m={name:"Edit Until A Date",render:()=>n.jsx(N,{filter:V({name:"Conference",scope:"Temporary",expiresAt:"2027-09-01T23:59:59+00:00"})})},O=r.post("/api/accounts/:accountId/organize/preview",()=>o.json({matchedCount:8,messageIds:[]})),j=r.patch("/api/accounts/:accountId/filters/:filterId",()=>o.json(V())),B={...a,parameters:{msw:{handlers:[O,r.patch("/api/accounts/:accountId/filters/:filterId",()=>o.json({message:"A filter with that name already exists."},{status:409}))]}},play:async()=>{const e=A(document.body);await c.clear(e.getByLabelText("Rule name")),await c.type(e.getByLabelText("Rule name"),"Travel");const i=e.getByRole("button",{name:"Save rule"});await I(()=>t(i).toBeEnabled()),await c.click(i),await t(await e.findByText("A filter with that name already exists.")).toBeVisible()}},C=async()=>{const e=A(document.body);await c.click(e.getByRole("button",{name:"Remove Subject clause"}));const i=e.getByRole("button",{name:"Save rule"});return await I(()=>t(i).toBeEnabled()),await c.click(i),e},l=async()=>{const e=await C();return await c.click(await e.findByRole("button",{name:"Move existing mail"})),e},s=(e,i={},F=!0)=>({msw:{handlers:[O,j,r.post("/api/accounts/:accountId/organize",e),r.get("/api/accounts/:accountId/organize/:organizeJobId",()=>F?o.json({organizeJobId:"job-1",state:"Complete",matchedCount:8,appliedCount:8,failedCount:0,...i}):o.error())]}}),y=()=>o.json({organizeJobId:"job-1",state:"Running"}),q=()=>o.json({message:"Another move is still running."},{status:409}),f={viewport:{value:"mobile",isRotated:!1}},k=async e=>t(getComputedStyle(e).color).toBe(getComputedStyle(document.body).color),h={...a,parameters:{msw:{handlers:[O,r.patch("/api/accounts/:accountId/filters/:filterId",()=>X("infinite"))]}},play:async()=>{const e=await C();await t(await e.findByText("Saving changes…")).toBeVisible()}},b={...a,parameters:s(y),play:async()=>{const e=await C();await t(await e.findByText("Rule saved")).toBeVisible(),await t(e.getByText(/8 messages match/)).toBeVisible()}},d={...a,parameters:{msw:{handlers:[r.post("/api/accounts/:accountId/organize/preview",()=>o.error()),j]}},play:async()=>{const e=await C();await t(await e.findByText("Rule saved")).toBeVisible(),await t(e.getByText(/none of it has moved/)).toBeVisible(),await t(e.getByRole("button",{name:"Move existing mail"})).toBeVisible()}},x={...a,parameters:s(y,{state:"Running",appliedCount:3}),play:async()=>{const e=await l();await t(await e.findByText("Moving existing mail…")).toBeVisible()}},p={...a,parameters:s(q),play:async()=>{const e=await l();await t(await e.findByText("Rule saved — the move didn't start")).toBeVisible(),await t(e.getByText(/Another move is still running/)).toBeVisible(),await t(e.getByRole("button",{name:"Try again"})).toBeVisible(),await k(e.getByRole("button",{name:"Not now"}))}},R={...p,globals:f},u={...a,parameters:s(()=>o.error()),play:async()=>{const e=await l();await t(await e.findByText("Rule saved — Remit isn't sure the move started")).toBeVisible()}},T={...u,globals:f},g={...a,parameters:s(y,{state:"Failed",appliedCount:3,errorMessage:"The mail server closed the connection."}),play:async()=>{const e=await l();await t(await e.findByText("Move failed")).toBeVisible(),await t(e.getByText(/^3 of 8 moved\./)).toBeVisible(),await t(e.getByRole("button",{name:"Try again"})).toBeVisible(),await k(e.getByRole("button",{name:"Done"}))}},M={...g,globals:f},v={...a,parameters:s(y,{matchedCount:1284,appliedCount:1200,failedCount:84,errorMessage:"The mail server closed the connection."}),play:async()=>{const e=await l();await t(await e.findByText("Some mail stayed put")).toBeVisible(),await t(e.getByText(/^1,200 of 1,284 moved · 84 failed\./)).toBeVisible(),await t(e.getByRole("button",{name:"Try again"})).toBeVisible()}},S={...v,globals:f},w={...a,parameters:s(y,{},!1),play:async()=>{const e=await l();await t(await e.findByText("Rule saved — its progress over your existing mail is unknown")).toBeVisible(),await t(e.getByRole("button",{name:"Check again"})).toBeVisible()}},E={...w,globals:f};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  name: "Edit Standing Rule",
  render: () => <Surface filter={makeFilter()} />
}`,...a.parameters?.docs?.source},description:{story:"A standing literal filter opened for editing.",...a.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "Edit Until A Date",
  render: () => <Surface filter={makeFilter({
    name: "Conference",
    scope: "Temporary",
    expiresAt: "2027-09-01T23:59:59+00:00"
  })} />
}`,...m.parameters?.docs?.source},description:{story:"A temporary filter — the scope loads as until-a-date with the stored date.",...m.parameters?.docs?.description}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  ...EditStandingRule,
  parameters: {
    msw: {
      handlers: [preview, http.patch("/api/accounts/:accountId/filters/:filterId", () => HttpResponse.json({
        message: "A filter with that name already exists."
      }, {
        status: 409
      }))]
    }
  },
  play: async () => {
    const canvas = within(document.body);
    await userEvent.clear(canvas.getByLabelText("Rule name"));
    await userEvent.type(canvas.getByLabelText("Rule name"), "Travel");
    const save = canvas.getByRole("button", {
      name: "Save rule"
    });
    await waitFor(() => expect(save).toBeEnabled());
    await userEvent.click(save);
    await expect(await canvas.findByText("A filter with that name already exists.")).toBeVisible();
  }
}`,...B.parameters?.docs?.source}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  ...EditStandingRule,
  parameters: {
    msw: {
      handlers: [preview, http.patch("/api/accounts/:accountId/filters/:filterId", () => delay("infinite"))]
    }
  },
  play: async () => {
    const page = await saveChange();
    await expect(await page.findByText("Saving changes…")).toBeVisible();
  }
}`,...h.parameters?.docs?.source}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  ...EditStandingRule,
  parameters: afterMove(starts),
  play: async () => {
    const page = await saveChange();
    await expect(await page.findByText("Rule saved")).toBeVisible();
    await expect(page.getByText(/8 messages match/)).toBeVisible();
  }
}`,...b.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  ...EditStandingRule,
  parameters: {
    msw: {
      handlers: [http.post("/api/accounts/:accountId/organize/preview", () => HttpResponse.error()), saved]
    }
  },
  play: async () => {
    const page = await saveChange();
    await expect(await page.findByText("Rule saved")).toBeVisible();
    await expect(page.getByText(/none of it has moved/)).toBeVisible();
    await expect(page.getByRole("button", {
      name: "Move existing mail"
    })).toBeVisible();
  }
}`,...d.parameters?.docs?.source},description:{story:"The rule is saved, and nobody knows how much mail it would move.",...d.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  ...EditStandingRule,
  parameters: afterMove(starts, {
    state: "Running",
    appliedCount: 3
  }),
  play: async () => {
    const page = await moveExisting();
    await expect(await page.findByText("Moving existing mail…")).toBeVisible();
  }
}`,...x.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  ...EditStandingRule,
  parameters: afterMove(refuses),
  play: async () => {
    const page = await moveExisting();
    await expect(await page.findByText("Rule saved — the move didn't start")).toBeVisible();
    await expect(page.getByText(/Another move is still running/)).toBeVisible();
    await expect(page.getByRole("button", {
      name: "Try again"
    })).toBeVisible();
    await expectOwnColor(page.getByRole("button", {
      name: "Not now"
    }));
  }
}`,...p.parameters?.docs?.source},description:{story:"The rule is saved, and the server refused the move.",...p.parameters?.docs?.description}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  ...MoveRefused,
  globals: PHONE
}`,...R.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  ...EditStandingRule,
  parameters: afterMove(() => HttpResponse.error()),
  play: async () => {
    const page = await moveExisting();
    await expect(await page.findByText("Rule saved — Remit isn't sure the move started")).toBeVisible();
  }
}`,...u.parameters?.docs?.source}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  ...MoveNotConfirmed,
  globals: PHONE
}`,...T.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  ...EditStandingRule,
  parameters: afterMove(starts, {
    state: "Failed",
    appliedCount: 3,
    errorMessage: "The mail server closed the connection."
  }),
  play: async () => {
    const page = await moveExisting();
    await expect(await page.findByText("Move failed")).toBeVisible();
    await expect(page.getByText(/^3 of 8 moved\\./)).toBeVisible();
    await expect(page.getByRole("button", {
      name: "Try again"
    })).toBeVisible();
    await expectOwnColor(page.getByRole("button", {
      name: "Done"
    }));
  }
}`,...g.parameters?.docs?.source}}};M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  ...MoveFailed,
  globals: PHONE
}`,...M.parameters?.docs?.source}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  ...EditStandingRule,
  parameters: afterMove(starts, {
    matchedCount: 1284,
    appliedCount: 1200,
    failedCount: 84,
    errorMessage: "The mail server closed the connection."
  }),
  play: async () => {
    const page = await moveExisting();
    await expect(await page.findByText("Some mail stayed put")).toBeVisible();
    await expect(page.getByText(/^1,200 of 1,284 moved · 84 failed\\./)).toBeVisible();
    await expect(page.getByRole("button", {
      name: "Try again"
    })).toBeVisible();
  }
}`,...v.parameters?.docs?.source}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  ...MoveLeftMailBehind,
  globals: PHONE
}`,...S.parameters?.docs?.source}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  ...EditStandingRule,
  parameters: afterMove(starts, {}, false),
  play: async () => {
    const page = await moveExisting();
    await expect(await page.findByText("Rule saved — its progress over your existing mail is unknown")).toBeVisible();
    await expect(page.getByRole("button", {
      name: "Check again"
    })).toBeVisible();
  }
}`,...w.parameters?.docs?.source}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  ...MoveProgressUnknown,
  globals: PHONE
}`,...E.parameters?.docs?.source}}};const bt=["EditStandingRule","EditUntilADate","SaveRefused","Saving","MoveOffered","MoveOfferedWithoutACount","Moving","MoveRefused","MoveRefusedOnThePhone","MoveNotConfirmed","MoveNotConfirmedOnThePhone","MoveFailed","MoveFailedOnThePhone","MoveLeftMailBehind","MoveLeftMailBehindOnThePhone","MoveProgressUnknown","MoveProgressUnknownOnThePhone"];export{a as EditStandingRule,m as EditUntilADate,g as MoveFailed,M as MoveFailedOnThePhone,v as MoveLeftMailBehind,S as MoveLeftMailBehindOnThePhone,u as MoveNotConfirmed,T as MoveNotConfirmedOnThePhone,b as MoveOffered,d as MoveOfferedWithoutACount,w as MoveProgressUnknown,E as MoveProgressUnknownOnThePhone,p as MoveRefused,R as MoveRefusedOnThePhone,x as Moving,B as SaveRefused,h as Saving,bt as __namedExportsOrder,ht as default};
