import{j as l}from"./iframe-CupnK-LR.js";import{a as n}from"./label-color-BDJ-ZUeE.js";import{L as s}from"./label-chip-D8mFnXnb.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./badge-BS4pm0_1.js";import"./index-BFE4cMjq.js";import"./useRenderElement-B_Ug7toX.js";const g={title:"Primitives/LabelChip",component:s,parameters:{layout:"padded"}},a={render:()=>l.jsx("div",{className:"flex flex-wrap gap-2",children:n.map(e=>l.jsx(s,{label:{labelId:`lbl-${e}`,name:e,color:e}},e))})},r={name:"All Colors (dark)",parameters:{theme:"dark"},render:()=>l.jsx("div",{className:"flex flex-wrap gap-2",children:n.map(e=>l.jsx(s,{label:{labelId:`lbl-${e}`,name:e,color:e}},e))})},o={args:{label:{labelId:"lbl-long",name:"Quarterly compliance filings that need a second look",color:"Purple"},className:"max-w-40"}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <div className="flex flex-wrap gap-2">
            {labelColorOptions.map(color => <LabelChip key={color} label={{
      labelId: \`lbl-\${color}\`,
      name: color,
      color
    }} />)}
        </div>
}`,...a.parameters?.docs?.source},description:{story:"A chip in each color the picker offers — the dot is the only thing that varies.",...a.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  name: "All Colors (dark)",
  parameters: {
    theme: "dark"
  },
  render: () => <div className="flex flex-wrap gap-2">
            {labelColorOptions.map(color => <LabelChip key={color} label={{
      labelId: \`lbl-\${color}\`,
      name: color,
      color
    }} />)}
        </div>
}`,...r.parameters?.docs?.source},description:{story:"Same colors against the dark theme, so the dot keeps contrast either way.",...r.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    label: {
      labelId: "lbl-long",
      name: "Quarterly compliance filings that need a second look",
      color: "Purple"
    },
    className: "max-w-40"
  }
}`,...o.parameters?.docs?.source},description:{story:"A long name truncates rather than growing the chip.",...o.parameters?.docs?.description}}};const x=["AllColors","AllColorsDark","LongName"];export{a as AllColors,r as AllColorsDark,o as LongName,x as __namedExportsOrder,g as default};
