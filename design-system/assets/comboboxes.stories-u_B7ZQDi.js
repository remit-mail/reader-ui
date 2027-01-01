import{r as m,j as a}from"./iframe-wrmODriB.js";import{c as z}from"./cn-9uPUWyqs.js";import{S as R}from"./suggest-combobox-CNrN0Cyl.js";import{B as H}from"./button-C3pL_-zL.js";import{C,a as Z,b as D,c as _,d as I,e as P}from"./combobox-DGLRCbjD.js";import{X as $}from"./x-ceSAjDBL.js";import{a as A,F}from"./field-DB9wt-GR.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BFE4cMjq.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./input-group-CIyk-sU2.js";import"./input-Dl-F1azk.js";import"./useTimeout-CCzm40A2.js";import"./useOnMount-Cq9AWpC8.js";import"./useLabelableId-DZG7i3L4.js";import"./reason-parts-_Kal8T7D.js";import"./useValueChanged-BhDj7db-.js";import"./check-C2zXITCu.js";import"./createLucideIcon-r-G-k1tZ.js";import"./chevron-down-i4Ub_Zzh.js";import"./useControlled-DINU6rKk.js";import"./ItemIndicator-e1XpbtlZ.js";import"./FloatingRootStore-BA21whmY.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./serializeValue-B8e3iXO-.js";import"./getHighlightReason-5KoF8IGt.js";import"./useOpenInteractionType-CBpKvQii.js";import"./scrollable-Dj0svvp-.js";import"./DirectionContext-CdUgSuM5.js";import"./getPseudoElementBounds-BW5tcosR.js";import"./useScrollLock-Cejt4QBI.js";import"./inertValue-BmLeUZ14.js";import"./usePositioner-CW6GjuD9.js";import"./CompositeList-CNNy3XjV.js";const O=/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/,M=/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/;function G(o){const e=o.trim(),s=M.exec(e),i=(s?.[2]??e).trim().toLowerCase(),l=s?.[1]?.trim()??"";return{text:e,email:i,displayName:l===""?i:l,valid:O.test(i)}}function K(o,e){return e.valid&&o.some(s=>s.email===e.email)?[...o]:[...o,e]}const Q="inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-dense";function q({value:o,onChange:e,suggestions:s,pending:i,onQuery:l,touch:d=!1}){const x=m.useId(),[y,b]=m.useState(""),p=o,u=p.find(t=>!t.valid),h=t=>{if(t.trim()==="")return;const n=s.find(V=>V.email===t.trim().toLowerCase()),B=G(n?n.name===""?n.email:`${n.name} <${n.email}>`:t);e(K(p,B)),b(""),l("")},T=t=>e(p.filter(n=>n!==t));return a.jsxs("div",{className:"flex flex-col gap-2",children:[p.length>0&&a.jsx("ul",{"aria-label":"Guests",className:"flex flex-wrap gap-1.5",children:p.map(t=>a.jsxs("li",{className:z(Q,t.valid?"border-border bg-muted text-foreground":"border-destructive tint [--c:var(--fabric-bad)]"),children:[a.jsx("span",{className:"truncate",children:t.valid?t.displayName:t.text}),a.jsx(H,{variant:"ghost",size:"icon-xs","aria-label":`Remove ${t.valid?t.email:t.text}`,onClick:()=>T(t),className:"size-4 rounded-full hover:bg-card",children:a.jsx($,{className:"size-3"})})]},t.text))}),a.jsx(R,{value:y,onValueChange:t=>{if(/[,;]$/.test(t)){h(t.slice(0,-1));return}b(t),l(t)},suggestions:s.map(({email:t,name:n})=>({value:t,...n===""?{}:{label:n,hint:t}})),pending:i,onPick:t=>h(t.value),label:"Guest suggestions",waitsForList:!0,onEnter:t=>{y.trim()!==""&&(t.preventDefault(),h(y))},children:t=>a.jsx(C,{"aria-label":"Guests","aria-describedby":u?x:void 0,"aria-invalid":u?!0:void 0,placeholder:"Add guests",autoComplete:"off",showTrigger:!1,onKeyDown:t,onBlur:()=>h(y),className:d?"h-11":""})}),u&&a.jsxs("p",{id:x,role:"status",className:"text-dense text-destructive",children:[u.text," is not an email address. Fix or remove it to save."]})]})}q.__docgenInfo={description:`Guests as chips, added by typing an address or picking a contact. An entry
that is not an address stays as a chip marked invalid and named under the
field, so the reader fixes or removes it before the event can be saved.`,methods:[],displayName:"CalendarGuestsField",props:{value:{required:!0,tsType:{name:"unknown"},description:""},onChange:{required:!0,tsType:{name:"signature",type:"function",raw:"(value: GuestEntry[]) => void",signature:{arguments:[{type:{name:"Array",elements:[{name:"GuestEntry"}],raw:"GuestEntry[]"},name:"value"}],return:{name:"void"}}},description:""},suggestions:{required:!0,tsType:{name:"unknown"},description:"Contacts matching what is being typed."},pending:{required:!1,tsType:{name:"boolean"},description:"The contacts for what is being typed are still on their way."},onQuery:{required:!0,tsType:{name:"signature",type:"function",raw:"(query: string) => void",signature:{arguments:[{type:{name:"string"},name:"query"}],return:{name:"void"}}},description:"What is being typed, so the caller can look contacts up."},touch:{required:!1,tsType:{name:"boolean"},description:"",defaultValue:{value:"false",computed:!1}}}};function N({id:o,"aria-label":e,zones:s,value:i,onChange:l,nameOf:d,disabled:x,className:y}){const b=d?.(i)??i,p=m.useRef(null),[u,h]=m.useState(0);m.useLayoutEffect(()=>{u>0&&p.current?.select()},[u]);const T=({currentTarget:n})=>{n.value===b&&n.select()},t=n=>{n.currentTarget.value===b&&(n.preventDefault(),n.currentTarget.focus(),T(n))};return a.jsxs(Z,{items:s,value:i,onValueChange:n=>{n!==null&&(l(n),h(B=>B+1))},itemToStringLabel:d,disabled:x,children:[a.jsx(C,{ref:p,id:o,"aria-label":e,placeholder:"Search a city or region",disabled:x,className:y,onFocus:T,onMouseDown:t}),a.jsxs(D,{children:[a.jsx(_,{children:"No time zone matches. Try a city, such as Lisbon."}),a.jsx(I,{children:n=>a.jsx(P,{value:n,children:d?.(n)??n},n)})]})]})}N.__docgenInfo={description:"Fabric's searchable zone picker: the list runs to hundreds of names.",methods:[],displayName:"TimeZoneCombobox",props:{id:{required:!1,tsType:{name:"string"},description:""},"aria-label":{required:!1,tsType:{name:"string"},description:""},zones:{required:!0,tsType:{name:"unknown"},description:""},value:{required:!0,tsType:{name:"string"},description:""},onChange:{required:!0,tsType:{name:"signature",type:"function",raw:"(zone: string) => void",signature:{arguments:[{type:{name:"string"},name:"zone"}],return:{name:"void"}}},description:""},nameOf:{required:!1,tsType:{name:"signature",type:"function",raw:"(zone: string) => string",signature:{arguments:[{type:{name:"string"},name:"zone"}],return:{name:"string"}}},description:"How a zone reads, where that is not its own name."},disabled:{required:!1,tsType:{name:"boolean"},description:""},className:{required:!1,tsType:{name:"string"},description:""}}};const{expect:c,screen:w,userEvent:r,waitFor:k,within:j}=__STORYBOOK_MODULE_TEST__,ze={title:"Primitives/Comboboxes"},S=[{value:"ada@northwind.example",label:"Ada Fennimore",hint:"ada@northwind.example"},{value:"grace@northwind.example",label:"Grace Tollmere",hint:"grace@northwind.example"},{value:"ops@northwind.example",source:"selected"}],U=()=>{const[o,e]=m.useState("");return a.jsxs(A,{className:"max-w-sm p-8",children:[a.jsx(F,{htmlFor:"combobox-sender",children:"Sender"}),a.jsx(R,{value:o,onValueChange:e,suggestions:S.filter(s=>`${s.label} ${s.value}`.toLowerCase().includes(o)),onPick:s=>e(s.value),label:"Known senders",children:a.jsx(C,{id:"combobox-sender",showTrigger:!1,placeholder:"Name or address"})})]})},g={render:()=>a.jsx(U,{}),play:async({canvasElement:o})=>{const e=j(o).getByLabelText("Sender");await r.type(e,"north");const s=await w.findByRole("listbox");await k(()=>c(s).toBeVisible()),await r.keyboard("{Escape}"),await k(()=>c(s).not.toBeInTheDocument()),await c(e).toHaveValue("north"),await r.clear(e),await r.type(e,"gra");const i=await w.findByRole("option",{name:/Grace Tollmere/});await r.keyboard("{ArrowDown}"),await k(()=>c(i).toHaveAttribute("data-highlighted")),await r.keyboard("{Enter}"),await c(e).toHaveValue("grace@northwind.example")}},W=()=>{const[o,e]=m.useState([]),[s,i]=m.useState("");return a.jsx("div",{className:"max-w-sm p-8",children:a.jsx(q,{value:o,onChange:e,suggestions:S.filter(l=>s.length>1&&l.value.includes(s)).map(({value:l,label:d=""})=>({email:l,name:d})),onQuery:i})})},v={render:()=>a.jsx(W,{}),play:async({canvasElement:o})=>{const e=j(o),s=e.getByRole("combobox",{name:"Guests"});await r.type(s,"grace"),await r.click(await w.findByRole("option",{name:/Grace Tollmere/})),await k(()=>c(w.queryByRole("listbox")).toBeNull()),await r.type(s,"ada"),await w.findByRole("option",{name:/Ada Fennimore/}),await r.keyboard("{ArrowDown}{Enter}"),await r.type(s,"someone@elsewhere.example{Enter}"),await r.type(s,"nobody,"),await c(e.getAllByRole("listitem").map(i=>i.textContent)).toEqual(["Grace Tollmere","Ada Fennimore","someone@elsewhere.example","nobody"]),await c(e.getByRole("status")).toHaveTextContent("nobody is not an email address.")}},L=()=>{const[o,e]=m.useState("Europe/Amsterdam");return a.jsxs(A,{className:"max-w-sm p-8",children:[a.jsx(F,{htmlFor:"combobox-zone",children:"Time zone"}),a.jsx(N,{id:"combobox-zone",zones:Intl.supportedValuesOf("timeZone"),value:o,onChange:e})]})},f={tags:["!dev"],render:()=>a.jsx(L,{})},E={render:()=>a.jsx(L,{}),play:async({canvasElement:o})=>{const e=j(o).getByLabelText("Time zone");await r.clear(e),await r.type(e,"lisbon"),await r.click(await w.findByRole("option",{name:"Europe/Lisbon"})),await c(e).toHaveValue("Europe/Lisbon"),await r.keyboard("paris"),await c(e).toHaveValue("paris"),await r.click(await w.findByRole("option",{name:"Europe/Paris"})),await c(e).toHaveValue("Europe/Paris")}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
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
}`,...g.parameters?.docs?.source},description:{story:"The list completes what is typed. Any other text stays as it was typed.",...g.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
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
}`,...v.parameters?.docs?.source},description:{story:"A pick and a typed address both become a guest; other text is named as wrong.",...v.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Zones />
}`,...f.parameters?.docs?.source},description:{story:"A press on the field takes the whole zone, so what is typed replaces it.",...f.parameters?.docs?.description}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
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
}`,...E.parameters?.docs?.source},description:{story:"A pick takes the whole zone too, so the next city replaces it.",...E.parameters?.docs?.description}}};const He=["Suggestions","EventGuests","TimeZoneChosen","TimeZones"];export{v as EventGuests,g as Suggestions,f as TimeZoneChosen,E as TimeZones,He as __namedExportsOrder,ze as default};
