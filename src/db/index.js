const fs = require('fs/promises');
const path = require('path');
const { createHash, randomUUID } = require('crypto');
const { createRxDatabase } = require('rxdb');
const { getRxStorageMemory } = require('rxdb/plugins/storage-memory');
const { wrappedValidateAjvStorage } = require('rxdb/plugins/validate-ajv');

const DATA_DIR = path.join(__dirname, '../../data');
const USERS_SNAPSHOT = path.join(DATA_DIR, 'users.snapshot.json');
const DEVICES_SNAPSHOT = path.join(DATA_DIR, 'devices.snapshot.json');

// ─────────────────────────────────────────────
//  Schémas RxDB
// ─────────────────────────────────────────────

const userSchema = {
  title: 'user schema',
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 100 },
    name: { type: 'string', minLength: 1, maxLength: 120 },
    email: { type: 'string', minLength: 3, maxLength: 190 },
    password: { type: 'string', minLength: 1, maxLength: 255 }
  },
  required: ['id', 'name', 'email', 'password'],
  indexes: ['email']
};

const deviceSchema = {
  title: 'device schema',
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 100 },
    userId: { type: 'string', maxLength: 100 },
    name: { type: 'string', minLength: 1, maxLength: 120 },
    type: { 
      type: 'string', 
      enum: ['laptop', 'smartphone', 'tablet', 'server'] 
    },
    serialNumber: { type: 'string', minLength: 1, maxLength: 100 },
    status: { 
      type: 'string', 
      enum: ['active', 'inactive', 'maintenance'] 
    }
  },
  required: ['id', 'userId', 'name', 'type', 'serialNumber', 'status'],
  indexes: ['userId', 'serialNumber']
};

// ─────────────────────────────────────────────
//  Fonction de hachage
// ─────────────────────────────────────────────

async function hashFunction(input) {
  if (input instanceof ArrayBuffer) {
    input = Buffer.from(input);
  }
  if (typeof Blob !== 'undefined' && input instanceof Blob) {
    input = Buffer.from(await input.arrayBuffer());
  }
  if (!Buffer.isBuffer(input)) {
    input = Buffer.from(String(input));
  }
  return createHash('sha256').update(input).digest('hex');
}

// ─────────────────────────────────────────────
//  Chargement et sauvegarde des snapshots
// ─────────────────────────────────────────────

async function loadSnapshot(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

async function persistCollection(collection, filePath) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const docs = await collection.find().exec();
  const data = docs.map((doc) => doc.toJSON());
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// ─────────────────────────────────────────────
//  Initialisation de la base de données
// ─────────────────────────────────────────────

async function initDatabase() {
  const storage = wrappedValidateAjvStorage({
    storage: getRxStorageMemory()
  });

  const db = await createRxDatabase({
    name: 'tp7-rxdb-memory',
    storage,
    eventReduce: true,
    multiInstance: false,
    hashFunction
  });

  // Ajouter les collections
  await db.addCollections({
    users: { schema: userSchema },
    devices: { schema: deviceSchema }
  });

  // Charger les données initiales
  const initialUsers = await loadSnapshot(USERS_SNAPSHOT);
  const initialDevices = await loadSnapshot(DEVICES_SNAPSHOT);

  if (initialUsers.length > 0) {
    await db.users.bulkInsert(initialUsers);
  }

  if (initialDevices.length > 0) {
    await db.devices.bulkInsert(initialDevices);
  }

  return {
    db,
    users: db.users,
    devices: db.devices,
    persistUsers: () => persistCollection(db.users, USERS_SNAPSHOT),
    persistDevices: () => persistCollection(db.devices, DEVICES_SNAPSHOT),
    createId: () => randomUUID()
  };
}

module.exports = initDatabase();
