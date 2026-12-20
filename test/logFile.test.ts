// Journal d'erreurs (logs\\modding-manager.log) : mise en forme, masquage des secrets, rotation.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createLogFile, describe as describeValue, formatLine, redact } from '../src/core/logFile';

describe('formatLine', () => {
  test('date, niveau, version et partie de l’application', () => {
    const line = formatLine({
      date: new Date(2026, 11, 6, 14, 5, 9),
      level: 'ERROR',
      version: '0.9.0',
      scope: 'synchro',
      message: 'service injoignable',
    });
    assert.equal(line, '2026-12-06 14:05:09 ERROR v0.9.0 [synchro] service injoignable\n');
  });

  test('une erreur sur plusieurs lignes reste rattachée à son entrée', () => {
    const line = formatLine({ date: new Date(2026, 0, 2, 3, 4, 5), level: 'WARN', version: '1.0.0', message: 'a\nb' });
    assert.equal(line, '2026-01-02 03:04:05 WARN  v1.0.0 a\n    b\n');
  });

  test('une erreur garde sa pile', () => {
    const error = new Error('boom');
    assert.match(describeValue(error), /^Error: boom\n\s+at /);
  });
});

describe('redact', () => {
  test('jetons GitHub, JWT et valeurs protégées', () => {
    const text = redact(
      'ghp_abcdefghijklmnopqrstuvwxyz0123 github_pat_11ABCDEFG0123456789_abcdefghij eyJhbGciOi.eyJzdWIiOiIx.c2lnbmF0dXJl enc:QUJDREVGR0hJSktMTU5PUA==',
    );
    assert.equal(text, 'ghp_*** github_pat_*** eyJ*** enc:***');
  });

  test('en-têtes d’autorisation et paramètres sensibles des adresses', () => {
    assert.equal(redact('Authorization: Bearer abc.def.ghi'), 'Authorization: ***');
    assert.equal(redact('{"authorization":"token xyz"}'), '{"authorization":"***"}');
    assert.equal(
      redact('https://cv.romainpiau.dev/v1/auth/callback/github?code=123abc&state=s3cr3t&lang=fr'),
      'https://cv.romainpiau.dev/v1/auth/callback/github?code=***&state=***&lang=fr',
    );
  });

  test('champs sensibles d’un objet', () => {
    assert.equal(
      redact(`{ token: 'abc', login: 'romain', key: "k" }`),
      `{ token: '***', login: 'romain', key: "***" }`,
    );
    assert.equal(redact('{"sync":{"token":"enc:zzz","salt":"s"}}'), '{"sync":{"token":"***","salt":"***"}}');
  });

  test('dossier personnel remplacé, quelle que soit la casse ou la barre', () => {
    const home = 'C:\\Users\\Jean';
    assert.equal(
      redact('C:\\Users\\Jean\\AppData\\Roaming et c:/users/jean/Desktop', { home }),
      '%USERPROFILE%\\AppData\\Roaming et %USERPROFILE%/Desktop',
    );
  });

  test('un texte ordinaire reste intact', () => {
    const text = 'Enregistrement impossible : EPERM, fichier verrouillé (version 12)';
    assert.equal(redact(text), text);
  });
});

describe('createLogFile', () => {
  const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'mm-log-'));

  test('écrit dans logs/modding-manager.log en créant le dossier', () => {
    const dir = path.join(tmp(), 'logs');
    const log = createLogFile({ dir });
    assert.equal(log.write('une ligne\n'), true);
    assert.equal(fs.readFileSync(path.join(dir, 'modding-manager.log'), 'utf8'), 'une ligne\n');
  });

  test('rotation : 3 fichiers au plus, le plus ancien est supprimé', () => {
    const dir = tmp();
    const log = createLogFile({ dir, maxBytes: 20 });
    for (let index = 1; index <= 6; index++) log.write(`ligne ${index} ......\n`); // 15 octets chacune
    assert.deepEqual(fs.readdirSync(dir).sort(), [
      'modding-manager.1.log',
      'modding-manager.2.log',
      'modding-manager.log',
    ]);
    assert.equal(fs.readFileSync(path.join(dir, 'modding-manager.log'), 'utf8'), 'ligne 6 ......\n');
    assert.equal(fs.readFileSync(path.join(dir, 'modding-manager.1.log'), 'utf8'), 'ligne 5 ......\n');
    assert.equal(fs.readFileSync(path.join(dir, 'modding-manager.2.log'), 'utf8'), 'ligne 4 ......\n');
  });

  test('reprend la taille d’un journal existant', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, 'modding-manager.log'), 'x'.repeat(18));
    createLogFile({ dir, maxBytes: 20 }).write('suite\n');
    assert.equal(fs.readFileSync(path.join(dir, 'modding-manager.log'), 'utf8'), 'suite\n');
    assert.equal(fs.readFileSync(path.join(dir, 'modding-manager.1.log'), 'utf8'), 'x'.repeat(18));
  });

  test('dernières lignes, complétées par le fichier précédent', () => {
    const dir = tmp();
    const log = createLogFile({ dir, maxBytes: 16 });
    for (let index = 1; index <= 5; index++) log.write(`ligne ${index}\n`); // 8 octets : 2 par fichier
    assert.deepEqual(log.tail(3), ['ligne 3', 'ligne 4', 'ligne 5']);
    assert.deepEqual(log.tail(50), ['ligne 1', 'ligne 2', 'ligne 3', 'ligne 4', 'ligne 5']);
  });
});
