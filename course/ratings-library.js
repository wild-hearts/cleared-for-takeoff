// Cleared For Takeoff, The C4TO Ratings (client-side metadata only).
//
// Four short follow-on courses, six lessons each. No playback IDs here; the
// server (api/video-library.js) holds those and gates them via api/video-token.js.
//
// free: true  -> Lesson 1 of each Rating is a free preview (no purchase, no sign-in).
//
// Lesson IDs MUST match api/video-library.js (r1-l01..r4-l06).
// tools/test-ratings.mjs fails the build if the two files drift apart.

const RATINGS = [
    {
        id: 'r1', number: 1, title: 'Flight Planning', skill: 'Workflow design',
        blurb: 'Turn a job you repeat into a route AI can fly.',
        product: 'rating-r1',
        lessons: [
            { id: 'r1-l01', title: 'From one-off chats to a flight plan', duration: '1:55', free: true  },
            { id: 'r1-l02', title: 'Choosing the right job', duration: '2:13', free: false },
            { id: 'r1-l03', title: 'Mapping the route', duration: '2:41', free: false },
            { id: 'r1-l04', title: 'Writing the flight plan', duration: '2:13', free: false },
            { id: 'r1-l05', title: 'Building in the checks', duration: '2:17', free: false },
            { id: 'r1-l06', title: 'Fly it, then debrief', duration: '2:09', free: false },
        ],
    },
    {
        id: 'r2', number: 2, title: 'Autopilot', skill: 'Loop engineering',
        blurb: 'Four ways to let AI keep working without you, and how to stay in control of each.',
        product: 'rating-r2',
        lessons: [
            { id: 'r2-l01', title: 'You\'re already the loop', duration: '1:54', free: true  },
            { id: 'r2-l02', title: 'Mode one. Hand over the check', duration: '2:02', free: false },
            { id: 'r2-l03', title: 'Mode two. Hand over the finish line', duration: '2:21', free: false },
            { id: 'r2-l04', title: 'Mode three. Hand over the clock', duration: '2:09', free: false },
            { id: 'r2-l05', title: 'Mode four. Hand over the initiative', duration: '2:17', free: false },
            { id: 'r2-l06', title: 'Limits, logs and the disconnect button', duration: '2:31', free: false },
        ],
    },
    {
        id: 'r3', number: 3, title: 'Staying Current', skill: 'Continuous AI learning',
        blurb: 'Keep up with AI in fifteen minutes a week, by ignoring most of it on purpose.',
        product: 'rating-r3',
        lessons: [
            { id: 'r3-l01', title: 'You don\'t need to keep up', duration: '1:56', free: true  },
            { id: 'r3-l02', title: 'Your relevance filter', duration: '2:17', free: false },
            { id: 'r3-l03', title: 'The scan', duration: '2:13', free: false },
            { id: 'r3-l04', title: 'The brief', duration: '2:19', free: false },
            { id: 'r3-l05', title: 'One small try', duration: '2:18', free: false },
            { id: 'r3-l06', title: 'Teaching the filter', duration: '2:16', free: false },
        ],
    },
    {
        id: 'r4', number: 4, title: 'Pilot in Command', skill: 'Critical thinking',
        blurb: 'The thinking you keep, however good the tools get.',
        product: 'rating-r4',
        lessons: [
            { id: 'r4-l01', title: 'Passenger or pilot', duration: '2:07', free: true  },
            { id: 'r4-l02', title: 'You decide first', duration: '2:16', free: false },
            { id: 'r4-l03', title: 'Know what\'s worth doing', duration: '2:29', free: false },
            { id: 'r4-l04', title: 'Know what to check', duration: '2:39', free: false },
            { id: 'r4-l05', title: 'Know when it\'s wrong', duration: '2:46', free: false },
            { id: 'r4-l06', title: 'Your command rules', duration: '2:34', free: false },
        ],
    },
];

// Entitlement product codes the Stripe webhook sets on purchase:
//   'rating-r1'..'rating-r4' -> that Rating, 'ratings-all' -> all four.
const RATINGS_BUNDLE_PRODUCT = 'ratings-all';

// Prices in whole Australian dollars. These MUST match partials/prices.json
// (tools/test-ratings.mjs fails if they do not) and the prices set in Stripe.
const RATING_PRICE         = 19;
const RATINGS_BUNDLE_PRICE = 49;

// Days a purchased Rating stays unlocked. The server enforces the same figure
// (RATING_ACCESS_DAYS in api/video-token.js).
const RATING_ACCESS_DAYS = 30;

function findRatingLesson(lessonId) {
    for (const rating of RATINGS) {
        const idx = rating.lessons.findIndex(l => l.id === lessonId);
        if (idx !== -1) return { rating, idx, lesson: rating.lessons[idx] };
    }
    return null;
}

if (typeof module !== 'undefined') module.exports = { RATINGS, RATING_PRICE, RATINGS_BUNDLE_PRICE, RATING_ACCESS_DAYS };
