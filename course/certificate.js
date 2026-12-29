// Certificate of Completion panel, shared by the adult dashboard and both kids
// tracks. Requires supabase-config.js (for currentSession) to be loaded first.
//
//   <section id="certificate"></section>
//   mountCertificate(document.getElementById('certificate'), 'ai-for-grown-ups');
//
// The server decides everything that matters: /api/certificate checks the
// purchase and counts the finished lessons itself. This file only draws what it
// is told and hands over the PDF.

(function () {
    var COURSE_LABEL = {
        'ai-for-grown-ups':     { title: 'AI for Grown-Ups',     unit: 'lessons', kids: false },
        'junior-ai-navigators': { title: 'Junior AI Navigators', unit: 'weeks',   kids: true  },
        'senior-ai-pilots':     { title: 'Senior AI Pilots',     unit: 'weeks',   kids: true  },
    };

    var CSS = '' +
        '.cert{margin-top:2rem;padding:1.75rem;border-radius:16px;border:1px solid rgba(240,194,119,.45);' +
        'background:linear-gradient(135deg,rgba(200,134,43,.16),rgba(255,255,255,.04));}' +
        '.cert.locked{border-color:var(--border);background:var(--bg-card);}' +
        '.cert h2{font-family:var(--font-heading);font-size:1.5rem;color:var(--text-white);margin:0 0 .4rem;}' +
        '.cert p{color:var(--text-grey);margin:.35rem 0;line-height:1.55;}' +
        '.cert .cert-eyebrow{font-size:.75rem;letter-spacing:.14em;text-transform:uppercase;color:var(--accent-amber-light);font-weight:700;margin:0 0 .5rem;}' +
        '.cert label{display:block;font-size:.875rem;color:var(--text-grey);margin:1rem 0 .4rem;font-weight:600;}' +
        '.cert input{width:100%;max-width:26rem;padding:.75rem .9rem;border-radius:10px;border:1px solid var(--border);' +
        'background:rgba(255,255,255,.06);color:var(--text-white);font-size:1rem;font-family:inherit;}' +
        '.cert input:focus{outline:2px solid var(--accent-amber-light);outline-offset:1px;}' +
        '.cert-actions{display:flex;flex-wrap:wrap;gap:.75rem;margin-top:1rem;align-items:center;}' +
        '.cert-btn{display:inline-flex;align-items:center;justify-content:center;padding:.8rem 1.4rem;border-radius:10px;border:0;cursor:pointer;' +
        'font-weight:700;font-size:1rem;font-family:inherit;text-decoration:none;background:var(--accent-amber);color:#12283F;}' +
        '.cert-btn:hover{background:var(--accent-amber-light);}' +
        '.cert-btn:disabled{opacity:.55;cursor:not-allowed;}' +
        '.cert-btn.ghost{background:transparent;color:var(--text-white);border:1px solid var(--border);font-weight:600;}' +
        '.cert-btn.ghost:hover{border-color:var(--accent-amber-light);color:var(--accent-amber-light);background:transparent;}' +
        '.cert-no{font-size:.875rem;color:var(--text-muted);margin-top:1rem;}' +
        '.cert-no b{color:var(--text-white);letter-spacing:.04em;}' +
        '.cert-msg{font-size:.9rem;min-height:1.3em;margin-top:.6rem;color:#FCA5A5;}' +
        '.cert-small{font-size:.8rem;color:var(--text-muted);margin-top:1rem;}';

    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function addStyles() {
        if (document.getElementById('cert-css')) return;
        var s = document.createElement('style');
        s.id = 'cert-css';
        s.textContent = CSS;
        document.head.appendChild(s);
    }

    function verifyUrl(no) {
        return 'https://www.clearedfortakeoff.com.au/certificate/?no=' + encodeURIComponent(no);
    }

    function linkedInUrl(course, cert) {
        var d = String(cert.completed_on || '').split('-');
        var q = new URLSearchParams({
            startTask: 'CERTIFICATION_NAME',
            name: COURSE_LABEL[course].title + ', Certificate of Completion',
            organizationName: 'Cleared For Take-Off',
            issueYear: d[0] || '',
            issueMonth: String(Number(d[1] || 0) || ''),
            certUrl: verifyUrl(cert.certificate_no),
            certId: cert.certificate_no,
        });
        return 'https://www.linkedin.com/profile/add?' + q.toString();
    }

    async function authHeaders() {
        var session = await currentSession();
        return session ? { Authorization: 'Bearer ' + session.access_token } : null;
    }

    function drawIssued(el, course, cert) {
        var extra = el.querySelector('.cert-issued');
        if (!extra || !cert) return;
        var label = COURSE_LABEL[course];
        extra.innerHTML =
            '<p class="cert-no">Certificate number <b>' + esc(cert.certificate_no) + '</b></p>' +
            '<div class="cert-actions">' +
            (label.kids ? '' :
                '<a class="cert-btn ghost" target="_blank" rel="noopener" href="' + esc(linkedInUrl(course, cert)) + '">Add to LinkedIn</a>') +
            '<a class="cert-btn ghost" target="_blank" rel="noopener" href="' + esc(verifyUrl(cert.certificate_no)) + '">See the public check page</a>' +
            '</div>';
    }

    async function download(el, course) {
        var btn = el.querySelector('.cert-download');
        var msg = el.querySelector('.cert-msg');
        var name = el.querySelector('input').value.trim();
        msg.textContent = '';
        if (name.length < 2) { msg.textContent = 'Type the name to print on the certificate.'; return; }

        var headers = await authHeaders();
        if (!headers) { msg.textContent = 'Please sign in again, then come back for your certificate.'; return; }
        headers['Content-Type'] = 'application/json';

        var original = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Making your certificate…';
        try {
            var res = await fetch('/api/certificate', {
                method: 'POST', headers: headers,
                body: JSON.stringify({ course: course, name: name }),
            });
            if (!res.ok) {
                var problem = {};
                try { problem = await res.json(); } catch (e) { /* not JSON */ }
                throw new Error(problem.error || 'Could not make the certificate. Please try again.');
            }
            var blob = await res.blob();
            var url = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = url;
            a.download = 'Certificate of Completion, ' + COURSE_LABEL[course].title + '.pdf';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
            if (window.gtag) gtag('event', 'certificate_download', { course: course });

            // Show the number and share buttons now that it exists.
            var status = await fetch('/api/certificate?course=' + encodeURIComponent(course), { headers: headers });
            if (status.ok) drawIssued(el, course, (await status.json()).certificate);
        } catch (err) {
            msg.textContent = err.message;
        } finally {
            btn.disabled = false;
            btn.textContent = original;
        }
    }

    window.mountCertificate = async function (el, course) {
        if (!el || !COURSE_LABEL[course]) return;
        var headers = await authHeaders();
        if (!headers) return;

        var data;
        try {
            var res = await fetch('/api/certificate?course=' + encodeURIComponent(course), { headers: headers });
            if (!res.ok) return;
            data = await res.json();
        } catch (e) { return; }
        if (!data.enrolled) return;            // free-preview visitors see nothing

        addStyles();
        var label = COURSE_LABEL[course];

        if (!data.eligible) {
            el.className = 'cert locked';
            el.innerHTML =
                '<p class="cert-eyebrow">Certificate of Completion</p>' +
                '<h2>Finish the course to earn your certificate</h2>' +
                '<p>You have completed ' + data.completed + ' of ' + data.total + ' ' + label.unit +
                '. When the last one is ticked off, your Certificate of Completion appears here, ready to download and print.</p>';
            el.hidden = false;
            return;
        }

        var current = data.certificate ? data.certificate.holder_name : '';
        el.className = 'cert';
        el.innerHTML =
            '<p class="cert-eyebrow">Certificate of Completion</p>' +
            '<h2>' + (label.kids ? 'Course complete. Certificate ready.' : 'You finished the course. Here is your certificate.') + '</h2>' +
            '<p>' + (label.kids
                ? 'Type the name to print, then download the certificate as a PDF to print or keep.'
                : 'Type your name the way you want it printed, then download it as a PDF. Print it, keep it, or add it to your LinkedIn profile.') + '</p>' +
            '<label for="cert-name-' + course + '">' + (label.kids ? 'Name to print on the certificate' : 'Your name, as it should appear') + '</label>' +
            '<input id="cert-name-' + course + '" type="text" maxlength="80" autocomplete="' + (label.kids ? 'off' : 'name') + '" value="' + esc(current) + '">' +
            '<div class="cert-actions"><button type="button" class="cert-btn cert-download">Download certificate (PDF)</button></div>' +
            '<p class="cert-msg" role="status"></p>' +
            '<div class="cert-issued"></div>' +
            '<p class="cert-small">' + (label.kids
                ? 'The public check page confirms the certificate number, course and date. It never shows a child\'s name.'
                : 'Anyone you give the certificate number to can confirm it is real on the public check page.') +
            ' This certificate records completion of a short online course. It is not an accredited qualification.</p>';
        el.hidden = false;

        el.querySelector('.cert-download').addEventListener('click', function () { download(el, course); });
        el.querySelector('input').addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { e.preventDefault(); download(el, course); }
        });
        drawIssued(el, course, data.certificate);
    };
})();
