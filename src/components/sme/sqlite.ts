// Hello Khata SME Store - SQLite Database Engine
// সরাসরি ব্রাউজার (WASM) ও Capacitor এ নির্ভরযোগ্য SQLite ডাটাবেজ লেয়ার

import type { Database, SqlJsStatic } from 'sql.js';
import {
  SmeProduct,
  SmeParty,
  SmeTransaction,
  SmeDatabase,
  SmeSettings,
  SmeSmsState,
  SmsLogEntry,
  SmsBuyRecord,
  SmePaymentMethod,
} from './types';
import { uid, sum, SMS_DEF_TPL } from './utils';

const IDB_NAME = 'HelloKhata_SmeDB';
const IDB_STORE = 'sqlite_file';

let activeScopeId = 'anonymous';
let SQL: SqlJsStatic | null = null;
let dbInstance: Database | null = null;
let initPromise: Promise<Database> | null = null;

function normalizeSqliteScopeId(businessId?: string | null): string {
  const trimmed = businessId?.trim();
  return trimmed ? trimmed : 'anonymous';
}

function getScopedIdbKey(scopeId = activeScopeId): string {
  return `hellokhata:${scopeId}.sqlite`;
}

function getScopedFallbackStorageKey(scopeId = activeScopeId): string {
  return `hk-sqlite-v1:${scopeId}`;
}

