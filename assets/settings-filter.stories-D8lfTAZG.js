import{j as e,H as m}from"./iframe-ClOepYeZ.js";import"./client-CJaZn6h2.js";import{B as x}from"./bottom-sheet-cH2UV08y.js";import{Q as b}from"./queryClient-CpZYSA5B.js";import{aJ as g}from"./react-query.gen-BH7-qOC6.js";import{h as p}from"./index-aAt7vqfu.js";import{F as c,E as y}from"./FilterEditor-BzSx1lFz.js";import"./preload-helper-PPVm8Dsz.js";import"./client.gen-84yaupxO.js";import"./runtime-config-DBlvo6KV.js";import"./api-vk2Vs72t.js";import"./app-info-OFg2FO6R.js";import"./session-ClJxbk7y.js";import"./request-breadcrumbs-BxaLaPz5.js";import"./pwa-update-D9VZHS8J.js";import"./cn-IyxL_b2c.js";import"./overlay-scope-ByRjXd3W.js";import"./keymap-dispatch-DTaqnLKC.js";import"./use-modal-focus-D2VBfPOl.js";import"./ErrorBanner-CnOPV3yO.js";import"./button-ABMDeNsj.js";import"./info-nk4lhA1i.js";import"./createLucideIcon-B-JOS_DK.js";import"./triangle-alert-BJ58Txlp.js";import"./circle-alert-D2MY_iQx.js";import"./x-_R9tB-zD.js";import"./bug-report-C4qup25A.js";import"./useTranslation-C97wRMZP.js";import"./filter-rule-CPGV50Cj.js";import"./filter-rule-editor-BQ7CLuYI.js";import"./folder-tree-lS__Eg2V.js";import"./filter-clause-chip-CnXxjX-8.js";import"./suggest-list-CZ6kYgDc.js";import"./input-YsmFN_wd.js";import"./select-BCaI9Rzt.js";import"./chevron-down-D1JNC241.js";import"./plus-BHxO-H9G.js";import"./loader-circle-DLv5HLMn.js";import"./folder-tree-picker-CLkcbkkM.js";import"./folder-row-CxubQI0e.js";import"./chevron-right-BDauqlW0.js";import"./check-TfiN-s93.js";import"./folder-DzI9UXwt.js";import"./new-folder-action-maM33MCo.js";import"./new-folder-form-43E4L25Q.js";import"./field-label-CX3TsLZB.js";import"./search-DFi88eMA.js";import"./label-chip-7Kq1lvCg.js";import"./label-color-CbbIIEbk.js";import"./segmented-control-UyD5BXhm.js";import"./useCreateMailbox-Bk3K8UkA.js";import"./mailbox-name-CfEfTTjc.js";import"./useMutation-DcoUlMN2.js";import"./enums-GT5Spijy.js";import"./list-pages-BCUbyyea.js";import"./organize-model-kmpTaIUf.js";import"./circle-check-Bh20F23l.js";const{expect:d,userEvent:o,waitFor:S,within:w}=__STORYBOOK_MODULE_TEST__,l="acc-1",u=[{id:"mbx-inbox",label:"Inbox",path:"INBOX"},{id:"mbx-archive",label:"Archive",path:"INBOX/Archive"},{id:"mbx-receipts",label:"Receipts",path:"INBOX/Receipts"},{id:"mbx-travel",label:"Travel",path:"INBOX/Travel"},{id:"mbx-travel-receipts",label:"Receipts",path:"INBOX/Travel/Receipts"},{id:"mbx-trash",label:"Trash",path:"INBOX/Prullenbak"}],h=[{id:"lbl-receipts",name:"Receipts",color:"Blue"},{id:"lbl-travel",name:"Travel",color:"Green"}],f=(a={})=>({filterId:"f-1",accountConfigId:l,name:"Receipts",scope:"Standing",state:"Active",disabledReason:"None",ruleChangedAt:0,actionChangedAt:0,matchOperator:"And",literalClauses:[{field:"From",value:"receipts@stripe.com"},{field:"Subject",value:"invoice"}],actionLabelId:"None",actionMailboxId:"mbx-receipts",createdAt:0,updatedAt:0,priority:0,stop:!1,rule:{version:1,test:{test:"allof",tests:[]}},...a});function E(){return new b({defaultOptions:{queries:{retry:!1},mutations:{retry:!1}}})}function v({children:a}){return e.jsx(g,{client:E(),children:e.jsx(y,{children:e.jsxs("div",{className:"relative mx-auto h-dvh w-full shrink-0 overflow-hidden bg-surface sm:my-6 sm:h-[760px] sm:w-[390px] sm:rounded-[2rem] sm:border sm:border-line sm:shadow-sm",children:[e.jsx("div",{className:"divide-y divide-line opacity-50",children:Array.from({length:8}).map((r,s)=>e.jsxs("div",{className:"flex items-start gap-3 px-row-inset py-2.5",children:[e.jsx("div",{className:"mt-0.5 size-7 shrink-0 rounded-full bg-surface-sunken"}),e.jsxs("div",{className:"min-w-0 flex-1 space-y-1",children:[e.jsx("div",{className:"h-2.5 w-1/3 rounded bg-surface-sunken"}),e.jsx("div",{className:"h-2 w-2/3 rounded bg-surface-sunken"})]})]},s))}),e.jsx(x,{open:!0,onClose:()=>{},label:"Filter rule",children:a})]})})})}const Ie={title:"Playground/Shipped/Settings/Filters",parameters:{layout:"fullscreen"}},t={name:"Edit Standing Rule",render:()=>e.jsx(v,{children:e.jsx(c,{accountId:l,filter:f(),folders:u,labels:h,onClose:()=>{}})})},i={name:"Edit Until A Date",render:()=>e.jsx(v,{children:e.jsx(c,{accountId:l,filter:f({name:"Conference",scope:"Temporary",expiresAt:"2027-09-01T23:59:59+00:00"}),folders:u,labels:h,onClose:()=>{}})})},n={...t,parameters:{msw:{handlers:[p.post("/api/accounts/:accountId/organize/preview",()=>m.json({matchedCount:8,messageIds:[]})),p.patch("/api/accounts/:accountId/filters/:filterId",()=>m.json({message:"A filter with that name already exists."},{status:409}))]}},play:async({canvasElement:a})=>{const r=w(a);await o.clear(r.getByLabelText("Rule name")),await o.type(r.getByLabelText("Rule name"),"Travel");const s=r.getByRole("button",{name:"Save rule"});await S(()=>d(s).toBeEnabled()),await o.click(s),await d(await r.findByText("A filter with that name already exists.")).toBeVisible()}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
}`,...n.parameters?.docs?.source}}};const Te=["EditStandingRule","EditUntilADate","SaveRefused"];export{t as EditStandingRule,i as EditUntilADate,n as SaveRefused,Te as __namedExportsOrder,Ie as default};
