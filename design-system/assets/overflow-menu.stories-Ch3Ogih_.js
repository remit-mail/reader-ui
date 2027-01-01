import{j as e}from"./iframe-wrmODriB.js";import{u as f}from"./overlay-scope-CbKwjTvH.js";import{B as v}from"./button-C3pL_-zL.js";import{D as k,a as x,b as M,e as w,g as E,h as R,i as S}from"./dropdown-menu-qqZqVT7a.js";import{E as B}from"./ellipsis-vertical-XCFdUire.js";import{T as g}from"./tag-Eol218mL.js";import{M as F}from"./mail-open-DxJRKuqu.js";import"./preload-helper-PPVm8Dsz.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./index-BFE4cMjq.js";import"./cn-9uPUWyqs.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./chevron-right-CpQ_qf9R.js";import"./createLucideIcon-r-G-k1tZ.js";import"./check-C2zXITCu.js";import"./useTimeout-CCzm40A2.js";import"./useOnMount-Cq9AWpC8.js";import"./FloatingRootStore-BA21whmY.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./reason-parts-_Kal8T7D.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./DirectionContext-CdUgSuM5.js";import"./useOpenInteractionType-CBpKvQii.js";import"./useValueChanged-BhDj7db-.js";import"./getHighlightReason-5KoF8IGt.js";import"./store-BBjBW6EH.js";import"./getPseudoElementBounds-BW5tcosR.js";import"./useScrollLock-Cejt4QBI.js";import"./CompositeList-CNNy3XjV.js";import"./safePolygon-DBfXBePb.js";import"./CompositeItem-C6HWb6GF.js";import"./useCompositeItem-DZwW_5ck.js";import"./usePopupHandleStore-D8BtvUq6.js";import"./inertValue-BmLeUZ14.js";import"./usePositioner-CW6GjuD9.js";import"./ToolbarRootContext-DT2Fq9n9.js";import"./composite-DDjo2qYd.js";import"./useControlled-DINU6rKk.js";function b({label:t,icon:s=e.jsx(B,{className:"size-5"}),items:c=[],children:y}){const h=f("overflow-menu");return c.length===0&&!y?null:e.jsxs(k,{...h,children:[e.jsx(x,{render:e.jsx(v,{variant:"ghost","aria-label":t,className:"size-11 shrink-0 text-muted-foreground"}),children:s}),e.jsxs(M,{align:"end",className:"w-auto min-w-44 [&_[role=menuitem]]:min-h-11 desktop:[&_[role=menuitem]]:min-h-8",children:[c.map(u=>e.jsxs(w,{onClick:u.onSelect,children:[u.icon,u.label]},u.key)),y]})]})}b.__docgenInfo={description:`The secondary actions of a bar, behind one icon button. Renders nothing when
it has nothing to offer.`,methods:[],displayName:"OverflowMenu",props:{label:{required:!0,tsType:{name:"string"},description:"Names the trigger, which shows only an icon."},icon:{required:!1,tsType:{name:"ReactNode"},description:"",defaultValue:{value:'<EllipsisVertical className="size-5" />',computed:!1}},items:{required:!1,tsType:{name:"Array",elements:[{name:"OverflowMenuItem"}],raw:"OverflowMenuItem[]"},description:"",defaultValue:{value:"[]",computed:!1}},children:{required:!1,tsType:{name:"ReactNode"},description:"Rows below the items, such as a submenu."}}};const{expect:o,screen:a,userEvent:r,waitFor:n}=__STORYBOOK_MODULE_TEST__,D={key:"read",label:"Mark read",icon:e.jsx(F,{}),onSelect:()=>{}},ve={title:"Overlays/Overflow menu",component:b,decorators:[t=>e.jsx("div",{className:"flex justify-end",children:e.jsx(t,{})})],args:{label:"More actions",items:[D]},play:async()=>{await r.click(a.getByRole("button",{name:"More actions"}))}},T={globals:{viewport:{value:"mobile"}}},i={args:{children:e.jsxs(E,{children:[e.jsxs(R,{children:[e.jsx(g,{}),"Apply label"]}),e.jsxs(S,{children:[e.jsx(w,{children:"Work"}),e.jsx(w,{children:"Receipts"})]})]})}},p={...T,...i},m={...i,play:async()=>{const t=a.getByRole("button",{name:"More actions"});await r.click(t);const s=await a.findByRole("menuitem",{name:"Apply label"});await n(()=>o(a.getByRole("menu")).toContainElement(document.activeElement)),await r.keyboard("{End}"),await n(()=>o(s).toHaveFocus()),await r.keyboard("{ArrowRight}");const c=await a.findByRole("menuitem",{name:"Work"});await n(()=>o(c).toHaveFocus()),await r.keyboard("{Escape}"),await n(()=>o(c).not.toBeInTheDocument()),await n(()=>o(s).toHaveFocus()),await r.keyboard("{Escape}"),await n(()=>o(a.queryByRole("menu")).toBeNull()),await n(()=>o(t).toHaveFocus())}},l={args:{items:Array.from({length:24},(t,s)=>({key:`label-${s}`,label:`Label ${s+1}`,icon:e.jsx(g,{}),onSelect:()=>{}}))}},d={play:async()=>{const t=a.getByRole("button",{name:"More actions"});await r.click(t),await a.findByRole("menu"),await r.keyboard("{Escape}"),await n(()=>o(a.queryByRole("menu")).toBeNull()),await n(()=>o(t).toHaveFocus())}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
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
}`,...p.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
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
}`,...m.parameters?.docs?.source},description:{story:"Escape goes back one menu at a time.",...m.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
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
}`,...l.parameters?.docs?.source},description:{story:"A list longer than the screen scrolls inside the menu.",...l.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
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
}`,...d.parameters?.docs?.source}}};const ke=["WithSubmenu","WithSubmenuPhone","EscapeLeavesSubmenuFirst","ManyItems","EscapeReturnsFocus"];export{m as EscapeLeavesSubmenuFirst,d as EscapeReturnsFocus,l as ManyItems,i as WithSubmenu,p as WithSubmenuPhone,ke as __namedExportsOrder,ve as default};
