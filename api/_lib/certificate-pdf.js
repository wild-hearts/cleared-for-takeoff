// Certificate of Completion, made as a one-page A4 landscape PDF.
//
// THE DESIGN LIVES IN CANVA: "Cleared For Take-Off Certificate of Completion".
// api/_certificate/certificate-template.pdf is that design exported as a PDF
// (Share, Download, PDF Standard). This file lays the template down, blanks
// the five places that change (name, course, date, number) and sets the real
// details there in the same fonts. To restyle the certificate, edit it in
// Canva, export it again over that file, and check a sample: if anything
// moved, update the positions in LAYOUT below.
//
// Shared by /api/certificate. The academy app carries a copy of this file at
// lib/certificate/pdf.js: change the two together.
//
// WORDING IS DELIBERATE. This is a "Certificate of Completion" and nothing
// more. Do not add "qualification", "accredited", "diploma", "certified" or
// "nationally recognised": those words belong to registered training
// organisations in Australia, and using them for a short online course would
// mislead the people who read the certificate. The disclaimer line at the foot
// stays on every certificate for the same reason.

const fs = require('fs');
const path = require('path');
const { PDFDocument, rgb } = require('pdf-lib');
const fontkit = require('@pdf-lib/fontkit');

const COURSES = {
    'ai-for-grown-ups': {
        code: 'AG',
        title: 'AI for Grown-Ups',
        detail: 'Six modules of practical, plain-English AI skills for adults',
        award: null,
    },
    'junior-ai-navigators': {
        code: 'JN',
        title: 'Junior AI Navigators',
        detail: 'Ten weeks of AI ground school for ages 8 to 11',
        award: 'AI Flight Log, Level 1',
    },
    'senior-ai-pilots': {
        code: 'SP',
        title: 'Senior AI Pilots',
        detail: 'Ten weeks of hands-on AI projects for ages 12 to 16',
        award: 'AI Co-Pilot License, Level 1',
    },
};

const NAVY  = rgb(0x12 / 255, 0x28 / 255, 0x3f / 255);
const AMBER = rgb(0xc8 / 255, 0x86 / 255, 0x2b / 255);
const CREAM = rgb(1, 0xf9 / 255, 0xed / 255);

// Tidy a name typed by a learner: trim, collapse runs of spaces, drop control
// characters. Returns '' when nothing printable is left.
function cleanName(raw) {
    return String(raw || '')
        .replace(/[\u0000-\u001f\u007f]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 80);
}

function formatDate(isoDate) {
    // isoDate is YYYY-MM-DD. Format by hand so the server's time zone can never
    // shift the day.
    const [y, m, d] = String(isoDate).slice(0, 10).split('-').map(Number);
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
        'August', 'September', 'October', 'November', 'December'];
    return `${d} ${months[m - 1]} ${y}`;
}

const ASSETS = path.join(__dirname, '..', '_certificate');
const asset = (file) => fs.readFileSync(path.join(ASSETS, file));

// Everything here is in the Canva design's own pixels: the page is 1123 wide
// and 794 tall, measured from the top left. `base` is the text baseline.
const DESIGN_W = 1123;
const LAYOUT = {
    centre: 561,
    name:    { base: 276.5, size: 62, maxWidth: 740, cover: [150, 210, 800, 90] },
    rule:    { top: 292, min: 300, max: 780, pad: 48, weight: 2 },
    title:   { base: 378.5, size: 46, maxWidth: 780, cover: [150, 328, 822, 94] },
    detail:  { base: 411, size: 15 },
    award:   { base: 438, size: 17 },
    date:    { centre: 280, base: 563.5, size: 24, cover: [126, 532, 308, 48] },
    number:  { base: 662.5, size: 13, spacing: 1.04, cover: [150, 645, 822, 25] },
};

function hasGlyphs(font, text) {
    const set = font.getCharacterSet();
    for (const ch of text) {
        if (!set.includes(ch.codePointAt(0))) return false;
    }
    return true;
}

