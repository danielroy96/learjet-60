import {$,$$,icon,link,kv,warn} from './ui.js'
const pdf='https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf'
const fr='https://www.flightradar24.com/blog/wp-content/uploads/2026/11/'
const radar='https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KAMX/KAMX20261101_'
const goes='https://noaa-goes19.s3.amazonaws.com/'
const groups=[
 ['official','Investigation & site',`<p>On 1 November 2026, Aurora Aviation, operating as Upper Jets, flew an on-demand Part 135 charter from Austin, Texas, to North Eleuthera in the Bahamas. Both pilots and all seven passengers died. Two people on the ground had minor injuries. The aircraft was destroyed. The investigation remains open.</p>
 <p>The NTSB reviewed FAA audio, ADS-B and video. Its preliminary account describes a fast, steep nose-down descent. The flight data recorder was no longer fitted. Impact damage affected the recovered voice recorder, which was being evaluated. No cockpit audio is used here.</p>
 <h3>Locating wreckage</h3>
 <p>The red marker uses the report’s coordinates. We located the eight small dots at the ends of the leaders in Figure 4. Matching the map and its inset to USGS aerial imagery corrects a slight difference in horizontal and vertical scales. The revised elevator locations are 108 m and 35 m from the earlier estimates based on the scale bar. The dots remain approximate and labels may move to separate neighbours. The original report’s narrative distances are preserved.</p>
 <p>The yellow polygon traces the inset. County orthophotography, more than 46 million sampled LiDAR returns, and county footprints give context. The detailed 1.8 km neighbourhood includes 1,813 estimated roofs and 8,100 canopy clusters. The six additional frames for groups 1–7 contain 270 roofs and 2,459 canopy clusters. Four roofs use photo boundaries checked against laser heights. Building details, tree shapes, roadside posts, the overcast sky and the crater orientation are illustrative. The direction of the sun uses the accident date and location. Cloud shapes and visibility are unmeasured. The imagery does not show accident damage. The right-wing impression gives a magnetic alignment, while ground track uses true north.</p>`,[
 ['NTSB · ERA27MA026','https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx','Investigation page, annotated maps, updates and preliminary findings'],
 ['Preliminary report · December 16',pdf,'Pages 1–4 flight and ATC · 5–7 wreckage and weather · 8 administration'],
 ['Recovery map · Figure 4',pdf+'#page=6','Original markers and debris field inset'],
 ['Recovery map · geographic check','https://github.com/danielroy96/learjet-60/blob/main/docs/recovery-map.md','Landmark alignment, original scale bar and uncertainty'],
 ['Recovery locations · JSON','./data/recovery-check.json','Eight groups and 18 debris boundary vertices in local coordinates'],
 ['Site photograph · NTSB','https://commons.wikimedia.org/wiki/File:ERA27MA026-img1.jpg','On-site investigation in Greenacres'],
 ['Voice recorder · NTSB','https://commons.wikimedia.org/wiki/File:Cockpit_voice_recorder_of_N722BD,_3_of_4.jpg','Laboratory photograph of the recovered recorder'],
 ['WPBF · November 6','https://www.wpbf.com/article/florida-learjet-ntsb-crash-debris-engine/74349894','Additional reports of recovery on rooftops. No surveyed locations available.'],
 ['NTSB · CAROL docket search','https://my.ntsb.gov/docket','Searching ERA27MA026 on 22 December found one listing for Greenacres. We could not inspect its contents.'],
 ['NTSB public docket','https://web.ntsb.gov/Docket/?ntsbnumber=ERA27MA026','The document page returned HTTP 403 during review. Check here for later releases.'],
 ['NTSB · November updates','https://www.ntsb.gov/investigations/Pages/era27ma026.aspx','On-site updates and preliminary inventory. The active investigation page may change.'],
 ['AIN · November 4','https://www.ainonline.com/aviation-news/business-aviation/2026-11-04/damaged-elevator-secured-learjet-crash-investigation','NTSB briefing confirms elevator separation before impact. Timing during flight remains open.'],
 ['Video and ground evidence','https://github.com/danielroy96/learjet-60/blob/main/docs/visual-evidence.md','Final trajectory slope, magnetic heading, recovery inventory and camera limitations'],
 ['NTSB media briefing · Nov 2','https://www.youtube.com/live/9utTZTQbKz8','Initial on-scene update'],
 ['NTSB media briefing · Nov 3','https://www.youtube.com/live/_7aLwIMptyc','Early component recoveries and site work'],
 ['FAA · initial statement','https://www.faa.gov/newsroom/statements/accident_incidents#:~:text=A%20Learjet%2060%20crashed%20in%20a%20residential%20area%20near%20Cresthaven','Initial report under Cresthaven. The later NTSB report names Greenacres.'],
 ['Palm Beach County · Nov 4','https://discover.pbc.gov/pzb/Lists/latestnews/NewsDispForm.aspx?ContentTypeId=0x010400191217236A06A64B833871212E254D1B&ID=262','Emergency operations, road closures and shelter information'],
 ['Palm Beach County Sheriff','https://pbso.org/announcement-regarding-aircraft-crash-in-greenacres','Local recovery and site update'],
 ['USGS / USDA · NAIP','https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/','The National Map. Reference imagery predates the reconstruction and is not incident footage.'],
 ['Palm Beach County OTI GIS · imagery','https://www.arcgis.com/home/item.html?id=9360c5534fd24ff281a447ce273c6e19','2026 orthophotography and aerial coverage'],
 ['Palm Beach County · recovery areas','https://gis.pbcgov.org/image/rest/services/Aerialphotgraphy_2026_WebMercator/ImageServer','Seven 500 m survey windows for all eight approximate Figure 4 locations. The white ring on the Part map represents the size of the printed dot.'],
 ['Release areas · survey data','./data/flight-survey.json','Six one-metre county images and USGS 3DEP elevation grids beneath the simulated releases. Includes bounds, source requests and file checksums.'],
 ['Palm Beach County · buildings','https://maps.co.palm-beach.fl.us/arcgis/rest/services/Ags/3/MapServer/51','County footprint polygons'],
 ['NOAA / USGS · Palm Beach LiDAR','https://www.fisheries.noaa.gov/inport/item/80560','2025 elevation measurements near the impact area'],
 ['NOAA VDatum · height conversion','https://vdatum.noaa.gov/docs/services.html','From the NAVD88 road elevation to ellipsoidal height at the accident site'],
 ['Last fix to site elevation','https://github.com/danielroy96/learjet-60/blob/main/docs/final-gap.md','Ground position, short trajectory estimates and their limits'],
 ['BGS · 2025 World Magnetic Model','https://geomag.bgs.ac.uk/web_service/GMModels/wmm/2025/?latitude=26.632833&longitude=-80.113077&altitude=0&date=2026-11-01&format=json','Declination at the site on 1 November 2026'],
 ['NOAA · magnetic declination','https://www.ncei.noaa.gov/products/magnetic-declination','Convert the NTSB magnetic heading to true north'],
 ['USGS elevation · impact point','https://epqs.nationalmap.gov/v1/json?x=-80.113077&y=26.632833&wkid=4326&units=Feet&includeDate=true','1 m resolution terrain model, approximately 17 ft MSL'],
 ['NOAA · solar position','https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF','Apparent solar direction for lighting the model'],
 ['Pilot view','https://github.com/danielroy96/learjet-60/blob/main/docs/cockpit.md','Eye coordinates, optical geometry, panel references and limits of the orientation estimate'],
 ['Terrain reconstruction','https://github.com/danielroy96/learjet-60/blob/main/docs/terrain.md','Elevation, county imagery, buildings and vegetation'],
 ['Natural Earth','https://www.naturalearthdata.com/','Regional coastline, lakes and state boundaries at 1:10m scale']
 ]],
 ['track','Flight tracking & timing',`<p>All times fall on 1 November 2026. Replay times use Florida’s EST (UTC−5) throughout. Austin local time was one hour earlier. The estimated takeoff time is 15:37 UTC. The replay begins at the first numeric altitude in the open trace. The 195 earlier ground messages are in the raw file.</p>
 ${warn('The NTSB places 325 ft at 12:49:42 EST. The archive places it at 12:49:32.75 EST. Both clocks are preserved. The unexplained 9.25 s difference makes exact radio-to-track synchronization uncertain. No impact time has been invented.')}
 <p>Eight call positions in Figures 2 and 3 match the unshifted track within about two image pixels. The log uses published ATC times without shifting them. Approximate times use ≈. The speed and altitude beside a radio call reflect the archive at that clock time. Replaying an event does not establish the exact position at which it was spoken.</p>
 <h3>Reading the instruments</h3>
 <p>833 replay fixes. The previous and next buttons step between archived positions. Between fixes latitude, longitude, both heights and speed vary linearly. Ground track takes the shorter arc. Status fields hold their last reading. The longest gap after departure is 22.75 s. The first sample lacks GNSS, so its chart point and marker use pressure altitude.</p>
 <p>Geometric height is relative to the WGS84 ellipsoid. Baro means standard pressure altitude. Neither directly measures clearance above the terrain. From 17:49:23.06 UTC the pressure channel repeats 8,750 ft. The published rate field reaches −32,640 ft/min. Vertical speed uses a centered five-second difference of geometric heights, clipped to available times at each end.</p>
 <p>The aircraft in the map uses true dimensions. The fixed-size detail inset is a magnified view. Use Follow to move the map camera close to the aircraft. The flight replay starts with the nose along the ground path and wings level. “Modelled bank” uses a conditional force estimate in the final five minutes. It is on by default in Fragments and Cockpit. The cockpit uses an assumed eye point and reconstructed graphics. Actual instrument readings and visibility are unknown. The pose controls let you compare both orientations. Track, heading, flight-path angle and pitch are distinct. No roll or indicated airspeed is populated in this trace. The aircraft moves over a local tangent approximation in kilometres. Long-range geography is schematic. The scale represents a plane facing the camera at the center of the view. Near the site, geometric heights are adjusted by approximately +93 ft to MSL and −17 ft for local ground. The correction tapers away to the west. Local terrain is shown at real scale. Fall calculations end at the site elevation. The wider route is a geographic overview.</p>
 <h3>Comparison check</h3>
 <p>Of 78,107 granular Flightradar24 rows, 16,107 contain coordinates. For each open fix we searched within one second for the closest coordinates. 806 of 833 matched within two metres, including 126 of 128 from 17:48 UTC. The median time offset for these last matches was +0.099 s. A separate map.flights analysis reports 5,871 positions and ends in the same second at 26.6327° N, 80.1127° W. Its last speed of 241 kt differs from the open trace by 2.8 kt. Separate receivers can hear the same broadcast, so this check cannot independently confirm navigation accuracy.</p>`,[
 ['adsb.lol · November 1 release','https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0','Open trace A9AB17 · readsb 3.16.15 · production archive'],
 ['Raw flight trace · JSON','./data/a9ab17.json','1,028 records including ground activity and quality fields'],
 ['Open Database License 1.0','https://opendatacommons.org/licenses/odbl/1-0/','adsb.lol and derived flight database · ODbL'],
 ['readsb field reference','https://github.com/wiedehopf/readsb/blob/dev/README-json.md#trace-jsons','Source flags, altitude references, quality and time offsets'],
 ['FAA · AC 20-165B','https://www.faa.gov/documentlibrary/media/advisory_circular/ac_20-165b.pdf','Navigation integrity category (NIC) and containment radius'],
 ['Flightradar24 · N722BD','https://www.flightradar24.com/blog/flight-tracking-news/major-incident/learjet-60-crashes-near-west-palm-beach-florida/','Tracker narrative, LiveATC review, recorder recovery update and KML'],
 ['Granular messages · CSV',fr+'Flightradar24_N722BD_Granular_Data.csv','Time-stamped fields, often asynchronous. Pressure information ends before the velocity data.'],
 ['Standard track · CSV',fr+'N722BD_426342df.csv','Lower-cadence derived snapshots'],
 ['Timing check · NTSB maps','https://github.com/danielroy96/learjet-60/blob/main/docs/time-check.md','Check the map coordinates, alignments and clock offsets'],
 ['Receiver and interpolation check','https://github.com/danielroy96/learjet-60/blob/main/docs/receiver-check.md','Accuracy categories, status changes and archive comparisons'],
 ['Aircraft fixes near release · JSON','./data/release-fixes.json','Comparison at all 89 distinct model times. Includes the original clocks and three alignment choices.'],
 ['AirNav Radar · November 4','https://www.airnavradar.com/blog/learjet-60-crashes-in-greenacres-florida-after-extreme-descent','AirNav reports ADS-B coverage and approximate descent rates. No verified series of individual fixes here.'],
 ['AirNav Radar · December 17','https://www.airnavradar.com/blog/learjet-60-descended-at-over-50000-feet-per-minute-before-fatal-florida-crash-ntsb-report-reveals','The final position time and calculated descent rate come from the NTSB.'],
 ['Receiver comparison · JSON','./data/comparison.json','Matched positions, interpolation residuals and rate ranges'],
 ['RealTraffic · saved replay','https://www.flyrealtraffic.com/analysis/?p=efff00115952b572d7409033','5,211 messages and 587 snapshots. The last five positions in the message series carry direct geometric heights.'],
 ['RealTraffic · field descriptions','https://www.flyrealtraffic.com/analysis/glossary.php','Message formats, navigation integrity and geometric height'],
 ['EASA · Airborne NIC encoding','https://www.easa.europa.eu/en/downloads/96591/en#page=198','Table 6. A change in the altitude format can change the integrity code.'],
 ['Matching direct heights','https://github.com/danielroy96/learjet-60/blob/main/docs/height-mode.md','Compare 8,750 ft pressure, a derived 7,825 ft and five direct heights.'],
 ['Direct height matches · JSON','./data/height-mode.json','Four pressure and five geometric reports, plus 18 matched positions from the granular CSV.'],
 ['Additional records and methods','https://github.com/danielroy96/learjet-60/blob/main/docs/additional-records.md','RealTraffic comparisons, radio timing, FAA service history, wildlife reports and recorder identification'],
 ['FAA · height monitoring','https://www.faa.gov/sites/faa.gov/files/2026-11/NAARMO_US_IGA_RVSM_Approvals_Part_91_Section_9_ADSB.pdf#page=79','N722BD appears with a 1 November monitoring date. No time or segment is given.'],
 ['FAA · monitoring methods','https://www.faa.gov/air_traffic/separation_standards/naarmo/monitoring_methods','Routine ADS-B height performance checks in RVSM airspace'],
 ['Método Crítico · radio archive review','https://metodocritico.com.ar/2026/11/01/murieron-nueve-personas-viajaban-learjet-estrello-barrio-condado-palm/','Secondary timing for the Miami Center recording and a published edit. Automatic transcription differs from the NTSB.'],
 ['Tracking review','https://github.com/danielroy96/learjet-60/blob/main/docs/tracking-review.md','Additional receivers, imagery and conflicting equipment listings'],
 ['ADS-B Exchange · high-resolution trace','https://samples.adsbexchange.com/hires-traces/2026/11/01/17/trace_full_a9ab17.json','Data courtesy of ADS-B Exchange. Source archive for individual evaluation of the climb high and terminal timing.'],
 ['ADS-B Exchange · sample data','https://www.adsbexchange.com/data-products/sample-data/','First-of-month releases and evaluation terms. The replay uses the open adsb.lol dataset.'],
 ['ADS-B Exchange playback','https://globe.adsbexchange.com/?icao=a9ab17&lat=26.683&lon=-80.153&showTrace=2026-11-01&trackLabels=&zoom=11.1','Public receiver view · access may vary'],
 ['map.flights reconstruction','https://map.flights/news/2434-learjet-60-n722bd-crash-near-west-palm-beach-on-nov-1-2026-ads-b-data','Separate receiver analysis, turn, barometric plateau and speed'],
 ['AOPA Air Safety Institute','https://www.aopa.org/news-and-media/all-news/2026/november/04/pr-aopa-air-safety-institute-releases-early-analysis-of-learjet-crash-in-florida','Early analysis, published before the preliminary report'],
 ['ATC replay method','https://github.com/danielroy96/learjet-60/blob/main/docs/radio.md','Four independent clock alignments, included intervals, verification and limitations. The optional radio audio loads from Wikimedia Commons on selection.'],
 ['Radio traffic · selected clips','https://commons.wikimedia.org/wiki/File:N722BD_crash_ATC_traffic.oga','Distressing audio. An edited secondary recording of radio traffic. The excerpt spacing differs from the published intervals. The source contains air traffic communications.'],
 ['Timed captions · clip clock','https://commons.wikimedia.org/w/index.php?oldid=1295347587','Sensitive content. Four community cue starts from the 3 November revision illustrate the uneven time gaps in the selected radio clips.'],
 ['LiveATC','https://www.liveatc.net/','Public ATC archive. This log paraphrases the later NTSB account. No cockpit recordings are included.']
 ]],
 ['weather','Weather & atmosphere',`<p>Four KAMX radar volumes from 17:29:50 through the scan beginning 17:45:48 UTC. The display selects the latest volume started by the replay time. A volume includes later rays, so it cannot represent an instantaneous or real-time cockpit picture. These are precipitation returns, separate from aircraft surveillance.</p>
 <p>For each sampled sweep the nearest radial and range gate are selected. A standard 4/3 Earth-radius model estimates beam height. The map shows the largest reflectivity in each column across selected tilts through 10°. Duplicate and supplemental low tilts are omitted. A missing return is not proof of clear air.</p>
 <p>MRMS combines radar scans at 33 heights and gives echo tops for 18, 30 and 50 dBZ. A map level represents the nearest grid height or a fixed selection. The chart and 3D section use one selected volume along the whole flight path. Optional 3D surfaces interpolate reflectivity only between measured values. A white point locates the nearest qualifying grid centre. Its distance from the aircraft gives no measure of clearance from turbulence. The automatic setting selects the product time nearest the playback clock, including later times. The product can reuse the individual radar observations.</p>
 <p>The Miami section samples that last volume at one-second track positions. Beam colors extend halfway to adjacent centers. Altitudes are approximate MSL, compared to GNSS with a local +93 ft adjustment for the beam readout. The plotted GNSS line stays in its original datum and beam heights are shifted −93 ft on the same chart. The 3D section uses site-relative elevations at true scale. Radar resolution, refraction and storm motion limit precision.</p>
 <p>GOES-19 band 13 is uncorrected for parallax. Cloud-top brightness temperatures are not aircraft temperature. The Weather map shows the preceding minute of quality-screened GOES-19 flash centres from 17:40–17:50 UTC. Analysis compares both satellites with the moving jet throughout the flight. HRRR values interpolate 19 pressure levels from a single 18 UTC grid column near 26.71488° N, 80.20765° W. The model cannot resolve a local gust or measure ice.</p>`,[
 ['Palm Beach · TDJT low sweeps','https://github.com/danielroy96/learjet-60/blob/main/docs/local-sweeps.md','13 reflectivity and velocity pairs, site ray times and coverage of the final descent'],
 ['TDJT scan manifest','./data/local-sweeps.json','Original links, byte offsets and site readings'],
 ['TDJT radar grids','./data/sweeps.bin','Unsigned byte arrays of reflectivity, radial velocity and ray time'],
 ['NOAA · TDWR Archive II specification','https://www.roc.noaa.gov/public-documents/icds/2620075A_ICD_for_SPG_to_Archive_II_User_Bld_11.pdf','Appendix C · Message 31 radial collection time and tolerance'],
 ['Palm Beach · TDJT wind comparison','https://github.com/danielroy96/learjet-60/blob/main/docs/wind-check.md','Five scans compared with ring estimates from NOAA HRRR'],
 ['NOAA · Terminal Doppler Weather Radar','https://www.ncei.noaa.gov/products/radar/terminal-doppler-weather-radar','Radar capabilities and limitations'],
 ['TDJT wind profiles · JSON','./data/wind-check.json','Velocity azimuth display, time, slant range, model comparisons and release tests'],
 ['Aircraft weather coverage','https://github.com/danielroy96/learjet-60/blob/main/docs/nearby-flights.md','Nearest other tracks, winds, turbulence reports and archived collision avoidance messages'],
 ['NOAA · Aircraft Based Observations','https://madis.ncep.noaa.gov/madis_acars.shtml','MADIS pressure altitude and maximum eddy dissipation rate'],
 ['NOAA · 1 November aircraft reports','https://madis-data.ncep.noaa.gov/madisPublic/data/archive/2026/11/01/point/acars/netcdf/','17 and 18 UTC observations from the delayed public archive'],
 ['Turbulence and radar timing','https://github.com/danielroy96/learjet-60/blob/main/docs/turbulence-guidance.md','Two Doppler radars and eight NOAA model fields near five positions'],
 ['Turbulence comparison · JSON','./data/turbulence-guidance.json','Ray times, velocity, spectrum width, model levels and spatial counts'],
 ['NOAA · spectrum width','https://www.weather.gov/media/lmk/soo/SpectrumWidth_Operational_Use.pdf#page=2','Spread of radial velocities and limits of interpretation'],
 ['NOAA · turbulent kinetic energy','https://www.ready.noaa.gov/documents/Tutorial/html/parm_tker.html','Meaning of the model field'],
 ['NOAA · current icing coverage','https://www.weather.gov/media/notification/pdf_2026/scb26-87_Upgrade_Current_Icing_Product.pdf#page=2','October 2026 operational change and 30,000 ft altitude ceiling'],
 ['NOAA · forecast icing coverage','https://www.weather.gov/media/notification/pdf_2026/scn25-80_Update_DAFS_AAB.pdf#page=2','Forecast icing coverage up to FL300'],
 ['Nearby aircraft · JSON','./data/nearby-flights.json','Anonymised flight and weather coverage around the climb high point'],
 ['IEM · weather archive notes','https://github.com/danielroy96/learjet-60/blob/main/docs/weather-observations.md','Airport, pilot, forecast and advisory sources, including geographic checks'],
 ['Convective SIGMET 45E','https://iem.weather.im/api/1/nwstext/202611011655-KKCI-WSUS31-SIGE','NWS Aviation Weather Center, 16:55 UTC. Replaced at 17:55 UTC.'],
 ['FAA / hourly SIGMET replacement','https://www.faa.gov/documentLibrary/media/Order/FAA-H-8083-28_Order_8083.28.pdf#page=382','Distinguish replacement time from printed validity'],
 ['Learjet 60 · pilot report','https://iem.weather.im/cgi-bin/afos/retrieve.py?fmt=text&order=asc&limit=500&pil=PIREP&sdate=2026-11-01T17:00Z&edate=2026-11-01T18:00Z&matches=LJ60','17:45 UTC entry. No registration given. Possibly a relay of N722BD’s report.'],
 ['One-minute ASOS','https://iem.weather.im/request/asos/1min.phtml','Surface weather archive via Iowa State University'],
 ['Area weather · JSON','./data/observations.json','All 192 records with original links, UTC seconds and coded reports'],
 ['NOAA · MRMS archive','https://registry.opendata.aws/noaa-mrms-pds/','Multi-Radar Multi-Sensor system. Seven snapshots from 17:38 to 17:50 UTC.'],
 ['NOAA · MRMS product tables','https://www.nssl.noaa.gov/projects/mrms/operational/tables.php','GRIB2 units, missing and no-coverage codes'],
 ['NOAA · Radar applications course','https://training.weather.gov/wdtd/courses/rac/documentation/rac24-mrms.pdf','Temporal sampling, interpolation, echo tops and limitations'],
 ['Smith et al. · radar mosaics','https://repository.library.noaa.gov/view/noaa/32168/noaa_32168_DS1.pdf#page=3','How incoming scans are blended and updated'],
 ['Movement or a change in the radar pattern?','https://github.com/danielroy96/learjet-60/blob/main/docs/mrms.md#did-the-radar-pattern-change-or-just-move','Seven volumes, three heights and 283 shifts of the earlier grid'],
 ['Radar mosaics along the route','https://github.com/danielroy96/learjet-60/blob/main/docs/mrms.md','Flight-height comparisons, local variation, method and limitations'],
 ['MRMS · selected grids','./data/mrms.json','Grid extent, altitude levels in km MSL and product clocks for 252 files'],
 ['MRMS · archive manifest','./mrms/sources.json','Original NOAA object paths, download sizes and SHA-256 checksums'],
 ['Four-station timing check','https://github.com/danielroy96/learjet-60/blob/main/docs/radar-times.md','Miami, Melbourne, Tampa Bay and Key West around the two high-point mosaics.'],
 ['Four radar clocks · JSON','./data/radar-times.json','Nearest gates, radial and sweep times, angles, coverage and links to the eight Level II volumes.'],
 ['Two weather radars','https://github.com/danielroy96/learjet-60/blob/main/docs/beam-check.md','Miami and Melbourne · 1,148 time and height checks, beam geometry and data quality'],
 ['NOAA NEXRAD','https://www.roc.noaa.gov/level-two-data-types.php','Level II measurements and radar products'],
 ['NWS · beam propagation','https://training.weather.gov/nwstc/NEXRAD/RADAR/Section1-2.html','Beam width, atmosphere and radar horizon'],
 ['Two-radar comparison · JSON','./data/beam-check.json','Sampling times, gate bounds, local range and exact event profiles'],
 ['NOAA / Unidata · KAMX archive','https://unidata-nexrad-level2.s3.amazonaws.com/?list-type=2&prefix=2026/11/01/KAMX/KAMX20261101_17','Level II file index for the accident hour'],
 ...['172950','173507','174032','174548'].map(t=>['KAMX · '+t.slice(0,2)+':'+t.slice(2,4)+':'+t.slice(4)+' UTC',radar+t+'_V06','Original NOAA Level II volume']),
 ['KAMX · 17:51:04 UTC',radar+'175104_V06','Post-accident volume for the nearest-ray comparison'],
 ...['173454','174131','174835','175513'].map(t=>['KMLB · '+t.slice(0,2)+':'+t.slice(2,4)+':'+t.slice(4)+' UTC','https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KMLB/KMLB20261101_'+t+'_V06','Melbourne · Original NOAA Level II volume']),
 ['NOAA · Lightning instruments','https://www.goes-r.gov/spacesegment/glm.html','Total lightning, nominal 8–14 km sampling and instrument geometry'],
 ['NOAA · GLM detection methods','https://www.star.nesdis.noaa.gov/GOES/documents/GLM_Quick_Guides_May_2019.pdf','Event pixel centres, groups and radiance-weighted flash centres'],
 ['Lightning along the track','https://github.com/danielroy96/learjet-60/blob/main/docs/lightning.md','Both GLM instruments and the moving aircraft. Timing and position limits'],
 ['GOES-18 and 19 · optical detections','./data/optical.json','Screened flash, group and event data within 30 km of the moving track'],
 ['Optical source inventory','./data/optical-files.json','798 NOAA files, original URLs and checksums'],
 ['NCEI · ground network','https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ncdc%3AC00989','The individual Vaisala NLDN flash archive is restricted and is excluded from this comparison'],
 ['GOES-19 · lightning',goes+'?list-type=2&prefix=GLM-L2-LCFA/2026/305/17/OR_GLM-L2-LCFA_G19_s2026305174','GLM Level 2 flash data · 30 files'],
 ['GOES-R · cloud top phase','https://www.goes-r.gov/products/baseline-cloud-phase.html','Satellite classification using infrared bands'],
 ['GOES-R · cloud top height','https://www.goes-r.gov/products/baseline-cloud-top-height-cloud-layer.html','Infrared height retrievals'],
 ['NOAA · cloud and precipitation data','./data/cloud.json','GOES-19, flight-height estimates and links to original model fields'],
 ['Cloud analysis','https://github.com/danielroy96/learjet-60/blob/main/docs/cloud-data.md','Parallax, modelled ice and liquid water, comparison with the earlier forecast'],
 ['3D cloud rendering','https://github.com/danielroy96/learjet-60/blob/main/docs/cloud-render.md','Illustrative visibility and lighting in Follow mode'],
 ['GOES-19 · visible imagery','https://github.com/danielroy96/learjet-60/blob/main/docs/visible-clouds.md','Four daylight scans and viewing-angle correction at selected cloud heights'],
 ['Visible channel · JSON','./data/visible-clouds.json','Scan times, quality masks, projection and links to the original files'],
 ['NOAA · ABI visible red','https://www.star.nesdis.noaa.gov/GOES/documents/ABIQuickGuide_Band02.pdf','Reflected light and resolution of band 2'],
 ['NOAA · GOES fixed grid','https://www.star.nesdis.noaa.gov/atmospheric-composition-training/satellite_data_goes_imager_projection.php','Satellite geometry and nominal Earth projection'],
 ['GOES-19 · thermal infrared',goes+'?list-type=2&prefix=ABI-L2-CMIPC/2026/305/17/OR_ABI-L2-CMIPC-M6C13_G19_s2026305174','ABI 10.3 µm scans beginning 17:41:17 and 17:46:17 UTC'],
 ['Atmospheric height comparison','https://github.com/danielroy96/learjet-60/blob/main/docs/pressure.md','How the observed altitude difference compares with HRRR and two Miami soundings'],
 ['Pressure and balloon data · JSON','./data/pressure-check.json','171 paired heights, pressure estimates and two regional profiles'],
 ['Miami balloon observations','https://mesonet.agron.iastate.edu/cgi-bin/request/raob.py?station=KMFL&sts=2026-11-01T00:00:00Z&ets=2026-11-02T12:00:00Z','Iowa Environmental Mesonet archive of KMFL radiosonde profiles'],
 ['NGA EGM2008 geoid grid','https://github.com/OSGeo/PROJ-data/blob/master/us_nga/us_nga_README.txt','Reference for converting geometric height to height above the geoid'],
 ['Hourly analyses or forecast?','https://github.com/danielroy96/learjet-60/blob/main/docs/forecast.md','17 UTC forecast compared with three HRRR analyses across 53,900 additional falls'],
 ['Forecast drift · JSON','./data/forecast-check.json','Weather at the aircraft, both elevator groups, all eight fitted paths and timing windows'],
 ['NOAA HRRR · 18 UTC index','https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t18z.wrfprsf00.grib2.idx','Analysis, isobaric heights, temperatures, humidity and grid winds'],
 ['Weather Pulse · Ryan Hickman','https://www.weatherpulse.com/blog/view/1670/n722bd-weather-final-minutes','Independent MRMS, NEXRAD, GLM, infrared and icing analysis. Different sampling and filters can change counts.'],
 ['Weather compilation · Adam’s Report','https://adamreport.blogspot.com/2026/11/learjet-60-n722bd-fatal-accident.html','Reproduced METARs, pilot report, advisory graphic and Miami forecast discussion. Secondary source.'],
 ['FAA Aeronautical Information Manual','https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap7_section_1.html','Thunderstorm and radar limitations'],
 ['NWS Aviation Weather Center','https://aviationweather.gov/help/data/','Advisory, report and forecast definitions']
 ]],
 ['physics','Separation & aerodynamic estimates',`<p>See the fragment study for the scenario grid and the separate elevator check for tests at fixed times. The dynamics estimates subtract the local model wind from three-dimensional velocity. These are weather-dependent estimates of airspeed and dynamic pressure, not flight recorder channels.</p>
 <p>The model starts with hourly NOAA analyses at 17, 18 and 19 UTC. It samples 22 pressure levels and 10 m winds on a 3 km local grid, with interpolation in three dimensions and time. This differs from the single reference column used in the Weather tab. Temperature, density and wind may differ from the actual air surrounding the aircraft.</p>`,[
 ['N722BD · evidence review','https://github.com/danielroy96/learjet-60/blob/main/docs/hypotheses.md','Competing explanations, data checks and remaining evidence gaps'],
 ['Slow motion · first 100 milliseconds','https://github.com/danielroy96/learjet-60/blob/main/docs/separation.md','Reference velocity, cut outlines, drag assumptions and checks on 168 trajectories'],
 ['Separation close-ups · JSON','./data/separation.json','Relative positions at 5 ms intervals for four groups across all scenarios'],
 ['Fragment trajectories · method','https://github.com/danielroy96/learjet-60/blob/main/docs/fragment-method.md','Numerical method, assumptions, validation and model limitations'],
 ['Which pieces could have left together?','https://github.com/danielroy96/learjet-60/blob/main/docs/group-releases.md','Compare shared times across all 4,140 ways of grouping eight recovery sites'],
 ['Grouped releases · JSON','./data/group-releases.json','Fitted times, landing comparisons and shared release trajectories'],
 ['Changes in drag','https://github.com/danielroy96/learjet-60/blob/main/docs/changing-drag.md','Initial velocity, wind limits, variable area and Mach-dependent drag'],
 ['Drag comparisons · JSON','./data/changing-drag.json','Analytic limits and simulated changes in orientation for the two elevator groups'],
 ['Forecast check · JSON','./data/forecast-bound.json','Same exclusion checks under the 17 UTC weather forecast'],
 ['Learjet 60 flight manual · historical copy','https://device.report/m/51868694713e7817646498a719dd58b5e7ca4ed92ba433c54dd36b8f11aaa1d8','FM-123 Change 37 · stabilizer ice and elevator forces on p. 4-3, high-speed buffet on p. 3-25. Current configuration unknown.'],
 ['CASA · Learjet 60 planning example','https://www.casa.gov.au/sites/default/files/2021-08/caap-234-1-annex-c-sample-fuel-calculations-multi-engine-turbojet-aeroplane.pdf','Two-engine climb to FL410 under standard assumptions'],
 ['Two climbs on the same flight','https://github.com/danielroy96/learjet-60/blob/main/docs/climb-performance.md','Observed pressure altitude, model winds and type performance limits'],
 ['Climb comparison · JSON','./data/climb-performance.json','Texas and Florida fixes, estimated pressure crossings and HRRR wind samples'],
 ['Elevators, hinges and tip weights','https://github.com/danielroy96/learjet-60/blob/main/docs/control-surfaces.md','Construction, drag scales, operating limits and evidence needed'],
 ['Velocity at separation','https://github.com/danielroy96/learjet-60/blob/main/docs/separation-speed.md','What happens if the two groups gain different velocities when they break free?'],
 ['Separation speeds · JSON','./data/separation-speed.json','Tested velocity changes, paired release ranges, convergence and sensitivity'],
 ['Can an early release fit?','https://github.com/danielroy96/learjet-60/blob/main/docs/glide.md','Test of sustained gliding, delay, direction and revised wind fields'],
 ['How long could a glide last?','https://github.com/danielroy96/learjet-60/blob/main/docs/glide-duration.md','Two release times and 25 limits on time under lift'],
 ['Glide durations · JSON','./data/glide-duration.json','Fitted misses and lowest lift-to-drag ratios, with two illustrative trajectories'],
 ['Plate orientation and mass','https://github.com/danielroy96/learjet-60/blob/main/docs/plate-glide.md','Coupled lift, drag and mass per unit area at both release times'],
 ['Ortiz, Rival & Wood · flat plates','https://www.mdpi.com/1996-1073/8/4/2438','Lift and drag at two aspect ratios from Torres and Mueller, Table 1'],
 ['Plate assumptions · JSON','./data/plate-glide.json','Three plate models and checks on angle, mass and drag'],
 ['Plate replay · JSON','./data/plate-replay.json','Six trajectories with air-relative speeds for the illustrated orientations'],
 ['Li et al. · centre of mass and gliders','https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/centre-of-mass-location-flight-modes-stability-and-dynamic-modelling-of-gliders/D4983A693B836A364D19C95B4D5FFC3B','Laboratory experiments with balanced plates. N722BD fragment stability is unknown.'],
 ['NASA Glenn · glide angle','https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/glide-angle/','Steady glide geometry and lift-to-drag ratio'],
 ['FAA · Flight Safety Analysis Handbook','https://www.faa.gov/about/office_org/headquarters_offices/ast/media/Flight_Safety_Analysis_Handbook_final_9_2011v1.pdf#page=104','Tables 6-3 and 6-4 · tumbling plate comparison'],
 ['HRRR pressure-level fields','https://www.nco.ncep.noaa.gov/pmb/products/hrrr/hrrr.t00z.wrfprsf00.grib2.shtml','NOAA pressure levels and wind definitions'],
 ['NOAA HRRR','https://rapidrefresh.noaa.gov/hrrr/','Operational grid resolution and update cycle'],
 ['NTSB · trajectory study','https://data.ntsb.gov/Docket/Document/docBLOB?FileExtension=.PDF&FileName=Trajectory+Study+22+-+Exhibit+No.+22A+-+Trajectory+Study-Master.PDF&ID=40058932','A different accident. Assumptions and error sources in separating wreckage trajectories'],
 ['Flight orientation · assumptions','https://github.com/danielroy96/learjet-60/blob/main/docs/orientation.md','Three-dimensional specific force estimate, no measured attitude'],
 ['NASA · banked turns','https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/banking-turns/','Lift direction and changes in velocity'],
 ['NASA · climb and descent','https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/forces-in-a-climb/','Projecting forces in vertical flight-path coordinates'],
 ['NASA · drag','https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/','Drag coefficient and effective area'],
 ['Initial descent and turn','https://github.com/danielroy96/learjet-60/blob/main/docs/load-check.md','Net force estimated from the flight path. Includes a separate check of the short climb using Flightradar24.'],
 ['When the climb ended','https://github.com/danielroy96/learjet-60/blob/main/docs/climb.md','Flightradar24 climb rates, pressure slopes and tests using only earlier reports'],
 ['End of climb · JSON','./data/climb-check.json','Four fit durations and 20 comparisons before the local geometric high'],
 ['Motion at estimated release times','https://github.com/danielroy96/learjet-60/blob/main/docs/motion-change.md','Does allowing an abrupt change predict missing fixes more closely?'],
 ['Release timing comparison · JSON','./data/motion-change.json','Three time spans, four measurements and estimates at 113 test times'],
 ['Fitted motion · JSON','./data/load-check.json','Five adsb.lol intervals, one FR24 climb, channel comparisons and sensitivity checks'],
 ['Airspeed and operating limits','https://github.com/danielroy96/learjet-60/blob/main/docs/airspeed.md','Altitude-dependent speed schedule, pressure conversion and wind sensitivity'],
 ['NASA · isentropic flow','https://www.grc.nasa.gov/www/k-12/airplane/isentrop.html','Subsonic pressure ratio used to estimate calibrated airspeed'],
 ['NASA · dynamic pressure','https://www.nasa.gov/aeronautics/aeronautics-stem/bga/dynamic-pressure/','Kinetic energy per volume and aerodynamics'],
 ['NASA · trimmed aircraft','https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/trimmed-aircraft/','Tail force and pitching moments'],
 ['FAA · Aviation Weather Handbook','https://www.faa.gov/sites/faa.gov/files/FAA-H-8083-28A_FAA_Web.pdf#page=254','Ice, temperature and particle phase'],
 ['NASA · ice crystal icing','https://ntrs.nasa.gov/citations/20240007205','Probe effects and aircraft icing research'],
 ['FAA · aeroelastic stability','https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_25.629-1C.pdf','Certification background. No flutter finding for this aircraft.'],
 ['Modelled air · JSON','./data/air.json','Final five minutes · UTC seconds, east, north, up in m/s, density, kelvin, humidity'],
 ['Fragment simulations · JSON','./data/drift.json','Modelled path samples, landing errors and sensitivity tests'],
 ['Tip weight sensitivity · JSON','./data/elevator-limits.json','Wider drag grid and vacuum comparison'],
 ['Delayed split · JSON','./data/parent-check.json','Single parent fragment with two freely falling descendants'],
 ['Elevator timing · JSON','./data/elevator.json','Counterfactual simultaneous-release checks and wider force tests']
 ]],
 ['aircraft','Aircraft & flight physics',`<p>Model limits are general reference data and may depend on altitude, weight and modification status. They cannot establish exceedances from groundspeed. The 3D model is an original illustration using published dimensions and visual references. Individual surface shapes, paint and engine details are illustrative. The overall model spans 13.34 m and is 17.90 m long.</p>`,[
 ['FAA Aircraft Registry','https://registry.faa.gov/aircraftinquiry/Search/NNumberResult?nNumberTxt=N722BD','Serial 271, Mode S A9AB17 and registered owner'],
 ['FAA · service difficulty reports','https://www.faa.gov/av-info/download_SDR','Search of annual files from 2004 through 2026. Matched filings describe a preflight engine fastener finding in 2012.'],
 ['FAA · 2012 service data','https://external.apic4e.faa.gov/sdrs/retrieve/SDR-2012.csv','2012FA0000261 and V6NA2012031801 appear to describe one event. Some fields disagree.'],
 ['FAA · wildlife strike archive','https://wildlife.faa.gov/','2019 record 945985 for Learjet 60 N954WS marks wing and fuselage damage. No causal link to this accident is established.'],
 ['OneSpotter · serial 60-271','https://onespotter.com/aircraft/fid/290594/N722BD','Historical registrations including N271L, N954WS and N722BD'],
 ['Aircraft.com · N954WS','https://www.aircraft.com/aircraft/201175405/n954ws-2004-learjet-60','Earlier listing identifying serial 0271 and advertising a CVR-30B'],
 ['Aircraft.com · N722BD','https://www.aircraft.com/aircraft/218513241/n722bd-2004-learjet-60','Advertised equipment and inspections. Older listings for serial 271 disagree on recorder model and transponders.'],
 ['Jetcraft · N954WS','https://aircraftexchange.com/jet-aircraft-for-sale/details/845/2004-bombardier-learjet-60','Earlier sales listing for serial 271. Equipment on the accident date remains uncertain.'],
 ['EASA type certificate · IM.A.212','https://www.easa.europa.eu/en/downloads/7238/en','Learjet 60 configuration, thrust ratings, weight variants'],
 ['Learjet 60 Structural Repair Manual','https://www.scribd.com/document/1035924347/LEAR-60-SRM','Historical copy · chapters 53, 55 and 57. Actual condition of the recovered pieces unknown'],
 ['Learjet 60 · operating limits','https://tomgorski.com/asr/LR-60/LR60_Limit_A_Z.pdf#page=2','Secondary reference · speed limits by pressure altitude'],
 ['Business & Commercial Aviation · Learjet 60','https://d16bsf97ryvc45.cloudfront.net/Media/2013/01/learjet_60.pdf','Flight test, dimensions, type limits and climb performance'],
 ['Mike Illien · Sint Maarten, 2024','https://commons.wikimedia.org/wiki/File:N722BD_Sint_Maarten_(1).jpg','Aircraft photo, 4 February 2024. Unmodified Wikimedia thumbnail.'],
 ['Photo license · CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/','Attribution and share-alike conditions'],
 ['FAA · Aerodynamics for Naval Aviators','https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/00-80T-80.pdf','Level turns, load factor and stall-speed relationships'],
 ['NASA Glenn · Lift equation','https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-equation/','Dependence on speed, density and lift coefficient'],
 ['NASA Glenn · Speed of sound','https://www.grc.nasa.gov/www/BGH/sound.html','Ideal gas equation used for the Mach reference']
 ]]
]
export function sourceDialog(id,dialog){
 dialog('Sources & methods',`<div class="source-summary"><p>Independent reconstruction · Evidence checked 22 December 2026. Preliminary, subject to revision.</p>
 <p>${link('https://github.com/danielroy96/learjet-60','Source code & data processing')} · <button class="text-link" data-action="records">Browse flight records</button> · <button class="text-link" data-action="csv">Download replay CSV ${icon('Download',14)}</button> · <button class="text-link" data-action="mapExport">Download map data ${icon('Map',14)}</button></p>
 <input type="search" placeholder="Search sources and methods" aria-label="Search sources and methods"></div>
 ${groups.map(([key,label,notes,refs])=>`<details class="source-group" ${id===key||id==='all'&&key==='official'?'open':''}><summary>${label} <span>${refs.length}</span></summary><div class="notes">${notes}</div>
 ${refs.map(([name,url,desc])=>`<div class="source">${link(url,name)}<p>${desc}</p></div>`).join('')}</details>`).join('')}
 <p id="nomatch" hidden>No sources matched.</p>
 <p class="fine">${link('./third-party-notices.txt','Software, icon and font licences')}</p>
 <p class="fine">Coverage is limited to verifiable public evidence. No independent primary radar series, complete FAA surveillance file, original cockpit radar display or recorder transcript could be verified. Later docket releases may change this account.</p>`)
 $('.source-summary input').oninput=e=>{
  const q=e.target.value.toLowerCase().trim()
  $$('.source-group').forEach((el,i)=>{
   el.hidden=!el.textContent.toLowerCase().includes(q)
   el.open=q?!el.hidden:groups[i][0]===id||id==='all'&&i===0
   el.querySelectorAll('.source').forEach(a=>a.hidden=!!q&&!a.textContent.toLowerCase().includes(q)&&!el.querySelector('summary').textContent.toLowerCase().includes(q))
  })
  $('#nomatch').hidden=$$('.source-group').some(x=>!x.hidden)
 }
}
