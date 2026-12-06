import json,sys
c=json.load(open(sys.argv[1]))
B=c['boards']; H=json.load(open('heights.json'))
for page in ['phone','tablet','desktop']:
    bs=[b for b in B.items() if b[1].get('page')==page]
    ys=sorted({b['y'] for _,b in bs}); shift=0; ymap={}
    for y in ys:
        row=[(k,b) for k,b in bs if b['y']==y]
        old=max(b['h'] for _,b in row); new=max(H.get(k,b['h']) for k,b in row)
        ymap[y]=shift; shift+=max(0,new-old)
    for n in c['notes'].values():
        if n.get('page')==page:
            prev=[y for y in ys if y<=n['y']+300]
            n['y']+= ymap[max(prev)] if prev else 0
    for k,b in bs:
        b['y']+=ymap[b['y']]; b['h']=H.get(k,b['h'])
    print(page,{k:v for k,v in ymap.items() if v})
bs=list(B.items())
for i,(a,x) in enumerate(bs):
    for bn,y in bs[i+1:]:
        if x.get('page')==y.get('page') and x['x']<y['x']+y['w'] and y['x']<x['x']+x['w'] and x['y']<y['y']+y['h'] and y['y']<x['y']+x['h']: print('OVERLAP',a,bn)
json.dump(c,open('out/project/canvas.json','w'),indent=1,ensure_ascii=False)
