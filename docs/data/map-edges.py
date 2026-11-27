import json, math
d=json.load(open('raw.json'))
nodes=[]
for c in d['circ']:
    nodes.append((round((c[1]-69)/103),round((c[0]-214)/104),c[0],c[1]))
assert len({n[:2] for n in nodes})==25
def near(x,y): return min(nodes,key=lambda n:math.hypot(n[2]-x,n[3]-y))
def pd(px,py,ax,ay,bx,by):
    dx,dy=bx-ax,by-ay;t=((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy);t=max(0,min(1,t))
    return math.hypot(ax+t*dx-px,ay+t*dy-py),t
edges=set();bad=[]
for x1,y1,x2,y2,w in d['segs']:
    if (w or 0)<2 or y1>520: continue
    a=near(x1,y1);b=near(x2,y2)
    da=math.hypot(a[2]-x1,a[3]-y1);db=math.hypot(b[2]-x2,b[3]-y2)
    thru=[n[:2] for n in nodes if n not in(a,b) and pd(n[2],n[3],x1,y1,x2,y2)[0]<14 and 0.02<pd(n[2],n[3],x1,y1,x2,y2)[1]<0.98]
    if a==b or da>34 or db>34 or thru: bad.append((a[:2],b[:2],round(da),round(db),thru))
    edges.add(tuple(sorted([a[:2],b[:2]])))
print(len(edges),'edges; bad:',bad)
adj={}
for a,b in edges: adj.setdefault(a,[]).append(b);adj.setdefault(b,[]).append(a)
for r in range(5):
    for c in range(5): print((r,c),sorted(adj.get((r,c),[])))
json.dump({'edges':[list(map(list,e)) for e in sorted(edges)]},open('edges.json','w'))
