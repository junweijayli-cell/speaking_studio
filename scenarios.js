(function(root){
  'use strict';
  const built = [
    ['Present a design, make a decision','Project architect','Client steering committee','Recommend one of two façade options. Explain the trade-off between initial cost, maintenance and thermal comfort.','The client needs to approve an option today.','Lead with your recommendation. Avoid acronyms.'],
    ['Explain a three-week delay','Project manager','Client project director','Explain why structural coordination has added three weeks, what you have already done and the decision needed to recover time.','The opening date has already been announced.','State the impact before the background.'],
    ['Make the authority briefing count','Qualified professional','Agency review officer','Explain a proposed accessibility approach and ask for agreement on the submission route.','A late interpretation could force a redesign.','Explain every technical term on first use.'],
    ['Untangle a site clash','Design coordinator','Main contractor and consultants','Resolve a clash between a services route and a structural beam. Name the next action and owner.','Works in the affected zone are paused.','Finish with an owner and a deadline.'],
    ['Win the tender interview','Design lead','Tender evaluation panel','Explain why your team is best placed to deliver a complex refurbishment in an occupied building.','The panel has heard four similar proposals.','Use one specific example instead of superlatives.'],
    ['Challenge the design kindly','Senior architect','Internal design team','Explain why the current circulation strategy needs another iteration and propose a focused review.','The team has invested two weeks in the current option.','Separate the people from the design problem.'],
    ['Defend a cost increase','Project director','Client finance lead','Explain an eight-percent increase driven by a changed ground condition and recommend a way forward.','The approved budget has no remaining contingency.','Give the number in your first sentence.'],
    ['Break the submission news','Submission lead','Client representative','Explain that a required submission will miss its intended date. Own the issue and propose a recovery plan.','The client was expecting confirmation this afternoon.','No passive voice when describing responsibility.'],
    ['Ask for a scope freeze','Lead consultant','Client user groups','Request a design freeze for the next submission and explain how later changes will be handled.','New requests arrive every week.','Make one clear ask.'],
    ['Explain infrastructure simply','Civil engineer','Residents at a consultation','Explain why drainage infrastructure needs upgrading and how disruption will be reduced.','Residents worry about access and noise.','No engineering abbreviations.'],
    ['Address the safety observation','Resident engineer','Site management team','Describe an unsafe access arrangement and request immediate corrective action before work resumes.','A near miss was reported this morning.','Be direct without assigning blame.'],
    ['Recommend a value-engineering option','Cost consultant','Client design committee','Recommend a lower-cost ceiling system while acknowledging acoustic and maintenance trade-offs.','Savings are required without reducing usability.','State what is preserved and what changes.'],
    ['Brief a new stakeholder','Project lead','New client sponsor','Explain the project purpose, current decision and biggest delivery risk.','The sponsor has five other projects to oversee.','Keep to three points.'],
    ['Turn defects into action','Architect','Contractor project manager','Prioritise three recurring waterproofing defects and propose a close-out sequence.','Handover is approaching.','Describe observable facts.'],
    ['Explain the maintenance trade-off','Facilities consultant','Building operator','Compare two plant-access strategies and recommend the safer maintenance arrangement.','The cheapest option creates a long-term access burden.','Translate technical benefits into daily operations.'],
    ['Respond to an agency comment','Design manager','Agency review team','Explain how the revised scheme addresses a comment on pedestrian access. Identify one outstanding question.','A further review cycle could delay approval.','Answer the comment before giving context.'],
    ['Coordinate a live change','BIM lead','Multidisciplinary consultants','Explain a model change that affects three disciplines and secure agreement on a coordination deadline.','Uncoordinated information is about to be issued.','Expand the first acronym you use.'],
    ['Discuss a contract variation','Contract administrator','Client and contractor','Describe the facts behind a disputed variation and propose a joint review of records.','Relationships are becoming strained.','Distinguish known facts from open questions.'],
    ['Make the sustainability case','Sustainability lead','Client investment committee','Recommend a higher-performance envelope and explain the operational benefit and upfront cost.','Capital and operating budgets have different owners.','Use a concrete user benefit.'],
    ['Explain the preliminary findings','Geotechnical engineer','Project steering group','Present preliminary ground findings, the uncertainty and the next investigation step.','The team wants certainty before the evidence supports it.','State what you do and do not know.'],
    ['Reset the consultant meeting','Project manager','Consultant team','Bring a discussion back to the two decisions required to issue coordinated drawings.','The meeting has drifted into detail.','Make the transition in one sentence.'],
    ['Protect an occupied building','Construction planner','Building operations team','Explain the proposed phasing for noisy works and request agreement on access windows.','Business operations must continue.','Acknowledge the operational concern first.'],
    ['Escalate a reticulation risk','Services engineer','Client project manager','Explain a dependency in the water reticulation design and ask for an urgent utility confirmation.','A late connection point could alter the plant room.','Translate reticulation into plain language.'],
    ['Present a substructure option','Structural engineer','Nontechnical client board','Compare foundation approaches and recommend the next investigation before committing.','Cost estimates depend on an unverified assumption.','Avoid overstating certainty.'],
    ['Discuss stakeholder feedback','Urban designer','Design review panel','Summarise conflicting feedback and propose one design response that addresses the main concern.','No single option satisfies everyone.','Explain the selection criterion.'],
    ['Hand over a work package','Package architect','Incoming colleague','Explain package status, outstanding decisions and the action due tomorrow.','You will be away during the next coordination cycle.','Finish with the next action.'],
    ['Clarify statutory requirements','Compliance lead','Client user representative','Explain why a requested layout conflicts with a statutory requirement and offer an alternative.','The requested layout is important to the user.','Explain the reason without hiding behind jargon.'],
    ['Recover a missed coordination issue','Design lead','Client and contractor','Acknowledge a missed opening in a slab and explain how the team will assess the correction.','The client is questioning the checking process.','Take responsibility before explaining process.'],
    ['Close the design workshop','Workshop facilitator','User group and design team','Summarise what was agreed, what remains open and who will resolve it.','Attendees disagree about what was decided.','Use agreed, open and next as signposts.'],
    ['Make the case for more review time','Project architect','Project director','Request an extra review day before issuing a complex tender package and explain the delivery trade-off.','The issue date is important to procurement.','Offer a practical alternative.']
  ];
  const generic = [
    ['A standup with a point','Team member','Project team','Give a concise update on progress, the current blocker and what help you need.','The meeting is already running late.','Lead with the blocker.'],
    ['The quarterly update','Department lead','Leadership team','Explain the quarter’s main result, why it happened and the one priority for next quarter.','Leadership needs to allocate resources.','Use one number and one clear ask.'],
    ['Introduce yourself at all-hands','New team member','The whole organisation','Introduce your role, what you can help with and one human detail people will remember.','This is your first impression.','Use everyday language.'],
    ['Push back on scope','Project lead','Internal client','Explain why a new request cannot fit the current deadline and offer two workable choices.','The relationship matters as much as the deadline.','Say what is possible.'],
    ['Brief an executive','Programme manager','Executive sponsor','Explain a decision needed, the consequence of waiting and your recommendation.','You have one minute of their attention.','Put the decision in sentence one.'],
    ['Have the performance conversation','People manager','Direct report','Describe one observed behaviour, its impact and an achievable next step.','The person may feel defensive.','Give a specific example without labelling the person.'],
    ['Ask for resources','Team lead','Budget owner','Request temporary support and explain the outcome it will protect.','Another team is asking for the same support.','Make the amount and duration explicit.'],
    ['Say no to a deadline','Individual contributor','Your manager','Explain why a deadline is at risk and propose a narrower deliverable.','You want to be seen as dependable.','Own your recommendation.'],
    ['Explain a mistake','Team member','Your manager','Describe a mistake, its impact and the corrective action already underway.','Trust needs to be rebuilt.','Use active voice.'],
    ['Welcome a new colleague','Team lead','New starter','Explain how the team works and the first useful step they can take.','The new colleague is overloaded with information.','Keep to three useful ideas.'],
    ['Recommend a process change','Operations lead','Cross-functional team','Explain a repeated source of rework and propose a small trial.','People are tired of new initiatives.','Give an observable success measure.'],
    ['Disagree in a meeting','Project specialist','Senior colleague','Explain a concern with a proposed approach and recommend an alternative.','The senior colleague has already voiced a preference.','Challenge the idea respectfully.'],
    ['Pitch a small experiment','Product lead','Decision-making group','Propose a two-week experiment and explain what it would teach the team.','There is little appetite for a large commitment.','Separate the experiment from a full rollout.'],
    ['Explain a complex idea','Subject specialist','New graduate','Explain a concept from your work using an everyday analogy.','The listener has no technical background.','Use no acronyms.'],
    ['Negotiate a handover','Project coordinator','Another department','Ask another department to accept ownership of a deliverable and clarify the support you can offer.','Responsibilities have been ambiguous.','Name the owner and next step.'],
    ['Respond to an unhappy customer','Account manager','Customer','Acknowledge a delayed response and explain when and how you will resolve the issue.','The customer has escalated twice.','Acknowledge the impact before the explanation.'],
    ['Summarise a busy meeting','Facilitator','Meeting participants','Close a meeting with decisions, actions and owners.','People have different interpretations of the outcome.','Distinguish decisions from suggestions.'],
    ['Give constructive peer feedback','Team member','Colleague','Explain how a handover could be clearer and suggest one practical adjustment.','You work together every day.','Describe the effect on the work.'],
    ['Celebrate the team','Team lead','Whole department','Recognise a specific contribution and explain why it mattered.','You want recognition to feel credible.','Avoid generic praise.'],
    ['Explain a budget variance','Operations manager','Finance partner','Explain a variance, what is temporary and what action you recommend.','Finance needs a reliable forecast.','Lead with the size and cause.'],
    ['Ask a useful question','New project member','Project sponsor','Ask a question that clarifies the desired outcome and how success will be judged.','The kickoff has focused mostly on activities.','Make one question easy to answer.'],
    ['Address competing priorities','Team lead','Your manager','Explain a conflict between two urgent deliverables and recommend which comes first.','Both stakeholders expect priority.','Ask for an explicit trade-off.'],
    ['Make an introduction','Event host','Workshop audience','Introduce a speaker by connecting their experience to the audience’s question.','The audience is ready to get started.','Keep the spotlight on the speaker.'],
    ['Handle an unexpected objection','Project lead','Stakeholder group','Respond to a concern that a proposal adds work for another team.','The proposal was nearly approved.','Answer the concern in the first sentence.'],
    ['Explain a policy change','People operations lead','All staff','Explain a change in a routine process, why it matters and what people should do next.','Staff worry it will add administration.','Use a before-and-after example.'],
    ['Ask for mentorship','Early-career colleague','Senior colleague','Ask for a specific kind of guidance and propose a manageable commitment.','The senior colleague has limited time.','Make the ask concrete and modest.'],
    ['Recover a drifting discussion','Meeting chair','Project working group','Redirect a discussion to the decision on the agenda without dismissing useful concerns.','Time is nearly up.','Acknowledge, redirect, ask.'],
    ['Speak about uncertainty','Analyst','Leadership team','Explain an early signal in the data and recommend what to monitor before acting.','People want a definitive answer now.','Distinguish evidence from interpretation.'],
    ['Negotiate a changed requirement','Service lead','Internal client','Explain the impact of a late requirement and agree on what can move.','The launch date is fixed.','Offer two specific options.'],
    ['Close with a clear ask','Project owner','Steering group','Summarise the case for a proposal and request the exact approval needed today.','Discussion has covered many side issues.','Finish with a decision and a date.']
  ];
  const make = (rows,pack) => rows.map((r,i)=>({id:pack+'-'+(i+1),pack,title:r[0],role:r[1],audience:r[2],ask:r[3],stakes:r[4],constraint:r[5],duration:i%3===0?60:i%3===1?90:120,difficulty:i<10?'Foundations':i<20?'Stretch':'Challenge'}));
  const data={
    scenarios:[...make(built,'built'),...make(generic,'generic')],
    packs:{built:'Built environment',generic:'Everyday workplace',custom:'My prompts'},
    targets:[
      {id:'meeting-words',title:'Make the meeting words clear',category:'Workplace diction',text:'The preliminary infrastructure review requires statutory approval and stakeholder coordination.',min:90,max:120},
      {id:'substructure',title:'Land every syllable',category:'Workplace diction',text:'The substructure and reticulation strategy requires particular attention during the preliminary review.',min:95,max:125},
      {id:'clusters',title:'Finish the consonants',category:'Consonant clusters',text:'Strict structural checks prevent unexpected project risks and protect the next construction stage.',min:100,max:130},
      {id:'red-leather',title:'A little tongue gymnastics',category:'Tongue twister',text:'Red leather, yellow leather. Red leather, yellow leather. Red leather, yellow leather.',min:100,max:135},
      {id:'unique',title:'Give each word its space',category:'Tongue twister',text:'Unique New York. You know you need unique New York. Unique New York.',min:100,max:140},
      {id:'sixth',title:'Take on the tricky clusters',category:'Tongue twister',text:'The sixth sick sheikh’s sixth sheep’s sick. Six sleek swans swam swiftly southwards.',min:90,max:125},
      {id:'brief',title:'A crisp client briefing',category:'Workplace diction',text:'Our recommendation is to proceed with the revised specification, subject to stakeholder confirmation and statutory clearance.',min:110,max:145},
      {id:'precision',title:'Precise without rushing',category:'Consonant clusters',text:'Please send the final revised drawings before Thursday. Check the first three sheets and confirm the next steps.',min:110,max:150},
      {id:'sibilants',title:'Keep the soft sounds distinct',category:'Tongue twister',text:'She sells seashells by the seashore. The shells she sells are surely seashells.',min:110,max:155},
      {id:'challenge',title:'A confident closing line',category:'Workplace diction',text:'To protect the construction programme, we recommend confirming the infrastructure strategy today and appointing a stakeholder representative by Friday.',min:120,max:160}
    ],
    frameworks:{
      PREP:{name:'PREP',description:'A clear point, with a reason to believe it.',beats:[['Point','State your position.'],['Reason','Explain why it matters.'],['Example','Make it concrete.'],['Point','Land your recommendation.']]},
      STAR:{name:'STAR',description:'Turn experience into a story with an outcome.',beats:[['Situation','Set just enough context.'],['Task','Name your responsibility.'],['Action','Say what you did.'],['Result','Show what changed.']]},
      SCQA:{name:'SCQA',description:'Build a case that leads naturally to an answer.',beats:[['Situation','Establish the shared context.'],['Complication','Name what changed.'],['Question','Frame the decision.'],['Answer','Give your recommendation.']]},
      WSN:{name:'What · So what · Now what',description:'Move from observation to meaning to action.',beats:[['What','Describe what happened.'],['So what','Explain why it matters.'],['Now what','Make the next step clear.']]}
    },
    coldQuestions:['Who pays for the additional cost, and what is your recommendation?','Why wasn’t this risk flagged earlier?','What exactly do you need us to decide today?','What happens if we do nothing for two weeks?','What have you ruled out, and why?','Who owns the next step, and when will it be done?','What is the strongest argument against your recommendation?','How will we know whether your approach is working?'],
    fillers:['um','uh','erm','er','ah'],
    crutches:['basically','actually','sort of','kind of','you know','i mean','just','i think'],
    hedges:['maybe','i think','sort of','a bit','just','hopefully','perhaps','possibly'],
    jargon:{built:['URA','BCA','QP','GFA','M&E','RC','BIM','TOP','CSC','RFI'],generic:['KPI','ROI','OKR','SLA','BAU','ETA','FYI']},
    acronymDefinitions:{URA:'Urban Redevelopment Authority',BCA:'Building and Construction Authority',QP:'qualified person',GFA:'gross floor area','M&E':'mechanical and electrical',RC:'reinforced concrete',BIM:'building information modelling',TOP:'temporary occupation permit',CSC:'certificate of statutory completion',RFI:'request for information',KPI:'key performance indicator',ROI:'return on investment',OKR:'objectives and key results',SLA:'service level agreement',BAU:'business as usual',ETA:'estimated time of arrival',FYI:'for your information'},
    defaultWeights:{pace:25,tics:20,sentence:20,opening:20,variety:15}
  };
  root.StudioData=data;
  if(typeof module!=='undefined'&&module.exports)module.exports=data;
})(typeof window!=='undefined'?window:globalThis);
