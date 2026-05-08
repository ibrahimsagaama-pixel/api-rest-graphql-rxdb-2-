/**
 * userService.js
 * Logique métier pour la ressource User.
 * Partagée entre les routes REST et les résolveurs GraphQL.
 */

const dbPromise = require('../db');

// ─────────────────────────────────────────────
//  Helpers internes
// ─────────────────────────────────────────────

function toJson(doc) {
  return doc ? doc.toJSON() : null;
}

async function findByEmail(usersCollection, email) {
  return usersCollection.findOne({ selector: { email } }).exec();
}

async function ensureUniqueEmail(usersCollection, email, excludedId = null) {
  const existing = await findByEmail(usersCollection, email);
  if (existing && existing.primary !== excludedId) {
    throw new Error('Adresse e-mail déjà utilisée');
  }
}

// ─────────────────────────────────────────────
//  Opérations CRUD
// ─────────────────────────────────────────────

/**
 * Récupère un utilisateur par son identifiant.
 * @param {string} id
 * @returns {object|null}
 */
async function getUser(id) {
  const { users } = await dbPromise;
  const doc = await users.findOne(id).exec();
  return toJson(doc);
}

/**
 * Récupère tous les utilisateurs.
 * @returns {object[]}
 */
async function getUsers() {
  const { users } = await dbPromise;
  const docs = await users.find().exec();
  return docs.map((doc) => doc.toJSON());
}

/**
 * Crée un nouvel utilisateur.
 * @param {{ name: string, email: string, password: string }} data
 * @returns {object}
 */
async function createUser({ name, email, password }) {
  const { users, persistUsers, createId } = await dbPromise;
  await ensureUniqueEmail(users, email);
  const inserted = await users.insert({ id: createId(), name, email, password });
  await persistUsers();
  return inserted.toJSON();
}

/**
 * Met à jour un utilisateur existant.
 * @param {{ id: string, name: string, email: string, password: string }} data
 * @returns {object|null}
 */
async function updateUser({ id, name, email, password }) {
  const { users, persistUsers } = await dbPromise;
  const doc = await users.findOne(id).exec();
  if (!doc) {
    return null;
  }
  await ensureUniqueEmail(users, email, id);
  const updatedDoc = await doc.incrementalModify((docData) => {
    docData.name = name;
    docData.email = email;
    docData.password = password;
    return docData;
  });
  await persistUsers();
  return updatedDoc.toJSON();
}

/**
 * Supprime un utilisateur et tous ses devices (composition).
 * @param {string} id
 * @returns {boolean}
 */
async function deleteUser(id) {
  const { users, devices, persistUsers, persistDevices } = await dbPromise;
  const doc = await users.findOne(id).exec();
  if (!doc) {
    return false;
  }

  // Suppression en cascade des devices liés à cet utilisateur
  const userDevices = await devices.find({ selector: { userId: id } }).exec();
  await Promise.all(userDevices.map((d) => d.remove()));

  await doc.remove();
  await persistUsers();
  await persistDevices();
  return true;
}

/**
 * Récupère les devices d'un utilisateur (utilisé pour le champ `devices` du type User en GraphQL).
 * @param {string} userId
 * @returns {object[]}
 */
async function getUserDevices(userId) {
  const { devices } = await dbPromise;
  const docs = await devices.find({ selector: { userId } }).exec();
  return docs.map((doc) => doc.toJSON());
}

module.exports = { getUser, getUsers, createUser, updateUser, deleteUser, getUserDevices };
