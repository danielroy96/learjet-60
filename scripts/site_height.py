"""Obtain the vertical datum conversion for the last-fix sensitivity test."""
import json
from pathlib import Path
from fetch import get

URL='https://vdatum.noaa.gov/vdatumweb/api/convert?s_x=-80.113077&s_y=26.632833&s_z=5.18&region=contiguous&s_h_frame=NAD83_2011&s_coor=geo&s_v_frame=NAVD88&s_v_geoid=geoid18&t_h_frame=ITRF2014&t_coor=geo&t_v_frame=ITRF2014&epoch_in=2010.0&epoch_out=2026.83'

if __name__=='__main__':
    raw=json.loads(get('site-vdatum.json',URL).read_text())
    assert raw['s_v_unit']==raw['t_v_unit']=='m'
    assert raw['s_v_frame']=='NAVD88' and raw['t_v_frame']=='ITRF2014'
    assert abs(float(raw['t_z'])+22.515)<.1
    # Keep the original report pin as the horizontal origin. Only change the vertical datum.
    Path('public/data/site-height.json').write_text(json.dumps(dict(source=URL,result=raw),indent=2)+'\n')
