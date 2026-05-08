/**
 * deviceService.js
 * Logique métier pour la ressource Device.
 * Partagée entre les routes REST et les résolveurs GraphQL.
 * Un device ne peut pas exister sans utilisateur (composition).
 */

const dbPromise = require('../db');

// ─────────────────────────────────────────────
//  Helpers internes
// ─────────────────────────────────────────────

function toJson(doc) {
  return doc ? doc.toJSON() : null;
}

async function ensureUserExists(usersCollection, userId) {
  const user = await usersCollection.findOne(userId).exec();
  if (!user) {
    throw new Error(`Utilisateur introuvable (id: ${userId})`);
  }
}

async function ensureUniqueSerial(devicesCollection, serialNumber, excludedId = null) {
  const existing = await devicesCollection
    .findOne({ selector: { serialNumber } })
    .exec();
  if (existing && existing.primary !== excludedId) {
    throw new Error(`Numéro de série déjà utilisé : ${serialNumber}`);
  }
}

// ─────────────────────────────────────────────
//  Opérations CRUD
// ─────────────────────────────────────────────

/**
 * Récupère un device par son identifiant.
 * @param {string} id
 * @returns {object|null}
 */
async function getDevice(id) {
  const { devices } = await dbPromise;
  const doc = await devices.findOne(id).exec();
  return toJson(doc);
}

/**
 * Récupère tous les devices.
 * @returns {object[]}
 */
async function getDevices() {
  const { devices } = await dbPromise;
  const docs = await devices.find().exec();
  return docs.map((doc) => doc.toJSON());
}

/**
 * Récupère les devices d'un utilisateur donné.
 * @param {string} userId
 * @returns {object[]}
 */
async function getDevicesByUser(userId) {
  const { devices } = await dbPromise;
  const docs = await devices.find({ selector: { userId } }).exec();
  return docs.map((doc) => doc.toJSON());
}

/**
 * Crée un nouveau device.
 * Vérifie que l'utilisateur existe (contrainte de composition).
 * @param {{ userId: string, name: string, type: string, serialNumber: string, status: string }} data
 * @returns {object}
 */
async function createDevice({ userId, name, type, serialNumber, status }) {
  const { users, devices, persistDevices, createId } = await dbPromise;
  await ensureUserExists(users, userId);
  await ensureUniqueSerial(devices, serialNumber);
  const inserted = await devices.insert({
    id: createId(),
    userId,
    name,
    type,
    serialNumber,
    status
  });
  await persistDevices();
  return inserted.toJSON();
}

/**
 * Met à jour un device existant.
 * @param {{ id: string, name: string, type: string, serialNumber: string, status: string }} data
 * @returns {object|null}
 */
async function updateDevice({ id, name, type, serialNumber, status }) {
  const { devices, persistDevices } = await dbPromise;
  const doc = await devices.findOne(id).exec();
  if (!doc) {
    return null;
  }
  await ensureUniqueSerial(devices, serialNumber, id);
  const updatedDoc = await doc.incrementalModify((docData) => {
    docData.name = name;
    docData.type = type;
    docData.serialNumber = serialNumber;
    docData.status = status;
    return docData;
  });
  await persistDevices();
  return updatedDoc.toJSON();
}

/**
 * Supprime un device.
 * @param {string} id
 * @returns {boolean}
 */
async function deleteDevice(id) {
  const { devices, persistDevices } = await dbPromise;
  const doc = await devices.findOne(id).exec();
  if (!doc) {
    return false;
  }
  await doc.remove();
  await persistDevices();
  return true;
}

module.exports = {
  getDevice,
  getDevices,
  getDevicesByUser,
  createDevice,
  updateDevice,
  deleteDevice
};
