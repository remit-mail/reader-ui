import{j as e,r as j}from"./iframe-CupnK-LR.js";import{A as f}from"./archive-D-ophUrp.js";import{C}from"./calendar-BEjoeIRa.js";import{I as N}from"./inbox-3JSwJdT_.js";import{M as D}from"./mail-DfVncj5I.js";import{P as M}from"./pencil-Dzbw4Lam.js";import{T as S}from"./trash-PLN4anYc.js";import{R as L}from"./RightPanel-BFk7Dsp0.js";import{S as I}from"./Sheet-KXT8gwS-.js";import{T as R}from"./TabBar-Bnh4t9X_.js";import{u as z,P as A,T as W}from"./use-long-press-D8TQBllA.js";import{W as w}from"./Wizard-BemdGgzw.js";import{B as n}from"./button-DpGhY1ZP.js";import{D as E,a as F,b as B,c as T}from"./dropdown-menu-By3CdKIy.js";import{E as k,a as O,c as _}from"./empty-Bz_4lrTG.js";import{P as H,a as G,b as U,c as q,d as Y}from"./popover-C32Zh1hS.js";import{S as J}from"./swipeable-row-ONTl6y7l.js";import{T as K,a as Q,b as $,c as V}from"./tooltip-BgcUNpFB.js";import{u as X}from"./use-swipe-navigation-D3r5otQR.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-DFQQEYhr.js";import"./pane-CLwQT48q.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./useControlled-B6t5pF-q.js";import"./DialogTitle-BkIqNdg-.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./composite-f_NqReR6.js";import"./chevron-up-BKWXEfJI.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./useValueChanged-CsFUmF2L.js";import"./usePopupHandleStore-CBeZlPoY.js";import"./panel-left-open-FJiPmSI6.js";import"./spinner-dlqP9a-N.js";import"./loader-circle-CY2Txv76.js";import"./circle-alert-CZCU8PJ6.js";import"./check-DbeHJhw9.js";import"./index-BFE4cMjq.js";import"./chevron-right-oASp2gMu.js";import"./DirectionContext-ABOZY7Yp.js";import"./getHighlightReason-ot-jRl5L.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./CompositeList-CKemDRWv.js";import"./safePolygon-DR6j7AzV.js";import"./useCompositeItem-B0qzefNb.js";import"./usePositioner-JS2Owmnx.js";import"./ToolbarRootContext-DDZwDPeM.js";const{expect:Z,within:ee}=__STORYBOOK_MODULE_TEST__,vr={title:"Layout/Fabric shell"},re=["Quarterly numbers","Lunch on Friday","Your receipt"],d={globals:{viewport:{value:"mobile"}}},oe=()=>{const[r,o]=j.useState(null);return e.jsx("div",{className:"h-dvh",children:e.jsx(W,{listTitle:"Inbox",name:"story-list",defaultListWidth:320,minListWidth:240,list:e.jsx("ul",{className:"grid gap-0.5 px-2",children:re.map(t=>e.jsx("li",{children:e.jsx("button",{type:"button","aria-current":t===r?"true":void 0,onClick:()=>o(t),className:"w-full rounded-md px-3 py-2.5 text-left text-sm hover:bg-card/70 aria-[current=true]:bg-card aria-[current=true]:shadow-soft",children:t})},t))}),item:r&&e.jsxs("article",{className:"grid gap-3 p-4 desktop:p-8",children:[e.jsx(n,{variant:"ghost",size:"sm",className:"justify-self-start desktop:hidden",onClick:()=>o(null),children:"Inbox"}),e.jsx("h2",{className:"text-xl font-title",children:r})]}),empty:e.jsx(k,{className:"h-full",children:e.jsx(O,{children:e.jsx(_,{children:"Select a message"})})})})})},l={render:()=>e.jsx(oe,{})},m={...d,...l},p={render:()=>e.jsxs("div",{className:"@container relative h-dvh p-4",children:[e.jsx("p",{children:"The page behind the panel."}),e.jsx(L,{title:"Sender",onClose:()=>{},children:e.jsx("p",{className:"text-sm",children:"In your contacts since March."})})]})},h={...d,...p},u={...d,render:()=>e.jsxs("div",{className:"relative h-dvh p-4",children:[e.jsx("p",{children:"The page behind the sheet."}),e.jsx(I,{title:"Filter",open:!0,onClose:()=>{},children:e.jsx("p",{className:"px-2 text-sm",children:"Unread only"})})]})},te=()=>{const[r,o]=j.useState(0);return e.jsx("div",{className:"flex h-dvh flex-col",children:e.jsx(w,{title:"Add an account",steps:[{title:"Address",description:"The address you read mail on."},{title:"Review",description:"Check it, then add the account."}],activeStep:r,onStepChange:o,onExit:()=>{},finish:{label:"Add account",onFinish:()=>{}},children:e.jsxs("p",{className:"text-sm",children:["Step ",r+1]})})})},se=Array.from({length:60},(r,o)=>`Row ${o+1} of a report nobody sized the box for`),ne=()=>e.jsx("div",{className:"flex h-dvh flex-col",children:e.jsx(w,{title:"Import settings",steps:[{title:"File",description:"Pick the file to import."},{title:"Review",description:"A step that runs well past the bottom of the screen."},{title:"Folders",description:"Folders the mail server still has to make.",blockedReason:"Finish step 2 first."}],activeStep:1,onStepChange:()=>{},actions:e.jsxs(e.Fragment,{children:[e.jsx(n,{variant:"secondary",children:"Choose another file"}),e.jsx(n,{children:"Import 60 changes"})]}),children:e.jsx("ul",{className:"divide-y divide-border",children:se.map(r=>e.jsx("li",{className:"py-2 text-sm",children:r},r))})})}),s={globals:{viewport:{value:"laptopShort"}},render:()=>e.jsx(ne,{}),play:async({canvasElement:r})=>{const o=ee(r).getByRole("button",{name:"Import 60 changes"});await Z(o.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight)}},i={...s,globals:{viewport:{value:"mobileShort"}}},c={render:()=>e.jsx(te,{})},x={...d,...c},ae=()=>{const[r,o]=j.useState("Swipe, hold or pull"),{longPressProps:t}=z({onLongPress:()=>o("Held")}),[a,b]=j.useState(1),{moves:P,bind:y}=X({item:String(a),onNext:()=>b(a+1),onPrevious:a>1?()=>b(a-1):void 0});return e.jsxs("div",{className:"h-dvh",children:[e.jsx(A,{onRefresh:async()=>o("Refreshed"),children:e.jsxs("div",{className:"grid gap-3 p-4 pb-28",children:[e.jsx("p",{role:"status",children:r}),e.jsx(J,{leading:{label:"Archive",icon:f,onAct:()=>o("Archived")},trailing:{label:"Delete",icon:S,destructive:!0,onAct:()=>o("Deleted")},children:e.jsx("button",{type:"button",className:"w-full bg-card p-4 text-left",...t,children:"Swipe or hold this row"})}),e.jsx("div",{...y(),className:"overflow-hidden",children:e.jsxs("div",{ref:P,className:"rounded-md bg-card p-8",children:["Message ",a,". Swipe to the next one"]})})]})}),e.jsx(R,{className:"desktop:hidden",tabs:[{label:"Mail",icon:D,current:!0},{label:"Calendar",icon:C}],action:{label:"Compose",icon:M,onClick:()=>{}}})]})},g={...d,render:()=>e.jsx(ae,{})},v={render:()=>e.jsx(K,{children:e.jsxs("div",{className:"flex gap-3 p-4",children:[e.jsxs(E,{defaultOpen:!0,modal:!1,children:[e.jsx(F,{render:e.jsx(n,{variant:"secondary"}),children:"Actions"}),e.jsxs(B,{children:[e.jsxs(T,{children:[e.jsx(f,{})," Archive"]}),e.jsxs(T,{variant:"destructive",children:[e.jsx(S,{})," Delete"]})]})]}),e.jsxs(H,{children:[e.jsx(G,{render:e.jsx(n,{variant:"secondary"}),children:"Labels"}),e.jsx(U,{children:e.jsx(q,{children:e.jsx(Y,{children:"Labels"})})})]}),e.jsxs(Q,{children:[e.jsx($,{render:e.jsx(n,{variant:"ghost",size:"icon","aria-label":"Inbox"}),children:e.jsx(N,{})}),e.jsx(V,{children:"Inbox"})]})]})})};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: () => <ThreeColumnDemo />
}`,...l.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  ...phone,
  ...ThreeColumns
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: () => <div className="@container relative h-dvh p-4">
            <p>The page behind the panel.</p>
            <RightPanel title="Sender" onClose={() => {}}>
                <p className="text-sm">In your contacts since March.</p>
            </RightPanel>
        </div>
}`,...p.parameters?.docs?.source}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  ...phone,
  ...Panel
}`,...h.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  ...phone,
  render: () => <div className="relative h-dvh p-4">
            <p>The page behind the sheet.</p>
            <Sheet title="Filter" open onClose={() => {}}>
                <p className="px-2 text-sm">Unread only</p>
            </Sheet>
        </div>
}`,...u.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "laptopShort"
    }
  },
  render: () => <LongStepDemo />,
  play: async ({
    canvasElement
  }) => {
    const button = within(canvasElement).getByRole("button", {
      name: "Import 60 changes"
    });
    await expect(button.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
  }
}`,...s.parameters?.docs?.source},description:{story:"The rows scroll; the step's own buttons stay on a 1512×827 laptop (#1021).",...s.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  ...WizardLongStep,
  globals: {
    viewport: {
      value: "mobileShort"
    }
  }
}`,...i.parameters?.docs?.source},description:{story:"The same step on a phone with the address bar and system nav showing.",...i.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  render: () => <WizardDemo />
}`,...c.parameters?.docs?.source}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  ...phone,
  ...WizardFlow
}`,...x.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  ...phone,
  render: () => <GesturesDemo />
}`,...g.parameters?.docs?.source}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  render: () => <TooltipProvider>
            <div className="flex gap-3 p-4">
                <DropdownMenu defaultOpen modal={false}>
                    <DropdownMenuTrigger render={<Button variant="secondary" />}>
                        Actions
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem>
                            <Archive /> Archive
                        </DropdownMenuItem>
                        <DropdownMenuItem variant="destructive">
                            <Trash /> Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
                <Popover>
                    <PopoverTrigger render={<Button variant="secondary" />}>
                        Labels
                    </PopoverTrigger>
                    <PopoverContent>
                        <PopoverHeader>
                            <PopoverTitle>Labels</PopoverTitle>
                        </PopoverHeader>
                    </PopoverContent>
                </Popover>
                <Tooltip>
                    <TooltipTrigger render={<Button variant="ghost" size="icon" aria-label="Inbox" />}>
                        <Inbox />
                    </TooltipTrigger>
                    <TooltipContent>Inbox</TooltipContent>
                </Tooltip>
            </div>
        </TooltipProvider>
}`,...v.parameters?.docs?.source}}};const jr=["ThreeColumns","ThreeColumnsPhone","Panel","PanelPhone","PhoneSheet","WizardLongStep","WizardLongStepPhone","WizardFlow","WizardFlowPhone","PhoneGestures","Menus"];export{v as Menus,p as Panel,h as PanelPhone,g as PhoneGestures,u as PhoneSheet,l as ThreeColumns,m as ThreeColumnsPhone,c as WizardFlow,x as WizardFlowPhone,s as WizardLongStep,i as WizardLongStepPhone,jr as __namedExportsOrder,vr as default};
