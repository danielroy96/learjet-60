// Positions on the flight deck panels in the units of the manual's drawings:
// Learjet 60 Pilot's Manual PM-123, Figure 1-10 (instrument panel) and Figure
// 1-11 (pedestal). One instrument panel unit is 1.037 mm. The scale follows
// from the 82.6 mm bezel of a 3ATI instrument. The centre instruments follow
// a dealer photograph of serial 271, which differs from the drawing there.
export const panelScale=1.037e-3
export const pedestalScale=.829e-3
export const mid=1030
export const mirror=x=>2*mid-x
const both=(list,right=list.map(([x,...r])=>[mirror(x),...r]))=>[...list,...right]

export const main={
 art:[303,338,1454,358],
 // Upper edge from the lower left corner to the centreline.
 edge:[[310,692],[321,668],[345,628],[375,584],[410,532],[444,483],[474,451],[505,424],[535,402],[570,383],[610,368],[655,356],[705,349],[760,345],[1030,343]],
 displays:[[618.5,535.5,'flight'],[766.5,535.5,'nav'],[mirror(766.5)-4,535.5,'nav'],[mirror(618.5)-3,535.5,'flight']],
 displayFrame:[146,171],displayGlass:[113,139],
 angleOfAttack:[[702,368],[1352,366]],
 engine:{columns:[867,916],rows:[['N1',437],['ITT',488],['N2',538],['FF',589],['OIL',640]],r:23.5},
 trim:[[1080,662,'PITCH'],[1118,662,'AIL'],[1157,662,'RUD']],
 clocks:[[494,511],[1562,509]],
 // Air data reference panels, then display control panels.
 reference:both([[723,419.5,146,41]]),
 referenceKnobs:both([[679,418],[723,418],[766,418]]),
 referenceKeys:both([[701,426],[744.5,426]]),
 control:both([[592,428.5,98,25]]),
 controlKnobs:both([[564,430],[620,430]]),
 indicators:both([[581,399,17,17],[600,399,17,17],[619,399,17,17],[632.5,375.5,17,18],[650,375.5,17,18]]),
 warnings:[[818,417],[1238,417]],
 standby:[984.5,421.5,76,78],
 fuel:[1076.5,449.5,72,34],
 round:[1163.5,429.7,76,76],
 selcal:[1167,362,75,33],
 radios:[[1016.5,526.5],[1145.5,526.5]],radio:[108,87],
 test:[985,617,82,52],
 gear:[1078,613.5,80,61],
 tapes:[[1152.5,616,38,52,'SPLR'],[1192,616,36,52,'FLAP']],
 cabin:[1272.5,658,113,52],
 power:[797,651,78,34],
 audio:[[452.5,631.5],[1605,631.5]],audioFrame:[135,91],
 audioKnobs:[[-45.5,-32],[-29.5,-32],[.5,-32],[16,-32],...[-9.5,11.5,32.5].flatMap(y=>[-45.5,-29.5,-14,1.5].map(x=>[x,y]))],
 audioSwitches:[[16.5,11.5],[16.5,32.5]],
 audioSelect:[[41,-16,11.5],[43.5,12,7]],
 reversion:[[471.5,561.5],[1586.5,559.5]],
 pedals:[[358.5,646],[1700.5,646]]
}
const s1=(x,y)=>[305+x/3.62,685+y/3.62],s2=(x,y)=>[820+x/5.135,685+y/5.135],s3=(x,y)=>[1180+x/3.304,685+y/3.304]
export const lower={
 art:[308,687,1444,86],
 seams:[565,823,1185,1417.5],
 // Toggles: [position, name in deckState, legend above, legend below, cap]
 knobs:[
  ...[[122,110,'PFD'],[229,110,'EL PNL'],[336,110,'MFD'],[122,231,'FLOOD'],[229,231,'EL PNL'],[336,231,'INSTR'],[443,231,'CTR PNL/\nPEDESTAL']].map(([x,y,n])=>[...s1(x,y),n]),
  ...[[1580,88,'MFD'],[1677,88,'EL PNL'],[1776,88,'PFD'],[1582,198,'FLOOD'],[1680,198,'EL PNL']].map(([x,y,n])=>[...s3(x,y),n])
 ],
 large:[...[[1022,88,'CREW'],[1215,88,'CABIN']].map(([x,y,n])=>[...s3(x,y),n])],
 small:[...[[387,198,'MAN RATE'],[1313,88,'CREW\nFAN'],[1313,200,'CABIN\nFAN']].map(([x,y,n])=>[...s3(x,y),n])],
 toggles:[
  ...[[551,115,'leftAvionics','L AVIONICS\nMASTER','OFF'],[551,235,'leftSlave','SLAVE','FREE'],[851,115,'oxygen','PASS\nOXY','OFF'],[1398,115,'emergencyBus','EMER\nBUS','NORMAL','amber'],[1472,110,'emergency1','EMER\nBAT 1','OFF'],
   [1547,110,'emergency2','EMER\nBAT 2','OFF'],[1620,108,'inverterL','L','OFF'],[1695,108,'inverterR','R','OFF'],[1398,212,'generatorL','L GEN','START','red'],[1546,232,'battery1','1','OFF'],[1621,232,'battery2','2','OFF'],[1765,212,'generatorR','R GEN','START','red']].map(([x,y,...r])=>[...s1(x,y),...r]),
  ...[[179,150,'computerL','L ON','MAN','red'],[275,150,'computerTest','ENG CMPTR\nTEST',''],[371,150,'computerR','R ON','MAN','red'],[165,320,'groundIdle','GND\nIDLE','OFF'],[275,320,'ignitionL','L','OFF'],[386,320,'ignitionR','R','OFF'],
   [502,148,'defog','WSHLD\nDEFOG','OFF'],[599,148,'alcohol','WSHLD\nALC','OFF'],[699,148,'windshieldHeat','WSHLD\nHEAT','OFF'],[797,148,'wingHeat','WING/STAB\nHEAT','OFF','green'],[502,320,'nacelleL','L','OFF','green'],[599,320,'nacelleR','R','OFF'],[699,320,'pitotL','L','OFF','green'],[797,320,'pitotR','R','OFF','green'],
   [1093,150,'beacon','BCN\nSTROBE','OFF','green'],[1190,150,'recognition','RECOG','OFF'],[1288,150,'navLights','NAV','OFF'],[1093,320,'landingL','L','OFF'],[1191,320,'landingR','R','OFF'],[1288,320,'signs','NO SMOKING\nSEAT BELT',''],[1410,150,'antiSkid','ANTI-\nSKID','OFF'],[1410,320,'hydraulicPump','HYD\nPUMP','OFF','amber']].map(([x,y,...r])=>[...s2(x,y),...r]),
  ...[[61,147,'cabinAir','CAB AIR\nON','OFF'],[387,92,'manualAltitude','MAN\nALT',''],[566,85,'bleedL','L','OFF','white'],[642,85,'bleedR','R','OFF','white'],[1120,88,'cool','COOL','OFF'],[1024,204,'crewAuto','AUTO','MAN'],[1120,204,'auxiliaryHeat','AUX HT\nCAB','OFF'],[1217,204,'cabinAuto','AUTO','MAN'],[1411,88,'rightAvionics','R AVIONICS\nMASTER','OFF'],[1412,204,'rightSlave','SLAVE','FREE']].map(([x,y,...r])=>[...s3(x,y),...r])
 ],
 buttons:[
  ...[[749,111,'STATIC\nSOURCE'],[630,234,''],[1471,232,'L GEN\nRESET'],[1695,230,'R GEN\nRESET']].map(([x,y,n])=>[...s1(x,y),n]),
  ...[[1484,200,''],[1777,200,'WING INSP\nLIGHT']].map(([x,y,n])=>[...s3(x,y),n])
 ],
 groups:[
  ...[[74,30,506,288,'L INSTR LIGHTS'],[506,30,804,288,'AVIONICS            INSTR'],[1354,30,1810,288,'ELECTRICAL']].map(([a,b,c,d,n])=>[...s1(a,b),...s1(c,d),n]),
  ...[[104,32,443,398,'ENGINES'],[443,32,1018,398,'ANTI-ICE'],[1018,32,1358,398,'LIGHTS'],[1358,32,1780,398,'HYDRAULICS']].map(([a,b,c,d,n])=>[...s2(a,b),...s2(c,d),n]),
  ...[[28,22,530,256,'PRESSURIZATION'],[530,22,682,256,'BLEED AIR'],[965,16,1370,252,'CABIN CLIMATE'],[1370,16,1527,250,'AVIONICS'],[1527,16,1820,250,'R INSTR LIGHTS']].map(([a,b,c,d,n])=>[...s3(a,b),...s3(c,d),n])
 ],
 screws:[...[[46,88],[46,250],[907,86],[907,249],[973,86],[973,249],[1838,82],[1838,245],[78,30],[669,30],[1214,28],[1807,27]].map(p=>s1(...p)),
  ...[[64,114],[64,347],[1818,114],[1818,347],[110,35],[935,35],[1018,82],[1018,380],[1772,32]].map(p=>s2(...p)),
  ...[[55,74],[55,223],[750,71],[750,220],[810,70],[810,220],[1845,67],[1845,215],[73,20],[780,18],[1367,16],[1815,14]].map(p=>s3(...p))],
 altitude:s3(210,140),
 fault:s3(479,90),dump:s3(479,193),
 wingTemp:s2(925,228),oxygen:s2(1545,228),pressure:s2(1685,228)
}
export const bay={
 art:[733,284,594,72],
 // Two long rows of legends with a block of six below each end.
 columns:Array.from({length:28},(_,i)=>816.9+i*15.55),rows:[294.6,306],cap:[14.4,10.4],
 left:[869,884.5,900],right:[1154.5,1170,1185.5],blockRows:[317.5,329],
 keys:[917,931.5,946,960.5,975],keysRight:[1077,1091.5,1106,1120.5,1135],keyRows:[324,339.5],
 centreKeys:[1004.5,1019,1033.5,1048],display:[1026,322.5,50,12],plate:[1026,328.5,240,32],
 handles:[[826.6,329.7],[1227.5,329.7]],bottles:[[785,336.5],[1268.6,336.5]],tests:[[754,335],[1299,335]]
}
export const pedestal={
 art:[248,602,366,560],
 cdu:[[341,850.5],[523,850.5]],cduFrame:[178,257],
 screen:[122,90],screenAt:-66,
 knobs:[[382.5,682],[443,682],[503,682]],
 keys:[[289,657,21,20,'NOSE\nSTEER'],[289,691,21,18,'LINE\nADV'],[333,633,18,17,'JOY-\nSTICK'],[430,631,18,17,'GND\nPROX'],[449,631,18,17,'TERR'],[468,631,18,17,'FLAP\nOVRD'],[552,662,21,19,'CVR\nTEST'],[578,662,21,19,'CVR\nERASE']],
 joystick:[333,680],jack:[567,694],
 selector:[[274,994],[417,994],[449,994],[590,994]],
 trims:[[296,1044,'PRI','SEC'],[337,1044,'NOSE DN','NOSE UP']],rudder:[384,1044],
 radioKnobs:[[284,1107],[313,1107],[346,1107],[386,1107]],brief:[297,1141],
 screws:[[259,663],[259,690],[602,663],[602,690]]
}
export const quadrant={art:[331,314,195,296],origin:[428,318]}

// Pointer travel in degrees clockwise from three o'clock: [at zero, at full
// scale, full scale]. The artwork and the needles share these figures.
export const dials={
 n1:[-215,15,110],itt:[-215,15,1000],n2:[-215,15,110],flow:[-215,15,3000],
 oil:[-228,-108,150],pressure:[48,-72,150],attack:[130,-60,1],pitch:[125,330,10],roll:[-150,-30,4],yaw:[-150,-30,4],
 cabinAltitude:[-226.7,40,20000],cabinRate:[-180,-60,2000],landing:[-225,45,14]
}
export const pointerAngle=(name,v)=>{
 const [from,to,most]=dials[name]
 // Needles rest against a stop just outside the scale.
 return from+(to-from)*Math.max(name==='cabinRate'?-1:-.03,Math.min(1.05,v/most))
}
