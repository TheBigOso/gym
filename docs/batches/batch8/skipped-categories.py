import json,os
S={r['id']:r for r in json.load(open('/tmp/skipped.json'))}
EX='/home/claude/gym/src/exercises/'
dup={
'supinated-grip-inverted-row':'underhand-grip-inverted-back-row','smith-standing-shoulder-press':'smith-standing-military-press',
'lever-side-seated-single-arm-neutral-grip-rear-delt-fly':'lever-side-seated-single-arm-rear-delt-fly','lever-seated-single-arm-wide-lat-pulldown':'lever-one-arm-lateral-wide-pulldown-plate-loaded',
'lever-reverse-t-bar-row':'lever-t-bar-reverse-grip-row','sled-45-degrees-leg-press-side-pov':'sled-45-degrees-leg-press','sled-narrow-stance-leg-press':'sled-45-narrow-stance-leg-press',
'band-hammer-grip-incline-bench-two-arm-row':'band-incline-row','kettlebell-half-kneeling-one-arm-bottoms-up-press':'kettlebell-kneeling-one-arm-bottoms-up-press',
'kettlebell-seated-one-arm-military-press':'kettlebell-seated-press','dumbbell-biceps-curl-reverse':'dumbbell-reverse-grip-biceps-curl','dumbbell-lying-hamstring-curl':'dumbbell-lying-femoral',
'dumbbell-incline-rear-fly':'lying-rear-lateral-raise','weighted-plate-standing-front-raise-drive':'weighted-plate-front-rotation-raise','knee-in-and-out-crunch':'ab-tuck',
'hollow-body-tuck':'cocoons*','korean-dips':'korean-dip','elevated-legs-hip-thrust':'glute-bridge-two-legs-on-bench','side-plank-twist':'side-plank-twist-arm-delt-raise',
'lever-seated-left-side-crunch':'lever-seated-right-side-crunch (the player mirrors it)','lever-seated-neutral-grip-reverse-fly':'lever-seated-reverse-fly*',
'cable-seated-single-leg-extension':'cable-seated-leg-extension','barbell-bench-press-with-band-suspended-kettlebell':'barbell-bench-press-with-hanging-band-technique',
'band-triceps-neutral-grip-kickback':'band-triceps-kickback','band-lying-hip-internal-rotatio':'band-lying-hip-internal-rotation (misspelled copy)','band-single-leg-hip-lift':'resistance-band-single-leg-bridge',
'barbell-reverse-close-grip-bench-pres':'barbell-reverse-close-grip-bench-press (misspelled copy)','barbell-reverse-grip-skullcrusher':'barbell-reverse-grip-skull-crusher',
'dumbbell-one-arm-revers-wrist-curl':'dumbbell-one-arm-reverse-wrist-curl (misspelled copy)','dumbbell-rotational-bench-press':'dumbbell-rotational-grip-bench-press','dumbbell-twisting-bench-press':'dumbbell-rotational-grip-bench-press',
'dumbbell-step-up-lunge':'dumbbell-step-up-split-squat','suspender-side-cross-lunge':'suspender-lunge-back-crossover','ring-dips':'ring-dip',
'medicine-ball-chest-push-single-response':'medicine-ball-chest-pass','standing-power-throw':'medicine-ball-backward-overhead-toss','single-arm-push-up-supported-wall':'single-arm-wall-push-up',
'oblique-crunches-with-bent-knee-leg-lift':'elbow-to-knee','cross-body-crunch':'elbow-to-knee','half-wipers-bent-leg':'bent-knee-lying-twist','doorway-biceps-curl':'standing-biceps-curl-door-frame',
'butt-ups':'butt-up','calf-raise-with-wall-support':'standing-calf-raise','crossover-reverse-lunge':'curtsey-squat','single-curtsy-lunge':'curtsey-squat',
'triceps-dips-floor':'triceps-dip-floor','scapula-dips':'scapula-dip','modified-push-up-to-forearms':'kneeling-dynamic-plank','push-up-on-forearms':'bodyweight-triceps-extension-from-plank-position',
'lying-prone-w':'floor-w-raise','lying-toe-touch':'vertical-sit-up','rolling-plank':'front-plank-to-side-plank','rotate-push-up':'push-up-to-side-plank','rotating-push-up':'push-up-to-side-plank',
'rotational-push-up':'push-up-to-side-plank','shoulder-tap':'plank-shoulder-tap','side-sit-up':'side-crunch','transverse-step-up':'step-up-crossover'}
rig=[
('lever-neck-left-side-flexion-plate-loaded','Neck side bending: add a lateral-flexion channel to neck_c7 and head_c1 in src/rig.json'),
('lever-neck-right-side-flexion-plate-loaded','Same neck side-bending channel'),
('weighted-lying-side-neck-raise','Same neck side-bending channel'),
('weighted-side-lying-side-neck-raise','Same neck side-bending channel'),
('weighted-lying-neck-side-to-side','Same neck side-bending channel'),
('resistance-band-assisted-muscle-up','Grip that rolls over the bar mid-rep. Since built: b8-28 muscle-ups use a per-pose hand rotation, so this is likely doable now'),
('dumbbell-waiter-biceps-curl','A flat palms-up "waiter" hold for the dumbbell (grip frame in src/athlete.js)'),
('knuckle-push-up','A fist hand shape for planted hands (the hand is a fixed open shape). b8-24 got close with a knuckle push-up against a wall'),
('ez-barbell-standing-single-arm-neutral-wrist-curl','A one-hand mode for the EZ bar in src/gear/bars.js (a shared file)'),
('barbell-one-arm-twisted-clean-and-press','A one-hand clean solve that keeps a full-length barbell level'),
('barbell-jefferson-squat','A solver for a bar running front to back between the legs. b8-41 since built a Jefferson deadlift, so this may be reachable'),
('barbell-side-rollout','Separate right and left arm solves on one bar (the bar turns diagonally)'),
('barbell-zercher-deadlift','More hip flexion than the rig allows (limit 140 degrees) to reach the bar on the floor'),
('self-assisted-inverted-pullover','Shoulder extension past the rig limit, for a skin-the-cat rotation over the bar'),
('ring-russian-push-up','Feet that can slide or roll during the rep'),
('transverse-plane-dumbbell-lunge','Foot contacts that can turn (change direction) mid-loop'),
('dumbbell-plank-pass-through-push-up','Handing a dumbbell from one hand to the other (props cannot change hands)'),
('lever-lying-leg-curl-to-reverse-hyperextension','A leg-curl roller contact that slides along the shin'),
('weighted-ball-reverse-hyperextension-on-ghd','A reverse-hyper machine, or a flat pad on the glute-ham machine'),
('sled-backward-angled-calf-raise','A hack-squat sled you can face (chest to the pad)'),
('lever-single-leg-deadlift-on-hack-squat-machine','A hip hinge with the hands locked to the hack-sled rails'),
('lever-good-morning-on-the-hack-squat-machine','Same hinge on the hack sled (helper gave no more detail)'),
('cable-bent-over-neutral-grip-kickback-with-rope-attachment','Rope strands that can route outside the legs; every two-hand setup ran them through the thighs'),
('wall-walks','A wall-climb solver for alternating hand and foot steps. b8-62 since built a working wall walk, so this is likely doable now'),
('wall-walks-to-handstand-shoulder-tap','The wall walk works; only the shoulder-tap pose at the top still collides with the wall or floor'),
]
stage=[
('kettlebell-bottoms-up-to-knee-turkish-get-up','Bridge and leg sweep to a kneel kept landing on bad poses (hip limits, support hand drifting). The to-hand get-up is in the library'),
('dumbbell-renegade-row-to-squat','Standing up from the squat with hands on the dumbbells put them through the legs'),
('push-up-and-triceps-dip-on-parallel-bars','Name implies a switch between push-up and dip stations mid-set; could not stage it from the name'),
('glute-ham-developer-full-sit-up','Ran out of time. GHD sit-ups have been built since (b8-53, b8-59, b8-61), so this should be quick now'),
('exercise-ball-one-leg-prone-lower-body-rotation','Movement unclear from the name, and it needs a ball rolling under one shin'),
('power-sled-triceps-extension','Helper skipped it without recording a reason'),
]
notstr=[
('barbell-side-hip-rollout','Probably self-massage (bar rolled over the side of the hip)'),
('barbell-hip-twist-rollout','Probably self-massage'),
('barbell-spiderman-rollout','Movement could not be pinned down from the name or a web search'),
]
used=set(dup)|{a for a,_ in rig}|{a for a,_ in stage}|{a for a,_ in notstr}
missing=set(S)-used-{'torso-twist-in-plank-on-elbows-position','dumbbell-4-ways-lateral-raise'}
assert not missing, missing
for d in dup.values():
    i=d.split(' ')[0].rstrip('*')
    assert os.path.exists(EX+i+'.json'), i
