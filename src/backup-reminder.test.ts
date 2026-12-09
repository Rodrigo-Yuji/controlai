import test from 'node:test';
import assert from 'node:assert/strict';
import {backupReminder} from './backup-reminder.ts';
test('backup reminder after 30 days, never exported or snoozed',()=>{
 assert.deepEqual(backupReminder({},'2026-12-09'),{days:null});
 assert.equal(backupReminder({last:'2026-11-20'},'2026-12-09'),undefined);
 assert.deepEqual(backupReminder({last:'2026-11-01'},'2026-12-09'),{days:38});
 assert.equal(backupReminder({last:'2026-11-01',snoozeUntil:'2026-12-12'},'2026-12-09'),undefined);
 assert.deepEqual(backupReminder({last:'2026-11-01',snoozeUntil:'2026-12-09'},'2026-12-09'),{days:38});
});
