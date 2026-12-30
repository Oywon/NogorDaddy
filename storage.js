import { DatabaseSync } from 'node:sqlite';
import { schema, validateGame } from './saves.js';
import { settings } from './engine.js';

// A single writer commits a whole room before acknowledging a transition.
export function roomStore(file) {
  const db = new DatabaseSync(file);
  db.exec(
    'CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, touched INTEGER NOT NULL, snapshot TEXT NOT NULL)',
  );
  const put = db.prepare('INSERT OR REPLACE INTO rooms VALUES(?,?,?)');
  const remove = db.prepare('DELETE FROM rooms WHERE code=?');
  return {
    save(r) {
      const people = r.people.map(({ ws, voice, reported, ...p }) => ({
        ...p,
        offline: p.offline || Date.now(),
      }));
      const data = {
        schema,
        people,
        name: r.name,
        created: r.created,
        game: r.game,
        deadline: r.deadline,
        config: r.config,
        matchId: r.matchId,
      };
      put.run(r.code, Date.now(), JSON.stringify(data));
    },
    remove(code) {
      remove.run(code);
    },
    load() {
      const rooms = new Map();
      for (const row of db.prepare('SELECT * FROM rooms').all()) {
        try {
          const r = JSON.parse(row.snapshot);
          if (r.schema !== schema || !Array.isArray(r.people) || !/^([A-F0-9]{8})$/.test(row.code))
            throw Error();
          if (
            r.people.length > 18 ||
            !Number.isSafeInteger(r.created) ||
            typeof r.name !== 'string' ||
            r.people.some(
              (p) =>
                !p ||
                typeof p.uid !== 'string' ||
                typeof p.name !== 'string' ||
                p.ws ||
                !Number.isSafeInteger(p.offline),
            ) ||
            new Set(r.people.map((p) => p.uid)).size !== r.people.length
          )
            throw Error();
          if (Date.now() - row.touched > 1800000) {
            remove.run(row.code);
            continue;
          }
          r.config = settings(r.config);
          if (r.game) {
            validateGame(r.game);
            const seats = r.people.filter((p) => !p.watch);
            if (
              seats.length !== r.game.players.length ||
              seats.some((p, i) => p.uid !== r.game.players[i].uid)
            )
              throw Error();
            r.deadline = Date.now() + r.config.timer * 1000;
          }
          rooms.set(row.code, { ...r, code: row.code, chat: [], paused: true });
        } catch {
          console.warn('Skipped an invalid or incompatible room snapshot.');
        }
      }
      return rooms;
    },
    close() {
      db.close();
    },
  };
}
