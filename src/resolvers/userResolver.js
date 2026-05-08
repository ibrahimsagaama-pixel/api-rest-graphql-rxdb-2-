/**
 * userResolver.js
 * Résolveurs GraphQL pour la ressource User.
 * Délègue toute la logique à userService.
 */

const {
  getUser,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getUserDevices
} = require('../business/userService');

module.exports = {
  // ── Queries ──────────────────────────────────
  user: ({ id }) => getUser(id),
  users: () => getUsers(),

  // ── Mutations ────────────────────────────────
  addUser: ({ name, email, password }) => createUser({ name, email, password }),
  updateUser: ({ id, name, email, password }) => updateUser({ id, name, email, password }),
  deleteUser: ({ id }) => deleteUser(id),

  // ── Résolveur de champ (User.devices) ────────
  // graphql-http avec rootValue appelle ce résolveur quand le type User
  // est retourné et que le client demande le champ `devices`.
  User: {
    devices: (user) => getUserDevices(user.id)
  }
};
