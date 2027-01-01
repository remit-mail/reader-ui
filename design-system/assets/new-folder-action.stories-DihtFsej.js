import{j as e}from"./iframe-wrmODriB.js";import{F as t}from"./folder-row-BvYSkhfe.js";import{N as a}from"./new-folder-action-BRlfjv3i.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./chevron-right-CpQ_qf9R.js";import"./createLucideIcon-r-G-k1tZ.js";import"./check-C2zXITCu.js";import"./folder-Cvz8xxn1.js";import"./circle-alert-BJYr61ie.js";const N={title:"Design System/Folders/NewFolderAction",component:a,parameters:{layout:"centered"}};function d({children:i}){return e.jsx("div",{className:"w-[320px] overflow-hidden rounded-lg border border-border bg-card font-sans text-foreground",children:i})}const r={name:"Prominent (pinned above the list)",render:()=>e.jsx(d,{children:e.jsx(a,{label:"New folder",ariaLabel:"New folder",onOpen:()=>{}})})},o={name:"Quiet (inside an opened folder)",render:()=>e.jsxs(d,{children:[e.jsx(t,{label:"Travel",depth:0,expanded:!0,ariaLabel:"Move to Travel",separated:!0}),e.jsx(t,{label:"Hotels",depth:1,expanded:!1,ariaLabel:"Move to Hotels",separated:!0}),e.jsx(a,{label:"New folder",ariaLabel:"New folder inside Travel",depth:1,prominence:"quiet",onOpen:()=>{}})]})},n={name:"Both treatments at once",render:()=>e.jsxs(d,{children:[e.jsx(a,{label:"New folder",ariaLabel:"New folder",onOpen:()=>{}}),e.jsx(t,{label:"Finance",depth:0,expanded:!0,ariaLabel:"Move to Finance",separated:!0}),e.jsx(a,{label:"New folder",ariaLabel:"New folder inside Finance",depth:1,prominence:"quiet",onOpen:()=>{}})]})};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  name: "Prominent (pinned above the list)",
  render: () => <List>
            <NewFolderAction label="New folder" ariaLabel="New folder" onOpen={() => undefined} />
        </List>
}`,...r.parameters?.docs?.source},description:{story:"Pinned above a list, where it is the loudest thing a folder tree offers.",...r.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  name: "Quiet (inside an opened folder)",
  render: () => <List>
            <FolderRow label="Travel" depth={0} expanded ariaLabel="Move to Travel" separated />
            <FolderRow label="Hotels" depth={1} expanded={false} ariaLabel="Move to Hotels" separated />
            <NewFolderAction label="New folder" ariaLabel="New folder inside Travel" depth={1} prominence="quiet" onOpen={() => undefined} />
        </List>
}`,...o.parameters?.docs?.source},description:{story:"The last thing inside an opened folder, subordinate to the folder it sits in.",...o.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  name: "Both treatments at once",
  render: () => <List>
            <NewFolderAction label="New folder" ariaLabel="New folder" onOpen={() => undefined} />
            <FolderRow label="Finance" depth={0} expanded ariaLabel="Move to Finance" separated />
            <NewFolderAction label="New folder" ariaLabel="New folder inside Finance" depth={1} prominence="quiet" onOpen={() => undefined} />
        </List>
}`,...n.parameters?.docs?.source}}};const x=["Prominent","Quiet","BothTreatments"];export{n as BothTreatments,r as Prominent,o as Quiet,x as __namedExportsOrder,N as default};
