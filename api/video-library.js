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
            { id: 'm01-l01', title: 'What AI actually is (and isn\'t)',                 duration: '7:00', playbackId: '1BLT7vEMRV9J4nyLNX68iVHKxOQD326lajWC7TPnDpM' },
            { id: 'm01-l02', title: 'Three things it does well, three it does badly',   duration: '7:00', playbackId: 'JmD6hZXNtIq017uHmovadvcCsqSGmjPhyI7A3U15Hweg' },
            { id: 'm01-l03', title: 'Choosing your first tool',                         duration: '7:00', playbackId: 'biyvaA400Lp01101BZGeKmBuZB2SRORcPo6qwTHfHOjbTQ' },
            { id: 'm01-l04', title: 'Signing up safely',                                duration: '9:00', playbackId: 'JQZpa9XhbxqiDcoKiw023jDGu7cKlbVUj2YDECMeLYMg' },
            { id: 'm01-l05', title: 'Setting up so it doesn\'t train on you',           duration: '7:00', playbackId: 'VmuE63gzfq00IDqtZ2F5fspLevCMzEwa1uqPAKin6Y4o' },
            { id: 'm01-l06', title: 'Your dashboard, and your first hello',             duration: '9:00', playbackId: 'oww7wi4iF5KcnI025QMQT8M02CNIXmkwTnP02QSUHJ101Ug' },
        ]
    },
    {
        id: 2,
        slug: 'module-02',
        title: 'Cleared For Taxi',
        subtitle: 'How to talk to AI well',
        free: false,
        lessons: [
            { id: 'm02-l01', title: 'Prompting in plain English',           duration: '10:00', playbackId: 'WCp8tuN011ouzWkm7T1T00QTBRmgJ01FvLGSfcWe0183lRk' },
            { id: 'm02-l02', title: 'The four flight controls',             duration: '11:00', playbackId: '02SfqCY028AivCblcwxLJXjdVx100t00l6yYUvXUP1u61Cc' },
            { id: 'm02-l03', title: 'How to make it interview you',         duration: '9:00',  playbackId: 'L2uzGdAzI02bEMCzY7C8yeU37xBz7QPCi02bRcKZmWkpI' },
            { id: 'm02-l04', title: 'Specific, vague, or start again',      duration: '10:00', playbackId: '7zRPNu00x2fbR9wsdhYJ7DgZDksZBCAcxw001aGnhBRD00' },
            { id: 'm02-l05', title: 'Mistakes everyone makes in week one',  duration: '11:00', playbackId: 'KdGHcND1d301cnb00bmDWvNGx9EqAUMZJfF4lJpPw9wlw' },
            { id: 'm02-l06', title: 'Saving prompts, and your Cleared To Try', duration: '10:00', playbackId: 'yqlLO02zp01KJkNj7YTTmV2kiddZp2JMd027GwUFRiOtl8' },
        ]
    },
    {
        id: 3,
        slug: 'module-03',
        title: 'Cleared For Takeoff',
        subtitle: 'AI for your actual life, six everyday paths',
        free: false,
        lessons: [
            { id: 'm03-l01', title: 'Welcome to the air, and Path A: Writing',        duration: '13:00', playbackId: 'lg8Pvv88jB02dQ7gcz02eBqi9cTMOCiHLtZH00nyYO6Evg' },
            { id: 'm03-l02', title: 'Path B: Summarising long things',                duration: '10:00', playbackId: 'GCX02VlbVtSc1gLddLdKn46GgQ9aTjlBDBiSrYpBYEQo' },
            { id: 'm03-l03', title: 'Path C: Planning anything',                      duration: '11:00', playbackId: '79i5WiPwY4bxWjaLtDKnW6Js4Me2rlDZl702007RAJqA8' },
            { id: 'm03-l04', title: 'Path D: Research that doesn\'t lie to you',      duration: '11:00', playbackId: '59UmtdItPslDq44JRwTTFqOab01ppgJZyMRGGDZ33HKk' },
            { id: 'm03-l05', title: 'Path E: Health information, calmly',             duration: '9:00',  playbackId: 'GY42VBqSOGh3sc1NKWGO00EJ00ik0002taDpSbwuJs02j8BE' },
            { id: 'm03-l06', title: 'Path F: Money and admin, and your Cleared To Try', duration: '12:00', playbackId: 'TrlkMd1vASl302S1rp8AqMXJ9F7oD1V274Daa57bj023Q' },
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
            { id: 'm04-l01',     title: 'Choosing your project',                       duration: '12:00', playbackId: '8Cta2OytiQwevCL6b01duzTIAWqGTK7G02V5dImeth2qI', required: true },
            { id: 'm04-track-a', title: 'Track A: Write something',                    duration: '12:00', playbackId: 'nWK4j3ZAgOhFngb00j00FLyaaF1YAKLAGMqVZxXqd3CBo', track: 'A' },
            { id: 'm04-track-b', title: 'Track B: Start something',                    duration: '12:00', playbackId: 'qjNE01aM00ye9sPtCbgiCN2ZJ4mBA5VYRXg009kg8qxE00Y', track: 'B' },
            { id: 'm04-track-c', title: 'Track C: Sort something',                     duration: '12:00', playbackId: '9OM01a4RlmLe5fmekL9yKunok00j5rbem572DE4KQZNS4', track: 'C' },
            { id: 'm04-track-d', title: 'Track D: Learn something',                    duration: '12:00', playbackId: 'hYTS02t801mcJx33v0100fwYD3EWUOT5i00WW22S6IkGJqZI', track: 'D' },
            { id: 'm04-l06',     title: 'Locking your scope, and your Cleared To Try', duration: '12:00', playbackId: 'hq01kV6HRBUbaj7DEhCZE4BXbbKJIZcmpGZVv02tGzYaE', required: true },
        ]
    },
    {
        id: 5,
        slug: 'module-05',
        title: 'Holding Pattern',
        subtitle: 'What to watch for, what to protect',
        free: false,
        lessons: [
            { id: 'm05-l01', title: 'Hallucinations: when the crew makes things up',   duration: '10:00', playbackId: 'FcGiT01ssUS5mYdtmMuLT6XXtMshYaiIkpf24K1xTY1c' },
            { id: 'm05-l02', title: 'Confidently wrong vs quietly right',              duration: '9:00',  playbackId: 'a3S48iYUkHOUIQ4Un02XjFV01bwncrxyLyqYqF02Zei0202g' },
            { id: 'm05-l03', title: 'The five scams to see coming',                    duration: '14:00', playbackId: 'x003wARG6GFD5K3egltwsJd02EoyPXL80081Ps18X017401M' },
            { id: 'm05-l04', title: 'Your privacy rights, in plain English',           duration: '8:00',  playbackId: 'Uok2fFvV2iTp1ilGKqKu2rodGmIFWBSL8xTN8HyCmkE' },
            { id: 'm05-l05', title: 'The never-share list',                            duration: '8:00',  playbackId: 'Pan02OuQOI9OScgdN02lJoXghYhKUTVf7lcPDyLyhGNqk' },
            { id: 'm05-l06', title: 'Trust, verify, or walk away, and your Cleared To Try', duration: '10:00', playbackId: '5szyVBoHsjufu01FV7ix9yx2Y5CDIY6M8Y4hDvPcDBZI' },
        ]
    },
    {
        id: 6,
        slug: 'module-06',
        title: 'Final Approach',
        subtitle: 'Building a lasting practice',
        free: false,
        lessons: [
            { id: 'm06-l01', title: 'One page, one habit, one tool',                   duration: '10:00', playbackId: 'LGHexfIHLwkQwIkv3XxK00z00B9pGyiXcj014RWQgrkUx8' },
            { id: 'm06-l02', title: 'Knowing when NOT to use AI',                      duration: '10:00', playbackId: 'Sot02uS7gAitG4vTFwc01uEAo6IkAckbDBEDKiqZ1LV1I' },
            { id: 'm06-l03', title: 'Staying current without staying anxious',         duration: '9:00',  playbackId: 'cnTEVnzoztGQ02XjWtMacEmaEf014pin01kcOHx8UlbUmk' },
            { id: 'm06-l04', title: 'Paid tools: worth it, and not',                   duration: '9:00',  playbackId: 'YuVKyJDodg2mFa9r5Sh2SrujBnr802PtIj8zGFlAXAJY' },
            { id: 'm06-l05', title: 'Bringing someone along',                          duration: '10:00', playbackId: 'exa00ZJea7w4vaCqdtrvJsE8nvOP9fn101qrN1YhD88No' },
            { id: 'm06-l06', title: 'Final reflection, and your last Cleared To Try',  duration: '10:00', playbackId: 'Yu67Nk5e2VK4WdYc6NzzGi00orPVBoPx7Si4t1yDO8M00' },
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
            { id: 'jr-w01', title: 'What is AI?',                  duration: '9:00',  playbackId: 'PENDING', free: true  },
            { id: 'jr-w02', title: 'Talking to AI safely',         duration: '9:00',  playbackId: 'PENDING', free: false },
            { id: 'jr-w03', title: 'Machines that see',            duration: '9:00',  playbackId: 'PENDING', free: false },
            { id: 'jr-w04', title: 'Train your first classifier',  duration: '10:00', playbackId: 'PENDING', free: false },
            { id: 'jr-w05', title: 'When AI gets it wrong',        duration: '9:00',  playbackId: 'PENDING', free: false },
            { id: 'jr-w06', title: 'AI storytelling',              duration: '10:00', playbackId: 'PENDING', free: false },
            { id: 'jr-w07', title: 'Scratch helpers',              duration: '10:00', playbackId: 'PENDING', free: false },
            { id: 'jr-w08', title: 'Safe and smart online',        duration: '9:00',  playbackId: 'PENDING', free: false },
            { id: 'jr-w09', title: 'Build week',                   duration: '9:00',  playbackId: 'PENDING', free: false },
            { id: 'jr-w10', title: 'Showcase week',                duration: '9:00',  playbackId: 'PENDING', free: false },
        ],
    },
    {
        id: 'senior', slug: 'senior', title: 'Senior AI Pilots', kids: true,
        lessons: [
            { id: 'sr-w01', title: 'How AI systems work',             duration: '13:00', playbackId: 'PENDING', free: true  },
            { id: 'sr-w02', title: 'Prompt design and evaluation',    duration: '13:00', playbackId: 'PENDING', free: false },
            { id: 'sr-w03', title: 'Data and labelling',              duration: '13:00', playbackId: 'PENDING', free: false },
            { id: 'sr-w04', title: 'Building an image model',         duration: '14:00', playbackId: 'PENDING', free: false },
            { id: 'sr-w05', title: 'Bias, fairness and failure',      duration: '13:00', playbackId: 'PENDING', free: false },
            { id: 'sr-w06', title: 'AI-assisted storytelling and media', duration: '13:00', playbackId: 'PENDING', free: false },
            { id: 'sr-w07', title: 'Human-centred design',            duration: '13:00', playbackId: 'PENDING', free: false },
            { id: 'sr-w08', title: 'Ethics, privacy and copyright',   duration: '13:00', playbackId: 'PENDING', free: false },
            { id: 'sr-w09', title: 'Capstone sprint',                 duration: '13:00', playbackId: 'PENDING', free: false },
            { id: 'sr-w10', title: 'Demo day and reflection',         duration: '13:00', playbackId: 'PENDING', free: false },
        ],
    },
];


