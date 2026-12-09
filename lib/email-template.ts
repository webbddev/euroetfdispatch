import type { VideoItem } from './types';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildDigestHtmlEmail(params: {
  weekLabel: string;
  subject: string;
  editorialIntro: string;
  keyThemes: string[];
  videos: VideoItem[];
}): string {
  const { weekLabel, subject, editorialIntro, keyThemes, videos } = params;

  const videoSections = videos
    .filter((v) => v.analysis)
    .map((v, idx) => {
      const a = v.analysis!;
      const etfRows =
        a.etfsMentioned.length > 0
          ? `<div style="margin-top:16px;">
              <p style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#57534E;font-weight:700;margin:0 0 8px;">ETFs &amp; Tickers Mentioned</p>
              <table width="100%" cellpadding="6" cellspacing="0" style="border-collapse:collapse;font-size:13px;border:1px solid #E7E2D8;">
                <thead>
                  <tr style="background:#F3EFE6;text-align:left;color:#44403C;">
                    <th style="border-bottom:1px solid #E7E2D8;">Ticker / ISIN</th>
                    <th style="border-bottom:1px solid #E7E2D8;">Domicile</th>
                    <th style="border-bottom:1px solid #E7E2D8;">Type / TER</th>
                    <th style="border-bottom:1px solid #E7E2D8;">Beginner Note</th>
                  </tr>
                </thead>
                <tbody>
                  ${a.etfsMentioned
                    .map(
                      (e) => `<tr>
                        <td style="border-bottom:1px solid #F1EDE4;font-family:monospace;"><strong>${escapeHtml(e.ticker)}</strong><br/><span style="font-size:11px;color:#78716C;">${escapeHtml(e.isin)}</span></td>
                        <td style="border-bottom:1px solid #F1EDE4;">${escapeHtml(e.domicile)}</td>
                        <td style="border-bottom:1px solid #F1EDE4;">${escapeHtml(e.type)} (${escapeHtml(e.ter)})</td>
                        <td style="border-bottom:1px solid #F1EDE4;">${escapeHtml(e.beginnerNote)}</td>
                      </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
          : '';

      const glossaryBlock =
        a.glossary.length > 0
          ? `<div style="margin-top:16px;padding-top:12px;border-top:1px solid #ECE7DD;">
              <p style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#57534E;font-weight:700;margin:0 0 6px;">Beginner Glossary</p>
              ${a.glossary
                .map(
                  (g) =>
                    `<p style="font-size:13px;line-height:1.55;color:#44403C;margin:4px 0;"><strong>${escapeHtml(g.term)}:</strong> ${escapeHtml(g.simpleExplanation)}</p>`
                )
                .join('')}
            </div>`
          : '';

      return `
        <div style="padding:24px 0;border-bottom:1px solid #E7E2D8;">
          <p style="font-size:12px;color:#78716C;margin:0 0 6px;">
            0${idx + 1} · ${escapeHtml(v.channelName)} · Signal ${a.signalScore}/10 · ${
              a.shouldWatch ? 'Worth Watching' : 'Summary Sufficient'
            }
          </p>
          <h2 style="font-family:Georgia,serif;font-size:21px;line-height:1.3;color:#1C1917;margin:0 0 8px;">
            <a href="${escapeHtml(v.url)}" style="color:#1C1917;text-decoration:none;">${escapeHtml(v.title)}</a>
          </h2>
          <p style="font-size:14px;font-style:italic;color:#57534E;margin:0 0 14px;">${escapeHtml(a.headlineSummary)}</p>
          <div style="font-size:15px;line-height:1.68;color:#292524;white-space:pre-line;">${escapeHtml(a.articleBody)}</div>

          <div style="margin-top:16px;padding:14px 16px;background:#F3F7F4;border:1px solid #D1E2D7;border-radius:6px;">
            <p style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#14532D;font-weight:700;margin:0 0 6px;">Moldova Investor Check</p>
            <p style="font-size:13px;line-height:1.55;color:#1C1917;margin:0 0 8px;">${escapeHtml(a.moldovaRelevance)}</p>
            <p style="font-size:12px;line-height:1.5;color:#57534E;margin:0;"><strong>EU-Only Rules Filtered:</strong> ${escapeHtml(a.euNoiseFiltered)}</p>
          </div>

          <div style="margin-top:10px;padding:12px 16px;background:#FAF6ED;border:1px solid #E8DFC8;border-radius:6px;">
            <p style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#78350F;font-weight:700;margin:0 0 4px;">Bias &amp; Sponsor Check</p>
            <p style="font-size:13px;line-height:1.5;color:#44403C;margin:0;">${escapeHtml(a.biasAndSponsorCheck)}</p>
          </div>

          ${etfRows}
          ${glossaryBlock}
        </div>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#F7F4EE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1C1917;">
  <div style="max-width:660px;margin:0 auto;background:#FBF9F5;border:1px solid #E7E2D8;border-radius:8px;padding:36px 32px;">
    <p style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#78716C;margin:0 0 8px;">EuroETF Dispatch · ${escapeHtml(weekLabel)}</p>
    <h1 style="font-family:Georgia,serif;font-size:28px;line-height:1.2;color:#1C1917;margin:0 0 18px;">${escapeHtml(subject)}</h1>
    <div style="padding:18px 20px;background:#F3EFE6;border:1px solid #E7E2D8;border-radius:6px;margin-bottom:24px;">
      <p style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#57534E;font-weight:700;margin:0 0 6px;">Weekly Briefing</p>
      <p style="font-size:15px;line-height:1.65;color:#1C1917;margin:0 0 10px;">${escapeHtml(editorialIntro)}</p>
      ${
        keyThemes.length > 0
          ? `<p style="font-size:13px;color:#44403C;margin:0;"><strong>Core Themes:</strong> ${keyThemes.map(escapeHtml).join(' · ')}</p>`
          : ''
      }
    </div>
    ${videoSections}
    <p style="font-size:11px;line-height:1.5;color:#78716C;text-align:center;margin:24px 0 0;">
      Educational research summary for a Moldova-based beginner ETF investor. Always verify Moldovan SFS tax declarations and broker terms independently.
    </p>
  </div>
</body>
</html>`;
}
