import{j as n}from"./iframe-CupnK-LR.js";import{C as m}from"./CalendarDetailsForm-Dcak1pne.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./confirm-action-BNh3LuG1.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./input-DrBwMY7X.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./useValueChanged-CsFUmF2L.js";import"./reason-parts-FpouY41m.js";import"./spinner-dlqP9a-N.js";import"./loader-circle-CY2Txv76.js";import"./trash-PLN4anYc.js";import"./TimeZoneSelect-CraWi2lY.js";import"./time-zone-combobox-fxiFsOF9.js";import"./combobox-DLSHeyDg.js";import"./input-group-BMNfQXvW.js";import"./check-DbeHJhw9.js";import"./chevron-down-O21KVgeM.js";import"./useControlled-B6t5pF-q.js";import"./ItemIndicator-BC0-MIHU.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./with-selector-CL8YL9tX.js";import"./getHighlightReason-ot-jRl5L.js";import"./stringifyLocale-BMPUsiav.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./scrollable-CA3ZeeTv.js";import"./DirectionContext-ABOZY7Yp.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./inertValue-C8JTnffY.js";import"./usePositioner-JS2Owmnx.js";import"./calendar-route-CTRhbI8B.js";import"./calendar-range-z7Cy7o0V.js";import"./client.gen-84yaupxO.js";const{expect:p,userEvent:c}=__STORYBOOK_MODULE_TEST__,ue={title:"Playground/Shipped/Settings/Calendars/Calendar details",component:m,parameters:{layout:"padded",docs:{description:{component:`Settings › Calendars: one calendar's name and zone, and deleting it. Every
state the server can leave the form in, including its refusal to delete the
default calendar.`}}},args:{calendarName:"Work",timezone:"Europe/Amsterdam",isBusy:!1,problem:"",onSave:()=>{},onDelete:()=>{}},render:s=>n.jsx("div",{className:"max-w-xl",children:n.jsx(m,{...s})})},i={},e={args:{timezone:""}},r={args:{isBusy:!0}},t={args:{calendarName:"Default",problem:'"default" is the calendar this account files events into and cannot be removed'}},o={play:async({canvas:s})=>{await c.click(s.getByRole("button",{name:"Delete calendar"})),await p(s.getByRole("button",{name:"Cancel"})).toHaveFocus()}},a={parameters:{theme:"dark"}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:"{}",...i.parameters?.docs?.source}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    timezone: ""
  }
}`,...e.parameters?.docs?.source},description:{story:"No zone of its own, which reads as UTC.",...e.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    isBusy: true
  }
}`,...r.parameters?.docs?.source},description:{story:"A save or delete is out; every control waits.",...r.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    calendarName: "Default",
    problem: '"default" is the calendar this account files events into and cannot be removed'
  }
}`,...t.parameters?.docs?.source},description:{story:"The server refused to delete the default calendar, in its own words.",...t.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvas
  }) => {
    await userEvent.click(canvas.getByRole("button", {
      name: "Delete calendar"
    }));
    await expect(canvas.getByRole("button", {
      name: "Cancel"
    })).toHaveFocus();
  }
}`,...o.parameters?.docs?.source},description:{story:"Deleting asks first, because every event in the calendar goes with it.",...o.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  parameters: {
    theme: "dark"
  }
}`,...a.parameters?.docs?.source},description:{story:"The same form on the dark theme.",...a.parameters?.docs?.description}}};const fe=["Default","Unzoned","Busy","DeleteRefused","DeleteConfirm","Dark"];export{r as Busy,a as Dark,i as Default,o as DeleteConfirm,t as DeleteRefused,e as Unzoned,fe as __namedExportsOrder,ue as default};
