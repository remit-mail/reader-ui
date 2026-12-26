import{j as S}from"./iframe-CupnK-LR.js";import{C as y}from"./CalendarDetailsForm-Dcak1pne.js";import{C as w}from"./CalendarFeedCard-ocBtzV2I.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./confirm-action-BNh3LuG1.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./input-DrBwMY7X.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./useValueChanged-CsFUmF2L.js";import"./reason-parts-FpouY41m.js";import"./spinner-dlqP9a-N.js";import"./loader-circle-CY2Txv76.js";import"./trash-PLN4anYc.js";import"./TimeZoneSelect-CraWi2lY.js";import"./time-zone-combobox-fxiFsOF9.js";import"./combobox-DLSHeyDg.js";import"./input-group-BMNfQXvW.js";import"./check-DbeHJhw9.js";import"./chevron-down-O21KVgeM.js";import"./useControlled-B6t5pF-q.js";import"./ItemIndicator-BC0-MIHU.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./with-selector-CL8YL9tX.js";import"./getHighlightReason-ot-jRl5L.js";import"./stringifyLocale-BMPUsiav.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./scrollable-CA3ZeeTv.js";import"./DirectionContext-ABOZY7Yp.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./inertValue-C8JTnffY.js";import"./usePositioner-JS2Owmnx.js";import"./calendar-route-CTRhbI8B.js";import"./calendar-range-z7Cy7o0V.js";import"./client.gen-84yaupxO.js";import"./badge-BS4pm0_1.js";import"./card-Bj8V9Vm_.js";import"./skeleton-DjjuJm1k.js";import"./copy-Ba9LZ-4t.js";import"./refresh-cw-DU7Yt_QE.js";import"./format-Dt3FAV2-.js";import"./enums-DnN4MaBU.js";const{expect:g,userEvent:A}=__STORYBOOK_MODULE_TEST__,Ne={title:"Playground/Shipped/Settings/Calendars/Subscription address",component:w,parameters:{layout:"padded",docs:{description:{component:`Settings › Calendars: the per-calendar subscription address (#1067). Every
state the server can put the control in, including the one moment the address
is legible and the two confirmations that take it away.`}}},args:{calendarName:"Work",mintedUrl:"",isBusy:!1,actionError:void 0,onMint:()=>{},onRevoke:()=>{},onDismissMinted:()=>{},onRetry:()=>{}}},e=Date.parse("2026-05-04T09:12:00Z"),E=Date.parse("2026-08-19T16:40:00Z"),v="webcal://mail.example.com/feeds/calendar/9Xq2mB7tK1vHs4dLpZ0rY6wJfN3aC8eQuIoT5gRbVkE.ics",r={args:{state:{status:"loading"}}},a={args:{state:{status:"absent"}}},s={args:{state:{status:"absent"},isBusy:!0}},o={args:{state:{status:"active",createdAt:e,rotatedAt:0}}},n={name:"Shared (dark)",parameters:{theme:"dark"},args:{state:{status:"active",createdAt:e,rotatedAt:0}}},i={args:{state:{status:"active",createdAt:e,rotatedAt:E}}},d={args:{state:{status:"active",createdAt:e,rotatedAt:0},mintedUrl:v}},c={name:"Address shown once (dark)",parameters:{theme:"dark"},args:{state:{status:"active",createdAt:e,rotatedAt:0},mintedUrl:v}},m={args:{state:{status:"active",createdAt:e,rotatedAt:0}},play:async({canvas:t})=>{await A.click(t.getByRole("button",{name:"Replace address"})),await g(t.getByRole("button",{name:"Cancel"})).toHaveFocus()}},p={args:{state:{status:"active",createdAt:e,rotatedAt:0}},play:async({canvas:t})=>{await A.click(t.getByRole("button",{name:"Stop sharing"})),await g(t.getByRole("button",{name:"Cancel"})).toHaveFocus()}},u={args:{state:{status:"absent"},actionError:new Error("Calendar not found")}},l={args:{state:{status:"unreadable",error:new Error("Service unavailable")}}},h={args:{state:{status:"active",createdAt:e,rotatedAt:0},details:S.jsx(y,{calendarName:"Work",timezone:"Europe/Amsterdam",isBusy:!1,problem:"",onSave:()=>{},onDelete:()=>{}})}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "loading"
    }
  }
}`,...r.parameters?.docs?.source},description:{story:"The read is still out — no control has an answer to draw yet.",...r.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      status: "absent"
    }
  }
}`,...a.parameters?.docs?.source},description:{story:"Not shared. The one control creates the address, and says what it is.",...a.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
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
}`,...h.parameters?.docs?.source},description:{story:"The whole card as the settings page draws it: details above the address.",...h.parameters?.docs?.description}}};const Ue=["Loading","NotShared","Creating","Shared","SharedDark","SharedAfterRotation","AddressShownOnce","AddressShownOnceDark","RotateConfirm","RevokeConfirm","WriteRefused","Unreadable","WithDetails"];export{d as AddressShownOnce,c as AddressShownOnceDark,s as Creating,r as Loading,a as NotShared,p as RevokeConfirm,m as RotateConfirm,o as Shared,i as SharedAfterRotation,n as SharedDark,l as Unreadable,h as WithDetails,u as WriteRefused,Ue as __namedExportsOrder,Ne as default};
