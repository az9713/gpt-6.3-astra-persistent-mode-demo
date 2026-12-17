"""Reproduce the stop-to-stop calibration in src/route.js from two HKTD feeds.
Reads the inputs listed in docs/inputs.json. No network access.
"""
from pathlib import Path
import csv
import io
import math
import sys
import xml.etree.ElementTree as ET
from zipfile import ZipFile

def westbound():
    with ZipFile('refs/gtfs.zip') as feed:
        text = feed.read('stops.txt').decode('utf-8-sig')
    gtfs = {r['stop_id']: r for r in csv.DictReader(io.StringIO(text))}
    last = None
    length = None
    for stop in ET.parse('refs/stops.xml').getroot():
        if stop.findtext('ROUTE_ID') != '4001' or stop.findtext('ROUTE_SEQ') != '1':
            continue
        name = stop.findtext('STOP_NAMEE').split(' (')[0]
        chinese = stop.findtext('STOP_NAMEC').split(' ')[0]
        stop_id = stop.findtext('STOP_ID')
        record = gtfs[stop_id]
        lon, lat = record['stop_lon'], record['stop_lat']
        # Local equirectangular scale. West points down -Z and north along +X.
        x, y = 103050 * float(lon), 110740 * float(lat)
        if last is not None:
            dx, dy = x - last[0], y - last[1]
            chord = math.hypot(dx, dy)
            yaw = math.degrees(math.atan2(-dy, -dx))
            if name == 'North Point Road':
                length = 0.
            elif length is not None:
                length += chord
            if length is not None:
                yield stop_id, name, chinese, lon, lat, round(length), round(yaw)
        if name == 'Pottinger Street':
            break
        last = (x, y)

if __name__ == '__main__':
    rows = list(westbound())
    if len(rows) != 21 or rows[-1][1] != 'Pottinger Street':
        raise ValueError('The route feed changed, inspect the new stop sequence before use.')
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('review/tram-stops.csv')
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('w', encoding='utf-8-sig', newline='') as out:
        writer = csv.writer(out)
        writer.writerow(['stop_id','english','traditional_chinese','longitude','latitude','distance_m','incoming_yaw_degrees'])
        writer.writerows(rows)
    print(len(rows), 'stops,', rows[-1][5], 'm, saved', path)

