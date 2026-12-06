import{j as d}from"./iframe-ClOepYeZ.js";import{I as g}from"./intelligence-panel-DnNNabeH.js";import{s as f,a as b,w as k}from"./spam-fixtures-z-0-SrO5.js";import{S as R}from"./spam-verdict-panel-C6WODD47.js";import"./preload-helper-PPVm8Dsz.js";import"./category-presentation-4vprz89G.js";import"./cn-IyxL_b2c.js";import"./avatar-hZ2bqAR_.js";import"./badge-BSnxnnKQ.js";import"./button-ABMDeNsj.js";import"./calendar-event-chip-DUsqIvhq.js";import"./calendar-color-CqvBY603.js";import"./repeat-Q0wmQh12.js";import"./createLucideIcon-B-JOS_DK.js";import"./mail-CfvX7_UW.js";import"./globe-DBGdtfoa.js";import"./calendar-failure-note-BEIX-7GT.js";import"./triangle-alert-BJ58Txlp.js";import"./calendar-invite-card-BN8zRz2y.js";import"./attendee-row-v_CV41DF.js";import"./minus-BEGIEs1b.js";import"./x-_R9tB-zD.js";import"./clock-D38zUBhY.js";import"./check-TfiN-s93.js";import"./calendar-clash-strip-OVFnAt1-.js";import"./calendar-parse-badge-CakepnC4.js";import"./file-text-CdOEcRh4.js";import"./map-pin-DNxRhJ8j.js";import"./trash-Dem8_cPJ.js";import"./bell-off-DsyISsZc.js";import"./calendar-slot-offers-CJ8j8DIK.js";import"./calendar-suggestion-list-D3G4spbR.js";import"./sparkles-BEXbZT4P.js";import"./event-suggestion-card--bTQ5-pP.js";import"./blocked-reason-Dtzqh9jF.js";import"./plus-BHxO-H9G.js";import"./intelligence-section-CBopoLk7.js";import"./calendar-days-D4aXW_Xa.js";import"./reply-C9ZUUyDq.js";import"./enums-GT5Spijy.js";import"./segmented-control-UyD5BXhm.js";import"./star-CT5ncd3P.js";import"./spam-copy-BkJFtcVg.js";import"./spam-row-marker-C0qReWCN.js";import"./label-chip-7Kq1lvCg.js";import"./label-color-CbbIIEbk.js";const e={sender:{name:"Alex Rivera",email:"alex@example.com",trust:"wellknown",firstSeenLabel:"Jan 2025"},category:{value:"personal"},spamAction:"reportSpam"},ue={title:"Playground/Shipped/Mail/IntelligencePanel",component:g,parameters:{layout:"centered"}},a={args:{data:e}},r={args:{data:{...e,sender:{name:"Mailbox Admin",email:"missing_mailbox@missing_domain",trust:"unknown",firstSeenLabel:"today",addressUnverified:!0},category:{value:"uncategorized"}}}},o={args:{data:e,actions:{onReportSpam:()=>{}}}},n={args:{data:e,actions:{onReportSpam:()=>{}},spamCheck:d.jsx(R,{verdict:k,label:b,thresholds:f,placement:"MoveToSpam",linkComponent:({className:l,children:S})=>d.jsx("a",{href:"/settings/spam",className:l,children:S}),reportIssueHref:()=>"https://github.com/remit-mail/reader/issues/new",onNotSpam:()=>{}})}},t={args:{data:{...e,spamAction:"undoSpamReport"},actions:{onNotSpam:()=>{}}}},s={args:{data:e,actions:{onReportSpam:()=>{}},reportSpamPending:!0}},u={name:"Weekly Deals",email:"news@deals.example",trust:"unknown",firstSeenLabel:"today"},m={args:{data:{...e,sender:u,category:{value:"newsletter"},placement:{action:"MoveToInbox",confidence:"Unsure",fromPlacement:"junk",reasons:["no-confident-signal","junk-not-rescued"],dryRun:!1}},actions:{onReportSpam:()=>{}}}},p={args:{data:{...e,sender:u,category:{value:"automated"},placement:{action:"MoveToJunk",confidence:"Confident",fromPlacement:"junk",reasons:["classifier=spam"],dryRun:!1},spamAction:"notSpam"},actions:{onNotSpam:()=>{}}}},i={args:{data:e,actions:{onReportSpam:()=>{}}}},c={args:{data:{...e,spamAction:"undoSpamReport"},actions:{onNotSpam:()=>{}},notSpamPending:!0}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    data: base
  }
}`,...a.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      sender: {
        name: "Mailbox Admin",
        email: "missing_mailbox@missing_domain",
        trust: "unknown",
        firstSeenLabel: "today",
        addressUnverified: true
      },
      category: {
        value: "uncategorized"
      }
    }
  }
}`,...r.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    }
  }
}`,...o.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    },
    spamCheck: <SpamVerdictPanel verdict={warnSpamVerdict} label={spamLabelFixture} thresholds={spamThresholdsFixture} placement="MoveToSpam" linkComponent={({
      className,
      children
    }) => <a href="/settings/spam" className={className}>
                        {children}
                    </a>} reportIssueHref={() => "https://github.com/remit-mail/reader/issues/new"} onNotSpam={() => {}} />
  }
}`,...n.parameters?.docs?.source},description:{story:"A warned message: the Spam check section sits under Sender.",...n.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      spamAction: "undoSpamReport"
    },
    actions: {
      onNotSpam: () => {}
    }
  }
}`,...t.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    },
    reportSpamPending: true
  }
}`,...s.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      sender: unknownSender,
      category: {
        value: "newsletter"
      },
      placement: {
        action: "MoveToInbox",
        confidence: "Unsure",
        fromPlacement: "junk",
        reasons: ["no-confident-signal", "junk-not-rescued"],
        dryRun: false
      }
    },
    actions: {
      onReportSpam: () => {}
    }
  }
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      sender: unknownSender,
      category: {
        value: "automated"
      },
      placement: {
        action: "MoveToJunk",
        confidence: "Confident",
        fromPlacement: "junk",
        reasons: ["classifier=spam"],
        dryRun: false
      },
      spamAction: "notSpam"
    },
    actions: {
      onNotSpam: () => {}
    }
  }
}`,...p.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    }
  }
}`,...i.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      spamAction: "undoSpamReport"
    },
    actions: {
      onNotSpam: () => {}
    },
    notSpamPending: true
  }
}`,...c.parameters?.docs?.source}}};const le=["Default","UnreadableSender","Reportable","WithSpamCheck","Reported","ReportSpamPending","MovedOutOfJunkUnsure","KeptInJunkByClassifier","LeftInInboxNoVerdict","NotSpamPending"];export{a as Default,p as KeptInJunkByClassifier,i as LeftInInboxNoVerdict,m as MovedOutOfJunkUnsure,c as NotSpamPending,s as ReportSpamPending,o as Reportable,t as Reported,r as UnreadableSender,n as WithSpamCheck,le as __namedExportsOrder,ue as default};
