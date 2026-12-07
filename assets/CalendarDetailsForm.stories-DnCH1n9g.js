import{j as i}from"./iframe-DcQUd8TX.js";import{C as c}from"./CalendarDetailsForm-DpszqUUM.js";import"./preload-helper-PPVm8Dsz.js";import"./banner-CoytLFwF.js";import"./x-BQ0EIaQU.js";import"./createLucideIcon-cebxmw7o.js";import"./cn-IyxL_b2c.js";import"./button-BBLZgXZ0.js";import"./confirm-dialog-DjpN6BSD.js";import"./overlay-scope-CzL74yMH.js";import"./keymap-dispatch-DTaqnLKC.js";import"./use-modal-focus-DCx9g8B5.js";import"./dialog-backdrop-vq31R1vt.js";import"./input-5ojh7mnW.js";import"./trash-zoajb397.js";import"./TimeZoneSelect-Cm-Vjw3H.js";import"./select-CxpMJ3Ju.js";import"./chevron-down-f5ORy7GY.js";import"./window-d5CweQa1.js";import"./schemas-KRodOHJj.js";import"./instance-DcbrR06W.js";import"./client.gen-84yaupxO.js";import"./app-info-OFg2FO6R.js";import"./session-ClJxbk7y.js";import"./request-breadcrumbs-BxaLaPz5.js";import"./pwa-update-D9VZHS8J.js";const F={title:"Playground/Shipped/Settings/Calendars/Calendar details",component:c,parameters:{layout:"padded",docs:{description:{component:`Settings › Calendars: one calendar's name and zone, and deleting it. Every
state the server can leave the form in, including its refusal to delete the
default calendar.`}}},args:{calendarName:"Work",timezone:"Europe/Amsterdam",isBusy:!1,problem:"",onSave:()=>{},onDelete:()=>{}},render:n=>i.jsx("div",{className:"max-w-xl",children:i.jsx(c,{...n})})},s={},e={args:{timezone:""}},r={args:{isBusy:!0}},t={args:{calendarName:"Default",problem:'"default" is the calendar this account files events into and cannot be removed'}},a={play:async({canvasElement:n})=>{[...n.querySelectorAll("button")].find(d=>d.textContent==="Delete calendar")?.click()}},o={parameters:{theme:"dark"}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:"{}",...s.parameters?.docs?.source}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
    canvasElement
  }) => {
    const buttons = [...canvasElement.querySelectorAll("button")];
    buttons.find(button => button.textContent === "Delete calendar")?.click();
  }
}`,...a.parameters?.docs?.source},description:{story:"Deleting asks first, because every event in the calendar goes with it.",...a.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  parameters: {
    theme: "dark"
  }
}`,...o.parameters?.docs?.source},description:{story:"The same form on the dark theme.",...o.parameters?.docs?.description}}};const O=["Default","Unzoned","Busy","DeleteRefused","DeleteConfirm","Dark"];export{r as Busy,o as Dark,s as Default,a as DeleteConfirm,t as DeleteRefused,e as Unzoned,O as __namedExportsOrder,F as default};
