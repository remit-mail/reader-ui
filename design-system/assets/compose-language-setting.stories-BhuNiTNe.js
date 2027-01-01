import{j as a,r as y}from"./iframe-wrmODriB.js";import{l as o,p as b,C as x}from"./compose-language-CTDZ-zHM.js";import{B as h}from"./button-C3pL_-zL.js";import{S as v,a as T,b as S,c as B,d as E}from"./select-BBsSm92K.js";import{S as j}from"./star-Da6V-JXp.js";import{X as A}from"./x-ceSAjDBL.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BFE4cMjq.js";import"./cn-9uPUWyqs.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./chevron-down-i4Ub_Zzh.js";import"./createLucideIcon-r-G-k1tZ.js";import"./check-C2zXITCu.js";import"./chevron-up-KJemHYrQ.js";import"./visuallyHidden-BsIGJQ4u.js";import"./ItemIndicator-e1XpbtlZ.js";import"./reason-parts-_Kal8T7D.js";import"./FloatingRootStore-BA21whmY.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./useTimeout-CCzm40A2.js";import"./serializeValue-B8e3iXO-.js";import"./isElementDisabled-CwHw_lZC.js";import"./useControlled-DINU6rKk.js";import"./useLabelableId-DZG7i3L4.js";import"./useValueChanged-BhDj7db-.js";import"./useOpenInteractionType-CBpKvQii.js";import"./scrollEdges-B1z1biza.js";import"./clamp-DyuOe9kr.js";import"./getPseudoElementBounds-BW5tcosR.js";import"./useScrollLock-Cejt4QBI.js";import"./inertValue-BmLeUZ14.js";import"./CompositeList-CNNy3XjV.js";import"./usePositioner-CW6GjuD9.js";import"./DirectionContext-CdUgSuM5.js";import"./ToolbarRootContext-DT2Fq9n9.js";import"./composite-DDjo2qYd.js";const k=e=>{const s=new Set(e.map(b));return x.map(n=>n.tag).filter(n=>!s.has(n)).sort((n,l)=>o(n).localeCompare(o(l)))},w=({value:e,onChange:s,busy:n=!1})=>{const l=k(e);return a.jsxs("div",{className:"space-y-2","data-testid":"compose-language-setting",children:[a.jsx("ul",{className:"space-y-1",children:e.map((t,f)=>a.jsxs("li",{"data-testid":`compose-language-row-${t}`,className:"flex items-center gap-2 rounded-md border border-border bg-muted px-3 py-1.5",children:[a.jsx("span",{className:"min-w-0 flex-1 truncate text-dense text-foreground",lang:t,children:o(t)}),f===0?a.jsx("span",{className:"shrink-0 text-xs uppercase tracking-wider text-faint",children:"Default"}):a.jsxs(h,{variant:"ghost",size:"sm",disabled:n,"aria-label":`Write new messages in ${o(t)} by default`,onClick:()=>s([t,...e.filter(g=>g!==t)]),children:[a.jsx(j,{}),"Default"]}),a.jsx(h,{variant:"ghost",size:"icon-sm",disabled:n||e.length===1,"aria-label":`Remove ${o(t)}`,onClick:()=>s(e.filter(g=>g!==t)),children:a.jsx(A,{})})]},t))}),a.jsxs(v,{value:null,disabled:n||l.length===0,onValueChange:t=>t&&s([...e,t]),children:[a.jsx(T,{"aria-label":"Add a language",className:"w-full",children:a.jsx(S,{placeholder:"Add a language…"})}),a.jsx(B,{children:l.map(t=>a.jsx(E,{value:t,children:o(t)},t))})]}),a.jsx("p",{className:"text-xs text-muted-foreground",children:"A message is tagged with the language you write it in, picked from this list. Your browser, not this app, decides which dictionaries it spellchecks against — add the language there too to get its underlines."})]})};w.__docgenInfo={description:`The account's writing languages. The list is two things at once: the menu the
composer's language chip offers, and the set detection is allowed to choose
inside — which is what keeps detection accurate on one sentence. The first
entry is what a new message opens on.`,methods:[],displayName:"ComposeLanguageSetting",props:{value:{required:!0,tsType:{name:"unknown"},description:"The account's tags, most-used first. The first is the compose default."},onChange:{required:!0,tsType:{name:"signature",type:"function",raw:"(languages: string[]) => void",signature:{arguments:[{type:{name:"Array",elements:[{name:"string"}],raw:"string[]"},name:"languages"}],return:{name:"void"}}},description:""},busy:{required:!1,tsType:{name:"boolean"},description:"",defaultValue:{value:"false",computed:!1}}}};const{expect:c,screen:R,userEvent:p,within:u}=__STORYBOOK_MODULE_TEST__,C=({initial:e=["nl","en"]})=>{const[s,n]=y.useState(e);return a.jsx("div",{className:"w-[420px] rounded-md border border-border bg-background p-4",children:a.jsx(w,{value:s,onChange:n})})},be={title:"Design System/Settings/ComposeLanguages",component:C,parameters:{layout:"centered",docs:{description:{component:`The account's writing languages, in settings. One list doing two jobs: the
menu the composer's chip offers, and the set detection chooses inside — which
is what keeps detection accurate on a single sentence.`}}}},m={name:"Two configured languages",args:{}},i={name:"The last language stays",args:{initial:["nl"]},play:async({canvasElement:e})=>{await c(u(e).getByRole("button",{name:"Remove Nederlands"})).toBeDisabled()}},d={name:"Adding one from the list",args:{initial:["nl"]},play:async({canvasElement:e})=>{const s=u(e);await p.click(s.getByRole("combobox",{name:"Add a language"})),await p.click(await R.findByRole("option",{name:"Deutsch"})),await c(s.getByTestId("compose-language-row-de")).toBeVisible(),await c(s.getByRole("button",{name:"Remove Nederlands"})).toBeEnabled()}},r={name:"Promoting a language to the default",args:{initial:["nl","en","de"]},play:async({canvasElement:e})=>{const s=u(e);await p.click(s.getByRole("button",{name:"Write new messages in English by default"}));const n=e.querySelectorAll("[data-testid^=compose-language-row-]");await c(n[0]).toHaveAttribute("data-testid","compose-language-row-en"),await c(n[0]).toHaveTextContent("Default")}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "Two configured languages",
  args: {}
}`,...m.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  name: "The last language stays",
  args: {
    initial: ["nl"]
  },
  play: async ({
    canvasElement
  }) => {
    await expect(within(canvasElement).getByRole("button", {
      name: "Remove Nederlands"
    })).toBeDisabled();
  }
}`,...i.parameters?.docs?.source},description:{story:"The last language cannot be removed: an empty list is a chip with no menu.",...i.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  name: "Adding one from the list",
  args: {
    initial: ["nl"]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("combobox", {
      name: "Add a language"
    }));
    await userEvent.click(await screen.findByRole("option", {
      name: "Deutsch"
    }));
    await expect(canvas.getByTestId("compose-language-row-de")).toBeVisible();
    await expect(canvas.getByRole("button", {
      name: "Remove Nederlands"
    })).toBeEnabled();
  }
}`,...d.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  name: "Promoting a language to the default",
  args: {
    initial: ["nl", "en", "de"]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Write new messages in English by default"
    }));
    const rows = canvasElement.querySelectorAll("[data-testid^=compose-language-row-]");
    await expect(rows[0]).toHaveAttribute("data-testid", "compose-language-row-en");
    await expect(rows[0]).toHaveTextContent("Default");
  }
}`,...r.parameters?.docs?.source},description:{story:"The first entry is what a new message opens on, and it can be moved.",...r.parameters?.docs?.description}}};const xe=["TwoLanguages","OneLanguageCannotBeEmptied","AddingALanguage","ChangingTheDefault"];export{d as AddingALanguage,r as ChangingTheDefault,i as OneLanguageCannotBeEmptied,m as TwoLanguages,xe as __namedExportsOrder,be as default};
