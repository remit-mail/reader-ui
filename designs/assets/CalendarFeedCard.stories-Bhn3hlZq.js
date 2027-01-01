import{j as S}from"./iframe-AD56Mv96.js";import{C as y}from"./CalendarDetailsForm-DLqe1_GT.js";import{C as w}from"./CalendarFeedCard-CxTuVCv8.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-B9we_8_c.js";import"./circle-alert-Bo5rHl5H.js";import"./createLucideIcon-B59oU-0Y.js";import"./triangle-alert-BvnZVvgo.js";import"./x-CbrOED-o.js";import"./cn-9uPUWyqs.js";import"./button-link-DI_7Fy9u.js";import"./button-CQZoAGh1.js";import"./alert-D-Qc31Jr.js";import"./field-Dtgfc3eO.js";import"./label-DCMQuIp2.js";import"./input-DF_Z54Qk.js";import"./useTimeout-yBjmUrok.js";import"./useLabelableId-CWQraR-Z.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./useValueChanged-DtAD1_3y.js";import"./spinner-Dc5coYr8.js";import"./loader-circle-Dq9IqyMI.js";import"./trash-CRfAZrR2.js";import"./TimeZoneSelect-ChHY5lKL.js";import"./combobox-CrkyKyGc.js";import"./input-group-D81Jc0ev.js";import"./check-DNgOmhZJ.js";import"./chevron-down-TJalW0cz.js";import"./FloatingRootStore-DovCMPBO.js";import"./visuallyHidden-BI2aS7uD.js";import"./index-BhfCnihb.js";import"./with-selector-CU324WWs.js";import"./ItemIndicator-CAYfonMY.js";import"./getHighlightReason-qDOFoZg3.js";import"./stringifyLocale-BMPUsiav.js";import"./getPseudoElementBounds-Dfu7tt5e.js";import"./useScrollLock-CWDnd4AD.js";import"./scrollable-BdVRJQ9z.js";import"./usePositioner-CPTzMfe3.js";import"./calendar-route-9h_m33MV.js";import"./client.gen-84yaupxO.js";import"./error-banner-context-Bltqi20m.js";import"./bug-report-Cpj-U-AF.js";import"./client-error-beacon-7ByDG_p0.js";import"./app-info-CsR34Rhj.js";import"./network-error-DXb2C41y.js";import"./badge-C298_RRD.js";import"./card-DI6xykCw.js";import"./skeleton-C6LgtQXN.js";import"./refresh-cw-DqQVWn7R.js";import"./format-CoGNgaeh.js";const{expect:g,userEvent:A}=__STORYBOOK_MODULE_TEST__,ye={title:"Settings/Calendars/Subscription address",component:w,parameters:{layout:"padded",docs:{description:{component:`Settings › Calendars: the per-calendar subscription address (#1067). Every
state the server can put the control in, including the one moment the address
is legible and the two confirmations that take it away.`}}},args:{calendarName:"Work",mintedUrl:"",isBusy:!1,actionError:void 0,onMint:()=>{},onRevoke:()=>{},onDismissMinted:()=>{},onRetry:()=>{}}},e=Date.parse("2026-05-04T09:12:00Z"),E=Date.parse("2026-08-19T16:40:00Z"),v="webcal://mail.example.com/feeds/calendar/9Xq2mB7tK1vHs4dLpZ0rY6wJfN3aC8eQuIoT5gRbVkE.ics",a={args:{state:{status:"loading"}}},r={args:{state:{status:"absent"}}},s={args:{state:{status:"absent"},isBusy:!0}},o={args:{state:{status:"active",createdAt:e,rotatedAt:0}}},n={name:"Shared (dark)",parameters:{theme:"dark"},args:{state:{status:"active",createdAt:e,rotatedAt:0}}},i={args:{state:{status:"active",createdAt:e,rotatedAt:E}}},d={args:{state:{status:"active",createdAt:e,rotatedAt:0},mintedUrl:v}},c={name:"Address shown once (dark)",parameters:{theme:"dark"},args:{state:{status:"active",createdAt:e,rotatedAt:0},mintedUrl:v}},m={args:{state:{status:"active",createdAt:e,rotatedAt:0}},play:async({canvas:t})=>{await A.click(t.getByRole("button",{name:"Replace address"})),await g(t.getByRole("button",{name:"Cancel"})).toHaveFocus()}},p={args:{state:{status:"active",createdAt:e,rotatedAt:0}},play:async({canvas:t})=>{await A.click(t.getByRole("button",{name:"Stop sharing"})),await g(t.getByRole("button",{name:"Cancel"})).toHaveFocus()}},u={args:{state:{status:"absent"},actionError:new Error("Calendar not found")}},l={args:{state:{status:"unreadable",error:new Error("Service unavailable")}}},h={args:{state:{status:"active",createdAt:e,rotatedAt:0},details:S.jsx(y,{calendarName:"Work",timezone:"Europe/Amsterdam",isBusy:!1,problem:"",onSave:()=>{},onDelete:()=>{}})}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "loading"
    }
  }
}`,...a.parameters?.docs?.source},description:{story:"The read is still out — no control has an answer to draw yet.",...a.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "absent"
    }
  }
}`,...r.parameters?.docs?.source},description:{story:"Not shared. The one control creates the address, and says what it is.",...r.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "absent"
    },
    isBusy: true
  }
}`,...s.parameters?.docs?.source},description:{story:"The create is in flight.",...s.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "active",
      createdAt: CREATED,
      rotatedAt: 0
    }
  }
}`,...o.parameters?.docs?.source},description:{story:"Shared, on an address that has never been replaced.",...o.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  name: "Shared (dark)",
  parameters: {
    theme: "dark"
  },
  args: {
    state: {
      status: "active",
      createdAt: CREATED,
      rotatedAt: 0
    }
  }
}`,...n.parameters?.docs?.source},description:{story:"Shared, on the dark theme.",...n.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "active",
      createdAt: CREATED,
      rotatedAt: ROTATED
    }
  }
}`,...i.parameters?.docs?.source},description:{story:"Shared on an address that has been replaced since it was first created.",...i.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "active",
      createdAt: CREATED,
      rotatedAt: 0
    },
    mintedUrl: ADDRESS
  }
}`,...d.parameters?.docs?.source},description:{story:`The one moment the address is readable: straight after the write that minted
it. It is not stored in the clear, so nothing can show it again.`,...d.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  name: "Address shown once (dark)",
  parameters: {
    theme: "dark"
  },
  args: {
    state: {
      status: "active",
      createdAt: CREATED,
      rotatedAt: 0
    },
    mintedUrl: ADDRESS
  }
}`,...c.parameters?.docs?.source},description:{story:"The same, on the dark theme.",...c.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "active",
      createdAt: CREATED,
      rotatedAt: 0
    }
  },
  play: async ({
    canvas
  }) => {
    await userEvent.click(canvas.getByRole("button", {
      name: "Replace address"
    }));
    await expect(canvas.getByRole("button", {
      name: "Cancel"
    })).toHaveFocus();
  }
}`,...m.parameters?.docs?.source},description:{story:"Replacing the address warns that the current one stops working.",...m.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "active",
      createdAt: CREATED,
      rotatedAt: 0
    }
  },
  play: async ({
    canvas
  }) => {
    await userEvent.click(canvas.getByRole("button", {
      name: "Stop sharing"
    }));
    await expect(canvas.getByRole("button", {
      name: "Cancel"
    })).toHaveFocus();
  }
}`,...p.parameters?.docs?.source},description:{story:"Revoking says the address stops working immediately.",...p.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "absent"
    },
    actionError: new Error("Calendar not found")
  }
}`,...u.parameters?.docs?.source},description:{story:"The write was refused. The card says so where the button is.",...u.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "unreadable",
      error: new Error("Service unavailable")
    }
  }
}`,...l.parameters?.docs?.source},description:{story:`The read itself failed. Not drawn as "not shared": a calendar the server
would not answer for may well be shared with somebody right now.`,...l.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "active",
      createdAt: CREATED,
      rotatedAt: 0
    },
    details: <CalendarDetailsForm calendarName="Work" timezone="Europe/Amsterdam" isBusy={false} problem="" onSave={() => undefined} onDelete={() => undefined} />
  }
}`,...h.parameters?.docs?.source},description:{story:"The whole card as the settings page draws it: details above the address.",...h.parameters?.docs?.description}}};const we=["Loading","NotShared","Creating","Shared","SharedDark","SharedAfterRotation","AddressShownOnce","AddressShownOnceDark","RotateConfirm","RevokeConfirm","WriteRefused","Unreadable","WithDetails"];export{d as AddressShownOnce,c as AddressShownOnceDark,s as Creating,a as Loading,r as NotShared,p as RevokeConfirm,m as RotateConfirm,o as Shared,i as SharedAfterRotation,n as SharedDark,l as Unreadable,h as WithDetails,u as WriteRefused,we as __namedExportsOrder,ye as default};
