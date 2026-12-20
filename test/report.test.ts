// Signalement : corps de l'issue, avec la fin du journal quand elle est jointe.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { reportBody, REPORT_LOG_LINES } from '../src/shared/report';
import type { IssueReport } from '../src/shared/types';

const report = (extra: Partial<IssueReport> = {}): IssueReport => ({
  kind: 'bug',
  title: 'Installation stops',
  description: 'The installation stops at 40 %.',
  modpackId: null,
  includeDiagnostics: true,
  includeLog: true,
  ...extra,
});
const log = Array.from(
  { length: 80 },
  (_, i) => `2026-12-20 18:00:${String(i % 60).padStart(2, '0')} ERROR v2.10.0 line ${i}`,
);

describe('corps du signalement', () => {
  it('joint les dernières lignes du journal, repliées', () => {
    const body = reportBody(report(), null, ['App: 2.10.0'], log);
    assert.match(body, /<details><summary>End of the log<\/summary>/);
    assert.ok(body.includes('line 79'));
    assert.ok(body.includes(`line ${80 - REPORT_LOG_LINES}`));
    assert.ok(!body.includes(`line ${79 - REPORT_LOG_LINES}\n`));
    assert.ok(body.endsWith('_Sent from Modding Manager._'));
  });

  it('ne joint rien quand la case est décochée ou le journal vide', () => {
    assert.ok(!reportBody(report({ includeLog: false }), null, [], log).includes('End of the log'));
    assert.ok(!reportBody(report(), null, [], []).includes('End of the log'));
  });

  it('raccourcit la fin du journal pour tenir dans une adresse', () => {
    const body = reportBody(report(), 'Pack (latest version: v1.0.0)', ['App: 2.10.0'], log, 1500);
    assert.ok(body.length <= 1500, `${body.length} caractères`);
    assert.ok(body.includes('line 79'), 'la ligne la plus récente reste');
    assert.ok(body.includes('The installation stops at 40 %.'));
  });
});