async function buildCertificatePdf({ course, holderName, completedOn, certificateNo }) {
    const info = COURSES[course];
    if (!info) throw new Error('Unknown course: ' + course);

    const name = cleanName(holderName);
    if (name.length < 2) throw new Error('NAME_REQUIRED');

    const pdf = await PDFDocument.create();
    pdf.registerFontkit(fontkit);
    pdf.setTitle(`Certificate of Completion, ${info.title}`);
    pdf.setAuthor('Cleared For Take-Off');
    pdf.setSubject(`Certificate ${certificateNo}`);
    pdf.setCreator('Cleared For Take-Off');

    const embed = (file, subset) => pdf.embedFont(asset(file), { subset });
    const serifBold   = await embed('PlayfairDisplay-Bold.ttf', true);
    const serif       = await embed('PlayfairDisplay-Regular.ttf', true);
    const serifItalic = await embed('PlayfairDisplay-Italic.ttf', true);
    // Inter goes in whole: pdf-lib's subsetter drops letters from it.
    const sans        = await embed('Inter-Regular.ttf', false);
    const sansBold    = await embed('Inter-Bold.ttf', false);

    // Playfair covers Western and Central European, Vietnamese and Cyrillic
    // names. Anything it cannot spell (Greek, for one) falls back to a plainer
    // serif with wider coverage instead of being mangled. A name neither can
    // spell is refused, so the learner is told instead of sent a broken page.
    let nameFont = serifBold;
    if (!hasGlyphs(serifBold, name)) {
        const wide = await embed('DejaVuSerif-Bold.ttf', true);
        if (!hasGlyphs(wide, name)) throw new Error('NAME_UNSUPPORTED');
        nameFont = wide;
    }

    const page = pdf.addPage([841.89, 595.28]);   // A4 landscape, in points
    const W = page.getWidth();
    const H = page.getHeight();
    const k = W / DESIGN_W;                        // design pixels to points

    // Canva's export does not start its page at 0,0, and pdf-lib's default
    // ignores that and sets the design about 3 mm too high. Pass the page's own
    // box so the design lands exactly on the page.
    const source = await PDFDocument.load(asset('certificate-template.pdf'));
    const sourcePage = source.getPage(0);
    const box = sourcePage.getMediaBox();
    const template = await pdf.embedPage(sourcePage, {
        left: box.x, bottom: box.y, right: box.x + box.width, top: box.y + box.height,
    });
    page.drawPage(template, { x: 0, y: 0, width: W, height: H });

    // Blank a patch of the cream panel: [left, top, width, height].
    const cover = ([left, top, width, height]) => page.drawRectangle({
        x: left * k, y: H - (top + height) * k, width: width * k, height: height * k, color: CREAM,
    });

    // Set one centred line. Returns the width it took, in design pixels.
    const put = (text, centre, base, font, size, color, spacing) => {
        const pt = size * k;
        const gap = (spacing || 0) * k;
        const chars = Array.from(text);
        const width = font.widthOfTextAtSize(text, pt) + gap * Math.max(chars.length - 1, 0);
        let x = centre * k - width / 2;
        const y = H - base * k;
        if (!gap) {
            page.drawText(text, { x, y, size: pt, font, color });
        } else {
            // pdf-lib has no letter-spacing option, so spaced text goes one
            // character at a time.
            for (const ch of chars) {
                page.drawText(ch, { x, y, size: pt, font, color });
                x += font.widthOfTextAtSize(ch, pt) + gap;
            }
        }
        return width / k;
    };

    // Largest size, up to `size`, at which the text fits in `maxWidth`.
    const fit = (text, font, size, maxWidth) => {
        const width = font.widthOfTextAtSize(text, size * k) / k;
        return width > maxWidth ? size * maxWidth / width : size;
    };

    const L = LAYOUT;

    // Name, with a gold rule that grows with it
    cover(L.name.cover);
    const nameSize = fit(name, nameFont, L.name.size, L.name.maxWidth);
    const nameWidth = put(name, L.centre, L.name.base, nameFont, nameSize, AMBER);
    const ruleWidth = Math.min(Math.max(nameWidth + L.rule.pad, L.rule.min), L.rule.max);
    page.drawLine({
        start: { x: (L.centre - ruleWidth / 2) * k, y: H - L.rule.top * k },
        end:   { x: (L.centre + ruleWidth / 2) * k, y: H - L.rule.top * k },
        thickness: L.rule.weight * k, color: AMBER,
    });

    // Course
    cover(L.title.cover);
    put(info.title, L.centre, L.title.base, serifBold, fit(info.title, serifBold, L.title.size, L.title.maxWidth), NAVY);
    put(info.detail, L.centre, L.detail.base, sans, L.detail.size, NAVY);
    if (info.award) {
        put(`and has earned the ${info.award}`, L.centre, L.award.base, serifItalic, L.award.size, AMBER);
    }

    // Date completed
    cover(L.date.cover);
    put(formatDate(completedOn), L.date.centre, L.date.base, serif, L.date.size, NAVY);

    // Certificate number
    cover(L.number.cover);
    put(`Certificate number ${certificateNo}`, L.centre, L.number.base, sansBold, L.number.size, NAVY, L.number.spacing);

    return Buffer.from(await pdf.save());
}

module.exports = { buildCertificatePdf, cleanName, formatDate, COURSES };
