import{j as n,r as E}from"./iframe-wrmODriB.js";import{C as F}from"./confirm-prompt-CEnmpk8b.js";import{S as x}from"./side-panel-B4Yx6fUG.js";import{B as b}from"./button-C3pL_-zL.js";import{I as D}from"./input-Dl-F1azk.js";import"./preload-helper-PPVm8Dsz.js";import"./stateAttributesMapping-D--T85Cb.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./overlay-scope-CbKwjTvH.js";import"./use-match-media-BpMfV3et.js";import"./notice-place-DAi8IUt5.js";import"./RightPanel-BdzWwm40.js";import"./pane-CLwQT48q.js";import"./createLucideIcon-r-G-k1tZ.js";import"./x-ceSAjDBL.js";import"./Sheet-CdfZaET2.js";import"./FloatingRootStore-BA21whmY.js";import"./reason-parts-_Kal8T7D.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./useTimeout-CCzm40A2.js";import"./useControlled-DINU6rKk.js";import"./DialogTitle-fEnEoRqh.js";import"./inertValue-BmLeUZ14.js";import"./useScrollLock-Cejt4QBI.js";import"./store-BBjBW6EH.js";import"./clamp-DyuOe9kr.js";import"./scrollable-Dj0svvp-.js";import"./composite-DDjo2qYd.js";import"./DialogRoot-DAF3UKF_.js";import"./index-BFE4cMjq.js";import"./useLabelableId-DZG7i3L4.js";import"./useValueChanged-BhDj7db-.js";const{expect:a,screen:e,userEvent:s,waitFor:o}=__STORYBOOK_MODULE_TEST__,we={title:"Overlays/Side panel",component:x,parameters:{layout:"fullscreen"}},B={globals:{viewport:{value:"mobile"}}};function l({initialOpen:t=!0,sheet:r,asksInside:i}){const[R,y]=E.useState(t),[k,f]=E.useState(!1),v=n.jsx(F,{isOpen:k,title:"Discard your changes?",confirmLabel:"Discard changes",destructive:!0,onConfirm:()=>{f(!1),y(!1)},onCancel:()=>f(!1)});return n.jsxs("div",{className:"h-dvh p-6",children:[n.jsx(b,{variant:"secondary",onClick:()=>y(!0),children:"Edit calendar"}),n.jsxs(x,{open:R,onClose:()=>y(!1),title:"Edit calendar",description:"The name and colour show wherever the calendar does.",phone:r?"sheet":"page",footer:n.jsxs(n.Fragment,{children:[n.jsx(b,{onClick:()=>y(!1),children:"Save"}),n.jsx(b,{variant:"ghost",onClick:()=>f(!0),children:"Discard"})]}),children:[n.jsx(D,{"aria-label":"Name",placeholder:"Name"}),i&&v]}),!i&&v]})}const w={render:()=>n.jsx(l,{})},h={...B,...w},d={...B,render:()=>n.jsx(l,{sheet:!0,initialOpen:!1}),play:async()=>{const t=e.getByRole("button",{name:"Edit calendar"});await s.click(t);const r=await e.findByRole("dialog",{name:"Edit calendar"});await o(()=>a(r).toHaveFocus()),await s.click(e.getByRole("button",{name:"Close"})),await o(()=>a(e.queryByRole("dialog")).toBeNull()),await o(()=>a(t).toHaveFocus()),await s.click(t),await e.findByRole("dialog",{name:"Edit calendar"})}},p={render:()=>n.jsx(l,{}),play:async()=>{const t=await e.findByLabelText("Name");await o(()=>a(t).toHaveFocus()),await s.tab(),await s.tab(),await a(e.getByRole("button",{name:"Discard"})).toHaveFocus();const r=e.getByRole("dialog");for(let i=0;i<4;i++)await s.tab(),await o(()=>a(r).toContainElement(document.activeElement))}},m={render:()=>n.jsx(l,{initialOpen:!1}),play:async()=>{const t=e.getByRole("button",{name:"Edit calendar"});await s.click(t);const r=await e.findByLabelText("Name");await o(()=>a(r).toHaveFocus()),await s.keyboard("{Escape}"),await o(()=>a(e.queryByRole("dialog")).toBeNull()),await o(()=>a(t).toHaveFocus())}},c={render:()=>n.jsx(l,{}),play:async()=>{const t=await e.findByRole("button",{name:"Discard"});await s.click(t);const r=await e.findByRole("button",{name:"Cancel"});await o(()=>a(r).toHaveFocus()),await s.keyboard("{Escape}"),await o(()=>a(e.queryByRole("dialog",{name:"Discard your changes?"})).toBeNull()),await a(e.getByRole("dialog",{name:"Edit calendar"})).toBeVisible(),await o(()=>a(t).toHaveFocus())}},g={...B,...c},u={...B,render:()=>n.jsx(l,{asksInside:!0}),play:async()=>{await s.click(await e.findByRole("button",{name:"Discard"}));const t=()=>e.queryByRole("dialog",{name:"Discard your changes?"});await o(()=>a(t()).toBeVisible());const r=e.getByLabelText("Name").getBoundingClientRect(),i=document.elementFromPoint(r.x+20,r.y+10);await a(i).toHaveAttribute("role","presentation"),await s.click(i),await o(()=>a(t()).toBeNull()),await a(e.getByRole("dialog",{name:"Edit calendar"})).toBeVisible()}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  render: () => <Demo />
}`,...w.parameters?.docs?.source}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  ...phone,
  ...Default
}`,...h.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  ...phone,
  render: () => <Demo sheet initialOpen={false} />,
  play: async () => {
    const opener = screen.getByRole("button", {
      name: "Edit calendar"
    });
    await userEvent.click(opener);
    const sheet = await screen.findByRole("dialog", {
      name: "Edit calendar"
    });
    await waitFor(() => expect(sheet).toHaveFocus());
    await userEvent.click(screen.getByRole("button", {
      name: "Close"
    }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(opener).toHaveFocus());
    await userEvent.click(opener);
    await screen.findByRole("dialog", {
      name: "Edit calendar"
    });
  }
}`,...d.parameters?.docs?.source},description:{story:"On a phone a brief panel is a sheet. Close gives the focus back to its opener.",...d.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: () => <Demo />,
  play: async () => {
    const field = await screen.findByLabelText("Name");
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.tab();
    await userEvent.tab();
    await expect(screen.getByRole("button", {
      name: "Discard"
    })).toHaveFocus();
    const dialog = screen.getByRole("dialog");
    for (let press = 0; press < 4; press++) {
      await userEvent.tab();
      await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    }
  }
}`,...p.parameters?.docs?.source},description:{story:"Tab stays in the panel at both ends, because the page behind it waits.",...p.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  render: () => <Demo initialOpen={false} />,
  play: async () => {
    const opener = screen.getByRole("button", {
      name: "Edit calendar"
    });
    await userEvent.click(opener);
    const field = await screen.findByLabelText("Name");
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(opener).toHaveFocus());
  }
}`,...m.parameters?.docs?.source},description:{story:"Escape closes the panel and gives the focus back to what opened it.",...m.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  render: () => <Demo />,
  play: async () => {
    const discard = await screen.findByRole("button", {
      name: "Discard"
    });
    await userEvent.click(discard);
    const cancel = await screen.findByRole("button", {
      name: "Cancel"
    });
    await waitFor(() => expect(cancel).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", {
      name: "Discard your changes?"
    })).toBeNull());
    await expect(screen.getByRole("dialog", {
      name: "Edit calendar"
    })).toBeVisible();
    await waitFor(() => expect(discard).toHaveFocus());
  }
}`,...c.parameters?.docs?.source},description:{story:"A question over a panel takes the keys, then hands them back.",...c.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  ...phone,
  ...AsksOverThePanel
}`,...g.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  ...phone,
  render: () => <Demo asksInside />,
  play: async () => {
    await userEvent.click(await screen.findByRole("button", {
      name: "Discard"
    }));
    const question = () => screen.queryByRole("dialog", {
      name: "Discard your changes?"
    });
    await waitFor(() => expect(question()).toBeVisible());
    const field = screen.getByLabelText("Name").getBoundingClientRect();
    const hit = document.elementFromPoint(field.x + 20, field.y + 10);
    await expect(hit).toHaveAttribute("role", "presentation");
    await userEvent.click(hit as Element);
    await waitFor(() => expect(question()).toBeNull());
    await expect(screen.getByRole("dialog", {
      name: "Edit calendar"
    })).toBeVisible();
  }
}`,...u.parameters?.docs?.source},description:{story:"A sheet opened from inside a panel covers it too: a tap beside it only closes the sheet.",...u.parameters?.docs?.description}}};const ye=["Default","Phone","PhoneSheet","TrapsTabAtBothEdges","EscapeReturnsFocus","AsksOverThePanel","AsksOverThePanelPhone","AsksInsideThePanelPhone"];export{u as AsksInsideThePanelPhone,c as AsksOverThePanel,g as AsksOverThePanelPhone,w as Default,m as EscapeReturnsFocus,h as Phone,d as PhoneSheet,p as TrapsTabAtBothEdges,ye as __namedExportsOrder,we as default};
