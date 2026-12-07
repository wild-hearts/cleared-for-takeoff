// Cleared For Takeoff Video Library
// Maps lesson IDs to Mux playback IDs and metadata
//
// SETUP: After uploading each video to Mux, copy the Playback ID from the Mux
// dashboard and replace the corresponding 'PENDING' value below.
//
// Mux dashboard → Video → click the video → copy "Playback ID"
//
// free: true  → accessible without an access code (Module 1 only, free preview)
// free: false → requires a valid COURSE_ACCESS_CODE to watch

// Lesson lists match the V2 scripts: six videos per module (the welcome is folded
// into Video 1, the Cleared To Try into Video 6). Module 3 is linear (all six
// paths). Module 4 keeps "pick 1 track" (intro + 4 tracks + close).
const MODULES = [
    {
        id: 1,
        slug: 'module-01',
        title: 'Pre-Flight Checks',
        subtitle: 'Understanding AI before you use it',
        free: true,
        lessons: [
            { id: 'm01-l01', title: 'What AI actually is (and isn\'t)',                 duration: '8:42', playbackId: '1wuZwenS5YQSVy01PZsNfxjgmT8AeQ01007Mwf02sf028501k' },
            { id: 'm01-l02', title: 'Three things it does well, three it does badly',   duration: '7:13', playbackId: 'wZ7jGdfViLlZQHcZpy01ypk2j1ugXcQNn00AbOG9G801Nk' },
            { id: 'm01-l03', title: 'Choosing your first tool',                         duration: '5:56', playbackId: 'i02xfQhEhCcAnVse6uDZSr02rpy802tB7aINxR2t01j02KAU' },
            { id: 'm01-l04', title: 'Signing up safely',                                duration: '5:14', playbackId: 'Vx6WN00Zr018rioCwqzeBsuBpzXeRnOwq024d8vUbleKbQ' },
            { id: 'm01-l05', title: 'Setting up so it doesn\'t train on you',           duration: '5:18', playbackId: '8XXH7xERYSDWwQwus01OzhEtAV71OY00iX01zy4dSbX3DI' },
            { id: 'm01-l06', title: 'Your dashboard, and your first hello',             duration: '5:25', playbackId: '2Hi5uCQhCJ9efPlsfkZsJjzu8FSB6T98739NgRJUu6w' },
        ]
    },
    {
        id: 2,
        slug: 'module-02',
        title: 'Cleared For Taxi',
        subtitle: 'How to talk to AI well',
        free: false,
        lessons: [
            { id: 'm02-l01', title: 'Prompting in plain English',           duration: '5:42', playbackId: 'gaLM02BsfpzQzkxeBhpMa1rANZeBw9tYIomTZKC2SM1w' },
            { id: 'm02-l02', title: 'The four flight controls',             duration: '6:30', playbackId: 'Is43ELyauMXB8BICTl9vZCSr3PVNlNEwXyLFnhnjVNo' },
            { id: 'm02-l03', title: 'How to make it interview you',         duration: '5:57',  playbackId: 'bxh1At4jl5xK0244T3U2g02yZrl99sq025G006s2pqIUnjQ' },
            { id: 'm02-l04', title: 'Specific, vague, or start again',      duration: '6:09', playbackId: 'gE02TJuk9SGNTMm5rOzoF9GsoiMJoTByUzeYuP8He1L00' },
            { id: 'm02-l05', title: 'Mistakes everyone makes in week one',  duration: '5:45', playbackId: 'tyoRr1300SybFKpl3Z59nXBpelGi9yHJFwrSnqRc01gaM' },
            { id: 'm02-l06', title: 'Saving prompts, and your Cleared To Try', duration: '6:05', playbackId: '9n5zUncUvoLCo4uZ6REFhOBbsfNAwxxK8owZE4boBNE' },
        ]
    },
    {
        id: 3,
        slug: 'module-03',
        title: 'Cleared For Takeoff',
        subtitle: 'AI for your actual life, six everyday paths',
        free: false,
        lessons: [
            { id: 'm03-l01', title: 'Welcome to the air, and Path A: Writing',        duration: '9:33', playbackId: 'mtKmm7olIjyqDG9AmA2aCw1kXOAwloDLJspf3j28CkQ' },
            { id: 'm03-l02', title: 'Path B: Summarising long things',                duration: '6:57', playbackId: 'dmhaYsdC7aGVXYXjtfbwv6IFh32LRWy19qULZu6tTZc' },
            { id: 'm03-l03', title: 'Path C: Planning anything',                      duration: '7:36', playbackId: 'f4qcUtNXcoEqr015VAVG5L3yWK00BGk01uUMN9ZNSxXxLQ' },
            { id: 'm03-l04', title: 'Path D: Research that doesn\'t lie to you',      duration: '7:39', playbackId: '8VnlvZ1lr5SLCY6X9h02MIb01Sf194nBKjUnQxVUZ331o' },
            { id: 'm03-l05', title: 'Path E: Health information, calmly',             duration: '8:14',  playbackId: '8mhVzFjoGqfW6mQSCkVIfxBO00LbL6MudxnILSJhGEGk' },
            { id: 'm03-l06', title: 'Path F: Money and admin, and your Cleared To Try', duration: '11:06', playbackId: 'ZHddfdJ7Y7TWE1fs3pSnwbuDxvzJ1k01xVd01VsabXf2s' },
        ]
    },
    {
        id: 4,
        slug: 'module-04',
        title: 'In The Air',
        subtitle: 'Deep work on one real project, pick 1 track',
        free: false,
        pickYourTrack: true,
        trackCount: 1,
        lessons: [
            { id: 'm04-l01',     title: 'Choosing your project',                       duration: '2:21', playbackId: 'hMz70202kL00ojd881E1qF00W2KMXtswtoHjbtpYdg2ZAH00', required: true },
            { id: 'm04-track-a', title: 'Track A: Write something',                    duration: '10:54', playbackId: 'v01LmkcItpxBBc89DE5Es1Stt7Vy7Uw6owLG67i01tGv4', track: 'A' },
            { id: 'm04-track-b', title: 'Track B: Start something',                    duration: '9:25', playbackId: 'yJILr01k9Bm6pajEKkyChFoGaYynKqwogKELYmvW00EoA', track: 'B' },
            { id: 'm04-track-c', title: 'Track C: Sort something',                     duration: '10:04', playbackId: '00pjSzPezaePp6mxTQS8MXH8vts5YLXWl021Xf00nxYr4g', track: 'C' },
            { id: 'm04-track-d', title: 'Track D: Learn something',                    duration: '10:02', playbackId: 'mMVL7637Cj00I1302XDfSs00mp01yO4x5RIImHg01EZkuz3I', track: 'D' },
            { id: 'm04-l06',     title: 'Locking your scope, and your Cleared To Try', duration: '2:29', playbackId: 'c01wmCeLujXDbtpcizRH7JNco8kkVgn4pnqw7SesOWM8', required: true },
        ]
    },
    {
        id: 5,
        slug: 'module-05',
        title: 'Holding Pattern',
        subtitle: 'What to watch for, what to protect',
        free: false,
        lessons: [
            { id: 'm05-l01', title: 'Hallucinations: when the crew makes things up',   duration: '9:36', playbackId: 'thCcI02QR2kTkUl9tD4ZkoX00f00ABR5vVPDxWQbiimk5w' },
            { id: 'm05-l02', title: 'Confidently wrong vs quietly right',              duration: '7:33',  playbackId: 'Mi02a4pmOLdIVuuDi4RyJmlwvO2FSgEc4HjvO98gN024k' },
            { id: 'm05-l03', title: 'The five scams to see coming',                    duration: '8:32', playbackId: 'mnGWYY3RdQPNp3JNubuQd8402aPn4Aob64E01sC02ldM1s' },
            { id: 'm05-l04', title: 'Your privacy rights, in plain English',           duration: '6:08',  playbackId: 'He5pt2PFeB98DdwCYgTS1Ts9M5EP00N6von996KxTb9c' },
            { id: 'm05-l05', title: 'The never-share list',                            duration: '6:22',  playbackId: 'xgj2bCsMmI2aQLu5x1uXVnOVoAW3DQZawka4rY2Z9dY' },
            { id: 'm05-l06', title: 'Trust, verify, or walk away, and your Cleared To Try', duration: '7:55', playbackId: 'bXfCpKItk9OR7XIqB00AOqiazjzUPoxvZTjRYr8OHnB00' },
        ]
    },
    {
        id: 6,
        slug: 'module-06',
        title: 'Final Approach',
        subtitle: 'Building a lasting practice',
        free: false,
        lessons: [
            { id: 'm06-l01', title: 'One page, one habit, one tool',                   duration: '7:15', playbackId: 'EtA00qwDyCxeBqIEsBYWgJOwfPsfuJ4kR5YqR3ALF502w' },
            { id: 'm06-l02', title: 'Knowing when NOT to use AI',                      duration: '6:12', playbackId: 'oX9NtU0000MRZcEMraMgK85imVnGlQWu00QS6uUehFy00Pc' },
            { id: 'm06-l03', title: 'Staying current without staying anxious',         duration: '6:34',  playbackId: 'i8901YAL4g7102X5iORYjb9RGwKmR64Z9ueU002bNcpkr00' },
            { id: 'm06-l04', title: 'Paid tools: worth it, and not',                   duration: '5:49',  playbackId: 'LzS4J5HIqAt02vftNr45uK8reEkY4n15xDsvr3C00k5IE' },
            { id: 'm06-l05', title: 'Bringing someone along',                          duration: '5:53', playbackId: '3xZOlaXqDs4zgnmKeuq5Z6dNlmxTi4RlgutRCMa2WBw' },
            { id: 'm06-l06', title: 'Final reflection, and your last Cleared To Try',  duration: '6:03', playbackId: '02DTrYqrEKyxuPX4WD6H6SbUluGfZBgw1l8SPwbK00L3I' },
        ]
    }
];

