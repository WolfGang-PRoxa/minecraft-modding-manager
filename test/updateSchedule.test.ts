// Calendrier des mises à jour automatiques : passages prévus, passage qui attend, heures de la tâche planifiée, textes.
// Tout est en heure locale : les dates sont construites comme la fenêtre et la tâche planifiée les voient.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizePackUpdates } from '../src/core/studio/workspace';
import { DEFAULT_PACK_UPDATES, DEFAULT_SCHEDULE, type PackUpdates, type UpdateSchedule } from '../src/shared/studio';
import {
  describeRule,
  describeUpdates,
  isDue,
  moveRun,
  nextRun,
  normalizeSchedule,
  pendingRun,
  plannedRuns,
  removeRun,
  restoreRun,
  taskTimes,
} from '../src/shared/updateSchedule';
import { setLanguage } from '../src/shared/i18n';

const at = (date: string, time = '00:00') => {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, mi);
};
const updates = (schedule: Partial<UpdateSchedule>, frequency: PackUpdates['frequency'] = 'scheduled') => ({
  ...DEFAULT_PACK_UPDATES,
  frequency,
  schedule: { ...DEFAULT_SCHEDULE, ...schedule },
});
const days = (u: ReturnType<typeof updates>, from: string, to: string) =>
  plannedRuns(u, at(from), at(to, '23:59')).map((r) => `${r.date} ${r.time}`);

