import fitz, json
p=fitz.open('ludo.pdf')[0]
segs=[];circ=[]
for d in p.get_drawings():
    r=d['rect']
    for it in d['items']:
        if it[0]=='l': segs.append((it[1].x,it[1].y,it[2].x,it[2].y,d.get('width')))
        elif it[0]=='c' : pass
    if any(it[0]=='c' for it in d['items']) and 40<r.width<80 and abs(r.width-r.height)<3:
        circ.append(((r.x0+r.x1)/2,(r.y0+r.y1)/2,r.width))
print(len(segs),'segs',len(circ),'circles')
print(sorted(set(round(c[2]) for c in circ)))
print([tuple(round(v) for v in c[:2]) for c in circ])
print(sorted(set(round(s[4] or 0,1) for s in segs)))
json.dump({'segs':segs,'circ':circ},open('raw.json','w'))
