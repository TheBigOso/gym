import cairosvg, os, html
BG='#0A0A0A'; CARD='#161616'; CARD2='#1F1F1F'; LINE='#2A2A2A'; GREY='#9A9A9A'; DIM='#5C5C5C'; OR='#FF7A1A'; W='#FFFFFF'
F="Inter, sans-serif"
def t(x,y,s,size=14,fill=W,weight=400,anchor='start'):
    return f'<text x="{x}" y="{y}" font-family="{F}" font-size="{size}" fill="{fill}" font-weight="{weight}" text-anchor="{anchor}">{html.escape(str(s))}</text>'
def r(x,y,w,h,fill=CARD,rx=16,stroke=None):
    s=f' stroke="{stroke}" stroke-width="1.5"' if stroke else ''
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}"{s}/>'
def c(x,y,rad,fill=OR,stroke=None,sw=2):
    s=f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ''
    return f'<circle cx="{x}" cy="{y}" r="{rad}" fill="{fill}"{s}/>'
def chev(x,y,left=True,col=GREY):
    d=f'M{x+5},{y-7} L{x-2},{y} L{x+5},{y+7}' if left else f'M{x-5},{y-7} L{x+2},{y} L{x-5},{y+7}'
    return f'<path d="{d}" stroke="{col}" stroke-width="2.2" fill="none" stroke-linecap="round"/>'

DAYS=['Mo','Tu','We','Th','Fr','Sa','Su']
WEEK=[7,8,9,10,11,12,13]; TRAINED={7,9}; TODAY=11

def topbar(x,y,w):
    o=[]
    for i in range(3): o.append(r(x+2,y+12+i*7,20,2.5,W,1))
    o.append(r(x+40,y,w-40,44,CARD,22))
    o.append(c(x+62,y+21,6,'none',GREY,2)); o.append(f'<path d="M{x+66},{y+26} L{x+71},{y+31}" stroke="{GREY}" stroke-width="2"/>')
    o.append(t(x+80,y+27,'Search exercises or muscles',14,GREY))
    return o

def tabbar(W_,H):
    o=[r(0,H-78,W_,78,'#111111',0), f'<line x1="0" y1="{H-78}" x2="{W_}" y2="{H-78}" stroke="{LINE}"/>']
    names=['Home','Social','Workout','Leaderboard','AI coach']
    for i,n in enumerate(names):
        cx=W_*(i+0.5)/5; col=OR if n==ACTIVE_TAB else GREY
        o.append(r(cx-11,H-62,22,22,'none',6,col)); o.append(t(cx,H-24,n,11,col,600 if n==ACTIVE_TAB else 400,'middle'))
    return o

def week_strip(x,y,w,selected=9,title='This week',week=WEEK,trained=TRAINED,today=TODAY,foot='2 workouts this week · last: Wed, Pull'):
    h=176; o=[r(x,y,w,h)]
    o.append(chev(x+22,y+26)); o.append(chev(x+w-22,y+26,False)); o.append(t(x+w/2,y+31,title,14,GREY,500,'middle'))
    step=(w-24)/7
    for i,(d,n) in enumerate(zip(DAYS,week)):
        cx=x+12+step*(i+.5)
        o.append(t(cx,y+66,d,13,GREY,500,'middle'))
        future = n>today and week is WEEK
        if n==selected: o.append(c(cx,y+94,19,'#2E2E2E',W,2))
        if n==today: o.append(c(cx,y+94,19,'none',OR,2.5))
        o.append(t(cx,y+100,n,17,DIM if future else W,700 if n in (today,selected) else 600,'middle'))
        if n in trained: o.append(c(cx,y+126,3.5,OR))
    o.append(t(x+w/2,y+158,foot,13,GREY,400,'middle'))
    return o,h

