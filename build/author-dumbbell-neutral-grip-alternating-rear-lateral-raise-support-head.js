// Dumbbell Neutral Grip Alternating Rear Lateral Raise (support head) (GymVisual #22130, page not readable here: movement
// from the name and standard coaching). Standing bent over facing a steep incline bench (pad about 70 degrees), flat back,
// knees soft, forehead resting on the top of the pad; dumbbells hang under the shoulders with the palms facing each other.
// The right arm sweeps out to the side (elbow soft and fixed) until level with the back, squeezes and lowers; then the
// left. Family build/families/b8-43-rear.js. Bilateral, alternating.
const { rearMeta } = require('./families/b8-43-rearmeta');
const R = require('./families/b8-43-rear');
R.build(rearMeta({ id: 'dumbbell-neutral-grip-alternating-rear-lateral-raise-support-head', name: 'Dumbbell Neutral Grip Alternating Rear Lateral Raise (support head)',
  url: 'https://gymvisual.com/videos/22130-dumbbell-neutral-grip-alternating-rear-lateral-raise-support-head.html', grip: 'neutral',
  aliases: ['Head-supported alternating rear delt raise, neutral grip', 'Alternating bent-over rear raise with head support'] }), 'neutral');
