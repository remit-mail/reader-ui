import{j as n}from"./iframe-wrmODriB.js";import{u as f}from"./overlay-scope-CbKwjTvH.js";import{S as B}from"./sender-avatar-DI4QIa4_.js";import{B as E}from"./button-C3pL_-zL.js";import{D as O,a as j,b as k,c as A,d as R,e as b}from"./dropdown-menu-qqZqVT7a.js";import{c as F}from"./createLucideIcon-r-G-k1tZ.js";import{S as N}from"./shield-check-zqj4_f-3.js";import"./preload-helper-PPVm8Dsz.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./avatar-DJohDZqT.js";import"./cn-9uPUWyqs.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./useTimeout-CCzm40A2.js";import"./useOnMount-Cq9AWpC8.js";import"./index-BFE4cMjq.js";import"./useButton-4f5BQkbv.js";import"./chevron-right-CpQ_qf9R.js";import"./check-C2zXITCu.js";import"./FloatingRootStore-BA21whmY.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./reason-parts-_Kal8T7D.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./DirectionContext-CdUgSuM5.js";import"./useOpenInteractionType-CBpKvQii.js";import"./useValueChanged-BhDj7db-.js";import"./getHighlightReason-5KoF8IGt.js";import"./store-BBjBW6EH.js";import"./getPseudoElementBounds-BW5tcosR.js";import"./useScrollLock-Cejt4QBI.js";import"./CompositeList-CNNy3XjV.js";import"./safePolygon-DBfXBePb.js";import"./CompositeItem-C6HWb6GF.js";import"./useCompositeItem-DZwW_5ck.js";import"./usePopupHandleStore-D8BtvUq6.js";import"./inertValue-BmLeUZ14.js";import"./usePositioner-CW6GjuD9.js";import"./ToolbarRootContext-DT2Fq9n9.js";import"./composite-DDjo2qYd.js";import"./useControlled-DINU6rKk.js";const h={name:"log-out",size:24,node:[["path",{d:"m16 17 5-5-5-5",key:"1bji2h"}],["path",{d:"M21 12H9",key:"dn1m92"}],["path",{d:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",key:"1uf3rs"}]]};h.node;const D=F(h);function p({email:e,sections:o=[],onOpenSection:r,onSignOut:a}){const u=f("account-menu");return n.jsxs(O,{...u,children:[n.jsx(j,{render:n.jsx(E,{variant:"ghost","aria-label":"Account",className:"size-11"}),children:n.jsx(B,{name:e??"Account"})}),n.jsxs(k,{align:"end",className:"w-auto max-w-72 min-w-44 [&_[role=menuitem]]:min-h-11 desktop:[&_[role=menuitem]]:min-h-8",children:[e&&n.jsx(A,{children:n.jsx(R,{className:"truncate",title:e,"data-testid":"account-menu-email",children:e})}),o.map(m=>n.jsxs(b,{onClick:()=>r?.(m.id),children:[m.icon,m.label]},m.id)),n.jsxs(b,{onClick:a,children:[n.jsx(D,{}),"Sign out"]})]})]})}p.__docgenInfo={description:"",methods:[],displayName:"AccountMenu",props:{email:{required:!0,tsType:{name:"union",raw:"string | null",elements:[{name:"string"},{name:"null"}]},description:""},sections:{required:!1,tsType:{name:"Array",elements:[{name:"AccountMenuSection"}],raw:"AccountMenuSection[]"},description:"",defaultValue:{value:"[]",computed:!1}},onOpenSection:{required:!1,tsType:{name:"signature",type:"function",raw:"(id: string) => void",signature:{arguments:[{type:{name:"string"},name:"id"}],return:{name:"void"}}},description:""},onSignOut:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""}}};const{expect:t,fn:x,userEvent:i,waitFor:s,within:c}=__STORYBOOK_MODULE_TEST__,S="info@example.com",fe={title:"Design System/Auth/AccountMenu",component:p,parameters:{layout:"padded"},args:{email:S,onSignOut:()=>{}},render:e=>n.jsx("div",{className:"flex h-48 justify-end p-4",children:n.jsx(p,{...e})})},l={},d={play:async({canvasElement:e})=>{const o=c(e);await i.click(o.getByRole("button",{name:"Account"}));const r=c(e.ownerDocument.body),a=await r.findByRole("menuitem",{name:"Sign out"});await s(()=>t(a).toBeVisible()),await t(r.getByTestId("account-menu-email")).toHaveTextContent(S)}},g={args:{sections:[{id:"security",label:"Security",icon:n.jsx(N,{className:"size-4"})}],onOpenSection:x()},play:async({canvasElement:e})=>{const o=c(e);await i.click(o.getByRole("button",{name:"Account"}));const a=await c(e.ownerDocument.body).findByRole("menuitem",{name:"Security"});await s(()=>t(a).toBeVisible())}},w={args:{email:null},play:async({canvasElement:e})=>{const o=c(e);await i.click(o.getByRole("button",{name:"Account"}));const r=c(e.ownerDocument.body),a=await r.findByRole("menuitem",{name:"Sign out"});await s(()=>t(a).toBeVisible()),await t(r.queryByTestId("account-menu-email")).toBeNull()}},y={args:{onSignOut:x()},render:e=>n.jsxs("div",{className:"flex h-48 items-start justify-end gap-2 p-4",children:[n.jsx(p,{...e}),n.jsx("button",{type:"button",children:"After the menu"})]}),play:async({args:e,canvasElement:o})=>{const r=c(o),a=c(o.ownerDocument.body),u=r.getByRole("button",{name:"Account"});await i.tab(),await t(u).toHaveFocus(),await i.keyboard("{Enter}");const m=await a.findByRole("menuitem",{name:"Sign out"});await s(()=>t(m).toHaveFocus()),await i.keyboard("{Escape}"),await s(()=>t(a.queryByRole("menuitem")).toBeNull()),await s(()=>t(u).toHaveFocus()),await i.keyboard("{Enter}"),await s(()=>t(a.getByRole("menuitem",{name:"Sign out"})).toHaveFocus()),await i.keyboard("{Enter}"),await t(e.onSignOut).toHaveBeenCalledOnce(),await s(()=>t(u).toHaveFocus())}},v={render:e=>n.jsxs("header",{className:"flex h-10 shrink-0 items-center gap-1 border-b border-border bg-card px-3",children:[n.jsx("div",{className:"flex-1"}),n.jsx(p,{...e})]})};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:"{}",...l.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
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
}`,...d.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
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
}`,...g.parameters?.docs?.source}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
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
}`,...w.parameters?.docs?.source}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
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
}`,...y.parameters?.docs?.source}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  render: args => <header className="flex h-10 shrink-0 items-center gap-1 border-b border-border bg-card px-3">
            <div className="flex-1" />
            <AccountMenu {...args} />
        </header>
}`,...v.parameters?.docs?.source}}};const Be=["Closed","Open","WithSection","NoEmail","KeyboardReachesSignOut","InTopBar"];export{l as Closed,v as InTopBar,y as KeyboardReachesSignOut,w as NoEmail,d as Open,g as WithSection,Be as __namedExportsOrder,fe as default};
