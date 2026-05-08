/**
 * deviceRoutes.js
 * Routes REST pour la ressource Device.
 * Délègue toute la logique à deviceService.
 */

const { Router } = require('express');
const {
  getDevice,
  getDevices,
  getDevicesByUser,
  createDevice,
  updateDevice,
  deleteDevice
} = require('../business/deviceService');

const router = Router();

// GET /devices — liste tous les devices
router.get('/', async (req, res) => {
  const devices = await getDevices();
  res.json(devices);
});

// GET /devices/:id — récupère un device
router.get('/:id', async (req, res) => {
  const device = await getDevice(req.params.id);
  if (!device) {
    return res.status(404).json({ error: 'Device non trouvé' });
  }
  res.json(device);
});

// POST /devices — crée un device
// Body: { userId, name, type, serialNumber, status }
router.post('/', async (req, res) => {
  try {
    const created = await createDevice(req.body);
    res.status(201).json(created);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /devices/:id — met à jour un device
router.put('/:id', async (req, res) => {
  try {
    const updated = await updateDevice({ id: req.params.id, ...req.body });
    if (!updated) {
      return res.status(404).json({ error: 'Device non trouvé' });
    }
    res.json(updated);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /devices/:id — supprime un device
router.delete('/:id', async (req, res) => {
  const deleted = await deleteDevice(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Device non trouvé' });
  }
  res.json({ message: 'Device supprimé avec succès' });
});

module.exports = router;