describe('calendrier des mises à jour', () => {
  it('chaque lundi et jeudi, à l’heure dite', () => {
    // Le 19 octobre 2026 est un lundi.
    const u = updates({ weekdays: [1, 4], time: '03:30' });
    assert.deepEqual(days(u, '2026-10-19', '2026-10-29'), [
      '2026-10-19 03:30',
      '2026-10-22 03:30',
      '2026-10-26 03:30',
      '2026-10-29 03:30',
    ]);
  });

  it('une semaine sur deux, comptée depuis le premier jour', () => {
    const u = updates({ every: 2, weekdays: [3], start: '2026-10-19' });
    assert.deepEqual(days(u, '2026-10-01', '2026-11-20'), ['2026-10-21 04:00', '2026-11-04 04:00', '2026-11-18 04:00']);
  });

  it('tous les 3 jours, jusqu’au dernier jour', () => {
    const u = updates({ repeat: 'days', every: 3, start: '2026-10-01', end: '2026-10-10' });
    assert.deepEqual(days(u, '2026-09-25', '2026-10-31'), [
      '2026-10-01 04:00',
      '2026-10-04 04:00',
      '2026-10-07 04:00',
      '2026-10-10 04:00',
    ]);
  });

  it('le dernier jour du mois, même en février', () => {
    const u = updates({ repeat: 'months', monthDay: 31 });
    assert.deepEqual(days(u, '2027-01-01', '2027-04-30'), [
      '2027-01-31 04:00',
      '2027-02-28 04:00',
      '2027-03-31 04:00',
      '2027-04-30 04:00',
    ]);
  });

  it('un jour retiré, un passage ajouté, un passage déplacé', () => {
    let u = updates({ weekdays: [1] });
    u = { ...u, schedule: removeRun(u.schedule, { source: 'rule', date: '2026-10-26', time: '04:00' }) };
    u = {
      ...u,
      schedule: moveRun(u.schedule, { source: 'rule', date: '2026-11-02', time: '04:00' }, '2026-11-03T21:15'),
    };
    assert.deepEqual(days(u, '2026-10-19', '2026-11-09'), ['2026-10-19 04:00', '2026-11-03 21:15', '2026-11-09 04:00']);
    assert.deepEqual(
      plannedRuns(u, at('2026-10-26'), at('2026-10-26', '23:59'), { withSkipped: true }).map((r) => r.skipped),
      [true],
      'un passage retiré reste visible au calendrier',
    );
    u = { ...u, schedule: restoreRun(u.schedule, '2026-10-26') };
    assert.deepEqual(days(u, '2026-10-26', '2026-10-26'), ['2026-10-26 04:00']);
  });

  it('à la demande : seulement les passages ajoutés ; jamais : rien', () => {
    const schedule = { added: ['2026-10-20T10:00'] };
    assert.deepEqual(days(updates(schedule, 'manual'), '2026-10-19', '2026-10-31'), ['2026-10-20 10:00']);
    assert.deepEqual(days(updates(schedule, 'never'), '2026-10-19', '2026-10-31'), []);
  });

  it('le tour d’un modpack', () => {
    const u = updates({ weekdays: [1] });
    assert.equal(isDue(u, null, at('2026-10-19', '04:00')), true, 'jamais passé : le passage du jour compte');
    assert.equal(isDue(u, null, at('2026-10-19', '03:50')), false);
    assert.equal(
      isDue(u, null, at('2026-10-19', '03:57')),
      true,
      'quelques minutes d’avance ne font pas sauter une semaine',
    );
    assert.equal(
      isDue(u, null, at('2026-10-21', '04:00')),
      false,
      'jamais passé : pas de rattrapage au-delà d’un jour',
    );
    assert.equal(isDue(u, at('2026-10-19', '04:20').toISOString(), at('2026-10-20', '04:00')), false);
    assert.equal(isDue(u, at('2026-10-12', '05:00').toISOString(), at('2026-10-19', '05:00')), true);
    // PC éteint plusieurs semaines : un seul passage, le dernier manqué.
    assert.equal(
      pendingRun(u, at('2026-09-01').toISOString(), at('2026-10-20', '09:00'))?.getTime(),
      at('2026-10-19', '04:00').getTime(),
    );
    assert.equal(isDue(updates({}, 'manual'), null, at('2026-10-19', '04:00')), false, 'à la demande : jamais seul');
  });

  it('le prochain passage', () => {
    const u = updates({ weekdays: [5], time: '22:00' });
    assert.equal(nextRun(u, null, at('2026-10-19', '12:00'))?.getTime(), at('2026-10-23', '22:00').getTime());
    assert.equal(nextRun(updates({}, 'manual'), null, at('2026-10-19')), null);
  });

  it('les heures de la tâche planifiée', () => {
    const now = at('2026-10-19', '12:00');
    assert.deepEqual(
      taskTimes(
        [
          updates({ time: '04:00' }),
          updates({ time: '22:30', added: ['2026-10-10T08:00', '2026-10-25T13:15'] }),
          updates({ time: '05:00' }, 'manual'),
          updates({ time: '06:00', added: ['2026-10-30T07:00'] }, 'never'),
        ],
        now,
      ),
      ['04:00', '13:15', '22:30'],
    );
  });

  it('se dit en quelques mots, en anglais', () => {
    assert.equal(describeRule({ ...DEFAULT_SCHEDULE, weekdays: [1, 4] }), 'every Monday and Thursday at 04:00');
    assert.equal(describeRule({ ...DEFAULT_SCHEDULE, every: 2, time: '22:30' }), 'every other Monday at 22:30');
    assert.equal(describeRule({ ...DEFAULT_SCHEDULE, repeat: 'days', every: 3 }), 'every 3 days at 04:00');
    assert.equal(
      describeRule({ ...DEFAULT_SCHEDULE, repeat: 'months', monthDay: 22 }),
      'on the 22nd of every month at 04:00',
    );
    assert.equal(describeUpdates(updates({}, 'never')), 'never');
    assert.equal(
      describeUpdates(updates({ added: ['2026-10-20T10:00'] }, 'manual'), at('2026-10-19')),
      'on demand (+ 1 added run)',
    );
  });

  it('se dit en quelques mots, en français', (t) => {
    setLanguage('fr');
    t.after(() => setLanguage('en'));
    assert.equal(describeRule({ ...DEFAULT_SCHEDULE, weekdays: [1, 4] }), 'chaque lundi et jeudi à 4 h');
    assert.equal(describeRule({ ...DEFAULT_SCHEDULE, every: 2, time: '22:30' }), 'un lundi sur deux à 22 h 30');
    assert.equal(describeRule({ ...DEFAULT_SCHEDULE, repeat: 'days', every: 3 }), 'tous les 3 jours à 4 h');
    assert.equal(describeRule({ ...DEFAULT_SCHEDULE, repeat: 'months', monthDay: 1 }), 'le 1er de chaque mois à 4 h');
    assert.equal(describeUpdates(updates({}, 'never')), 'jamais');
    assert.equal(
      describeUpdates(updates({ added: ['2026-10-20T10:00'] }, 'manual'), at('2026-10-19')),
      'à la demande (+ 1 passage ajouté)',
    );
  });

  it('remet au propre ce qu’il lit, et reprend les anciens rythmes', () => {
    assert.deepEqual(
      normalizeSchedule({
        repeat: 'weeks',
        every: 99,
        weekdays: [9, 3, 3],
        time: '25:00',
        start: '2026-02-30',
        added: ['x'],
      }),
      { ...DEFAULT_SCHEDULE, every: 52, weekdays: [3] },
    );
    assert.deepEqual(normalizePackUpdates({ frequency: 'biweekly' }), {
      ...DEFAULT_PACK_UPDATES,
      frequency: 'scheduled',
      schedule: { ...DEFAULT_SCHEDULE, every: 2, weekdays: [1] },
    });
    assert.deepEqual(normalizePackUpdates({ frequency: 'monthly' }).schedule, {
      ...DEFAULT_SCHEDULE,
      repeat: 'months',
      monthDay: 1,
    });
    assert.deepEqual(normalizePackUpdates({}), DEFAULT_PACK_UPDATES);
  });
});
