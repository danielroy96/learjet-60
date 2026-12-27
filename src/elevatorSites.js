// Joint likelihoods for the two recovery sites, after integrating the
// common wind, map and drag draws. Order in each 2 × 2 matrix is middle
// group first, outboard second. Index 0 means released by the chosen time.
export const siteCases=[['figure','Figure 4'],['outboard','Outboard NNE'],['both','Both bearings']]
export const siteDistributions=[['broad','Broad drag'],['weighted','Section estimates']]
export const siteEvents=[['lift','Lift decline'],['high','Geometric high'],['mayday','Mayday'],['speed','Overspeed']]
export const siteMixtures=[['equal','50% / 50%'],['limited','10% / 5%'],['plain','No glide'],['glide','Both glide']]
export const shares={equal:[50,50],limited:[10,5],plain:[0,0],glide:[100,100]}

export function sitesInput(raw){
 const compact={}
 for(const [site] of siteCases){
  const {limits,landmarks,baseline,adjusted,goals}=raw[site]
  const modes=group=>Object.fromEntries(siteDistributions.map(([key])=>[key,{cells:group[key].cells}]))
  compact[site]={limits,landmarks,goals,baseline:modes(baseline),adjusted:modes(adjusted)}
 }
 return compact
}

export function outcome(cells,middle,outboard){
 const m=middle/100,n=outboard/100
 const weights=[(1-m)*(1-n),(1-m)*n,m*(1-n),m*n]
 return cells[0].map((_,j)=>weights.reduce((sum,w,i)=>sum+w*cells[i][j],0))
}

export function contrast([ee,el,le,ll],p){
 // The three early regions occupy fractions p², p(1−p), (1−p)p.
 return Math.log(ll*(2-p)/(p*ee+(1-p)*(el+le)))
}

export function siteTrial(file,dist,event,middle,outboard){
 const j=siteEvents.findIndex(([id])=>id===event),t=file.landmarks[j]
 const trials=[]
 for(const mode of ['baseline','adjusted']){
  for(const [i,[a,b]] of file.limits.entries()){
   const cells=file[mode][dist].cells[i*4+j]
   const q=(t-a)/(b-a)
   const y=outcome(cells,middle,outboard)
   const worst=y.map((_,c)=>(c===3?Math.min:Math.max)(...cells.map(v=>v[c])))
   trials.push({ratio:contrast(y,q),penalty:y.map(v=>Math.log(y[3]/v)),floor:contrast(worst,q)})
  }
 }
 const ratios=trials.map(v=>v.ratio)
 return {t,...trials[0],low:Math.min(...ratios),high:Math.max(...ratios),minimum:Math.min(...trials.map(v=>v.floor))}
}
