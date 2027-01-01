import{j as e,r as F}from"./iframe-wrmODriB.js";import{f as L,c as _,d as t,e as m,b as U}from"./self-update-BXW_yp1Y.js";import{B as H}from"./button-link-DiBkZBzz.js";import{S as Z}from"./side-panel-B4Yx6fUG.js";import{B as n,b as J}from"./button-C3pL_-zL.js";import{D as W}from"./download-aT5sbcUN.js";import{E as M,C as E}from"./external-link-B2rapJYY.js";import{c as K}from"./cn-9uPUWyqs.js";import{B as Q}from"./badge-BQFo9QPS.js";import{A as ee,a as se,b as ne,c as re}from"./alert-B-HMsB2R.js";import{T as I}from"./triangle-alert-_kawEMNS.js";import{c as te}from"./createLucideIcon-r-G-k1tZ.js";import{X as ae}from"./x-ceSAjDBL.js";import{L as D}from"./loader-circle-ml-O-Y8j.js";import{C as ie}from"./cloud-off-X50Nc-GB.js";import{C as oe}from"./clock-DzhCmjk9.js";import"./preload-helper-PPVm8Dsz.js";import"./stateAttributesMapping-D--T85Cb.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./overlay-scope-CbKwjTvH.js";import"./use-match-media-BpMfV3et.js";import"./notice-place-DAi8IUt5.js";import"./RightPanel-BdzWwm40.js";import"./pane-CLwQT48q.js";import"./Sheet-CdfZaET2.js";import"./FloatingRootStore-BA21whmY.js";import"./reason-parts-_Kal8T7D.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./useTimeout-CCzm40A2.js";import"./useControlled-DINU6rKk.js";import"./DialogTitle-fEnEoRqh.js";import"./inertValue-BmLeUZ14.js";import"./useScrollLock-Cejt4QBI.js";import"./store-BBjBW6EH.js";import"./clamp-DyuOe9kr.js";import"./scrollable-Dj0svvp-.js";import"./composite-DDjo2qYd.js";import"./DialogRoot-DAF3UKF_.js";import"./index-BFE4cMjq.js";const P={name:"rotate-ccw",size:24,node:[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}]]};P.node;const O=te(P),de=["Remit restarts. Mail stops loading for about a minute and this page will lose its connection while that happens.","Nothing is sent, deleted or moved. Your mail stays at your provider.","If the new version does not come back up, the version you are running now is restored automatically."];function V({open:s,currentVersion:d,release:l,appliesSchemaMigration:o=!1,onClose:u,onConfirm:S}){return e.jsxs(Z,{open:s,onClose:u,title:`Install Remit ${l.version}?`,description:`You are on ${d}. ${l.version} was released ${L(l.releasedAt)}.`,footer:e.jsxs(e.Fragment,{children:[e.jsx(n,{variant:"ghost",onClick:u,children:"Not now"}),e.jsxs(n,{onClick:S,children:[e.jsx(W,{}),"Install and restart"]}),e.jsxs(H,{variant:"secondary",target:"_blank",rel:"noopener noreferrer",href:l.releaseNotesUrl,children:[e.jsx(M,{}),"Release notes"]})]}),children:[e.jsx("p",{className:"text-sm text-muted-foreground",children:l.summary}),e.jsxs("ul",{className:"grid list-disc gap-2 pl-4 text-sm text-muted-foreground",children:[de.map(c=>e.jsx("li",{children:c},c)),o&&e.jsx("li",{children:"This version updates the database while Remit is offline. The step forward cannot be undone by hand, but a failed start is still rolled back to the version and data you have now."})]}),e.jsx("p",{className:"text-xs text-faint",children:"Good moment for this: when you are not waiting on a message."})]})}V.__docgenInfo={description:`Consent before the server replaces itself. Reflects what will happen in the
user's terms, in the order they will feel it, and leaves the way back open
until the moment they commit.`,methods:[],displayName:"SelfUpdateConsent",props:{open:{required:!0,tsType:{name:"boolean"},description:""},currentVersion:{required:!0,tsType:{name:"string"},description:""},release:{required:!0,tsType:{name:"ReleaseInfo"},description:""},appliesSchemaMigration:{required:!1,tsType:{name:"boolean"},description:`Whether installing this release runs a database migration during the
offline window. Stated only when the surface reports both schema versions
and the new one is higher; silence otherwise.`,defaultValue:{value:"false",computed:!1}},onClose:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},onConfirm:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""}}};function i({children:s,tone:d}){return e.jsx("div",{className:K("rounded-md border bg-card px-3 py-3",d==="danger"?"border-destructive/50":"border-border"),children:s})}function B({state:s,onCheck:d,onInstall:l,onDismissResult:o,now:u=Date.now()}){const[S,c]=F.useState(null),Y=s.status==="checking",$=s.status==="available",h=()=>{if(Y){c("Already checking. The result appears here in a moment.");return}c(null),d()},X=()=>{o(),h()},z=()=>{if(!$&&s.status!=="rolledBack"&&s.status!=="abandoned"){c("There is no update to install. Check for updates first — if one is found it appears here.");return}c(null),l()},G=(()=>{switch(s.status){case"upToDate":return e.jsx(i,{children:e.jsxs("div",{className:"flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",children:[e.jsxs("div",{className:"flex min-w-0 items-center gap-2",children:[e.jsx(E,{className:"size-4 shrink-0 text-success","aria-hidden":!0}),e.jsxs("p",{className:"text-dense text-foreground",children:["Remit ",s.version," is the latest version.",e.jsxs("span",{className:"text-faint",children:[" ","Checked ",_(s.checkedAt,u),"."]})]})]}),e.jsx(n,{variant:"secondary",size:"sm",className:"shrink-0",onClick:h,children:"Check again"})]})});case"checking":return e.jsx(i,{children:e.jsxs("div",{className:"flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",children:[e.jsxs("div",{className:"flex min-w-0 items-center gap-2",children:[e.jsx(D,{className:"size-4 shrink-0 animate-spin text-faint","aria-hidden":!0}),e.jsxs("p",{className:"text-dense text-muted-foreground",children:["Looking for a newer version. You are on ",s.version,"."]})]}),e.jsx(n,{variant:"secondary",size:"sm",className:"shrink-0",onClick:h,children:"Check again"})]})});case"neverChecked":return e.jsx(i,{children:e.jsxs("div",{className:"flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",children:[e.jsxs("div",{className:"flex min-w-0 items-start gap-2",children:[e.jsx(oe,{className:"mt-0.5 size-4 shrink-0 text-faint","aria-hidden":!0}),e.jsxs("p",{className:"text-dense text-muted-foreground",children:["No update check has run yet. Remit checks for updates on its own in the background.",s.lastCheckedAt!==void 0&&e.jsxs("span",{className:"text-faint",children:[" ","Last checked"," ",_(s.lastCheckedAt,u),"."]})]})]}),e.jsx(n,{variant:"secondary",size:"sm",className:"shrink-0",onClick:h,children:"Check now"})]})});case"checkFailed":return e.jsx(i,{children:e.jsxs("div",{className:"space-y-2",children:[e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx(ie,{className:"mt-0.5 size-4 shrink-0 text-faint","aria-hidden":!0}),e.jsxs("div",{className:"min-w-0 space-y-1",children:[e.jsx("p",{className:"text-dense text-foreground",children:"Could not reach the update source."}),e.jsx("p",{className:"text-xs text-muted-foreground",children:s.reason}),e.jsxs("p",{className:"text-xs text-faint",children:["You are still on ",s.version," and it keeps working.",s.lastCheckedAt!==void 0&&e.jsxs(e.Fragment,{children:[" ","Last successful check"," ",_(s.lastCheckedAt,u),"."]})]})]})]}),e.jsx("div",{className:"flex justify-end",children:e.jsx(n,{variant:"secondary",size:"sm",onClick:h,children:"Try again"})})]})});case"available":return e.jsx(i,{children:e.jsxs("div",{className:"space-y-3",children:[e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs("span",{className:"text-dense font-semibold text-foreground",children:["Remit ",s.release.version]}),e.jsx(Q,{variant:"info-light",children:"update available"}),e.jsxs("span",{className:"text-xs text-faint",children:["released ",L(s.release.releasedAt)," · you are on ",s.version]})]}),e.jsx("p",{className:"text-dense text-muted-foreground",children:s.release.summary}),e.jsx("p",{className:"text-xs text-faint",children:"Installing restarts Remit, so mail stops loading for about a minute. If the new version does not come back up, the one you are running now is restored on its own."}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs(n,{size:"sm",onClick:z,children:[e.jsx(W,{}),"Install ",s.release.version]}),e.jsxs("a",{href:s.release.releaseNotesUrl,target:"_blank",rel:"noopener noreferrer",className:J({variant:"secondary",size:"sm"}),children:[e.jsx(M,{}),"Release notes"]})]})]})});case"applying":return e.jsx(i,{children:e.jsxs("div",{className:"flex min-w-0 items-center gap-2",children:[e.jsx(D,{className:"size-4 shrink-0 animate-spin text-link","aria-hidden":!0}),e.jsxs("p",{className:"text-dense text-muted-foreground",children:["Installing Remit ",s.target,". The restart screen has the details."]})]})});case"succeeded":return e.jsxs(e.Fragment,{children:[e.jsxs(ee,{role:"status",className:"*:[svg]:text-success",children:[e.jsx(E,{"aria-hidden":"true"}),e.jsxs(se,{children:["Updated to Remit ",s.version,"."]}),e.jsxs(ne,{children:["You were on ",s.previousVersion,"."," ",e.jsx("a",{href:s.releaseNotesUrl,target:"_blank",rel:"noopener noreferrer",children:"See what changed"}),"."]}),e.jsx(re,{children:e.jsx(n,{size:"icon-sm",variant:"ghost","aria-label":"Dismiss",onClick:o,children:e.jsx(ae,{})})})]}),e.jsx(i,{children:e.jsxs("div",{className:"flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",children:[e.jsxs("div",{className:"flex min-w-0 items-center gap-2",children:[e.jsx(E,{className:"size-4 shrink-0 text-success","aria-hidden":!0}),e.jsxs("p",{className:"text-dense text-foreground",children:["Remit ",s.version," is running."]})]}),e.jsx(n,{variant:"secondary",size:"sm",className:"shrink-0",onClick:X,children:"Check for updates"})]})})]});case"rolledBack":return e.jsx(i,{tone:"danger",children:e.jsxs("div",{className:"space-y-3",children:[e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx(I,{className:"mt-0.5 size-4 shrink-0 text-destructive","aria-hidden":!0}),e.jsxs("div",{className:"min-w-0 space-y-1",children:[e.jsxs("p",{className:"text-dense font-semibold text-foreground",children:["Remit ",s.attemptedVersion," did not start. Remit reports that it put ",s.version," back."]}),e.jsxs("p",{className:"text-dense text-muted-foreground",children:["You are running ",s.version," again. A failed update can still have changed things on the way — the log below is the only account of what it got as far as doing."]})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-xs text-faint",children:"What Remit reported as the failure"}),e.jsx("code",{className:"block rounded-md tint [--c:var(--fabric-bad)] px-2 py-1 text-xs",children:s.reason})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-xs text-faint",children:"Read the full log before trying again:"}),e.jsx("code",{className:"block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground",children:s.logsCommand})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs(n,{variant:"secondary",size:"sm",onClick:z,children:[e.jsx(O,{}),"Try ",s.attemptedVersion," again"]}),e.jsxs(n,{variant:"ghost",size:"sm",onClick:o,children:["Stay on ",s.version]})]})]})});case"unreachable":return e.jsx(i,{tone:"danger",children:e.jsxs("div",{className:"space-y-2",children:[e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx(I,{className:"mt-0.5 size-4 shrink-0 text-destructive","aria-hidden":!0}),e.jsxs("div",{className:"min-w-0 space-y-1",children:[e.jsxs("p",{className:"text-dense font-semibold text-foreground",children:["Installing ",s.attemptedVersion," left the server unreachable."]}),e.jsx("p",{className:"text-dense text-muted-foreground",children:"Remit has answered again since, but nothing here can say what happened during the silence."})]})]}),e.jsx("code",{className:"block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground",children:s.logsCommand}),e.jsx("div",{className:"flex justify-end",children:e.jsx(n,{variant:"ghost",size:"sm",onClick:o,children:"Dismiss"})})]})});case"rollbackFailed":return e.jsx(i,{tone:"danger",children:e.jsxs("div",{className:"space-y-3",children:[e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx(I,{className:"mt-0.5 size-4 shrink-0 text-destructive","aria-hidden":!0}),e.jsxs("div",{className:"min-w-0 space-y-1",children:[e.jsxs("p",{className:"text-dense font-semibold text-foreground",children:["Remit ",s.attemptedVersion," did not start, and Remit could not put ",s.previousVersion," back."]}),e.jsx("p",{className:"text-dense text-muted-foreground",children:"This is the one outcome Remit cannot resolve on its own. The server is in a half-changed state and needs you at a shell. The log below is the only account of where it stopped."})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-xs text-faint",children:"What Remit reported as the failure"}),e.jsx("code",{className:"block rounded-md tint [--c:var(--fabric-bad)] px-2 py-1 text-xs",children:s.reason})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-xs text-faint",children:"Read the full log on the server:"}),e.jsx("code",{className:"block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground",children:s.logsCommand})]}),e.jsx("div",{className:"flex justify-end",children:e.jsx(n,{variant:"ghost",size:"sm",onClick:o,children:"Dismiss"})})]})});case"abandoned":return e.jsx(i,{tone:"danger",children:e.jsxs("div",{className:"space-y-3",children:[e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx(I,{className:"mt-0.5 size-4 shrink-0 text-faint","aria-hidden":!0}),e.jsxs("div",{className:"min-w-0 space-y-1",children:[e.jsxs("p",{className:"text-dense font-semibold text-foreground",children:["Remit ",s.attemptedVersion," was not installed. Nothing changed."]}),e.jsxs("p",{className:"text-dense text-muted-foreground",children:["The update stopped before it altered anything. You are still running ",s.version,"."]})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-xs text-faint",children:"What Remit reported"}),e.jsx("code",{className:"block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground",children:s.reason})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-xs text-faint",children:"Read the full log before trying again:"}),e.jsx("code",{className:"block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground",children:s.logsCommand})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs(n,{variant:"secondary",size:"sm",onClick:z,children:[e.jsx(O,{}),"Try ",s.attemptedVersion," again"]}),e.jsxs(n,{variant:"ghost",size:"sm",onClick:o,children:["Stay on ",s.version]})]})]})});default:return s}})();return e.jsxs("section",{className:"space-y-3",children:[e.jsxs("header",{className:"space-y-1",children:[e.jsx("h2",{className:"text-dense font-semibold text-foreground",children:"Updates"}),e.jsx("p",{className:"text-xs text-muted-foreground",children:"This Remit runs on your own server, so it updates when you say so. Your mail lives at your provider and is never touched by an update."})]}),G,S&&e.jsx("p",{role:"status",className:"text-xs text-muted-foreground",children:S})]})}B.__docgenInfo={description:`Updates, in Settings › Advanced.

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
}`,signature:{properties:[{key:"status",value:{name:"literal",value:'"abandoned"',required:!0}},{key:"runId",value:{name:"string",required:!0}},{key:"version",value:{name:"string",required:!0},description:"The version still running — the run changed nothing."},{key:"attemptedVersion",value:{name:"string",required:!0}},{key:"reason",value:{name:"string",required:!0},description:"The server's own account of why it stopped, shown verbatim."},{key:"logsCommand",value:{name:"string",required:!0},description:"The command to read the full log, shown verbatim."}]}}]},description:""},onCheck:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},onInstall:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:"Opens consent before anything is replaced."},onDismissResult:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:"Clears a finished result from the pane. Required: it is the only exit\nfrom `succeeded` and `rolledBack`, and without it the pane sticks on a\nred failure row for good."},now:{required:!1,tsType:{name:"number"},description:'Fixed "now" so stories and tests read the same relative times.',defaultValue:{value:"Date.now()",computed:!0}}}};const A=Date.parse("2026-07-20T12:00:00.000Z"),r="0.9.3",ns={title:"Design System/Settings/Self-update",component:B,parameters:{layout:"padded"},args:{now:A,onCheck:()=>{},onInstall:()=>{},onDismissResult:()=>{}},decorators:[s=>e.jsx("div",{className:"mx-auto max-w-2xl",children:e.jsx(s,{})})]},a=s=>({state:s}),p={args:a({status:"upToDate",version:r,checkedAt:A-21*6e4})},q={args:a({status:"checking",version:r})},g={args:a({status:"neverChecked",version:"unknown"})},v={args:a({status:"available",version:r,release:t})},x={args:a({status:"checkFailed",version:r,reason:"No route to github.com — the server has no outbound network.",lastCheckedAt:A-4320*6e4})},f={args:a({status:"succeeded",runId:m,version:t.version,previousVersion:r,releaseNotesUrl:t.releaseNotesUrl})},y={args:a({status:"rolledBack",runId:m,version:r,attemptedVersion:t.version,reason:'migration 0042_add_thread_index failed: relation "threads" does not exist',logsCommand:U})},k={args:a({status:"rollbackFailed",runId:m,attemptedVersion:t.version,previousVersion:r,reason:"migration 0042_add_thread_index failed and the snapshot restore errored: database is locked",logsCommand:U})},w={args:a({status:"abandoned",runId:m,version:r,attemptedVersion:t.version,reason:"manifest fetch timed out before anything was pulled",logsCommand:U})},b={args:a({status:"applying",runId:m,version:r,target:t.version,phase:"restarting",elapsedSeconds:30})},j={args:a({status:"unreachable",runId:m,previousVersion:r,attemptedVersion:t.version,elapsedSeconds:420,logsCommand:U})},C={render:()=>e.jsx(V,{open:!0,currentVersion:r,release:t,onClose:()=>{},onConfirm:()=>{}})},N={render:()=>e.jsx(V,{open:!0,currentVersion:r,release:t,appliesSchemaMigration:!0,onClose:()=>{},onConfirm:()=>{}})},R={render:()=>{const[s,d]=F.useState(!1),[l,o]=F.useState(!1);return e.jsxs(e.Fragment,{children:[e.jsx(B,{now:A,state:{status:"available",version:r,release:t},onCheck:()=>{},onInstall:()=>d(!0),onDismissResult:()=>{}}),l&&e.jsx("p",{className:"mt-3 text-xs text-faint",children:"Consent given — the app hands over to the blocking restart screen here."}),e.jsx(V,{open:s,currentVersion:r,release:t,onClose:()=>d(!1),onConfirm:()=>{d(!1),o(!0)}})]})}},T={args:a({status:"checking",version:r}),play:async({canvasElement:s})=>{s.querySelector("button")?.click()}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: withState({
    status: "upToDate",
    version: CURRENT,
    checkedAt: NOW - 21 * 60_000
  })
}`,...p.parameters?.docs?.source},description:{story:`The state this pane is in almost always. One line, no call to action, no
colour — running the latest version is not news.`,...p.parameters?.docs?.description}}};q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  args: withState({
    status: "checking",
    version: CURRENT
  })
}`,...q.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: withState({
    status: "neverChecked",
    version: "unknown"
  })
}`,...g.parameters?.docs?.source},description:{story:`A fresh, configured instance before its first automatic check has landed. The
honest resting state, not a spinner: it says a check has not run and that Remit
checks on its own, and offers a manual check. This is what every install shows
until the updater writes its first result.`,...g.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  args: withState({
    status: "available",
    version: CURRENT,
    release: demoRelease
  })
}`,...v.parameters?.docs?.source},description:{story:`An update exists. It is stated — version, date, one line of what changes, a
link to the full notes — and then it waits. Nothing here follows the user
back to their mail.`,...v.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  args: withState({
    status: "checkFailed",
    version: CURRENT,
    reason: "No route to github.com — the server has no outbound network.",
    lastCheckedAt: NOW - 3 * 24 * 60 * 60_000
  })
}`,...x.parameters?.docs?.source},description:{story:`Cannot reach the update source. This is not a failure of the running Remit
and does not dress itself up as one: it names the cause, says the installed
version keeps working, and offers the retry.`,...x.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: withState({
    status: "succeeded",
    runId: demoRunId,
    version: demoRelease.version,
    previousVersion: CURRENT,
    releaseNotesUrl: demoRelease.releaseNotesUrl
  })
}`,...f.parameters?.docs?.source},description:{story:`Back on a reachable server, on the new version. Dismissible, and gone for
good once dismissed.`,...f.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  args: withState({
    status: "rolledBack",
    runId: demoRunId,
    version: CURRENT,
    attemptedVersion: demoRelease.version,
    reason: 'migration 0042_add_thread_index failed: relation "threads" does not exist',
    logsCommand: demoLogsCommand
  })
}`,...y.parameters?.docs?.source},description:{story:`The new version did not start and Remit reports having put the old one back.
The pane repeats that report and no more: a failed migration is exactly the
case where something was changed on the way, so "nothing was lost" is not a
claim this screen is in any position to make.`,...y.parameters?.docs?.description}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  args: withState({
    status: "rollbackFailed",
    runId: demoRunId,
    attemptedVersion: demoRelease.version,
    previousVersion: CURRENT,
    reason: "migration 0042_add_thread_index failed and the snapshot restore errored: database is locked",
    logsCommand: demoLogsCommand
  })
}`,...k.parameters?.docs?.source},description:{story:`The new version did not start and the rollback to the old one failed too.
The one outcome Remit cannot resolve on its own: it names the failure and the
log verbatim, claims no running version, and sends the operator to a shell.`,...k.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  args: withState({
    status: "abandoned",
    runId: demoRunId,
    version: CURRENT,
    attemptedVersion: demoRelease.version,
    reason: "manifest fetch timed out before anything was pulled",
    logsCommand: demoLogsCommand
  })
}`,...w.parameters?.docs?.source},description:{story:`The run stopped before it changed anything — a manifest that could not be
fetched, a preflight that refused. Nothing was installed and nothing was
touched, so the pane says exactly that and offers the retry.`,...w.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  args: withState({
    status: "applying",
    runId: demoRunId,
    version: CURRENT,
    target: demoRelease.version,
    phase: "restarting",
    elapsedSeconds: 30
  })
}`,...b.parameters?.docs?.source},description:{story:`An update is running. The blocking screen owns the window; the pane behind it
still says what is going on rather than going blank.`,...b.parameters?.docs?.description}}};j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  args: withState({
    status: "unreachable",
    runId: demoRunId,
    previousVersion: CURRENT,
    attemptedVersion: demoRelease.version,
    elapsedSeconds: 420,
    logsCommand: demoLogsCommand
  })
}`,...j.parameters?.docs?.source},description:{story:`The server answered again after a silence the client could not see into. It
says exactly that, and points at the log rather than guessing.`,...j.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  render: () => <SelfUpdateConsent open currentVersion={CURRENT} release={demoRelease} onClose={() => {}} onConfirm={() => {}} />
}`,...C.parameters?.docs?.source},description:{story:`Consent. Reflects the three things the user will actually feel — the pause,
that mail is untouched, and the automatic way back — before anything is
replaced. "Not now" is always the easiest button to hit.`,...C.parameters?.docs?.description}}};N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  render: () => <SelfUpdateConsent open currentVersion={CURRENT} release={demoRelease} appliesSchemaMigration onClose={() => {}} onConfirm={() => {}} />
}`,...N.parameters?.docs?.source},description:{story:`Consent for a release that also migrates the database. The extra line states
the forward step is one-way but a failed start is still rolled back — shown
only when the surface reports a higher schema version than the running one.`,...N.parameters?.docs?.description}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  render: () => {
    const [open, setOpen] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    return <>
                <SelfUpdateSection now={NOW} state={{
        status: "available",
        version: CURRENT,
        release: demoRelease
      }} onCheck={() => {}} onInstall={() => setOpen(true)} onDismissResult={() => {}} />
                {confirmed && <p className="mt-3 text-xs text-faint">
                        Consent given — the app hands over to the blocking restart screen
                        here.
                    </p>}
                <SelfUpdateConsent open={open} currentVersion={CURRENT} release={demoRelease} onClose={() => setOpen(false)} onConfirm={() => {
        setOpen(false);
        setConfirmed(true);
      }} />
            </>;
  }
}`,...R.parameters?.docs?.source},description:{story:`Consent reached from the pane, and declined. The offer stays exactly where
it was; declining costs nothing and is not asked about again.`,...R.parameters?.docs?.description}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  args: withState({
    status: "checking",
    version: CURRENT
  }),
  play: async ({
    canvasElement
  }) => {
    canvasElement.querySelector<HTMLButtonElement>("button")?.click();
  }
}`,...T.parameters?.docs?.source},description:{story:`Pressing "Check again" while a check is already running. The control is
never disabled — it no-ops and says why, per the UX tenets.`,...T.parameters?.docs?.description}}};const rs=["UpToDate","Checking","NeverChecked","UpdateAvailable","CheckFailedOffline","Succeeded","RolledBack","RollbackFailed","Abandoned","ApplyingBehindTheOverlay","RecoveredAfterUnreachable","ConfirmBeforeInstalling","ConfirmWithSchemaMigration","ConsentFlow","PressingCheckWhileChecking"];export{w as Abandoned,b as ApplyingBehindTheOverlay,x as CheckFailedOffline,q as Checking,C as ConfirmBeforeInstalling,N as ConfirmWithSchemaMigration,R as ConsentFlow,g as NeverChecked,T as PressingCheckWhileChecking,j as RecoveredAfterUnreachable,k as RollbackFailed,y as RolledBack,f as Succeeded,p as UpToDate,v as UpdateAvailable,rs as __namedExportsOrder,ns as default};
