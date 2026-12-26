import{j as e,r as N}from"./iframe-CupnK-LR.js";import{D as v}from"./download-lw-Oqo1D.js";import{E as f}from"./external-link-CD-F4t82.js";import{B as C}from"./button-link-D9aA2oKO.js";import{f as y,e as h}from"./self-update-sRZdiOBg.js";import{S as q}from"./side-panel-BKVDYsmJ.js";import{B as r,b as T}from"./button-DpGhY1ZP.js";import{C as p}from"./circle-check-rvWjilUb.js";import{C as I}from"./clock-dlK01FE0.js";import{C as R}from"./cloud-off-BNKGc_7E.js";import{L as g}from"./loader-circle-CY2Txv76.js";import{R as x}from"./rotate-ccw-CY1yYBYF.js";import{T as u}from"./triangle-alert-DZtnsUo5.js";import{X as V}from"./x-B7EjNfBT.js";import{c as A}from"./cn-9uPUWyqs.js";import{B as U}from"./badge-BS4pm0_1.js";import{A as S,a as z,b as B,c as F}from"./alert-CUDljE4a.js";const D=["Remit restarts. Mail stops loading for about a minute and this page will lose its connection while that happens.","Nothing is sent, deleted or moved. Your mail stays at your provider.","If the new version does not come back up, the version you are running now is restored automatically."];function Y({open:s,currentVersion:d,release:a,appliesSchemaMigration:t=!1,onClose:o,onConfirm:c}){return e.jsxs(q,{open:s,onClose:o,title:`Install Remit ${a.version}?`,description:`You are on ${d}. ${a.version} was released ${y(a.releasedAt)}.`,footer:e.jsxs(e.Fragment,{children:[e.jsx(r,{variant:"ghost",onClick:o,children:"Not now"}),e.jsxs(r,{onClick:c,children:[e.jsx(v,{}),"Install and restart"]}),e.jsxs(C,{variant:"secondary",target:"_blank",rel:"noopener noreferrer",href:a.releaseNotesUrl,children:[e.jsx(f,{}),"Release notes"]})]}),children:[e.jsx("p",{className:"text-sm text-muted-foreground",children:a.summary}),e.jsxs("ul",{className:"grid list-disc gap-2 pl-4 text-sm text-muted-foreground",children:[D.map(i=>e.jsx("li",{children:i},i)),t&&e.jsx("li",{children:"This version updates the database while Remit is offline. The step forward cannot be undone by hand, but a failed start is still rolled back to the version and data you have now."})]}),e.jsx("p",{className:"text-xs text-faint",children:"Good moment for this: when you are not waiting on a message."})]})}Y.__docgenInfo={description:`Consent before the server replaces itself. Reflects what will happen in the
user's terms, in the order they will feel it, and leaves the way back open
until the moment they commit.`,methods:[],displayName:"SelfUpdateConsent",props:{open:{required:!0,tsType:{name:"boolean"},description:""},currentVersion:{required:!0,tsType:{name:"string"},description:""},release:{required:!0,tsType:{name:"ReleaseInfo"},description:""},appliesSchemaMigration:{required:!1,tsType:{name:"boolean"},description:`Whether installing this release runs a database migration during the
offline window. Stated only when the surface reports both schema versions
and the new one is higher; silence otherwise.`,defaultValue:{value:"false",computed:!1}},onClose:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},onConfirm:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""}}};function n({children:s,tone:d}){return e.jsx("div",{className:A("rounded-md border bg-card px-3 py-3",d==="danger"?"border-destructive/50":"border-border"),children:s})}function L({state:s,onCheck:d,onInstall:a,onDismissResult:t,now:o=Date.now()}){const[c,i]=N.useState(null),k=s.status==="checking",j=s.status==="available",l=()=>{if(k){i("Already checking. The result appears here in a moment.");return}i(null),d()},b=()=>{t(),l()},m=()=>{if(!j&&s.status!=="rolledBack"&&s.status!=="abandoned"){i("There is no update to install. Check for updates first — if one is found it appears here.");return}i(null),a()},w=(()=>{switch(s.status){case"upToDate":return e.jsx(n,{children:e.jsxs("div",{className:"flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",children:[e.jsxs("div",{className:"flex min-w-0 items-center gap-2",children:[e.jsx(p,{className:"size-4 shrink-0 text-success","aria-hidden":!0}),e.jsxs("p",{className:"text-dense text-foreground",children:["Remit ",s.version," is the latest version.",e.jsxs("span",{className:"text-faint",children:[" ","Checked ",h(s.checkedAt,o),"."]})]})]}),e.jsx(r,{variant:"secondary",size:"sm",className:"shrink-0",onClick:l,children:"Check again"})]})});case"checking":return e.jsx(n,{children:e.jsxs("div",{className:"flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",children:[e.jsxs("div",{className:"flex min-w-0 items-center gap-2",children:[e.jsx(g,{className:"size-4 shrink-0 animate-spin text-faint","aria-hidden":!0}),e.jsxs("p",{className:"text-dense text-muted-foreground",children:["Looking for a newer version. You are on ",s.version,"."]})]}),e.jsx(r,{variant:"secondary",size:"sm",className:"shrink-0",onClick:l,children:"Check again"})]})});case"neverChecked":return e.jsx(n,{children:e.jsxs("div",{className:"flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",children:[e.jsxs("div",{className:"flex min-w-0 items-start gap-2",children:[e.jsx(I,{className:"mt-0.5 size-4 shrink-0 text-faint","aria-hidden":!0}),e.jsxs("p",{className:"text-dense text-muted-foreground",children:["No update check has run yet. Remit checks for updates on its own in the background.",s.lastCheckedAt!==void 0&&e.jsxs("span",{className:"text-faint",children:[" ","Last checked"," ",h(s.lastCheckedAt,o),"."]})]})]}),e.jsx(r,{variant:"secondary",size:"sm",className:"shrink-0",onClick:l,children:"Check now"})]})});case"checkFailed":return e.jsx(n,{children:e.jsxs("div",{className:"space-y-2",children:[e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx(R,{className:"mt-0.5 size-4 shrink-0 text-faint","aria-hidden":!0}),e.jsxs("div",{className:"min-w-0 space-y-1",children:[e.jsx("p",{className:"text-dense text-foreground",children:"Could not reach the update source."}),e.jsx("p",{className:"text-xs text-muted-foreground",children:s.reason}),e.jsxs("p",{className:"text-xs text-faint",children:["You are still on ",s.version," and it keeps working.",s.lastCheckedAt!==void 0&&e.jsxs(e.Fragment,{children:[" ","Last successful check"," ",h(s.lastCheckedAt,o),"."]})]})]})]}),e.jsx("div",{className:"flex justify-end",children:e.jsx(r,{variant:"secondary",size:"sm",onClick:l,children:"Try again"})})]})});case"available":return e.jsx(n,{children:e.jsxs("div",{className:"space-y-3",children:[e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs("span",{className:"text-dense font-semibold text-foreground",children:["Remit ",s.release.version]}),e.jsx(U,{variant:"info-light",children:"update available"}),e.jsxs("span",{className:"text-xs text-faint",children:["released ",y(s.release.releasedAt)," · you are on ",s.version]})]}),e.jsx("p",{className:"text-dense text-muted-foreground",children:s.release.summary}),e.jsx("p",{className:"text-xs text-faint",children:"Installing restarts Remit, so mail stops loading for about a minute. If the new version does not come back up, the one you are running now is restored on its own."}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs(r,{size:"sm",onClick:m,children:[e.jsx(v,{}),"Install ",s.release.version]}),e.jsxs("a",{href:s.release.releaseNotesUrl,target:"_blank",rel:"noopener noreferrer",className:T({variant:"secondary",size:"sm"}),children:[e.jsx(f,{}),"Release notes"]})]})]})});case"applying":return e.jsx(n,{children:e.jsxs("div",{className:"flex min-w-0 items-center gap-2",children:[e.jsx(g,{className:"size-4 shrink-0 animate-spin text-link","aria-hidden":!0}),e.jsxs("p",{className:"text-dense text-muted-foreground",children:["Installing Remit ",s.target,". The restart screen has the details."]})]})});case"succeeded":return e.jsxs(e.Fragment,{children:[e.jsxs(S,{role:"status",className:"*:[svg]:text-success",children:[e.jsx(p,{"aria-hidden":"true"}),e.jsxs(z,{children:["Updated to Remit ",s.version,"."]}),e.jsxs(B,{children:["You were on ",s.previousVersion,"."," ",e.jsx("a",{href:s.releaseNotesUrl,target:"_blank",rel:"noopener noreferrer",children:"See what changed"}),"."]}),e.jsx(F,{children:e.jsx(r,{size:"icon-sm",variant:"ghost","aria-label":"Dismiss",onClick:t,children:e.jsx(V,{})})})]}),e.jsx(n,{children:e.jsxs("div",{className:"flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",children:[e.jsxs("div",{className:"flex min-w-0 items-center gap-2",children:[e.jsx(p,{className:"size-4 shrink-0 text-success","aria-hidden":!0}),e.jsxs("p",{className:"text-dense text-foreground",children:["Remit ",s.version," is running."]})]}),e.jsx(r,{variant:"secondary",size:"sm",className:"shrink-0",onClick:b,children:"Check for updates"})]})})]});case"rolledBack":return e.jsx(n,{tone:"danger",children:e.jsxs("div",{className:"space-y-3",children:[e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx(u,{className:"mt-0.5 size-4 shrink-0 text-destructive","aria-hidden":!0}),e.jsxs("div",{className:"min-w-0 space-y-1",children:[e.jsxs("p",{className:"text-dense font-semibold text-foreground",children:["Remit ",s.attemptedVersion," did not start. Remit reports that it put ",s.version," back."]}),e.jsxs("p",{className:"text-dense text-muted-foreground",children:["You are running ",s.version," again. A failed update can still have changed things on the way — the log below is the only account of what it got as far as doing."]})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-xs text-faint",children:"What Remit reported as the failure"}),e.jsx("code",{className:"block rounded-md tint [--c:var(--fabric-bad)] px-2 py-1 text-xs",children:s.reason})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-xs text-faint",children:"Read the full log before trying again:"}),e.jsx("code",{className:"block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground",children:s.logsCommand})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs(r,{variant:"secondary",size:"sm",onClick:m,children:[e.jsx(x,{}),"Try ",s.attemptedVersion," again"]}),e.jsxs(r,{variant:"ghost",size:"sm",onClick:t,children:["Stay on ",s.version]})]})]})});case"unreachable":return e.jsx(n,{tone:"danger",children:e.jsxs("div",{className:"space-y-2",children:[e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx(u,{className:"mt-0.5 size-4 shrink-0 text-destructive","aria-hidden":!0}),e.jsxs("div",{className:"min-w-0 space-y-1",children:[e.jsxs("p",{className:"text-dense font-semibold text-foreground",children:["Installing ",s.attemptedVersion," left the server unreachable."]}),e.jsx("p",{className:"text-dense text-muted-foreground",children:"Remit has answered again since, but nothing here can say what happened during the silence."})]})]}),e.jsx("code",{className:"block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground",children:s.logsCommand}),e.jsx("div",{className:"flex justify-end",children:e.jsx(r,{variant:"ghost",size:"sm",onClick:t,children:"Dismiss"})})]})});case"rollbackFailed":return e.jsx(n,{tone:"danger",children:e.jsxs("div",{className:"space-y-3",children:[e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx(u,{className:"mt-0.5 size-4 shrink-0 text-destructive","aria-hidden":!0}),e.jsxs("div",{className:"min-w-0 space-y-1",children:[e.jsxs("p",{className:"text-dense font-semibold text-foreground",children:["Remit ",s.attemptedVersion," did not start, and Remit could not put ",s.previousVersion," back."]}),e.jsx("p",{className:"text-dense text-muted-foreground",children:"This is the one outcome Remit cannot resolve on its own. The server is in a half-changed state and needs you at a shell. The log below is the only account of where it stopped."})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-xs text-faint",children:"What Remit reported as the failure"}),e.jsx("code",{className:"block rounded-md tint [--c:var(--fabric-bad)] px-2 py-1 text-xs",children:s.reason})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-xs text-faint",children:"Read the full log on the server:"}),e.jsx("code",{className:"block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground",children:s.logsCommand})]}),e.jsx("div",{className:"flex justify-end",children:e.jsx(r,{variant:"ghost",size:"sm",onClick:t,children:"Dismiss"})})]})});case"abandoned":return e.jsx(n,{tone:"danger",children:e.jsxs("div",{className:"space-y-3",children:[e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx(u,{className:"mt-0.5 size-4 shrink-0 text-faint","aria-hidden":!0}),e.jsxs("div",{className:"min-w-0 space-y-1",children:[e.jsxs("p",{className:"text-dense font-semibold text-foreground",children:["Remit ",s.attemptedVersion," was not installed. Nothing changed."]}),e.jsxs("p",{className:"text-dense text-muted-foreground",children:["The update stopped before it altered anything. You are still running ",s.version,"."]})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-xs text-faint",children:"What Remit reported"}),e.jsx("code",{className:"block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground",children:s.reason})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-xs text-faint",children:"Read the full log before trying again:"}),e.jsx("code",{className:"block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground",children:s.logsCommand})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs(r,{variant:"secondary",size:"sm",onClick:m,children:[e.jsx(x,{}),"Try ",s.attemptedVersion," again"]}),e.jsxs(r,{variant:"ghost",size:"sm",onClick:t,children:["Stay on ",s.version]})]})]})});default:return s}})();return e.jsxs("section",{className:"space-y-3",children:[e.jsxs("header",{className:"space-y-1",children:[e.jsx("h2",{className:"text-dense font-semibold text-foreground",children:"Updates"}),e.jsx("p",{className:"text-xs text-muted-foreground",children:"This Remit runs on your own server, so it updates when you say so. Your mail lives at your provider and is never touched by an update."})]}),w,c&&e.jsx("p",{role:"status",className:"text-xs text-muted-foreground",children:c})]})}L.__docgenInfo={description:`Updates, in Settings › Advanced.

A mail client is read first and administered second, so an available update
is stated here and nowhere else — no modal, no interruption, no repeat
asking. Applying one is consequential (the server goes away and comes back),
so it is never one click from this pane.`,methods:[],displayName:"SelfUpdateSection",props:{state:{required:!0,tsType:{name:"union",raw:`| { status: "upToDate"; version: string; checkedAt: number }
| { status: "checking"; version: string }
/**
 * A configured instance whose first automatic check has not landed yet. It is
 * its own resting state, never a spinner: the updater checks on a cadence, and
 * this is the honest account of the gap before the first result arrives.
 */
| { status: "neverChecked"; version: string; lastCheckedAt?: number }
| {
		status: "checkFailed";
		version: string;
		/** Plain-language cause, e.g. "no route to github.com". */
		reason: string;
		lastCheckedAt?: number;
  }
| { status: "available"; version: string; release: ReleaseInfo }
| {
		status: "applying";
		runId: UpdateRunId;
		version: string;
		target: string;
		phase: UpdatePhase;
		/** Seconds since the user consented, for honest "still working" copy. */
		elapsedSeconds: number;
  }
| {
		status: "succeeded";
		runId: UpdateRunId;
		version: string;
		previousVersion: string;
		releaseNotesUrl: string;
  }
| {
		status: "rolledBack";
		runId: UpdateRunId;
		/** The version running now — the old one, restored. */
		version: string;
		attemptedVersion: string;
		/** The server's own account of the failure, shown verbatim. */
		reason: string;
		logsCommand: string;
  }
| {
		status: "unreachable";
		runId: UpdateRunId;
		previousVersion: string;
		attemptedVersion: string;
		elapsedSeconds: number;
		logsCommand: string;
  }
| {
		status: "rollbackFailed";
		runId: UpdateRunId;
		attemptedVersion: string;
		previousVersion: string;
		/** The server's own account of the failure, shown verbatim. */
		reason: string;
		/** The command to read the full log, shown verbatim. */
		logsCommand: string;
  }
| {
		status: "abandoned";
		runId: UpdateRunId;
		/** The version still running — the run changed nothing. */
		version: string;
		attemptedVersion: string;
		/** The server's own account of why it stopped, shown verbatim. */
		reason: string;
		/** The command to read the full log, shown verbatim. */
		logsCommand: string;
  }`,elements:[{name:"signature",type:"object",raw:'{ status: "upToDate"; version: string; checkedAt: number }',signature:{properties:[{key:"status",value:{name:"literal",value:'"upToDate"',required:!0}},{key:"version",value:{name:"string",required:!0}},{key:"checkedAt",value:{name:"number",required:!0}}]}},{name:"signature",type:"object",raw:'{ status: "checking"; version: string }',signature:{properties:[{key:"status",value:{name:"literal",value:'"checking"',required:!0}},{key:"version",value:{name:"string",required:!0}}]}},{name:"signature",type:"object",raw:'{ status: "neverChecked"; version: string; lastCheckedAt?: number }',signature:{properties:[{key:"status",value:{name:"literal",value:'"neverChecked"',required:!0}},{key:"version",value:{name:"string",required:!0}},{key:"lastCheckedAt",value:{name:"number",required:!1}}]}},{name:"signature",type:"object",raw:`{
status: "checkFailed";
version: string;
/** Plain-language cause, e.g. "no route to github.com". */
reason: string;
lastCheckedAt?: number;
}`,signature:{properties:[{key:"status",value:{name:"literal",value:'"checkFailed"',required:!0}},{key:"version",value:{name:"string",required:!0}},{key:"reason",value:{name:"string",required:!0},description:'Plain-language cause, e.g. "no route to github.com".'},{key:"lastCheckedAt",value:{name:"number",required:!1}}]}},{name:"signature",type:"object",raw:'{ status: "available"; version: string; release: ReleaseInfo }',signature:{properties:[{key:"status",value:{name:"literal",value:'"available"',required:!0}},{key:"version",value:{name:"string",required:!0}},{key:"release",value:{name:"ReleaseInfo",required:!0}}]}},{name:"signature",type:"object",raw:`{
status: "applying";
runId: UpdateRunId;
version: string;
target: string;
phase: UpdatePhase;
/** Seconds since the user consented, for honest "still working" copy. */
elapsedSeconds: number;
}`,signature:{properties:[{key:"status",value:{name:"literal",value:'"applying"',required:!0}},{key:"runId",value:{name:"string",required:!0}},{key:"version",value:{name:"string",required:!0}},{key:"target",value:{name:"string",required:!0}},{key:"phase",value:{name:"union",raw:'"preparing" | "restarting" | "reconnecting"',elements:[{name:"literal",value:'"preparing"'},{name:"literal",value:'"restarting"'},{name:"literal",value:'"reconnecting"'}],required:!0}},{key:"elapsedSeconds",value:{name:"number",required:!0},description:'Seconds since the user consented, for honest "still working" copy.'}]}},{name:"signature",type:"object",raw:`{
status: "succeeded";
runId: UpdateRunId;
version: string;
previousVersion: string;
releaseNotesUrl: string;
}`,signature:{properties:[{key:"status",value:{name:"literal",value:'"succeeded"',required:!0}},{key:"runId",value:{name:"string",required:!0}},{key:"version",value:{name:"string",required:!0}},{key:"previousVersion",value:{name:"string",required:!0}},{key:"releaseNotesUrl",value:{name:"string",required:!0}}]}},{name:"signature",type:"object",raw:`{
status: "rolledBack";
runId: UpdateRunId;
/** The version running now — the old one, restored. */
version: string;
attemptedVersion: string;
/** The server's own account of the failure, shown verbatim. */
reason: string;
logsCommand: string;
}`,signature:{properties:[{key:"status",value:{name:"literal",value:'"rolledBack"',required:!0}},{key:"runId",value:{name:"string",required:!0}},{key:"version",value:{name:"string",required:!0},description:"The version running now — the old one, restored."},{key:"attemptedVersion",value:{name:"string",required:!0}},{key:"reason",value:{name:"string",required:!0},description:"The server's own account of the failure, shown verbatim."},{key:"logsCommand",value:{name:"string",required:!0}}]}},{name:"signature",type:"object",raw:`{
status: "unreachable";
runId: UpdateRunId;
previousVersion: string;
attemptedVersion: string;
elapsedSeconds: number;
logsCommand: string;
}`,signature:{properties:[{key:"status",value:{name:"literal",value:'"unreachable"',required:!0}},{key:"runId",value:{name:"string",required:!0}},{key:"previousVersion",value:{name:"string",required:!0}},{key:"attemptedVersion",value:{name:"string",required:!0}},{key:"elapsedSeconds",value:{name:"number",required:!0}},{key:"logsCommand",value:{name:"string",required:!0}}]}},{name:"signature",type:"object",raw:`{
status: "rollbackFailed";
runId: UpdateRunId;
attemptedVersion: string;
previousVersion: string;
/** The server's own account of the failure, shown verbatim. */
reason: string;
/** The command to read the full log, shown verbatim. */
logsCommand: string;
}`,signature:{properties:[{key:"status",value:{name:"literal",value:'"rollbackFailed"',required:!0}},{key:"runId",value:{name:"string",required:!0}},{key:"attemptedVersion",value:{name:"string",required:!0}},{key:"previousVersion",value:{name:"string",required:!0}},{key:"reason",value:{name:"string",required:!0},description:"The server's own account of the failure, shown verbatim."},{key:"logsCommand",value:{name:"string",required:!0},description:"The command to read the full log, shown verbatim."}]}},{name:"signature",type:"object",raw:`{
status: "abandoned";
runId: UpdateRunId;
/** The version still running — the run changed nothing. */
version: string;
attemptedVersion: string;
/** The server's own account of why it stopped, shown verbatim. */
reason: string;
/** The command to read the full log, shown verbatim. */
logsCommand: string;
}`,signature:{properties:[{key:"status",value:{name:"literal",value:'"abandoned"',required:!0}},{key:"runId",value:{name:"string",required:!0}},{key:"version",value:{name:"string",required:!0},description:"The version still running — the run changed nothing."},{key:"attemptedVersion",value:{name:"string",required:!0}},{key:"reason",value:{name:"string",required:!0},description:"The server's own account of why it stopped, shown verbatim."},{key:"logsCommand",value:{name:"string",required:!0},description:"The command to read the full log, shown verbatim."}]}}]},description:""},onCheck:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},onInstall:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:"Opens consent before anything is replaced."},onDismissResult:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:"Clears a finished result from the pane. Required: it is the only exit\nfrom `succeeded` and `rolledBack`, and without it the pane sticks on a\nred failure row for good."},now:{required:!1,tsType:{name:"number"},description:'Fixed "now" so stories and tests read the same relative times.',defaultValue:{value:"Date.now()",computed:!0}}}};export{L as S,Y as a};
