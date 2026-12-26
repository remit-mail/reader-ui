import{j as e}from"./iframe-CupnK-LR.js";import{M as y}from"./mail-open-1oJlejic.js";import{T as w}from"./tag-CVBZfQ6T.js";import{O as b}from"./overflow-menu-DeIXkMH9.js";import{f as g,g as h,h as k,c as d}from"./dropdown-menu-By3CdKIy.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-DFQQEYhr.js";import"./ellipsis-vertical-CvloRQnL.js";import"./overlay-scope-CKKTfPOi.js";import"./layout-breakpoints-BWoFgwen.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./cn-9uPUWyqs.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./chevron-right-oASp2gMu.js";import"./check-DbeHJhw9.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./with-selector-CL8YL9tX.js";import"./DirectionContext-ABOZY7Yp.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./useValueChanged-CsFUmF2L.js";import"./getHighlightReason-ot-jRl5L.js";import"./store-BXstjXp3.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./safePolygon-DR6j7AzV.js";import"./useCompositeItem-B0qzefNb.js";import"./usePopupHandleStore-CBeZlPoY.js";import"./inertValue-C8JTnffY.js";import"./usePositioner-JS2Owmnx.js";import"./ToolbarRootContext-DDZwDPeM.js";import"./composite-f_NqReR6.js";import"./useControlled-B6t5pF-q.js";const{expect:t,screen:a,userEvent:n,waitFor:o}=__STORYBOOK_MODULE_TEST__,E={key:"read",label:"Mark read",icon:e.jsx(y,{}),onSelect:()=>{}},le={title:"Overlays/Overflow menu",component:b,decorators:[r=>e.jsx("div",{className:"flex justify-end",children:e.jsx(r,{})})],args:{label:"More actions",items:[E]},play:async()=>{await n.click(a.getByRole("button",{name:"More actions"}))}},v={globals:{viewport:{value:"mobile"}}},i={args:{children:e.jsxs(g,{children:[e.jsxs(h,{children:[e.jsx(w,{}),"Apply label"]}),e.jsxs(k,{children:[e.jsx(d,{children:"Work"}),e.jsx(d,{children:"Receipts"})]})]})}},p={...v,...i},c={...i,play:async()=>{const r=a.getByRole("button",{name:"More actions"});await n.click(r);const s=await a.findByRole("menuitem",{name:"Apply label"});await o(()=>t(a.getByRole("menu")).toContainElement(document.activeElement)),await n.keyboard("{End}"),await o(()=>t(s).toHaveFocus()),await n.keyboard("{ArrowRight}");const l=await a.findByRole("menuitem",{name:"Work"});await o(()=>t(l).toHaveFocus()),await n.keyboard("{Escape}"),await o(()=>t(l).not.toBeInTheDocument()),await o(()=>t(s).toHaveFocus()),await n.keyboard("{Escape}"),await o(()=>t(a.queryByRole("menu")).toBeNull()),await o(()=>t(r).toHaveFocus())}},m={args:{items:Array.from({length:24},(r,s)=>({key:`label-${s}`,label:`Label ${s+1}`,icon:e.jsx(w,{}),onSelect:()=>{}}))}},u={play:async()=>{const r=a.getByRole("button",{name:"More actions"});await n.click(r),await a.findByRole("menu"),await n.keyboard("{Escape}"),await o(()=>t(a.queryByRole("menu")).toBeNull()),await o(()=>t(r).toHaveFocus())}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    children: <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                    <Tag />
                    Apply label
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                    <DropdownMenuItem>Work</DropdownMenuItem>
                    <DropdownMenuItem>Receipts</DropdownMenuItem>
                </DropdownMenuSubContent>
            </DropdownMenuSub>
  }
}`,...i.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  ...phone,
  ...WithSubmenu
}`,...p.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  ...WithSubmenu,
  play: async () => {
    const trigger = screen.getByRole("button", {
      name: "More actions"
    });
    await userEvent.click(trigger);
    const label = await screen.findByRole("menuitem", {
      name: "Apply label"
    });
    // The menu takes the focus after it opens; a key before that is lost.
    await waitFor(() => expect(screen.getByRole("menu")).toContainElement(document.activeElement as HTMLElement));
    await userEvent.keyboard("{End}");
    await waitFor(() => expect(label).toHaveFocus());
    await userEvent.keyboard("{ArrowRight}");
    const work = await screen.findByRole("menuitem", {
      name: "Work"
    });
    await waitFor(() => expect(work).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(work).not.toBeInTheDocument());
    await waitFor(() => expect(label).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  }
}`,...c.parameters?.docs?.source},description:{story:"Escape goes back one menu at a time.",...c.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    items: Array.from({
      length: 24
    }, (_, index) => ({
      key: \`label-\${index}\`,
      label: \`Label \${index + 1}\`,
      icon: <Tag />,
      onSelect: () => {}
    }))
  }
}`,...m.parameters?.docs?.source},description:{story:"A list longer than the screen scrolls inside the menu.",...m.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  play: async () => {
    const trigger = screen.getByRole("button", {
      name: "More actions"
    });
    await userEvent.click(trigger);
    await screen.findByRole("menu");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  }
}`,...u.parameters?.docs?.source}}};const de=["WithSubmenu","WithSubmenuPhone","EscapeLeavesSubmenuFirst","ManyItems","EscapeReturnsFocus"];export{c as EscapeLeavesSubmenuFirst,u as EscapeReturnsFocus,m as ManyItems,i as WithSubmenu,p as WithSubmenuPhone,de as __namedExportsOrder,le as default};
