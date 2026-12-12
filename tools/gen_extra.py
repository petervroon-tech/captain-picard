#!/usr/bin/env python3
"""Maakt extra.js: officiële Star Trek-video's (YouTube-kanaalfeed) + crew-lijst."""
import re, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
xml = open(os.path.join(HERE, 'startrek_feed.xml'), encoding='utf-8').read()
vids = []
for e in re.findall(r'<entry>(.*?)</entry>', xml, re.S):
    vid = re.search(r'<yt:videoId>([^<]+)', e).group(1)
    title = re.search(r'<title>([^<]+)', e).group(1)
    pub = re.search(r'<published>([^<]+)', e).group(1)[:10]
    title = title.replace('&amp;', '&').replace('&#39;', "'").replace('&quot;', '"')
    vids.append({'id': vid, 'title': title, 'date': pub})
crew = [
 ['Jonathan Frakes','Commander William Riker','Jonathan Frakes'],
 ['Brent Spiner','Lt. Commander Data','Brent Spiner'],
 ['Michael Dorn','Lt. Worf','Michael Dorn'],
 ['LeVar Burton','Geordi La Forge','LeVar Burton'],
 ['Marina Sirtis','Counselor Deanna Troi','Marina Sirtis'],
 ['Gates McFadden','Dr. Beverly Crusher','Gates McFadden'],
 ['Wil Wheaton','Wesley Crusher','Wil Wheaton'],
 ['Denise Crosby','Tasha Yar','Denise Crosby'],
 ['Diana Muldaur','Dr. Katherine Pulaski','Diana Muldaur'],
 ['Whoopi Goldberg','Guinan','Whoopi Goldberg'],
 ['John de Lancie','Q','John de Lancie'],
 ['Colm Meaney','Miles O\'Brien','Colm Meaney'],
 ['Gene Roddenberry','Bedenker van Star Trek','Gene Roddenberry'],
]
data = {'official': vids, 'crew': [{'n': a, 'r': b, 'w': c} for a, b, c in crew], 'channel': 'UCS2zwsVHBYeUCBCjPHfXn6Q'}
open(os.path.join(HERE, '..', 'extra.js'), 'w', encoding='utf-8').write('window.PICARD_EXTRA = ' + json.dumps(data, ensure_ascii=False, indent=1) + ';\n')
print(len(vids), 'video\'s', len(crew), 'crew')