def nm(i): r=S[i]; return f"[{r['name']}]({r['link']})"
def tbl(rows,head):
    out=['| Exercise | Package | '+head+' |','| --- | --- | --- |']
    for i,t in rows: out.append(f"| {nm(i)} | {S[i]['pkg']} | {t} |")
    return '\n'.join(out)
dr=sorted(dup.items(),key=lambda x:(S[x[0]]['pkg'],x[0]))
sec={
's1':'## Needs a rig or gear feature\n\nThese '+str(len(rig))+' are real strength exercises the rig cannot show yet. Grouped rows share one fix, so a single addition can unlock several.\n\n'+tbl(rig,'What we would need to add'),
's2':'## Could not stage cleanly\n\nThese '+str(len(stage))+' need no new feature, just more authoring time or a clearer reading of the move.\n\n'+tbl(stage,'What happened'),
's3':'## Not strength or unclear\n\n'+tbl(notstr,'Why'),
's4':'## Duplicates\n\nThese '+str(len(dup))+' match an exercise already in the library, so nothing is lost by skipping them. A star marks a match the helper did not write down; it is the closest existing exercise.\n\n'+'\n'.join(['| Exercise | Package | Same as (existing id) |','| --- | --- | --- |']+[f"| {nm(i)} | {S[i]['pkg']} | `{d}` |" for i,d in dr]),
}
tot=len(rig)+len(stage)+len(notstr)+len(dup)
sec['s0']=f"{tot} of the 1,503 triaged names were not built: {len(dup)} duplicates, {len(rig)} that need a rig or gear feature, {len(stage)} that could not be staged cleanly, and {len(notstr)} that are not strength moves or unclear. Two more names were built under shorter ids (dumbbell-4-ways-raise, torso-twist-in-plank-on-elbows), so they are not listed.\n\nLinks open the GymVisual page for review only. To pick one, comment on its row or tell me in chat; nothing will be built until you do."
json.dump(sec,open('/home/claude/b8/skipdoc/sections.json','w'),indent=1)
print(tot,len(dup),len(rig),len(stage),len(notstr))