// ── Kids & Teens tracks ──────────────────────────────────────────────────────
// Two tracks, ten weekly lessons each. Week 1 of each track is a free preview.
// Lesson IDs match course/kids-library.js (jr-w01..jr-w10, sr-w01..sr-w10).
// 'free' is per-lesson here (only Week 1), unlike the adult module-level 'free'.
const KIDS_TRACKS = [
    {
        id: 'junior', slug: 'junior', title: 'Junior AI Navigators', kids: true,
        lessons: [
            { id: 'jr-w01', title: 'What is AI?',                  duration: '5:38',  playbackId: 'pdG6VeZ5JXa01D02XUIbHqEJ3b9FevAmFeyUiu3JN3sd8', free: true  },
            { id: 'jr-w02', title: 'Talking to AI safely',         duration: '5:32',  playbackId: 'fC3JrNHs6g6KpmCG5XtHSVL003wgcyIOVIqI72GvDtT4', free: false },
            { id: 'jr-w03', title: 'Machines that see',            duration: '5:48',  playbackId: '9WxBVfZEkdB5TLfr8JVPTLOWc4ElxcaNGbhhfaTKmK8', free: false },
            { id: 'jr-w04', title: 'Train your first classifier',  duration: '5:34', playbackId: 'Uhq73AfI1Yg1VUEv025LnzBgBhsqsvFGCvuu01ChjbeSo', free: false },
            { id: 'jr-w05', title: 'When AI gets it wrong',        duration: '5:43',  playbackId: '302AUd42Plhz2M013MlwDSDNfq00MY02tIzJjXXHj1PeKyU', free: false },
            { id: 'jr-w06', title: 'AI storytelling',              duration: '5:02', playbackId: 'zA8RVlBsNRdRK8HohKEW2Vr1wRUvD49Kg7CLkHzM8zw', free: false },
            { id: 'jr-w07', title: 'Scratch helpers',              duration: '5:47', playbackId: '003dFE02IRh9xX02iSP6KNheOXXcjx02aNFwBoVBY3A7S00g', free: false },
            { id: 'jr-w08', title: 'Safe and smart online',        duration: '5:42',  playbackId: 'Q9oEEKi014YrPbrH8kt29Hj9weW1dVy2P6mlPoo00182Q', free: false },
            { id: 'jr-w09', title: 'Build week',                   duration: '4:44',  playbackId: 'PosVk028WKpfgnSrg4VaW00btRzGnpMdmWSI2027A3iE6c', free: false },
            { id: 'jr-w10', title: 'Showcase week',                duration: '5:52',  playbackId: 'XtURAhLbbLNlwgWy7cyhaivFwi02mqBzjylusLBE4mOo', free: false },
        ],
    },
    {
        id: 'senior', slug: 'senior', title: 'Senior AI Pilots', kids: true,
        lessons: [
            { id: 'sr-w01', title: 'How AI systems work',             duration: '5:08', playbackId: 'a01vhp6xhjN4pHKK7XnlduARKk027DMZIxWBzjwgyfu00g', free: true  },
            { id: 'sr-w02', title: 'Prompt design and evaluation',    duration: '4:44', playbackId: '01bATTWUw01lr3fUaGwZWtkDtBSB5lnyQahhP4zRKg1XE', free: false },
            { id: 'sr-w03', title: 'Data and labelling',              duration: '5:02', playbackId: 'WK2F3GSPGJqLFteFC0202fw00X3x00011Wi4ss00SBSlUDvDY', free: false },
            { id: 'sr-w04', title: 'Building an image model',         duration: '4:47', playbackId: 'z9uI81fggTUNugWDoXHJRgIcvt6RjifKc00Tq18DKwkM', free: false },
            { id: 'sr-w05', title: 'Bias, fairness and failure',      duration: '4:20', playbackId: 'dGI4cdDEFwqiPdF00r01gAggUnkLjU02wjg5NuO2Ws00yrQ', free: false },
            { id: 'sr-w06', title: 'AI-assisted storytelling and media', duration: '4:10', playbackId: '5ZWT01xf93eTSYOSylIf02CWphW3HbJiPeBVm5KMRwAGs', free: false },
            { id: 'sr-w07', title: 'Human-centred design',            duration: '3:56', playbackId: 'YHH8sOFMmOYi6Jb6dW2qzQ8M5VSkRdXkvrB8eCiYdek', free: false },
            { id: 'sr-w08', title: 'Ethics, privacy and copyright',   duration: '4:31', playbackId: 'vX701ohxXY02G00GAYD69TCv9eciACR77xTANeRVHtROZM', free: false },
            { id: 'sr-w09', title: 'Capstone sprint',                 duration: '3:19', playbackId: 'p4CUdF9VxtBRya2KmC2gpzYRhVItadhCLhByxM6d7hU', free: false },
            { id: 'sr-w10', title: 'Demo day and reflection',         duration: '2:48', playbackId: 'ttFWn8nb5HAsZdk601gjOt4smnnb7Tlcwg6zFFc02CiRQ', free: false },
        ],
    },
];

// Flat lookup map: lessonId → { ...lesson, module: moduleObj }
const LESSON_MAP = {};
for (const mod of MODULES) {
    for (const lesson of mod.lessons) {
        LESSON_MAP[lesson.id] = { ...lesson, moduleData: mod };
    }
}
// Kids lessons: 'free' lives on the lesson; moduleData carries the track + a
// free flag derived from the lesson so the token endpoint can gate uniformly.
for (const track of KIDS_TRACKS) {
    for (const lesson of track.lessons) {
        LESSON_MAP[lesson.id] = {
            ...lesson,
            moduleData: { id: track.id, slug: track.slug, title: track.title, kids: true, free: lesson.free === true },
        };
    }
}

module.exports = { MODULES, KIDS_TRACKS, LESSON_MAP };
