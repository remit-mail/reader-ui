import{j as o,r as d}from"./iframe-CupnK-LR.js";import{C as E}from"./calendar-guests-DNi4KFkQ.js";import{S as T}from"./suggest-combobox-BsxWuywc.js";import{T as B}from"./time-zone-combobox-fxiFsOF9.js";import{C as f}from"./combobox-DLSHeyDg.js";import{F as x,a as h}from"./field-CuFZhxnI.js";import"./preload-helper-PPVm8Dsz.js";import"./check-DbeHJhw9.js";import"./createLucideIcon-DFQQEYhr.js";import"./circle-question-mark-Be60OlMH.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./calendar-days-DYYRIxZZ.js";import"./map-pin--xDLZOMX.js";import"./pencil-Dzbw4Lam.js";import"./trash-PLN4anYc.js";import"./calendar-color-B3b52UcH.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./triangle-alert-DZtnsUo5.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./select-DvjMC_9U.js";import"./chevron-down-O21KVgeM.js";import"./chevron-up-BKWXEfJI.js";import"./visuallyHidden-BsIGJQ4u.js";import"./ItemIndicator-BC0-MIHU.js";import"./useBaseUiId-C9QItP5R.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./isElementDisabled-CwHw_lZC.js";import"./useControlled-B6t5pF-q.js";import"./useLabelableId-D3YjW1W8.js";import"./useValueChanged-CsFUmF2L.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./scrollEdges-P7OyAcRq.js";import"./clamp-DyuOe9kr.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./inertValue-C8JTnffY.js";import"./CompositeList-CKemDRWv.js";import"./usePositioner-JS2Owmnx.js";import"./DirectionContext-ABOZY7Yp.js";import"./ToolbarRootContext-DDZwDPeM.js";import"./composite-f_NqReR6.js";import"./input-group-BMNfQXvW.js";import"./input-DrBwMY7X.js";import"./getHighlightReason-ot-jRl5L.js";import"./stringifyLocale-BMPUsiav.js";import"./scrollable-CA3ZeeTv.js";import"./label-DSnGA6Fc.js";const{expect:r,screen:i,userEvent:t,waitFor:u,within:y}=__STORYBOOK_MODULE_TEST__,Le={title:"Primitives/Comboboxes"},b=[{value:"ada@northwind.example",label:"Ada Fennimore",hint:"ada@northwind.example"},{value:"grace@northwind.example",label:"Grace Tollmere",hint:"grace@northwind.example"},{value:"ops@northwind.example",source:"selected"}],k=()=>{const[n,e]=d.useState("");return o.jsxs(x,{className:"max-w-sm p-8",children:[o.jsx(h,{htmlFor:"combobox-sender",children:"Sender"}),o.jsx(T,{value:n,onValueChange:e,suggestions:b.filter(a=>`${a.label} ${a.value}`.toLowerCase().includes(n)),onPick:a=>e(a.value),label:"Known senders",children:o.jsx(f,{id:"combobox-sender",showTrigger:!1,placeholder:"Name or address"})})]})},p={render:()=>o.jsx(k,{}),play:async({canvasElement:n})=>{const e=y(n).getByLabelText("Sender");await t.type(e,"north");const a=await i.findByRole("listbox");await u(()=>r(a).toBeVisible()),await t.keyboard("{Escape}"),await u(()=>r(a).not.toBeInTheDocument()),await r(e).toHaveValue("north"),await t.clear(e),await t.type(e,"gra");const s=await i.findByRole("option",{name:/Grace Tollmere/});await t.keyboard("{ArrowDown}"),await u(()=>r(s).toHaveAttribute("data-highlighted")),await t.keyboard("{Enter}"),await r(e).toHaveValue("grace@northwind.example")}},R=()=>{const[n,e]=d.useState([]),[a,s]=d.useState("");return o.jsx("div",{className:"max-w-sm p-8",children:o.jsx(E,{value:n,onChange:e,suggestions:b.filter(w=>a.length>1&&w.value.includes(a)).map(({value:w,label:g=""})=>({email:w,name:g})),onQuery:s})})},m={render:()=>o.jsx(R,{}),play:async({canvasElement:n})=>{const e=y(n),a=e.getByRole("combobox",{name:"Guests"});await t.type(a,"grace"),await t.click(await i.findByRole("option",{name:/Grace Tollmere/})),await u(()=>r(i.queryByRole("listbox")).toBeNull()),await t.type(a,"ada"),await i.findByRole("option",{name:/Ada Fennimore/}),await t.keyboard("{ArrowDown}{Enter}"),await t.type(a,"someone@elsewhere.example{Enter}"),await t.type(a,"nobody,"),await r(e.getAllByRole("listitem").map(s=>s.textContent)).toEqual(["Grace Tollmere","Ada Fennimore","someone@elsewhere.example","nobody"]),await r(e.getByRole("status")).toHaveTextContent("nobody is not an email address.")}},v=()=>{const[n,e]=d.useState("Europe/Amsterdam");return o.jsxs(x,{className:"max-w-sm p-8",children:[o.jsx(h,{htmlFor:"combobox-zone",children:"Time zone"}),o.jsx(B,{id:"combobox-zone",zones:Intl.supportedValuesOf("timeZone"),value:n,onChange:e})]})},l={tags:["!dev"],render:()=>o.jsx(v,{})},c={render:()=>o.jsx(v,{}),play:async({canvasElement:n})=>{const e=y(n).getByLabelText("Time zone");await t.clear(e),await t.type(e,"lisbon"),await t.click(await i.findByRole("option",{name:"Europe/Lisbon"})),await r(e).toHaveValue("Europe/Lisbon"),await t.keyboard("paris"),await r(e).toHaveValue("paris"),await t.click(await i.findByRole("option",{name:"Europe/Paris"})),await r(e).toHaveValue("Europe/Paris")}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: () => <FreeText />,
  play: async ({
    canvasElement
  }) => {
    const input = within(canvasElement).getByLabelText("Sender");
    await userEvent.type(input, "north");
    const list = await screen.findByRole("listbox");
    // The list fades in from nothing.
    await waitFor(() => expect(list).toBeVisible());
    await userEvent.keyboard("{Escape}");
    // The list ignores the arrow keys while the last one fades out.
    await waitFor(() => expect(list).not.toBeInTheDocument());
    await expect(input).toHaveValue("north");
    await userEvent.clear(input);
    await userEvent.type(input, "gra");
    const grace = await screen.findByRole("option", {
      name: /Grace Tollmere/
    });
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(grace).toHaveAttribute("data-highlighted"));
    await userEvent.keyboard("{Enter}");
    await expect(input).toHaveValue("grace@northwind.example");
  }
}`,...p.parameters?.docs?.source},description:{story:"The list completes what is typed. Any other text stays as it was typed.",...p.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  render: () => <Guests />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("combobox", {
      name: "Guests"
    });
    await userEvent.type(input, "grace");
    await userEvent.click(await screen.findByRole("option", {
      name: /Grace Tollmere/
    }));
    // The list ignores the arrow keys while the last one fades out.
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await userEvent.type(input, "ada");
    await screen.findByRole("option", {
      name: /Ada Fennimore/
    });
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await userEvent.type(input, "someone@elsewhere.example{Enter}");
    await userEvent.type(input, "nobody,");
    await expect(canvas.getAllByRole("listitem").map(guest => guest.textContent)).toEqual(["Grace Tollmere", "Ada Fennimore", "someone@elsewhere.example", "nobody"]);
    await expect(canvas.getByRole("status")).toHaveTextContent("nobody is not an email address.");
  }
}`,...m.parameters?.docs?.source},description:{story:"A pick and a typed address both become a guest; other text is named as wrong.",...m.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Zones />
}`,...l.parameters?.docs?.source},description:{story:"A press on the field takes the whole zone, so what is typed replaces it.",...l.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  render: () => <Zones />,
  play: async ({
    canvasElement
  }) => {
    const input = within(canvasElement).getByLabelText("Time zone");
    await userEvent.clear(input);
    await userEvent.type(input, "lisbon");
    await userEvent.click(await screen.findByRole("option", {
      name: "Europe/Lisbon"
    }));
    await expect(input).toHaveValue("Europe/Lisbon");
    await userEvent.keyboard("paris");
    await expect(input).toHaveValue("paris");
    await userEvent.click(await screen.findByRole("option", {
      name: "Europe/Paris"
    }));
    await expect(input).toHaveValue("Europe/Paris");
  }
}`,...c.parameters?.docs?.source},description:{story:"A pick takes the whole zone too, so the next city replaces it.",...c.parameters?.docs?.description}}};const Ze=["Suggestions","EventGuests","TimeZoneChosen","TimeZones"];export{m as EventGuests,p as Suggestions,l as TimeZoneChosen,c as TimeZones,Ze as __namedExportsOrder,Le as default};
