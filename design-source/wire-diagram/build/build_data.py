import json,collections,re,sys
W='/home/user/wire/'
d=json.load(open(W+'data.orig.json'))
R={r['id']:r for r in json.load(open(W+'status.json'))}
T=json.load(open(W+'tickets.json'))
IDX={x['id']:x for x in json.load(open(W+'ticket-index.json'))}
clean=lambda s:(s or '').replace('—',', ').replace('–',' to ').replace('§','section ')
num=lambda i:int(i[4:])
out=[{'type':'meta','stamp':'tickets as of 2026-12-11, GYM-00 to GYM-271, checked against main and every branch'}]
screens=[x for x in d if x['type']=='screen']
S={s['board']:s for s in screens}
S['SavedDetail']={'type':'screen','board':'SavedDetail','number':'4b','title':'Saved workout detail','purpose':'Opens when a saved workout is tapped: shows its exercises and Last done, with Start, Edit and Share (GYM-249, on the flow-saved branch).','sections':[]}
S['SavedEdit']={'type':'screen','board':'SavedEdit','number':'4c','title':'Edit saved workout','purpose':'Rename a saved workout, reorder, remove or add exercises, then Save or Cancel (GYM-249, on the flow-saved branch).','sections':[]}
order=[s['board'] for s in screens]; order.insert(order.index('Picker')+1,'SavedDetail'); order.insert(order.index('SavedDetail')+1,'SavedEdit')
added=0
for r in sorted(R.values(),key=lambda r:num(r['id'])):
    for c in r.get('new_controls') or []:
        s=S[c['board']]; sec=next((x for x in s['sections'] if x['name'].lower()==c['section'].lower()),None)
        if not sec:
            sec={'name':clean(c['section']),'controls':[]}
            nav=[i for i,x in enumerate(s['sections']) if re.match('navigation',x['name'],re.I)]
            s['sections'].insert(nav[0] if nav else len(s['sections']),sec)
        sec['controls'].append({'label':clean(c['label']),'kind':c.get('kind') or 'text','does':clean(c['does']),'goes_to':c.get('goes_to'),
            'tickets':c['tickets'] if 'tickets' in c else [r['id']],'answers':[],'status':'covered','plan':c.get('plan') or 'both','state':c.get('state') or 'to_add','added':c.get('added') or '2026-12-11'})
        added+=1
# back end lane
BE=['Database','Sign-in','Rust service','Storage and models','Exercise content pipeline','Payments and plans','Email','Push','AI','Roles and admin','Abuse limits and moderation','Backups and monitoring','Release and stores']
BEP={'Database':'Postgres on Supabase (project gymbro-dev): tables, row-level security, migrations. Live, but the app does not use it yet because the server switch is off.',
 'Sign-in':'Supabase sign-in: email and password, magic link, Apple, Google and Facebook, sessions that come back after sign in.',
 'Rust service':'The Rust api and worker in services/. Written and tested, never launched.',
 'Storage and models':'Supabase Storage for the 3D models and photos, with downloads saved for offline use.',
 'Exercise content pipeline':'Getting the 2,871 exercise animations ready and into the app.',
 'Payments and plans':'Free and Pro plans, store purchases, receipts and the plan on the profile.',
 'Email':'Sign-up, reset and notice emails.','Push':'Phone notifications: device tokens, keys and sends.',
 'AI':'Claude calls from the server: the AI coach and the daily feedback report.','Roles and admin':'Developer and admin roles and the Developer panel.',
 'Abuse limits and moderation':'Rate limits, photo checks and reports.','Backups and monitoring':'Backups, error tracking and monitoring.',
 'Release and stores':'Store builds, go-live and the store listing.'}
bylane=collections.defaultdict(list)
for r in R.values():
    if r.get('backend_part'): bylane[r['backend_part']].append(r)
be_boards=[]
for i,p in enumerate(BE):
    rs=sorted(bylane.get(p,[]),key=lambda r:num(r['id']))
    if not rs: continue
    b='BE-'+re.sub(r'\W+','',p); be_boards.append(b)
    done=[r for r in rs if r['status'] in('built','process_done')]; todo=[r for r in rs if r not in done]
    secs=[]
    for name,grp in (('Built (still needs your check)',done),('Not finished',todo)):
        if grp: secs.append({'name':name,'controls':[{'label':re.sub(r'\s+',' ',next(t['title'] for t in T if t['id']==r['id']))[:110],'kind':'part','does':clean(r['evidence']),'goes_to':None,'tickets':[r['id']],'answers':[],'status':'covered','plan':'both','state':'backend','uses':[x for x in r.get('screens',[]) if x in S]} for r in grp]})
    S[b]={'type':'screen','board':b,'number':'B'+str(len(be_boards)),'title':p,'purpose':BEP[p],'sections':secs}
