/**
 * deviceResolver.js
 * Résolveurs GraphQL pour la ressource Device.
 * Délègue toute la logique à deviceService.
 */

const {
  getDevice,
  getDevices,
  getDevicesByUser,
  createDevice,
  updateDevice,
  deleteDevice
} = require('../business/deviceService');

module.exports = {
  // ── Queries ──────────────────────────────────
  device: ({ id }) => getDevice(id),
  devices: () => getDevices(),
  devicesByUser: ({ userId }) => getDevicesByUser(userId),

  // ── Mutations ────────────────────────────────
  addDevice: ({ userId, name, type, serialNumber, status }) =>
    createDevice({ userId, name, type, serialNumber, status }),

  updateDevice: ({ id, name, type, serialNumber, status }) =>
    updateDevice({ id, name, type, serialNumber, status }),

  deleteDevice: ({ id }) => deleteDevice(id)
};
