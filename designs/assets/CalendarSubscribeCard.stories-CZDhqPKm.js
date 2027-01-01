import"./i18n-CfQuwhii.js";import{c as p,C as l}from"./CalendarSubscribeCard-t3LD0kmH.js";import"./useTranslation-fpQlfJdI.js";import"./iframe-AD56Mv96.js";import"./preload-helper-PPVm8Dsz.js";import"./client-error-beacon-7ByDG_p0.js";import"./app-info-CsR34Rhj.js";import"./network-error-DXb2C41y.js";import"./card-DI6xykCw.js";import"./cn-9uPUWyqs.js";import"./failure-alert-B9we_8_c.js";import"./circle-alert-Bo5rHl5H.js";import"./createLucideIcon-B59oU-0Y.js";import"./triangle-alert-BvnZVvgo.js";import"./x-CbrOED-o.js";import"./button-link-DI_7Fy9u.js";import"./button-CQZoAGh1.js";import"./alert-D-Qc31Jr.js";import"./field-Dtgfc3eO.js";import"./label-DCMQuIp2.js";import"./input-DF_Z54Qk.js";import"./useTimeout-yBjmUrok.js";import"./useLabelableId-CWQraR-Z.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./useValueChanged-DtAD1_3y.js";import"./useHoldUpdates-B2LrPQVz.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-DdOTyQdv.js";import"./api-DcCm-flr.js";import"./format-CoGNgaeh.js";import"./calendar-route-9h_m33MV.js";import"./folder-roles-OMVn8lW8.js";import"./with-selector-CU324WWs.js";import"./mails-DE7AuC0k.js";import"./inbox-Dx3gu1YJ.js";import"./octagon-alert-CcKu3kfA.js";import"./send-tixTdqed.js";import"./star-DnftViL-.js";import"./trash-CRfAZrR2.js";import"./folder-tree-Y07aGoe0.js";import"./client.gen-84yaupxO.js";const{expect:n,fn:m,userEvent:o,within:c}=__STORYBOOK_MODULE_TEST__,$={title:"Settings/Calendars/Subscribe to a calendar",component:l,parameters:{layout:"padded",docs:{description:{component:`Settings › Calendars: subscribing to another calendar's read-only iCal
address (#1261). The server reads the feed before creating anything, so a
refusal means nothing was added.`}}},args:{isBusy:!1,error:void 0,onSubscribe:m()},beforeEach:p},a={globals:{viewport:{value:"desktop",isRotated:!1}},play:async({canvasElement:s,args:i})=>{const e=c(s);await n(e.getByRole("link",{name:"Google Calendar"})).toHaveAttribute("href","https://calendar.google.com/"),await o.click(e.getByRole("button",{name:"Subscribe"})),await n(e.getByLabelText("Calendar address")).toHaveFocus(),await n(i.onSubscribe).not.toHaveBeenCalled()}},t={play:async({canvasElement:s,args:i})=>{const e=c(s);await o.type(e.getByLabelText("Calendar name"),"Harbour rota"),await o.type(e.getByLabelText("Calendar address"),"webcal://calendar.example/harbour/basic.ics"),await o.click(e.getByRole("button",{name:"Subscribe"})),await n(i.onSubscribe).toHaveBeenCalledWith({displayName:"Harbour rota",url:"webcal://calendar.example/harbour/basic.ics"})}},r={args:{isBusy:!0}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "desktop",
      isRotated: false
    }
  },
  play: async ({
    canvasElement,
    args
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("link", {
      name: "Google Calendar"
    })).toHaveAttribute("href", "https://calendar.google.com/");
    await userEvent.click(canvas.getByRole("button", {
      name: "Subscribe"
    }));
    await expect(canvas.getByLabelText("Calendar address")).toHaveFocus();
    await expect(args.onSubscribe).not.toHaveBeenCalled();
  }
}`,...a.parameters?.docs?.source},description:{story:"Empty: the browser itself points at the field that is missing.",...a.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement,
    args
  }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText("Calendar name"), "Harbour rota");
    await userEvent.type(canvas.getByLabelText("Calendar address"), "webcal://calendar.example/harbour/basic.ics");
    await userEvent.click(canvas.getByRole("button", {
      name: "Subscribe"
    }));
    await expect(args.onSubscribe).toHaveBeenCalledWith({
      displayName: "Harbour rota",
      url: "webcal://calendar.example/harbour/basic.ics"
    });
  }
}`,...t.parameters?.docs?.source},description:{story:"Filled in and sent.",...t.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    isBusy: true
  }
}`,...r.parameters?.docs?.source},description:{story:"The feed is being read.",...r.parameters?.docs?.description}}};const ee=["Empty","Filled","Subscribing"];export{a as Empty,t as Filled,r as Subscribing,ee as __namedExportsOrder,$ as default};
