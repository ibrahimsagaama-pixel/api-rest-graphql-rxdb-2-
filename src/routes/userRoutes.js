/**
 * userRoutes.js
 * Routes REST pour la ressource User.
 * Délègue toute la logique à userService.
 */

const { Router } = require('express');
const {
  getUser,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getUserDevices
} = require('../business/userService');

const router = Router();

// GET /users — liste tous les utilisateurs
router.get('/', async (req, res) => {
  const users = await getUsers();
  res.json(users);
});

// GET /users/:id — récupère un utilisateur
router.get('/:id', async (req, res) => {
  const user = await getUser(req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'Utilisateur non trouvé' });
  }
  res.json(user);
});

// GET /users/:id/devices — liste les devices d'un utilisateur
router.get('/:id/devices', async (req, res) => {
  const user = await getUser(req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'Utilisateur non trouvé' });
  }
  const devices = await getUserDevices(req.params.id);
  res.json(devices);
});

// POST /users — crée un utilisateur
router.post('/', async (req, res) => {
  try {
    const created = await createUser(req.body);
    res.status(201).json(created);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /users/:id — met à jour un utilisateur
router.put('/:id', async (req, res) => {
  try {
    const updated = await updateUser({ id: req.params.id, ...req.body });
    if (!updated) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }
    res.json(updated);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /users/:id — supprime un utilisateur (et ses devices)
router.delete('/:id', async (req, res) => {
  const deleted = await deleteUser(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Utilisateur non trouvé' });
  }
  res.json({ message: 'Utilisateur supprimé avec succès' });
});

module.exports = router;
