/**
 * Sample blog content. Client-side data — the backend has no blog/CMS model
 * yet, so this keeps the Blog section fully functional without one. Swap
 * this file for a real API call later without touching the pages that
 * consume it, since both BlogPage and BlogPostPage only depend on this
 * module's shape.
 */

export const CATEGORIES = ['All', 'Flexibility', 'Mindfulness', 'Fitness', 'Wellness', 'Beginners'];

export const BLOG_POSTS = [
  {
    slug: 'morning-yoga-routine-for-energy',
    title: 'A 15-Minute Morning Routine That Actually Wakes You Up',
    category: 'Fitness',
    date: '2026-09-02',
    readTime: 6,
    image: '/images/poses/warrior-i.jpg',
    excerpt:
      'Skip the snooze button. This short standing sequence gets blood moving, opens the hips and shoulders, and sets a steady tone for the rest of your day.',
    author: { name: 'Meera Nair', role: 'Yoga instructor' },
    content: [
      { type: 'p', text: 'Most mornings don\u2019t need forty-five minutes on the mat \u2014 they need fifteen well-chosen ones. The sequence below is built around movement that undoes a night of stillness: gentle spinal waves, hip openers, and one standing pose held just long enough to build a little heat.' },
      { type: 'h2', text: 'Why standing poses first' },
      { type: 'p', text: 'Lying-down stretches feel appealing at 6 a.m., but standing poses recruit more muscle groups at once and raise your heart rate slightly, which does more to shake off grogginess than a passive stretch will. Start upright, and save the floor work for the last few minutes.' },
      { type: 'quote', text: 'The goal of a morning practice isn\u2019t exhaustion \u2014 it\u2019s arrival. You\u2019re trying to feel present in your body before the day fills your head.' },
      { type: 'h2', text: 'The sequence' },
      { type: 'list', items: [
        'Cat-Cow Stretch \u2014 1 minute, syncing breath to movement',
        'Mountain Pose with overhead reach \u2014 30 seconds, three rounds',
        'Warrior I, both sides \u2014 45 seconds each',
        'Downward-Facing Dog \u2014 1 minute, pedal the heels',
        'Seated Forward Bend \u2014 2 minutes, to close things out',
      ]},
      { type: 'p', text: 'Run through it in order, breathing through the nose the whole way. If a pose asks for more than the day has time for, shorten the hold rather than skipping it \u2014 consistency here matters more than duration.' },
      { type: 'h2', text: 'Make it stick' },
      { type: 'p', text: 'Lay your mat out the night before. The single biggest predictor of whether a morning routine survives past week one is how many decisions it still requires when you\u2019re half-asleep \u2014 so remove as many as you can in advance.' },
    ],
  },
  {
    slug: 'science-of-flexibility',
    title: 'The Science of Flexibility: Why Stretching Alone Isn\u2019t Enough',
    category: 'Flexibility',
    date: '2026-08-24',
    readTime: 8,
    image: '/images/poses/extended-side-angle-pose.jpg',
    excerpt:
      'Range of motion is a nervous-system skill as much as a muscular one. Here\u2019s what actually changes when flexibility improves \u2014 and why holding a stretch longer isn\u2019t always the answer.',
    author: { name: 'Dr. Arjun Rao', role: 'Physiotherapist' },
    content: [
      { type: 'p', text: 'Ask most people what limits their flexibility and they\u2019ll say tight muscles. The more complete answer involves your nervous system, which constantly adjusts how much a muscle is willing to lengthen based on how safe that lengthening feels.' },
      { type: 'h2', text: 'Your body is protecting you, not punishing you' },
      { type: 'p', text: 'A muscle that feels "tight" during a forward fold usually isn\u2019t short in any structural sense \u2014 it\u2019s guarded. The nervous system limits the stretch reflex to protect a joint it doesn\u2019t yet trust in that range. That\u2019s good news: trust can be built faster than tissue can be lengthened.' },
      { type: 'h2', text: 'Three ways to build that trust' },
      { type: 'list', items: [
        'Consistency over intensity \u2014 five minutes daily outperforms one long session weekly',
        'Move into the stretch actively before holding it passively',
        'Breathe slowly through the deepest 20% of any stretch \u2014 that\u2019s where the guarding lives',
      ]},
      { type: 'p', text: 'This is part of why a Yogara session rarely asks you to hold a single stretch for minutes at a time. Shorter, repeated exposure \u2014 pose, release, repeat \u2014 tends to build lasting range faster than one long, tense hold.' },
      { type: 'h2', text: 'What actually changes with practice' },
      { type: 'p', text: 'Over weeks, two things shift: the point at which your nervous system starts protecting the joint moves further into the range, and the connective tissue around the muscle becomes modestly more pliable. Both matter, but the first one shows up far sooner \u2014 often within two to three weeks of regular practice.' },
    ],
  },
  {
    slug: 'breathing-techniques-for-anxiety',
    title: '4 Breathing Techniques to Reach for When Anxiety Spikes',
    category: 'Mindfulness',
    date: '2026-08-15',
    readTime: 5,
    image: '/images/poses/deep-breathing.jpg',
    excerpt:
      'Your breath is the one part of the nervous system you can consciously override. These four patterns are simple enough to use anywhere \u2014 no mat required.',
    author: { name: 'Priya Menon', role: 'Mindfulness coach' },
    content: [
      { type: 'p', text: 'Breathing is unusual among bodily functions: it runs automatically, but you can also take direct control of it. That makes it one of the fastest ways to influence a nervous system that\u2019s running hot.' },
      { type: 'h2', text: '1. Box breathing' },
      { type: 'p', text: 'Inhale for four counts, hold for four, exhale for four, hold for four. Repeat for two minutes. The equal ratio is what makes this one so easy to remember under stress.' },
      { type: 'h2', text: '2. Extended exhale' },
      { type: 'p', text: 'Inhale for four counts, exhale for six to eight. A longer exhale activates the parasympathetic "rest and digest" response more directly than a longer inhale does \u2014 useful when you need to calm down quickly rather than energize.' },
      { type: 'h2', text: '3. Alternate nostril breathing (Nadi Shodhana)' },
      { type: 'p', text: 'Close the right nostril, inhale through the left. Close the left, exhale through the right. Inhale right, switch, exhale left. One full round takes about 20 seconds; five rounds is usually enough to notice a shift.' },
      { type: 'h2', text: '4. Physiological sigh' },
      { type: 'p', text: 'Two quick inhales through the nose \u2014 one long, one short \u2014 followed by a slow, complete exhale through the mouth. Research on this pattern suggests it may lower stress faster than the other three when you need something immediate.' },
      { type: 'quote', text: 'You don\u2019t need to pick one favourite. Different days call for different tools \u2014 that\u2019s the point of having four.' },
    ],
  },
  {
    slug: 'yoga-for-desk-workers',
    title: 'Yoga for Desk Workers: Undoing 8 Hours of Sitting in 10 Minutes',
    category: 'Wellness',
    date: '2026-08-05',
    readTime: 7,
    image: '/images/poses/chair-pose.jpg',
    excerpt:
      'Tight hip flexors, rounded shoulders, a stiff neck \u2014 the desk-bound body has a predictable set of problems. Here\u2019s a short, chair-friendly counter-routine.',
    author: { name: 'Meera Nair', role: 'Yoga instructor' },
    content: [
      { type: 'p', text: 'Eight hours in a chair produces a remarkably consistent pattern: shortened hip flexors, a rounded upper back, and a neck that has forgotten what "neutral" feels like. None of this requires a gym to fix \u2014 it requires about ten minutes and, in a few cases, not even leaving your chair.' },
      { type: 'h2', text: 'At your desk' },
      { type: 'list', items: [
        'Seated spinal twist \u2014 30 seconds each side, exhaling into the twist',
        'Seated cat-cow \u2014 hands on knees, 8 slow rounds',
        'Neck half-circles \u2014 ear to chest, slowly side to side, 5 rounds',
        'Wrist and finger stretches \u2014 especially useful if you type most of the day',
      ]},
      { type: 'h2', text: 'Standing up' },
      { type: 'p', text: 'Once you can step away, a minute each of Mountain Pose with a backbend, Low Lunge (to open the hip flexors sitting compresses most), and Downward-Facing Dog will do more for posture than the desk stretches alone.' },
      { type: 'h2', text: 'Make it a habit, not an event' },
      { type: 'p', text: 'The desk-worker body doesn\u2019t need one perfect session \u2014 it needs interruption. Setting a reminder every 90 minutes to run through even two of these movements outperforms a single 10-minute block done once a day.' },
    ],
  },
  {
    slug: 'beginners-guide-to-starting-yoga',
    title: 'Starting Yoga as a Complete Beginner: What Nobody Tells You',
    category: 'Beginners',
    date: '2026-07-28',
    readTime: 9,
    image: '/images/poses/childs-pose.jpg',
    excerpt:
      'You don\u2019t need to be flexible to start. You don\u2019t need special clothes. Here\u2019s an honest starting guide for the questions that keep people from ever rolling out a mat.',
    author: { name: 'Dr. Arjun Rao', role: 'Physiotherapist' },
    content: [
      { type: 'p', text: 'The most common reason people delay starting yoga is a quiet belief that they need to already be flexible to belong on a mat. It\u2019s backwards: flexibility is one of the outcomes of practice, not a prerequisite for starting it.' },
      { type: 'h2', text: 'What you actually need' },
      { type: 'list', items: [
        'A patch of floor roughly six feet by three feet',
        'Clothes you can move in \u2014 nothing more specialised than that',
        'Ten to fifteen minutes, more days than not',
      ]},
      { type: 'p', text: 'A mat helps with grip but isn\u2019t essential on day one. Blocks and straps are useful later, for making poses more accessible \u2014 not a sign you\u2019re "not flexible enough" to skip them.' },
      { type: 'h2', text: 'Where beginners actually struggle' },
      { type: 'p', text: 'Not with the poses \u2014 with pacing. New practitioners tend to hold poses too long, breathe too shallowly, and push toward a shape that looks right rather than one that feels sustainable. Every pose has a version that works for a first week; comfort there is more valuable than depth.' },
      { type: 'h2', text: 'A realistic first two weeks' },
      { type: 'p', text: 'Aim for consistency over intensity: ten minutes most days beats sixty minutes once. Favour foundational shapes \u2014 Mountain Pose, Child\u2019s Pose, Cat-Cow, a gentle forward fold \u2014 and let your body tell you when it\u2019s ready for more.' },
      { type: 'quote', text: 'Nobody starts anything at the level they\u2019ll eventually reach. The only wrong way to begin is to wait until you feel ready.' },
    ],
  },
  {
    slug: 'yoga-for-better-sleep',
    title: 'The Wind-Down Sequence That Actually Helps You Sleep',
    category: 'Wellness',
    date: '2026-07-14',
    readTime: 6,
    image: '/images/poses/legs-up-the-wall.jpg',
    excerpt:
      'Not all evening stretching helps you sleep \u2014 some of it just delays bedtime. Here\u2019s a short, restorative sequence built specifically to lower arousal before lights-out.',
    author: { name: 'Priya Menon', role: 'Mindfulness coach' },
    content: [
      { type: 'p', text: 'A vigorous flow an hour before bed can backfire \u2014 it raises core body temperature and heart rate right when both need to be dropping. The sequence that actually helps sleep looks almost nothing like a typical class: slow, low to the ground, and mostly still.' },
      { type: 'h2', text: 'The sequence' },
      { type: 'list', items: [
        'Legs-Up-The-Wall \u2014 5 minutes, arms open, eyes closed',
        'Reclined Bound Angle \u2014 3 minutes, supported with a pillow under each knee if needed',
        'Supine Twist, both sides \u2014 1 minute each',
        'Corpse Pose \u2014 3 to 5 minutes, doing nothing at all',
      ]},
      { type: 'h2', text: 'Why elevation helps' },
      { type: 'p', text: 'Legs-Up-The-Wall gently shifts fluid out of tired legs and, for many people, has a noticeably calming effect on its own \u2014 it\u2019s often the single most-requested pose in an evening class for exactly that reason.' },
      { type: 'h2', text: 'The part that matters most' },
      { type: 'p', text: 'It\u2019s the last five minutes \u2014 lying still, breathing slowly, not reaching for your phone \u2014 that does the real work. The poses are just a structured way of arriving there without your mind wandering straight back to tomorrow\u2019s to-do list.' },
    ],
  },
];

export function getPostBySlug(slug) {
  return BLOG_POSTS.find((p) => p.slug === slug) || null;
}

export function getRelatedPosts(post, limit = 3) {
  if (!post) return [];
  return BLOG_POSTS.filter((p) => p.slug !== post.slug && p.category === post.category)
    .concat(BLOG_POSTS.filter((p) => p.slug !== post.slug && p.category !== post.category))
    .slice(0, limit);
}
