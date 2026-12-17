import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todayKey, addDays, daysBetween, minutesOfDay } from '../js/dates.js';

test('todayKey en heure locale', () => assert.equal(todayKey(new Date(2026, 11, 17, 23, 59)), '2026-12-17'));
test('addDays passe le mois et l’année', () => assert.equal(addDays('2026-12-31', 1), '2027-01-01'));
test('addDays recule', () => assert.equal(addDays('2027-03-01', -1), '2027-02-28'));
test('daysBetween jusqu’au départ', () => assert.equal(daysBetween('2026-12-17', '2027-03-05'), 78));
test('daysBetween traverse le changement d’heure', () => assert.equal(daysBetween('2027-03-27', '2027-03-29'), 2));
test('minutesOfDay', () => assert.equal(minutesOfDay(new Date(2026, 11, 17, 7, 45)), 465));
