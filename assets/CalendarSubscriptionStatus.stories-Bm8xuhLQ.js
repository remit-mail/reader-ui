import{j as i}from"./iframe-CupnK-LR.js";import{C as p,d as m}from"./card-Bj8V9Vm_.js";import"./i18n-YoZI7wqN.js";import{C as l}from"./CalendarSubscriptionStatus-DhSRFVep.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./session-CDRfs6rC.js";import"./network-error-DXb2C41y.js";import"./app-info-DRgg97cV.js";import"./useTranslation-C-u6fwGB.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./badge-BS4pm0_1.js";import"./format-Dt3FAV2-.js";import"./enums-DnN4MaBU.js";const{expect:c,fn:u,within:d}=__STORYBOOK_MODULE_TEST__,U={title:"Playground/Shipped/Settings/Calendars/Subscribed calendar",component:l,parameters:{layout:"padded",docs:{description:{component:`Settings › Calendars: a calendar subscribed to a feed (#1261). The address is
never drawn in full, since for Google it is the whole credential; its host
is enough to recognise it.`}}},decorators:[e=>i.jsx(p,{className:"max-w-xl",children:i.jsx(m,{children:i.jsx(e,{})})})],args:{calendarName:"Harbour rota",subscriptionUrl:"https://calendar.google.com/calendar/ical/harbour%40example.com/private-5f1c0ffee/basic.ics",enabled:!0,fetchedAt:Date.parse("2026-09-25T08:15:00Z"),error:"",isBusy:!1,actionError:void 0,onSetEnabled:u()}},a={play:async({canvasElement:e})=>{const n=d(e);await c(n.getByText(/Read-only, from calendar\.google\.com/)).toBeVisible(),await c(e.textContent).not.toContain("private-5f1c0ffee")}},r={args:{error:"the feed answered HTTP 404"},play:async({canvasElement:e})=>{const n=d(e);await c(n.getByRole("alert")).toHaveTextContent("the feed answered HTTP 404")}},t={args:{enabled:!1}},s={name:"Paused (dark)",parameters:{theme:"dark"},args:{enabled:!1,error:"the feed answered HTTP 410"}},o={args:{fetchedAt:0}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Read-only, from calendar\\.google\\.com/)).toBeVisible();
    await expect(canvasElement.textContent).not.toContain("private-5f1c0ffee");
  }
}`,...a.parameters?.docs?.source},description:{story:"Only the host of its address is named.",...a.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    error: "the feed answered HTTP 404"
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent("the feed answered HTTP 404");
  }
}`,...r.parameters?.docs?.source},description:{story:"The last refresh failed. The events already stored stay.",...r.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    enabled: false
  }
}`,...t.parameters?.docs?.source},description:{story:"Updates paused. Nothing was removed.",...t.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  name: "Paused (dark)",
  parameters: {
    theme: "dark"
  },
  args: {
    enabled: false,
    error: "the feed answered HTTP 410"
  }
}`,...s.parameters?.docs?.source},description:{story:"Paused, on the dark theme.",...s.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    fetchedAt: 0
  }
}`,...o.parameters?.docs?.source},description:{story:"Never fetched successfully yet.",...o.parameters?.docs?.description}}};const V=["Live","Failing","Paused","PausedDark","NeverFetched"];export{r as Failing,a as Live,o as NeverFetched,t as Paused,s as PausedDark,V as __namedExportsOrder,U as default};