def day_detail(x,y,w,title='Wednesday, Dec 9 · Pull',rows=None,total='8,430 lb moved · 42 min'):
    rows=rows or [('Barbell Deadlift','3 x 5','245 lb'),('Pull-up','3 x 8','body'),('Seated Cable Row','3 x 10','140 lb'),('Barbell Curl','3 x 12','60 lb')]
    h=64+len(rows)*44+36; o=[r(x,y,w,h)]
    o.append(t(x+18,y+32,title,16,W,700))
    for i,(n,sr,wt) in enumerate(rows):
        yy=y+64+i*44
        o.append(r(x+14,yy,36,36,CARD2,10)); o.append(c(x+32,yy+18,7,'none',OR,2))
        o.append(t(x+62,yy+16,n,14,W,600)); o.append(t(x+62,yy+33,sr+(' · '+wt if wt!='body' else ' · bodyweight'),12,GREY))
        o.append(chev(x+w-22,yy+18,False,DIM))
    o.append(t(x+18,y+h-16,total,13,OR,600))
    return o,h

def tiles(x,y,w,cols=2,label=True):
    o=[]
    if label: o.append(t(x,y+18,'Muscle groups',18,W,700)); y+=34
    g=['★ Chest','★ Back','Shoulders','Arms','Legs','Glutes','Core']
    tw=(w-(cols-1)*10)/cols; th=64
    for i,n in enumerate(g):
        cx=x+(i%cols)*(tw+10); cy=y+(i//cols)*(th+10)
        o.append(r(cx,cy,tw,th,CARD,14)); o.append(t(cx+16,cy+38,n,15,W,600))
    rows=(len(g)+cols-1)//cols
    return o,34+rows*(th+10)

def last_session(x,y,w):
    o=[r(x,y,w,150),t(x+18,y+32,'Last session',16,W,700),t(x+18,y+60,'Wed, Dec 9 · Pull · 4 exercises',13,GREY),
       t(x+18,y+100,'8,430 lb',28,W,700),t(x+18,y+126,'weight moved, up 6% on last week',13,OR,600)]
    return o,150

def svg(Wd,H,els,label):
    body='\n'.join(els)
    lab=t(Wd-12,22,label,11,DIM,500,'end')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{Wd}" height="{H}" viewBox="0 0 {Wd} {H}"><rect width="100%" height="100%" fill="{BG}"/>{body}{lab}</svg>'

SIZES={'phone':(390,844),'tablet':(1024,768),'desktop':(1440,900)}

# ---------- Option A: Home week strip
def optA(size):
    global ACTIVE_TAB; ACTIVE_TAB='Home'; Wd,H=SIZES[size]; o=[]
    if size=='phone':
        o+=topbar(16,52,358); y=112
        s,h=week_strip(16,y,358); o+=s; y+=h+12
        d,h=day_detail(16,y,358); o+=d; y+=h+18
        tl,h=tiles(16,y,358,2); o+=tl
    elif size=='tablet':
        o+=topbar(24,28,976)
        s,h=week_strip(24,92,440); o+=s
        d,h2=day_detail(24,92+h+14,440); o+=d
        tl,h3=tiles(488,92,512,3); o+=tl
        ls,_=last_session(488,92+h3+8,512); o+=ls
    else:
        o+=topbar(120,32,1200)
        s,h=week_strip(120,100,420); o+=s
        d,h2=day_detail(120,100+h+16,420); o+=d
        tl,h3=tiles(564,100,440,2); o+=tl
        ls,_=last_session(1028,100+34,292); o+=ls
        o.append(t(1028,118,'Your stats',18,W,700))
    o+=tabbar(Wd,H)
    return svg(Wd,H,o,'Option A · Home week strip')

# ---------- Option B: compact strip during a workout
def compact(x,y,w):
    o=[r(x,y,w,64,CARD,14)]
    o.append(t(x+16,y+26,'This week',12,GREY,500)); o.append(t(x+16,y+46,'3rd workout',15,W,700))
    n=7; area=w-130-30; step=area/n; x0=x+130
    for i,(d,dd) in enumerate(zip(['M','T','W','T','F','S','S'],WEEK)):
        cx=x0+step*(i+.5)
        o.append(t(cx,y+22,d,11,GREY,500,'middle'))
        if dd==TODAY: o.append(c(cx,y+42,10,'none',OR,2.5)); o.append(c(cx,y+42,3.5,OR))
        elif dd in TRAINED: o.append(c(cx,y+42,10,OR))
        else: o.append(c(cx,y+42,10,'none',LINE,1.5))
    o.append(chev(x+w-16,y+34,False,DIM))
    return o
def workout_main(x,y,w,h):
    o=[t(x,y+22,'Barbell Bench Press',22,W,700),t(x,y+46,'Chest · 4 sets of 8 · last time 185 lb',13,GREY)]
    o.append(r(x,y+62,w,h,CARD2,16)); o.append(t(x+w/2,y+62+h/2,'Studio clay animation',14,DIM,500,'middle'))
    yy=y+62+h+14
    for i,(wt,rp,done) in enumerate([(185,8,True),(185,8,True),(190,7,False),(190,7,False)]):
        o.append(r(x,yy,w,48,CARD,12)); o.append(t(x+16,yy+30,f'Set {i+1}',14,GREY,500))
        o.append(t(x+w*0.42,yy+30,f'{wt} lb',15,W,600,'middle')); o.append(t(x+w*0.66,yy+30,f'x {rp}',15,W,600,'middle'))
        o.append(c(x+w-28,yy+24,12,OR if done else 'none',None if done else LINE,1.5))
        if done: o.append(f'<path d="M{x+w-34},{yy+24} L{x+w-29},{yy+29} L{x+w-22},{yy+19}" stroke="{W}" stroke-width="2.4" fill="none"/>')
        yy+=56
    return o
def optB(size):
    global ACTIVE_TAB; ACTIVE_TAB='Workout'; Wd,H=SIZES[size]; o=[]
    if size=='phone':
        o.append(t(16,82,"Today's workout",14,GREY,500)); o.append(t(16,108,'Push day',24,W,700))
        o+=compact(16,124,358); o+=workout_main(16,206,358,190)
    elif size=='tablet':
        o.append(t(24,52,"Today's workout",14,GREY,500)); o.append(t(24,80,'Push day',26,W,700))
        o+=compact(24,96,976); o+=workout_main(24,180,600,200)
        o.append(r(648,180,352,330)); o.append(t(666,212,'Up next',16,W,700))
        for i,n in enumerate(['Incline Dumbbell Press','Cable Fly','Overhead Press','Triceps Pushdown']):
            o.append(t(666,250+i*40,n,14,W,600)); o.append(t(666,266+i*40,'3 x 10',12,GREY))
    else:
        o.append(t(120,60,"Today's workout",14,GREY,500)); o.append(t(120,90,'Push day',28,W,700))
        o+=compact(120,108,1200); o+=workout_main(120,196,760,230)
        o.append(r(904,196,416,360)); o.append(t(924,230,'Up next',16,W,700))
        for i,n in enumerate(['Incline Dumbbell Press','Cable Fly','Overhead Press','Triceps Pushdown','Lateral Raise']):
            o.append(t(924,268+i*44,n,14,W,600)); o.append(t(924,285+i*44,'3 x 10',12,GREY))
    o+=tabbar(Wd,H)
    return svg(Wd,H,o,'Option B · strip while working out')

# ---------- Option C: two-week / month history
MON_TRAINED={2,4,6,9,11,13,16,18,20,23,25,27,30} # November-ish pattern for display (Dec uses below)
DEC_TRAINED={1,3,5,7,9}
def month(x,y,w,cell=None):
    o=[r(x,y,w,0,CARD)]  # placeholder replaced
    o=[]
    o.append(chev(x+22,y+26)); o.append(chev(x+w-22,y+26,False)); o.append(t(x+w/2,y+31,'December 2026',15,W,700,'middle'))
    step=(w-24)/7
    for i,d in enumerate(DAYS): o.append(t(x+12+step*(i+.5),y+64,d,12,GREY,500,'middle'))
    # Dec 1 2026 is Tuesday -> column 1
    col=1; row=0; ch=46
    for dd in range(1,32):
        cx=x+12+step*(col+.5); cy=y+92+row*ch
        if dd==9: o.append(c(cx,cy,21,'none',W,2))
        if dd in DEC_TRAINED: o.append(c(cx,cy,17,OR)); o.append(t(cx,cy+6,dd,15,W,700,'middle'))
        elif dd==TODAY: o.append(c(cx,cy,17,'none',OR,2)); o.append(t(cx,cy+6,dd,15,W,700,'middle'))
        else: o.append(t(cx,cy+6,dd,15,DIM if dd>TODAY else W,500,'middle'))
        col+=1
        if col==7: col=0; row+=1
    h=92+(row+1)*ch
    return [r(x,y,w,h)]+o,h
def seg(x,y,w,active='Month'):
    o=[r(x,y,w,40,CARD,20)]
    for i,n in enumerate(['2 weeks','Month','Year']):
        sx=x+4+i*(w-8)/3
        if n==active: o.append(r(sx,y+4,(w-8)/3,32,OR,16))
        o.append(t(sx+(w-8)/6,y+25,n,13,W,700 if n==active else 500,'middle'))
    return o
def summary(x,y,w):
    o=[r(x,y,w,84)]
    for i,(v,l) in enumerate([('5','workouts'),('38,900 lb','moved'),('2 days','longest gap')]):
        sx=x+18+i*(w-36)/3
        o.append(t(sx,y+38,v,20,W,700)); o.append(t(sx,y+62,l,12,GREY))
    return o
def optC(size):
    global ACTIVE_TAB; ACTIVE_TAB='Home'; Wd,H=SIZES[size]; o=[]
    def head(x,y):
        return [chev(x+6,y-8,True,W),t(x+26,y,'Workout history',22,W,700)]
    if size=='phone':
        o+=head(16,90); o+=seg(16,108,358)
        m,h=month(16,160,358); o+=m; y=160+h+12
        o+=summary(16,y,358); y+=96
        d,_=day_detail(16,y,358,'Wednesday, Dec 9 · Pull',[('Barbell Deadlift','3 x 5','245 lb'),('Pull-up','3 x 8','body')],'8,430 lb moved'); o+=d
    elif size=='tablet':
        o+=head(24,60); o+=seg(24,80,440)
        m,h=month(24,134,440); o+=m; o+=summary(24,134+h+12,440)
        d,_=day_detail(488,80,512); o+=d
    else:
        o+=head(120,66); o+=seg(120,88,460)
        m,h=month(120,142,460); o+=m; o+=summary(120,142+h+14,460)
        d,_=day_detail(604,88,440); o+=d
        o.append(r(1068,88,252,300)); o.append(t(1086,120,'This month',16,W,700))
        for i,(n,v) in enumerate([('Chest','2 sessions'),('Back','2 sessions'),('Legs','1 session'),('Arms','2 sessions'),('Core','0 sessions')]):
            o.append(t(1086,160+i*42,n,14,W,600)); o.append(t(1302,160+i*42,v,13,OR if not v.startswith('0') else GREY,600,'end'))
    o+=tabbar(Wd,H)
    return svg(Wd,H,o,'Option C · history calendar')

for name,fn in [('A-home-week-strip',optA),('B-workout-strip',optB),('C-history-month',optC)]:
    for size in SIZES:
        s=fn(size); p=f'out/{name}-{size}.png'
        cairosvg.svg2png(bytestring=s.encode(),write_to=p)
print('done')
