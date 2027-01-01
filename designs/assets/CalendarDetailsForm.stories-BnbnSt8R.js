import{j as i}from"./iframe-AD56Mv96.js";import{C as m}from"./CalendarDetailsForm-DLqe1_GT.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-B9we_8_c.js";import"./circle-alert-Bo5rHl5H.js";import"./createLucideIcon-B59oU-0Y.js";import"./triangle-alert-BvnZVvgo.js";import"./x-CbrOED-o.js";import"./cn-9uPUWyqs.js";import"./button-link-DI_7Fy9u.js";import"./button-CQZoAGh1.js";import"./alert-D-Qc31Jr.js";import"./field-Dtgfc3eO.js";import"./label-DCMQuIp2.js";import"./input-DF_Z54Qk.js";import"./useTimeout-yBjmUrok.js";import"./useLabelableId-CWQraR-Z.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./useValueChanged-DtAD1_3y.js";import"./spinner-Dc5coYr8.js";import"./loader-circle-Dq9IqyMI.js";import"./trash-CRfAZrR2.js";import"./TimeZoneSelect-ChHY5lKL.js";import"./combobox-CrkyKyGc.js";import"./input-group-D81Jc0ev.js";import"./check-DNgOmhZJ.js";import"./chevron-down-TJalW0cz.js";import"./FloatingRootStore-DovCMPBO.js";import"./visuallyHidden-BI2aS7uD.js";import"./index-BhfCnihb.js";import"./with-selector-CU324WWs.js";import"./ItemIndicator-CAYfonMY.js";import"./getHighlightReason-qDOFoZg3.js";import"./stringifyLocale-BMPUsiav.js";import"./getPseudoElementBounds-Dfu7tt5e.js";import"./useScrollLock-CWDnd4AD.js";import"./scrollable-BdVRJQ9z.js";import"./usePositioner-CPTzMfe3.js";import"./calendar-route-9h_m33MV.js";import"./client.gen-84yaupxO.js";import"./error-banner-context-Bltqi20m.js";import"./bug-report-Cpj-U-AF.js";import"./client-error-beacon-7ByDG_p0.js";import"./app-info-CsR34Rhj.js";import"./network-error-DXb2C41y.js";const{expect:c,userEvent:p}=__STORYBOOK_MODULE_TEST__,te={title:"Settings/Calendars/Calendar details",component:m,parameters:{layout:"padded",docs:{description:{component:`Settings › Calendars: one calendar's name and zone, and deleting it. Every
state the server can leave the form in, including its refusal to delete the
default calendar.`}}},args:{calendarName:"Work",timezone:"Europe/Amsterdam",isBusy:!1,problem:"",onSave:()=>{},onDelete:()=>{}},render:s=>i.jsx("div",{className:"max-w-xl",children:i.jsx(m,{...s})})},n={},e={args:{timezone:""}},r={args:{isBusy:!0}},t={args:{calendarName:"Default",problem:'"default" is the calendar this account files events into and cannot be removed'}},a={play:async({canvas:s})=>{await p.click(s.getByRole("button",{name:"Delete calendar"})),await c(s.getByRole("button",{name:"Cancel"})).toHaveFocus()}},o={parameters:{theme:"dark"}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:"{}",...n.parameters?.docs?.source}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
}`,...t.parameters?.docs?.source},description:{story:"The server refused to delete the default calendar, in its own words.",...t.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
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
}`,...a.parameters?.docs?.source},description:{story:"Deleting asks first, because every event in the calendar goes with it.",...a.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  parameters: {
    theme: "dark"
  }
}`,...o.parameters?.docs?.source},description:{story:"The same form on the dark theme.",...o.parameters?.docs?.description}}};const ae=["Default","Unzoned","Busy","DeleteRefused","DeleteConfirm","Dark"];export{r as Busy,o as Dark,n as Default,a as DeleteConfirm,t as DeleteRefused,e as Unzoned,ae as __namedExportsOrder,te as default};
