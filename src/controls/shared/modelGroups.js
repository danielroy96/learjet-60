// Headings for the thirty-odd fragment cases, in the order drift.js lists them.
const rules=[
 [/^main$/,'Baseline'],
 [/Group/,'Shared release times'],
 [/^(earlyPair|latePair|change)$/,'Elevator pair released together'],
 [/^(glide|turn|plate)/,'Elevator pair with sustained lift'],
 [/^fixed/,'Fixed ballistic coefficient'],
 [/^(forecast|h\d+|east|west|north|south|up|down)$/,'Weather sensitivity'],
 [/^lift/,'Side force on every fragment']
]
export const modelGroup=run=>rules.find(([pattern])=>pattern.test(run))?.[1]??'Other cases'
