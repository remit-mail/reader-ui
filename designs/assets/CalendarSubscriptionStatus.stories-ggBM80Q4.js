import{j as c}from"./iframe-AD56Mv96.js";import{C as p,c as m}from"./card-DI6xykCw.js";import"./i18n-CfQuwhii.js";import{C as l}from"./CalendarSubscriptionStatus-DCJ85qq1.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./useTranslation-fpQlfJdI.js";import"./client-error-beacon-7ByDG_p0.js";import"./app-info-CsR34Rhj.js";import"./network-error-DXb2C41y.js";import"./failure-alert-B9we_8_c.js";import"./circle-alert-Bo5rHl5H.js";import"./createLucideIcon-B59oU-0Y.js";import"./triangle-alert-BvnZVvgo.js";import"./x-CbrOED-o.js";import"./button-link-DI_7Fy9u.js";import"./button-CQZoAGh1.js";import"./alert-D-Qc31Jr.js";import"./badge-C298_RRD.js";import"./format-CoGNgaeh.js";const{expect:i,fn:u,within:d}=__STORYBOOK_MODULE_TEST__,j={title:"Settings/Calendars/Subscribed calendar",component:l,parameters:{layout:"padded",docs:{description:{component:`Settings › Calendars: a calendar subscribed to a feed (#1261). The address is
never drawn in full, since for Google it is the whole credential; its host
is enough to recognise it.`}}},decorators:[e=>c.jsx(p,{className:"max-w-xl",children:c.jsx(m,{children:c.jsx(e,{})})})],args:{calendarName:"Harbour rota",subscriptionUrl:"https://calendar.google.com/calendar/ical/harbour%40example.com/private-5f1c0ffee/basic.ics",enabled:!0,fetchedAt:Date.parse("2026-09-25T08:15:00Z"),error:"",isBusy:!1,actionError:void 0,onSetEnabled:u()}},a={play:async({canvasElement:e})=>{const n=d(e);await i(n.getByText(/Read-only, from calendar\.google\.com/)).toBeVisible(),await i(e.textContent).not.toContain("private-5f1c0ffee")}},r={args:{error:"the feed answered HTTP 404"},play:async({canvasElement:e})=>{const n=d(e);await i(n.getByRole("alert")).toHaveTextContent("the feed answered HTTP 404")}},t={args:{enabled:!1}},s={name:"Paused (dark)",parameters:{theme:"dark"},args:{enabled:!1,error:"the feed answered HTTP 410"}},o={args:{fetchedAt:0}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source},description:{story:"Never fetched successfully yet.",...o.parameters?.docs?.description}}};const D=["Live","Failing","Paused","PausedDark","NeverFetched"];export{r as Failing,a as Live,o as NeverFetched,t as Paused,s as PausedDark,D as __namedExportsOrder,j as default};