// IndexedDB persistence helpers
function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      return reject(new Error('IndexedDB is not available'));
    }
    const req = window.indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function loadBinaryFromIdb(): Promise<Uint8Array | null> {
  try {
    const idb = await openIdb();
    return new Promise((resolve) => {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(getScopedIdbKey());
      req.onsuccess = () => {
        if (req.result instanceof Uint8Array) {
          resolve(req.result);
        } else if (req.result instanceof ArrayBuffer) {
          resolve(new Uint8Array(req.result));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function saveBinaryToIdb(bytes: Uint8Array): Promise<void> {
  try {
    const idb = await openIdb();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(bytes, getScopedIdbKey());
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    // Fallback: localStorage if small enough or possible
    try {
      if (typeof window !== 'undefined') {
        let binaryStr = '';
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
          binaryStr += String.fromCharCode(bytes[i]);
        }
        localStorage.setItem(getScopedFallbackStorageKey(), btoa(binaryStr));
      }
    } catch {}
  }
}

export function createSeedData(): SmeDatabase {
  return {
    v: 1,
    sample: false,
    settings: { shop: 'আমার দোকান', openingCash: 0 },
    products: [],
    parties: [],
    txns: [],
    sms: {
      balance: 0,
      autoDue: false,
      autoPay: false,
      tpl: { ...SMS_DEF_TPL },
      log: [],
      buys: [],
      optout: [],
    },
  };
}

function initTables(db: Database) {
  db.run(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      val TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      unit TEXT NOT NULL,
      price REAL NOT NULL,
      cost REAL,
      low REAL DEFAULT 5
    );

    CREATE TABLE IF NOT EXISTS parties (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      phone TEXT
    );

    CREATE TABLE IF NOT EXISTS txns (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      date TEXT NOT NULL,
      partyId TEXT,
      total REAL,
      paid REAL,
      amount REAL,
      method TEXT,
      category TEXT,
      note TEXT,
      discount REAL,
      dir TEXT,
      counted REAL,
      expected REAL,
      reason TEXT,
      refund TEXT,
      restock INTEGER,
      quick INTEGER,
      opening INTEGER,
      lines_json TEXT
    );

    CREATE TABLE IF NOT EXISTS sms_logs (
      id TEXT PRIMARY KEY,
      partyId TEXT,
      to_phone TEXT,
      kind TEXT,
      text TEXT,
      parts INTEGER,
      at TEXT,
      sendAt TEXT,
      status TEXT,
      statusAt TEXT,
      txnId TEXT,
      refunded INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sms_buys (
      id TEXT PRIMARY KEY,
      at TEXT,
      qty INTEGER,
      price REAL
    );
  `);
}

export function populateSeedDataInSqlite(db: Database, seed: SmeDatabase) {
  db.run('BEGIN TRANSACTION;');
  try {
    // Clear existing
    db.run('DELETE FROM products;');
    db.run('DELETE FROM parties;');
    db.run('DELETE FROM txns;');
    db.run('DELETE FROM meta;');
    db.run('DELETE FROM sms_logs;');
    db.run('DELETE FROM sms_buys;');

    // Meta
    db.run('INSERT INTO meta (key, val) VALUES (?, ?);', ['v', '1']);
    db.run('INSERT INTO meta (key, val) VALUES (?, ?);', ['sample', seed.sample ? '1' : '0']);
    db.run('INSERT INTO meta (key, val) VALUES (?, ?);', ['shop', seed.settings.shop]);
    db.run('INSERT INTO meta (key, val) VALUES (?, ?);', ['openingCash', String(seed.settings.openingCash || 0)]);
    db.run('INSERT INTO meta (key, val) VALUES (?, ?);', ['sms_balance', String(seed.sms.balance || 0)]);
    db.run('INSERT INTO meta (key, val) VALUES (?, ?);', ['sms_autoDue', seed.sms.autoDue ? '1' : '0']);
    db.run('INSERT INTO meta (key, val) VALUES (?, ?);', ['sms_autoPay', seed.sms.autoPay ? '1' : '0']);
    db.run('INSERT INTO meta (key, val) VALUES (?, ?);', ['sms_tpl', JSON.stringify(seed.sms.tpl || {})]);
    db.run('INSERT INTO meta (key, val) VALUES (?, ?);', ['sms_optout', JSON.stringify(seed.sms.optout || [])]);

    // Products
    const pStmt = db.prepare('INSERT INTO products (id, name, unit, price, cost, low) VALUES (?, ?, ?, ?, ?, ?);');
    for (const p of seed.products) {
      pStmt.run([p.id, p.name, p.unit, p.price, p.cost, p.low]);
    }
    pStmt.free();

    // Parties
    const partyStmt = db.prepare('INSERT INTO parties (id, type, name, phone) VALUES (?, ?, ?, ?);');
    for (const pt of seed.parties) {
      partyStmt.run([pt.id, pt.type, pt.name, pt.phone || '']);
    }
    partyStmt.free();

    // Txns
    const txnStmt = db.prepare(`
      INSERT INTO txns (
        id, type, date, partyId, total, paid, amount, method, category, note,
        discount, dir, counted, expected, reason, refund, restock, quick, opening, lines_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `);
    for (const t of seed.txns) {
      txnStmt.run([
        t.id,
        t.type,
        t.date,
        t.partyId || null,
        t.total ?? null,
        t.paid ?? null,
        t.amount ?? null,
        t.method || null,
        t.category || null,
        t.note || null,
        t.discount ?? null,
        t.dir || null,
        t.counted ?? null,
        t.expected ?? null,
        t.reason || null,
        t.refund || null,
        t.restock ? 1 : 0,
        t.quick ? 1 : 0,
        t.opening ? 1 : 0,
        t.lines ? JSON.stringify(t.lines) : null,
      ]);
    }
    txnStmt.free();

    // SMS buys
    const buyStmt = db.prepare('INSERT INTO sms_buys (id, at, qty, price) VALUES (?, ?, ?, ?);');
    for (const b of seed.sms.buys || []) {
      buyStmt.run([uid(), b.at, b.qty, b.price]);
    }
    buyStmt.free();

    // SMS logs
    const logStmt = db.prepare(`
      INSERT INTO sms_logs (id, partyId, to_phone, kind, text, parts, at, sendAt, status, statusAt, txnId, refunded)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `);
    for (const l of seed.sms.log || []) {
      logStmt.run([
        l.id,
        l.partyId,
        l.to,
        l.kind,
        l.text,
        l.parts,
        l.at,
        l.sendAt || null,
        l.status,
        l.statusAt,
        l.txnId || null,
        l.refunded ? 1 : 0,
      ]);
    }
    logStmt.free();

    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }
}

export function querySql<T = any>(sql: string, params: any[] = [], targetDb?: Database | null): T[] {
  const db = targetDb || dbInstance;
  if (!db) return [];
  try {
    const res = db.exec(sql, params);
    if (!res.length) return [];
    const { columns, values } = res[0];
    return values.map((row) => {
      const obj: any = {};
      columns.forEach((col, idx) => {
        obj[col] = row[idx];
      });
      return obj as T;
    });
  } catch (err) {
    console.error('SQLite query error:', err, sql, params);
    return [];
  }
}

export function executeSql(sql: string, params: any[] = []): void {
  if (!dbInstance) return;
  try {
    dbInstance.run(sql, params);
    persistSqlite();
  } catch (err) {
    console.error('SQLite execute error:', err, sql, params);
  }
}

export function loadSmeDatabaseFromSqlite(db: Database = dbInstance!): SmeDatabase {
  if (!db) return createSeedData();

  // Load Meta
  const metaRows = querySql<{ key: string; val: string }>('SELECT key, val FROM meta;', [], db);
  const meta: Record<string, string> = {};
  for (const m of metaRows) meta[m.key] = m.val;

  const settings: SmeSettings = {
    shop: meta.shop || 'আমার দোকান',
    openingCash: Number(meta.openingCash || 0),
  };

  // Load Products
  const products = querySql<any>('SELECT * FROM products;', [], db).map((p) => ({
    id: p.id,
    name: p.name,
    unit: p.unit,
    price: Number(p.price || 0),
    cost: p.cost != null ? Number(p.cost) : null,
    low: p.low != null ? Number(p.low) : 5,
  }));

  // Load Parties
  const parties = querySql<any>('SELECT * FROM parties;', [], db).map((pt) => ({
    id: pt.id,
    type: pt.type as 'customer' | 'supplier',
    name: pt.name,
    phone: pt.phone || '',
  }));

  // Load Txns
  const txns = querySql<any>('SELECT * FROM txns ORDER BY date ASC;', [], db).map((t) => ({
    id: t.id,
    type: t.type,
    date: t.date,
    partyId: t.partyId || null,
    total: t.total != null ? Number(t.total) : undefined,
    paid: t.paid != null ? Number(t.paid) : undefined,
    amount: t.amount != null ? Number(t.amount) : undefined,
    method: t.method || undefined,
    category: t.category || undefined,
    note: t.note || undefined,
    discount: t.discount != null ? Number(t.discount) : undefined,
    dir: t.dir || undefined,
    counted: t.counted != null ? Number(t.counted) : undefined,
    expected: t.expected != null ? Number(t.expected) : undefined,
    reason: t.reason || undefined,
    refund: t.refund || undefined,
    restock: Boolean(t.restock),
    quick: Boolean(t.quick),
    opening: Boolean(t.opening),
    lines: t.lines_json ? JSON.parse(t.lines_json) : undefined,
  }));

  // Load SMS Logs
  const smsLogs = querySql<any>('SELECT * FROM sms_logs ORDER BY at DESC;', [], db).map((l) => ({
    id: l.id,
    partyId: l.partyId,
    to: l.to_phone,
    kind: l.kind,
    text: l.text,
    parts: Number(l.parts || 1),
    at: l.at,
    sendAt: l.sendAt || undefined,
    status: l.status,
    statusAt: l.statusAt,
    txnId: l.txnId || null,
    refunded: Boolean(l.refunded),
  }));

  // Load SMS Buys
  const smsBuys = querySql<any>('SELECT * FROM sms_buys ORDER BY at DESC;', [], db).map((b) => ({
    at: b.at,
    qty: Number(b.qty || 0),
    price: Number(b.price || 0),
  }));

  let smsTpl = { ...SMS_DEF_TPL };
  if (meta.sms_tpl) {
    try {
      smsTpl = JSON.parse(meta.sms_tpl);
    } catch {}
  }

  let optout: string[] = [];
  if (meta.sms_optout) {
    try {
      optout = JSON.parse(meta.sms_optout);
    } catch {}
  }

  const sms: SmeSmsState = {
    balance: Number(meta.sms_balance || 0),
    autoDue: meta.sms_autoDue === '1',
    autoPay: meta.sms_autoPay === '1',
    tpl: smsTpl,
    log: smsLogs,
    buys: smsBuys,
    optout,
  };

  return {
    v: 1,
    sample: meta.sample === '1',
    settings,
    products,
    parties,
    txns,
    sms,
  };
}

let persistTimeout: NodeJS.Timeout | null = null;
export async function persistSqlite(): Promise<void> {
  if (!dbInstance) return;
  if (persistTimeout) clearTimeout(persistTimeout);
  persistTimeout = setTimeout(async () => {
    try {
      const binary = dbInstance?.export();
      if (binary) {
        await saveBinaryToIdb(binary);
      }
    } catch (e) {
      console.warn('Failed to persist SQLite database:', e);
    }
  }, 100);
}

export function exportSqliteBinary(): Uint8Array | null {
  if (!dbInstance) return null;
  return dbInstance.export();
}

export async function importSqliteBinary(bytes: Uint8Array): Promise<SmeDatabase> {
  if (!SQL) {
    const initSqlJs = (await import('sql.js')).default;
    SQL = await initSqlJs({ locateFile: (file) => `/${file}` });
  }
  dbInstance = new SQL.Database(bytes);
  initTables(dbInstance);
  await saveBinaryToIdb(bytes);
  return loadSmeDatabaseFromSqlite(dbInstance);
}

export async function resetSqlite(type: 'sample' | 'blank'): Promise<SmeDatabase> {
  const seed =
    type === 'sample'
      ? createSeedData()
      : {
          v: 1,
          sample: false,
          settings: { shop: 'আমার দোকান', openingCash: 0 },
          products: [],
          parties: [],
          txns: [],
          sms: {
            balance: 0,
            autoDue: false,
            autoPay: false,
            tpl: { ...SMS_DEF_TPL },
            log: [],
            buys: [],
            optout: [],
          },
        };

  if (!dbInstance) {
    await initSqliteDb();
  }
  populateSeedDataInSqlite(dbInstance!, seed);
  await persistSqlite();
  return loadSmeDatabaseFromSqlite(dbInstance!);
}

export function sqliteInsertProduct(p: SmeProduct) {
  executeSql(
    'INSERT OR REPLACE INTO products (id, name, unit, price, cost, low) VALUES (?, ?, ?, ?, ?, ?);',
    [p.id, p.name, p.unit, p.price, p.cost, p.low]
  );
}

export function sqliteDeleteProduct(id: string) {
  executeSql('DELETE FROM products WHERE id = ?;', [id]);
}

export function sqliteInsertParty(p: SmeParty) {
  executeSql(
    'INSERT OR REPLACE INTO parties (id, type, name, phone) VALUES (?, ?, ?, ?);',
    [p.id, p.type, p.name, p.phone || '']
  );
}

export function sqliteDeleteParty(id: string) {
  executeSql('DELETE FROM parties WHERE id = ?;', [id]);
}

export function sqliteInsertTxn(t: SmeTransaction) {
  executeSql(
    `INSERT OR REPLACE INTO txns (
      id, type, date, partyId, total, paid, amount, method, category, note,
      discount, dir, counted, expected, reason, refund, restock, quick, opening, lines_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      t.id,
      t.type,
      t.date,
      t.partyId || null,
      t.total ?? null,
      t.paid ?? null,
      t.amount ?? null,
      t.method || null,
      t.category || null,
      t.note || null,
      t.discount ?? null,
      t.dir || null,
      t.counted ?? null,
      t.expected ?? null,
      t.reason || null,
      t.refund || null,
      t.restock ? 1 : 0,
      t.quick ? 1 : 0,
      t.opening ? 1 : 0,
      t.lines ? JSON.stringify(t.lines) : null,
    ]
  );
}

export function sqliteDeleteTxn(id: string) {
  executeSql('DELETE FROM txns WHERE id = ?;', [id]);
}

export function sqliteSaveMeta(key: string, val: string) {
  executeSql('INSERT OR REPLACE INTO meta (key, val) VALUES (?, ?);', [key, val]);
}

export function sqliteInsertSmsLog(l: SmsLogEntry) {
  executeSql(
    `INSERT OR REPLACE INTO sms_logs (id, partyId, to_phone, kind, text, parts, at, sendAt, status, statusAt, txnId, refunded)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      l.id,
      l.partyId,
      l.to,
      l.kind,
      l.text,
      l.parts,
      l.at,
      l.sendAt || null,
      l.status,
      l.statusAt,
      l.txnId || null,
      l.refunded ? 1 : 0,
    ]
  );
}

export function sqliteInsertSmsBuy(b: SmsBuyRecord) {
  executeSql('INSERT INTO sms_buys (id, at, qty, price) VALUES (?, ?, ?, ?);', [
    uid(),
    b.at,
    b.qty,
    b.price,
  ]);
}

export async function initSqliteDb(businessId?: string | null): Promise<Database> {
  const targetScope = normalizeSqliteScopeId(businessId);
  if (activeScopeId !== targetScope) {
    if (dbInstance) {
      try {
        dbInstance.close();
      } catch {}
    }
    dbInstance = null;
    initPromise = null;
    activeScopeId = targetScope;
  }
  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (typeof window === 'undefined') {
      throw new Error('SQLite can only be initialized on the client side');
    }

    try {
      const initSqlJs = (await import('sql.js')).default;
      SQL = await initSqlJs({
        locateFile: (file) => `/${file}`,
      });

      // Try reading persisted SQLite database from IndexedDB
      let binary = await loadBinaryFromIdb();

      if (binary && binary.byteLength > 0) {
        dbInstance = new SQL.Database(binary);
        initTables(dbInstance);

        // Check if existing SQLite file has old mock/sample data; if so, purge it
        const sampleCheck = querySql<{ val: string }>('SELECT val FROM meta WHERE key = "sample";', [], dbInstance);
        if (sampleCheck.length > 0 && sampleCheck[0].val === '1') {
          populateSeedDataInSqlite(dbInstance, createSeedData());
          await persistSqlite();
        }
      } else {
        // Create new SQLite Database with initial clean data
        dbInstance = new SQL.Database();
        initTables(dbInstance);
        const seed = createSeedData();
        populateSeedDataInSqlite(dbInstance, seed);
        await persistSqlite();
      }

      // Expose to window for direct web access, console debugging & Capacitor bridge
      if (typeof window !== 'undefined') {
        const bridge = {
          isReady: () => !!dbInstance,
          getRawDb: () => dbInstance,
          query: <T = any>(sql: string, params: any[] = []) => querySql<T>(sql, params),
          execute: (sql: string, params: any[] = []) => executeSql(sql, params),
          exportBinary: () => exportSqliteBinary(),
          importBinary: (bytes: Uint8Array) => importSqliteBinary(bytes),
          reset: (type: 'sample' | 'blank') => resetSqlite(type),
        };
        (window as any).hkSqlite = bridge;
        (window as any).__HK_SQLITE_DB__ = dbInstance;
      }

      return dbInstance;
    } catch (err) {
      console.error('Failed to initialize SQLite database:', err);
      // Fallback in-memory database
      if (SQL) {
        dbInstance = new SQL.Database();
        initTables(dbInstance);
        populateSeedDataInSqlite(dbInstance, createSeedData());
        return dbInstance;
      }
      throw err;
    }
  })();

  return initPromise;
}

export function getSqliteDb(): Database | null {
  return dbInstance;
}
