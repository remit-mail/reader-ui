import{j as a}from"./iframe-CupnK-LR.js";import{S as x}from"./shield-check-CR96jUgD.js";import{A as w}from"./account-menu-B-Lj_cRF.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-DFQQEYhr.js";import"./log-out-BnmdHGXd.js";import"./overlay-scope-CKKTfPOi.js";import"./layout-breakpoints-BWoFgwen.js";import"./sender-avatar-BdEYjS5N.js";import"./avatar-DLrUXdg2.js";import"./cn-9uPUWyqs.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./dropdown-menu-By3CdKIy.js";import"./chevron-right-oASp2gMu.js";import"./check-DbeHJhw9.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./with-selector-CL8YL9tX.js";import"./DirectionContext-ABOZY7Yp.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./useValueChanged-CsFUmF2L.js";import"./getHighlightReason-ot-jRl5L.js";import"./store-BXstjXp3.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./safePolygon-DR6j7AzV.js";import"./useCompositeItem-B0qzefNb.js";import"./usePopupHandleStore-CBeZlPoY.js";import"./inertValue-C8JTnffY.js";import"./usePositioner-JS2Owmnx.js";import"./ToolbarRootContext-DDZwDPeM.js";import"./composite-f_NqReR6.js";import"./useControlled-B6t5pF-q.js";const{expect:t,fn:b,userEvent:i,waitFor:s,within:c}=__STORYBOOK_MODULE_TEST__,v="info@example.com",le={title:"Design System/Auth/AccountMenu",component:w,parameters:{layout:"padded"},args:{email:v,onSignOut:()=>{}},render:e=>a.jsx("div",{className:"flex h-48 justify-end p-4",children:a.jsx(w,{...e})})},m={},u={play:async({canvasElement:e})=>{const o=c(e);await i.click(o.getByRole("button",{name:"Account"}));const r=c(e.ownerDocument.body),n=await r.findByRole("menuitem",{name:"Sign out"});await s(()=>t(n).toBeVisible()),await t(r.getByTestId("account-menu-email")).toHaveTextContent(v)}},p={args:{sections:[{id:"security",label:"Security",icon:a.jsx(x,{className:"size-4"})}],onOpenSection:b()},play:async({canvasElement:e})=>{const o=c(e);await i.click(o.getByRole("button",{name:"Account"}));const n=await c(e.ownerDocument.body).findByRole("menuitem",{name:"Security"});await s(()=>t(n).toBeVisible())}},l={args:{email:null},play:async({canvasElement:e})=>{const o=c(e);await i.click(o.getByRole("button",{name:"Account"}));const r=c(e.ownerDocument.body),n=await r.findByRole("menuitem",{name:"Sign out"});await s(()=>t(n).toBeVisible()),await t(r.queryByTestId("account-menu-email")).toBeNull()}},d={args:{onSignOut:b()},render:e=>a.jsxs("div",{className:"flex h-48 items-start justify-end gap-2 p-4",children:[a.jsx(w,{...e}),a.jsx("button",{type:"button",children:"After the menu"})]}),play:async({args:e,canvasElement:o})=>{const r=c(o),n=c(o.ownerDocument.body),y=r.getByRole("button",{name:"Account"});await i.tab(),await t(y).toHaveFocus(),await i.keyboard("{Enter}");const B=await n.findByRole("menuitem",{name:"Sign out"});await s(()=>t(B).toHaveFocus()),await i.keyboard("{Escape}"),await s(()=>t(n.queryByRole("menuitem")).toBeNull()),await s(()=>t(y).toHaveFocus()),await i.keyboard("{Enter}"),await s(()=>t(n.getByRole("menuitem",{name:"Sign out"})).toHaveFocus()),await i.keyboard("{Enter}"),await t(e.onSignOut).toHaveBeenCalledOnce(),await s(()=>t(y).toHaveFocus())}},g={render:e=>a.jsxs("header",{className:"flex h-10 shrink-0 items-center gap-1 border-b border-border bg-card px-3",children:[a.jsx("div",{className:"flex-1"}),a.jsx(w,{...e})]})};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:"{}",...m.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Account"
    }));
    const page = within(canvasElement.ownerDocument.body);
    const row = await page.findByRole("menuitem", {
      name: "Sign out"
    });
    await waitFor(() => expect(row).toBeVisible());
    await expect(page.getByTestId("account-menu-email")).toHaveTextContent(EMAIL);
  }
}`,...u.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    sections: [{
      id: "security",
      label: "Security",
      icon: <ShieldCheck className="size-4" />
    }],
    onOpenSection: fn()
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Account"
    }));
    const page = within(canvasElement.ownerDocument.body);
    const row = await page.findByRole("menuitem", {
      name: "Security"
    });
    await waitFor(() => expect(row).toBeVisible());
  }
}`,...p.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    email: null
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Account"
    }));
    const page = within(canvasElement.ownerDocument.body);
    const row = await page.findByRole("menuitem", {
      name: "Sign out"
    });
    await waitFor(() => expect(row).toBeVisible());
    await expect(page.queryByTestId("account-menu-email")).toBeNull();
  }
}`,...l.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    onSignOut: fn()
  },
  render: args => <div className="flex h-48 items-start justify-end gap-2 p-4">
            <AccountMenu {...args} />
            <button type="button">After the menu</button>
        </div>,
  play: async ({
    args,
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole("button", {
      name: "Account"
    });
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    const signOut = await page.findByRole("menuitem", {
      name: "Sign out"
    });
    await waitFor(() => expect(signOut).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(page.queryByRole("menuitem")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(page.getByRole("menuitem", {
      name: "Sign out"
    })).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    await expect(args.onSignOut).toHaveBeenCalledOnce();
    await waitFor(() => expect(trigger).toHaveFocus());
  }
}`,...d.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  render: args => <header className="flex h-10 shrink-0 items-center gap-1 border-b border-border bg-card px-3">
            <div className="flex-1" />
            <AccountMenu {...args} />
        </header>
}`,...g.parameters?.docs?.source}}};const de=["Closed","Open","WithSection","NoEmail","KeyboardReachesSignOut","InTopBar"];export{m as Closed,g as InTopBar,d as KeyboardReachesSignOut,l as NoEmail,u as Open,p as WithSection,de as __namedExportsOrder,le as default};
