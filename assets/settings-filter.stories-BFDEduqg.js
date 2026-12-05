import{j as e,H as m}from"./iframe-BA_n3tO2.js";import"./client-D1nDSSAh.js";import{B as x}from"./bottom-sheet-DcIMXpSL.js";import{Q as b}from"./queryClient-B61_qquP.js";import{aJ as g}from"./react-query.gen-DZsXYsuo.js";import{h as p}from"./index-UR0WPRH8.js";import{F as c,E as y}from"./FilterEditor-CaQ5d_yC.js";import"./preload-helper-PPVm8Dsz.js";import"./client.gen-84yaupxO.js";import"./request-breadcrumbs-d-JFnrHf.js";import"./api-f91tCyDc.js";import"./app-info-OFg2FO6R.js";import"./pwa-update-D9VZHS8J.js";import"./network-error-tuI5IsFH.js";import"./cn-IyxL_b2c.js";import"./overlay-scope-BoZcHhZA.js";import"./keymap-dispatch-DTaqnLKC.js";import"./use-modal-focus-B8KERy2n.js";import"./ErrorBanner-FhUWbytR.js";import"./button-D7MWQNk6.js";import"./info-DZaFRm8g.js";import"./createLucideIcon-AWDdwIHk.js";import"./triangle-alert-AoszaXZT.js";import"./circle-alert-DdEXuE_m.js";import"./x-D1_Vh8Dq.js";import"./bug-report-DOcZ9nUF.js";import"./useTranslation-CiTkcXB_.js";import"./filter-rule-CPGV50Cj.js";import"./filter-rule-editor-B4TFrvBE.js";import"./folder-tree-lS__Eg2V.js";import"./filter-clause-chip-DSjT0X8M.js";import"./suggest-list-CMjcD2UD.js";import"./input-DXk7H6a0.js";import"./select-BSH-di4C.js";import"./chevron-down-C3zh1iBz.js";import"./plus-BtIJRKTh.js";import"./loader-circle-DIDYfz7K.js";import"./folder-tree-picker-DvaiM9Jt.js";import"./folder-row-DrNbg_2U.js";import"./chevron-right-0S7WzfdF.js";import"./check-BWeVqyGW.js";import"./folder-CKqroSNI.js";import"./new-folder-action-BoJLtfdN.js";import"./new-folder-form-DBbaFb5S.js";import"./field-label-D6aeyOB-.js";import"./search-CsLczGmI.js";import"./label-chip-Do6OohXq.js";import"./label-color-CbbIIEbk.js";import"./segmented-control-BXUEEOr8.js";import"./useCreateMailbox-J-GRxGsl.js";import"./mailbox-name-CfEfTTjc.js";import"./useMutation-CkEQt1Yi.js";import"./enums-Cgr9j7ds.js";import"./list-pages-BCUbyyea.js";import"./organize-model-kmpTaIUf.js";import"./circle-check-Ck929v07.js";const{expect:d,userEvent:o,waitFor:S,within:w}=__STORYBOOK_MODULE_TEST__,l="acc-1",u=[{id:"mbx-inbox",label:"Inbox",path:"INBOX"},{id:"mbx-archive",label:"Archive",path:"INBOX/Archive"},{id:"mbx-receipts",label:"Receipts",path:"INBOX/Receipts"},{id:"mbx-travel",label:"Travel",path:"INBOX/Travel"},{id:"mbx-travel-receipts",label:"Receipts",path:"INBOX/Travel/Receipts"},{id:"mbx-trash",label:"Trash",path:"INBOX/Prullenbak"}],h=[{id:"lbl-receipts",name:"Receipts",color:"Blue"},{id:"lbl-travel",name:"Travel",color:"Green"}],f=(a={})=>({filterId:"f-1",accountConfigId:l,name:"Receipts",scope:"Standing",state:"Active",disabledReason:"None",ruleChangedAt:0,actionChangedAt:0,matchOperator:"And",literalClauses:[{field:"From",value:"receipts@stripe.com"},{field:"Subject",value:"invoice"}],actionLabelId:"None",actionMailboxId:"mbx-receipts",createdAt:0,updatedAt:0,priority:0,stop:!1,rule:{version:1,test:{test:"allof",tests:[]}},...a});function E(){return new b({defaultOptions:{queries:{retry:!1},mutations:{retry:!1}}})}function v({children:a}){return e.jsx(g,{client:E(),children:e.jsx(y,{children:e.jsxs("div",{className:"relative mx-auto h-dvh w-full shrink-0 overflow-hidden bg-surface sm:my-6 sm:h-[760px] sm:w-[390px] sm:rounded-[2rem] sm:border sm:border-line sm:shadow-sm",children:[e.jsx("div",{className:"divide-y divide-line opacity-50",children:Array.from({length:8}).map((r,s)=>e.jsxs("div",{className:"flex items-start gap-3 px-row-inset py-2.5",children:[e.jsx("div",{className:"mt-0.5 size-7 shrink-0 rounded-full bg-surface-sunken"}),e.jsxs("div",{className:"min-w-0 flex-1 space-y-1",children:[e.jsx("div",{className:"h-2.5 w-1/3 rounded bg-surface-sunken"}),e.jsx("div",{className:"h-2 w-2/3 rounded bg-surface-sunken"})]})]},s))}),e.jsx(x,{open:!0,onClose:()=>{},label:"Filter rule",children:a})]})})})}const Be={title:"Playground/Shipped/Settings/Filters",parameters:{layout:"fullscreen"}},t={name:"Edit Standing Rule",render:()=>e.jsx(v,{children:e.jsx(c,{accountId:l,filter:f(),folders:u,labels:h,onClose:()=>{}})})},i={name:"Edit Until A Date",render:()=>e.jsx(v,{children:e.jsx(c,{accountId:l,filter:f({name:"Conference",scope:"Temporary",expiresAt:"2027-09-01T23:59:59+00:00"}),folders:u,labels:h,onClose:()=>{}})})},n={...t,parameters:{msw:{handlers:[p.post("/api/accounts/:accountId/organize/preview",()=>m.json({matchedCount:8,messageIds:[]})),p.patch("/api/accounts/:accountId/filters/:filterId",()=>m.json({message:"A filter with that name already exists."},{status:409}))]}},play:async({canvasElement:a})=>{const r=w(a);await o.clear(r.getByLabelText("Rule name")),await o.type(r.getByLabelText("Rule name"),"Travel");const s=r.getByRole("button",{name:"Save rule"});await S(()=>d(s).toBeEnabled()),await o.click(s),await d(await r.findByText("A filter with that name already exists.")).toBeVisible()}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  name: "Edit Standing Rule",
  render: () => <SheetStage>
            <FilterEditor accountId={ACCOUNT_ID} filter={makeFilter()} folders={FOLDERS} labels={LABELS} onClose={() => undefined} />
        </SheetStage>
}`,...t.parameters?.docs?.source},description:{story:"A standing literal filter opened for editing.",...t.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  name: "Edit Until A Date",
  render: () => <SheetStage>
            <FilterEditor accountId={ACCOUNT_ID} filter={makeFilter({
      name: "Conference",
      scope: "Temporary",
      expiresAt: "2027-09-01T23:59:59+00:00"
    })} folders={FOLDERS} labels={LABELS} onClose={() => undefined} />
        </SheetStage>
}`,...i.parameters?.docs?.source},description:{story:"A temporary filter — the scope loads as until-a-date with the stored date.",...i.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  ...EditStandingRule,
  parameters: {
    msw: {
      handlers: [http.post("/api/accounts/:accountId/organize/preview", () => HttpResponse.json({
        matchedCount: 8,
        messageIds: []
      })), http.patch("/api/accounts/:accountId/filters/:filterId", () => HttpResponse.json({
        message: "A filter with that name already exists."
      }, {
        status: 409
      }))]
    }
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.clear(canvas.getByLabelText("Rule name"));
    await userEvent.type(canvas.getByLabelText("Rule name"), "Travel");
    const save = canvas.getByRole("button", {
      name: "Save rule"
    });
    await waitFor(() => expect(save).toBeEnabled());
    await userEvent.click(save);
    await expect(await canvas.findByText("A filter with that name already exists.")).toBeVisible();
  }
}`,...n.parameters?.docs?.source}}};const Ie=["EditStandingRule","EditUntilADate","SaveRefused"];export{t as EditStandingRule,i as EditUntilADate,n as SaveRefused,Ie as __namedExportsOrder,Be as default};