// ── The Flight Deck ─────────────────────────────────────────────────────────
// A separate six-week course for owners, managers and decision-makers. Each
// week is an introduction plus three lessons: 24 videos. All paid, no free
// preview. Gated by the 'flight-deck' entitlement in api/_entitlements.js, which
// does NOT unlock the main course, and the main course does not unlock this.
//
// Titles and durations come from the production files in
// ~/The Flight Deck Course/flight-deck/week-N-*/video/week-N-*-files.xlsx
// (durations checked against ffprobe on 7 Dec 2026).
//
// SETUP: none of these are on Mux yet. Upload each MP4, copy its Playback ID
// (signed playback policy, like the main course) and replace 'PENDING'.
// Source file for each id is noted alongside it. Until then the token endpoint
// returns 503 and the player shows "Coming soon".
//
// Lesson IDs MUST match course/flight-deck-library.js.
const FLIGHT_DECK = {
    id: 'flight-deck',
    title: 'The Flight Deck',
    weeks: [
        { week: 1, title: "The Briefing Room", lessons: [
            { id: 'fd-w1-intro', title: "Introduction: The Briefing Room", duration: '2:13', playbackId: '3LYqZTxt9NjW01Qpq3bubBi02GGWS00Z2z3ods02RImzgEk' }, // week-1-intro.mp4
            { id: 'fd-w1-l1', title: "A straight answer on what AI is", duration: '12:34', playbackId: 'Y013zUJqGlwndFhrep29C8VwYAN6OTQeZyniNLeMomwU' }, // week-1-lesson-1-sample.mp4
            { id: 'fd-w1-l2', title: "Choosing your assistant", duration: '16:41', playbackId: 'BJ1VDLdp9JlOYkIeMP6Zg4BmecISKCEhLpukef021hJQ' }, // week-1-lesson-2.mp4
            { id: 'fd-w1-l3', title: "Safety before take-off", duration: '9:34', playbackId: 'FSskq8Fj7dedYMv100ZtpfsbBLJZDhmkohyO51kMk1DI' }, // week-1-lesson-3.mp4
        ] },
        { week: 2, title: "Clear Comms", lessons: [
            { id: 'fd-w2-intro', title: "Introduction: Clear Comms", duration: '2:32', playbackId: 'eJ6CGeGn7VIuMB0000CccjhHD94j7AP9V00DXbj5J7HelA' }, // week-2-intro.mp4
            { id: 'fd-w2-l1', title: "Email without the dread", duration: '18:02', playbackId: 'UveoNYpY3M01qLica02Wq1yjZ3qmW3n5wm9MNs7Dg4CnQ' }, // week-2-lesson-1.mp4
            { id: 'fd-w2-l2', title: "Documents from rough notes", duration: '22:04', playbackId: 'zPdWbJlr4Z2c7WKWAa41bQVM47yY67NVE8B2iLpNnsc' }, // week-2-lesson-2.mp4
            { id: 'fd-w2-l3', title: "Making it sound like you", duration: '13:30', playbackId: '01SB1cKm3OYDx4M2vTIHAECwWbwBNfG01rj8GoS502JYNA' }, // week-2-lesson-3.mp4
        ] },
        { week: 3, title: "Reading the Weather", lessons: [
            { id: 'fd-w3-intro', title: "Introduction: Reading the Weather", duration: '2:32', playbackId: '3QMiLJ9AkOdxdthdCXU8SzyfY2Rx4Yl01gCF4ufZnJTo' }, // week-3-intro.mp4
            { id: 'fd-w3-l1', title: "Research you can check", duration: '17:41', playbackId: '00NPEbCvilokwK8UxMnmb9OtcUruJQoPqhChKYyv4rJU' }, // week-3-lesson-1.mp4
            { id: 'fd-w3-l2', title: "Knowing your competitors", duration: '22:33', playbackId: '00hCu02SSwI1QhMeeR3NOxMMdK5xScm4s8aAHZ6h5F25A' }, // week-3-lesson-2.mp4
            { id: 'fd-w3-l3', title: "Making sense of your numbers", duration: '18:09', playbackId: 'e1xQAhAUqMUuZd00K4KUmeEk9hZfkM2vtuS02rKrpylHg' }, // week-3-lesson-3.mp4
        ] },
        { week: 4, title: "Autopilot, Hands On", lessons: [
            { id: 'fd-w4-intro', title: "Introduction: Autopilot, Hands On", duration: '2:08', playbackId: 'WouRLtlY02vR6BFsm02ISqq9aYwJk4DvwadXrsIq5yWSs' }, // week-4-intro.mp4
            { id: 'fd-w4-l1', title: "Finding the hours", duration: '16:29', playbackId: 'Wuj2eEg6YEbwQE8CXxB2rsl4ZmQ198EdYiFaZPWrdng' }, // week-4-lesson-1.mp4
            { id: 'fd-w4-l2', title: "Meetings and projects", duration: '21:08', playbackId: 'Xe8N8008GUU5O2Wn3pXtMdyJZwoIvMvm00iVidsFvHRME' }, // week-4-lesson-2.mp4
            { id: 'fd-w4-l3', title: "Assistants that take actions", duration: '12:46', playbackId: 'PbCzfeMELYhO3bOejPjI3q9n1qmk155e3exdUHHQKB4' }, // week-4-lesson-3.mp4
        ] },
        { week: 5, title: "Plotting the Course", lessons: [
            { id: 'fd-w5-intro', title: "Introduction: Plotting the Course", duration: '2:30', playbackId: '00HKswwlp3Bu002UP02VzGBSFAJCIvXGEUvaFBiail256g' }, // week-5-intro.mp4
            { id: 'fd-w5-l1', title: "Planning with a second opinion", duration: '21:04', playbackId: 'CluiS9vbY1mhKlEqxZSRZwVbArleoOBFue1Mi9nVlZM' }, // week-5-lesson-1.mp4
            { id: 'fd-w5-l2', title: "Weighing a decision", duration: '17:40', playbackId: 'f1bKMLYFxJODFSYsiDe2I2ZNpd01vR2oAG8fYqrPl8c8' }, // week-5-lesson-2.mp4
            { id: 'fd-w5-l3', title: "\"What if\" planning", duration: '17:20', playbackId: 'BZYCwnPcVyOB02mcS2KCf33Pw7SIf00qiRTRVntB101tC00' }, // week-5-lesson-3.mp4
        ] },
        { week: 6, title: "Bringing the Crew", lessons: [
            { id: 'fd-w6-intro', title: "Introduction: Bringing the Crew", duration: '2:17', playbackId: '3PCqN01rYJgsidlfFrojL2xHurHBpcHjz400alik01ouUE' }, // week-6-intro.mp4
            { id: 'fd-w6-l1', title: "AI in your line of work", duration: '27:23', playbackId: 'I02HGHSGPJtzGbdm4ke4IDnWHhKf01FcW2rL4BLYZ4yRE' }, // week-6-lesson-1.mp4
            { id: 'fd-w6-l2', title: "Bringing your team with you", duration: '21:33', playbackId: 'byqqIdTiTRMOUnQlhIUbD2LCCwRbissm1Q00WxAbY6500' }, // week-6-lesson-2.mp4
            { id: 'fd-w6-l3', title: "Staying current without the noise", duration: '13:07', playbackId: 'HujS9AE3Pu02gjYWFqCrvbD76UXWCKl01GRU4FOwpVSBc' }, // week-6-lesson-3.mp4
        ] },
    ],
};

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

// Flight Deck lessons: course 'flight-deck' tells api/video-token.js which
// entitlement to require. free is always false.
for (const week of FLIGHT_DECK.weeks) {
    for (const lesson of week.lessons) {
        LESSON_MAP[lesson.id] = {
            ...lesson,
            moduleData: { id: 'fd-week-' + week.week, title: week.title, course: 'flight-deck', free: false },
        };
    }
}

module.exports = { MODULES, KIDS_TRACKS, FLIGHT_DECK, LESSON_MAP };
