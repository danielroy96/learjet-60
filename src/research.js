import './report.css'
import './descentProfile.css'
import {$} from './ui.js'
import {isChapter} from './questions.js'
import {bindGuide,unbindGuide} from './guide.js'
import {studyViews} from './studies.js'
import {storyFacts,storySeries} from './story.js'
import {studyFields} from './controls/analysis/fields.js'
import {renderControls,clearControls} from './controls/render.js'
import StoryHead from './controls/story/StoryHead.vue'
import StoryBody from './controls/story/StoryBody.vue'
import StudyHead from './controls/analysis/StudyHead.vue'
import StudyMore from './controls/analysis/StudyMore.vue'
import {shallowReactive} from 'vue'

// The page is rebuilt from the selected inputs. Release its Vue controls and
// any queued disclosure handlers when leaving or replacing it.
export function unmountAnalysis(){
 const host=$('#analysis')
 if(!host.firstChild)return
 unbindGuide()
 for(const control of [...host.querySelectorAll('.flight-ui')])clearControls(control)
 for(const details of host.querySelectorAll('details'))details.ontoggle=null
 host.replaceChildren()
}

export function analysis(s,data){
 unmountAnalysis()
 if(!s.section||isChapter(s.section))story(s,data)
 else study(s,data)
}

function story(s,data){
 $('#analysis').innerHTML=`<div class="report story">
  <div class="story-head"></div>
  <div class="guide" role="navigation" aria-label="Chapters"></div>
  <div class="story-body"></div>
 </div>`
 const facts=storyFacts(data),series=storySeries(data,facts)
 renderControls($('.story-head'),StoryHead,{facts,series,utc:s.utc})
 // The map keeps its selected time and group in the view state, for the link.
 renderControls($('.story-body'),StoryBody,{state:s,data,facts,series,utc:s.utc})
 bindGuide(s)
}

function study(s,data){
 const key=s.section,{html,bind,wide}=studyViews[key]
 const body=html(s,data)
 $('#analysis').innerHTML=`<div class="report study-view" data-analysis-study="${key}">
  <div class="study-head"></div>
  ${wide?body:`<article>${body}</article>`}
  <div class="study-foot"></div>
 </div>`
 const view=$('.study-view')
 renderControls($('.study-head'),StudyHead,{study:key})
 renderControls($('.study-foot'),StudyMore,{study:key})
 // The heading above already asks the question that these summaries repeat.
 // Secondary checks inside a wide study stay closed.
 if(!wide)for(const details of view.querySelectorAll(':scope>article>details,#clock-check'))details.open=true
 const paper=view.querySelector(key==='methods'?'#calculation-record':'#independent-report')
 if(paper)paper.open=true
 bind(s,data,studyFields(view),shallowReactive(s),()=>analysis(s,data))
 view.querySelector('h1').focus({preventScroll:true})
 if(key==='methods')paper.scrollIntoView({block:'start'})
}
