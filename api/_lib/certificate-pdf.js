// Certificate of Completion, drawn as a one-page A4 landscape PDF.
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
const { PDFDocument, StandardFonts, rgb, degrees } = require('pdf-lib');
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

const VERIFY_HOST = 'www.clearedfortakeoff.com.au/certificate';

const NAVY  = rgb(0x12 / 255, 0x28 / 255, 0x3f / 255);
const AMBER = rgb(0xc8 / 255, 0x86 / 255, 0x2b / 255);
const GOLD  = rgb(0xd4 / 255, 0xa0 / 255, 0x17 / 255);
const CREAM = rgb(1, 0xf9 / 255, 0xed / 255);
const INK   = rgb(0.23, 0.27, 0.33);
const MUTED = rgb(0.42, 0.45, 0.5);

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

function canEncode(font, text) {
    try { font.encodeText(text); return true; } catch (e) { return false; }
}

function centred(page, text, y, font, size, color, opts) {
    const o = opts || {};
    const spacing = o.spacing || 0;
    const width = font.widthOfTextAtSize(text, size) + spacing * Math.max(text.length - 1, 0);
    const x = (page.getWidth() - width) / 2;
    spaced(page, text, x, y, font, size, color, spacing);
    return { x, width };
}

// pdf-lib has no letter-spacing option, so spaced text is set one character at
// a time.
function spaced(page, text, x, y, font, size, color, spacing) {
    if (!spacing) { page.drawText(text, { x, y, size, font, color }); return; }
    let cursor = x;
    for (const ch of text) {
        page.drawText(ch, { x: cursor, y, size, font, color });
        cursor += font.widthOfTextAtSize(ch, size) + spacing;
    }
}

// Centre a (possibly letter-spaced) line on a given x instead of on the page.
function centredAt(page, text, cx, y, font, size, color, spacing) {
    const width = font.widthOfTextAtSize(text, size) + spacing * Math.max(text.length - 1, 0);
    spaced(page, text, cx - width / 2, y, font, size, color, spacing);
}

// A small paper-plane mark, drawn from an SVG path so no image file is needed.
function plane(page, cx, cy, scale, color, rotate) {
    page.drawSvgPath('M 0 -14 L 11 12 L 0 6 L -11 12 Z', {
        x: cx, y: cy, scale, color, rotate: degrees(rotate || 0),
    });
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

    const serifBold   = await pdf.embedFont(StandardFonts.TimesRomanBold);
    const serifItalic = await pdf.embedFont(StandardFonts.TimesRomanItalic);
    const serif       = await pdf.embedFont(StandardFonts.TimesRoman);
    const sans        = await pdf.embedFont(StandardFonts.Helvetica);
    const sansBold    = await pdf.embedFont(StandardFonts.HelveticaBold);

    // The built-in fonts only cover Western European letters. A name outside
    // that range (Polish, Vietnamese, Greek, Cyrillic and so on) is set in an
    // embedded font with wider coverage instead of being mangled.
    let nameFont = serifBold;
    if (!canEncode(serifBold, name)) {
        const bytes = fs.readFileSync(path.join(__dirname, '..', '_fonts', 'DejaVuSerif-Bold.ttf'));
        const wide = await pdf.embedFont(bytes, { subset: true });
        const supported = wide.getCharacterSet();
        for (const ch of name) {
            if (!supported.includes(ch.codePointAt(0))) throw new Error('NAME_UNSUPPORTED');
        }
        nameFont = wide;
    }

    const page = pdf.addPage([841.89, 595.28]);   // A4 landscape, in points
    const W = page.getWidth();
    const H = page.getHeight();

    // Paper and frame
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: NAVY });
    page.drawRectangle({ x: 16, y: 16, width: W - 32, height: H - 32, color: CREAM });
    page.drawRectangle({ x: 28, y: 28, width: W - 56, height: H - 56, borderColor: GOLD, borderWidth: 2.2 });
    page.drawRectangle({ x: 34, y: 34, width: W - 68, height: H - 68, borderColor: NAVY, borderWidth: 0.6 });

    // Corner planes, each pointing outward
    plane(page, 58, H - 58, 0.9, GOLD, 45);
    plane(page, W - 58, H - 58, 0.9, GOLD, -45);
    plane(page, 58, 58, 0.9, GOLD, 135);
    plane(page, W - 58, 58, 0.9, GOLD, -135);

    // Masthead
    centred(page, 'CLEARED FOR TAKE-OFF', H - 92, sansBold, 12, NAVY, { spacing: 4.5 });
    page.drawLine({ start: { x: W / 2 - 46, y: H - 104 }, end: { x: W / 2 + 46, y: H - 104 }, thickness: 1.4, color: GOLD });

    centred(page, 'Certificate of Completion', H - 160, serifBold, 44, NAVY);
    centred(page, 'This certifies that', H - 200, serifItalic, 16, INK);

    // The name, shrunk to fit if it is long
    let nameSize = 40;
    while (nameSize > 20 && nameFont.widthOfTextAtSize(name, nameSize) > W - 200) nameSize -= 1;
    centred(page, name, H - 254, nameFont, nameSize, AMBER);
    page.drawLine({ start: { x: 170, y: H - 270 }, end: { x: W - 170, y: H - 270 }, thickness: 0.8, color: GOLD });

    centred(page, 'has completed every lesson of', H - 300, serifItalic, 16, INK);
    centred(page, info.title, H - 338, serifBold, 28, NAVY);
    centred(page, info.detail, H - 362, sans, 11.5, INK);
    if (info.award) {
        centred(page, `and has earned the ${info.award}`, H - 384, serifItalic, 14, AMBER);
    }

    // Foot: date on the left, seal in the middle, signature on the right
    const footY = 122;
    const colL = 190, colR = W - 190;

    const dateText = formatDate(completedOn);
    page.drawText(dateText, { x: colL - serif.widthOfTextAtSize(dateText, 14) / 2, y: footY + 8, size: 14, font: serif, color: NAVY });
    page.drawLine({ start: { x: colL - 85, y: footY }, end: { x: colL + 85, y: footY }, thickness: 0.8, color: NAVY });
    centredAt(page, 'DATE COMPLETED', colL, footY - 14, sans, 8, MUTED, 1.2);

    const sig = 'Naomi Shiels';
    page.drawText(sig, { x: colR - serifItalic.widthOfTextAtSize(sig, 20) / 2, y: footY + 8, size: 20, font: serifItalic, color: NAVY });
    page.drawLine({ start: { x: colR - 85, y: footY }, end: { x: colR + 85, y: footY }, thickness: 0.8, color: NAVY });
    centredAt(page, 'CLEARED FOR TAKE-OFF', colR, footY - 14, sans, 8, MUTED, 1.2);

    // Seal
    const sx = W / 2, sy = footY + 12;
    page.drawCircle({ x: sx, y: sy, size: 34, color: NAVY });
    page.drawCircle({ x: sx, y: sy, size: 30, borderColor: GOLD, borderWidth: 1.2 });
    plane(page, sx, sy - 1, 1.25, GOLD, 0);

    // Certificate number, how to check it, and the plain statement of what this is
    centred(page, `Certificate number ${certificateNo}`, 74, sansBold, 9.5, NAVY, { spacing: 0.6 });
    centred(page, `Check this certificate at ${VERIFY_HOST}`, 61, sans, 8.5, INK);
    centred(page, 'This certificate records completion of a short online course. It is not an accredited qualification.', 47, sans, 7.5, MUTED);

    return Buffer.from(await pdf.save());
}

module.exports = { buildCertificatePdf, cleanName, formatDate, COURSES };