PR={'Planning and tickets':['GYM-00','GYM-24','GYM-29','GYM-30','GYM-31','GYM-32','GYM-69','GYM-99','GYM-100','GYM-154','GYM-155','GYM-156','GYM-211','GYM-212','GYM-261','GYM-271'],
    'Testing and checks':['GYM-28','GYM-41','GYM-49','GYM-59','GYM-80','GYM-217','GYM-220','GYM-222','GYM-263'],
    'Research and the exercise library':['GYM-23','GYM-37','GYM-64','GYM-193','GYM-239','GYM-242','GYM-259']}
PRP={'Planning and tickets':'How the work is planned: tickets, the project manager, decisions and reviews. Not a feature on a screen.',
 'Testing and checks':'Validation, walkthroughs and the release gate. Not a feature on a screen.',
 'Research and the exercise library':'Research and the reviews of the exercise library. Not a feature on a screen.'}
proc=[r['id'] for r in R.values() if r['home']=='process' and not r.get('backend_part')]
assert set(proc)<=set(sum(PR.values(),[])), set(proc)-set(sum(PR.values(),[]))
pr_boards=[]
for p,ids in PR.items():
    b='PR-'+re.sub(r'\W+','',p); pr_boards.append(b)
    ids=[i for i in ids if i in R]
    S[b]={'type':'screen','board':b,'number':'P'+str(len(pr_boards)),'title':p,'purpose':PRP[p],'sections':[{'name':'Tickets','controls':[{'label':re.sub(r'\s+',' ',next(t['title'] for t in T if t['id']==i))[:110],'kind':'part','does':clean(R[i]['evidence']),'goes_to':None,'tickets':[i],'answers':[],'status':'covered','plan':'both','state':'backend','uses':[]} for i in ids]}]}
fu=json.load(open(W+'future.json'));S[fu['board']]=dict(fu,type='screen')
for b in order+be_boards+pr_boards+[fu['board']]: out.append(S[b])
# tickets
for t in T:
    r=R[t['id']]; ix=IDX[t['id']]
    par=[x for x in ix['issues'] if not x['sub']]
    out.append({'type':'ticket','id':t['id'],'title':clean(t['title']),'body':clean(t['body']),
      'status':r['status'],'parts':clean(r.get('parts')),'evidence':clean(r.get('evidence')),'branch':r.get('branch') or t.get('only_branch'),
      'switched_on':r.get('switched_on'),'home':r['home'],'backend_part':r.get('backend_part'),'needs':r.get('needs'),
      'running_cost':r.get('running_cost'),'cost_note':clean(r.get('cost_note')),'core':r.get('core'),
      'issue':par[0]['n'] if par else None,'issue_state':par[0]['state'] if par else None,'sub_issues':sum(1 for x in ix['issues'] if x['sub']),
      'text_only_on_branch':t.get('only_branch'),'new':num(t['id'])>=199})
json.dump(out,open(W+'site/data.json','w'),separators=(',',':'))
# checks
tix={x['id'] for x in out if x['type']=='ticket'}; used=collections.Counter(); badref=[]
nctl=0
for s in out:
    if s.get('type')!='screen':continue
    for sec in s['sections']:
        for c in sec['controls']:
            nctl+=1
            if not c['tickets']: badref.append(('none',s['board'],c['label']))
            for i in c['tickets']:
                used[i]+=1
                if i not in tix: badref.append((i,s['board'],c['label']))
            if c['goes_to'] and c['goes_to'] not in S: badref.append(('goes_to',c['goes_to']))
print('screens',sum(1 for x in out if x['type']=='screen'),'controls',nctl,'added',added,'tickets',len(tix))
print('not attached',sorted(tix-set(used),key=num)); print('bad refs',badref[:10],len(badref))
print('dash/section left', sum(1 for x in out for v in json.dumps(x) if v in '—–§'))
