/**
 * server.js
 * Point d'entrée de l'application.
 * Expose REST (/users, /devices) et GraphQL (/graphql) sur le même serveur.
 */

const fs = require('fs');
const path = require('path');
const express = require('express');
const { buildSchema } = require('graphql');
const { createHandler } = require('graphql-http/lib/use/express');

const userResolver = require('./src/resolvers/userResolver');
const deviceResolver = require('./src/resolvers/deviceResolver');
const userRoutes = require('./src/routes/userRoutes');
const deviceRoutes = require('./src/routes/deviceRoutes');
const { getUserDevices } = require('./src/business/userService');

const app = express();
const PORT = process.env.PORT || 5000;

// ─────────────────────────────────────────────
//  Schéma GraphQL (lu depuis schema.gql)
// ─────────────────────────────────────────────

const schema = buildSchema(
  fs.readFileSync(path.join(__dirname, 'schema.gql'), 'utf8')
);

// ─────────────────────────────────────────────
//  rootValue GraphQL
//  Fusionne les résolveurs user et device.
//  Le champ `devices` du type User est résolu
//  via un wrapper qui appelle getUserDevices.
// ─────────────────────────────────────────────

const rootValue = {
  // ── User queries & mutations ──────────────
  user: userResolver.user,
  users: userResolver.users,
  addUser: userResolver.addUser,
  updateUser: userResolver.updateUser,
  deleteUser: userResolver.deleteUser,

  // ── Device queries & mutations ────────────
  device: deviceResolver.device,
  devices: deviceResolver.devices,
  devicesByUser: deviceResolver.devicesByUser,
  addDevice: deviceResolver.addDevice,
  updateDevice: deviceResolver.updateDevice,
  deleteDevice: deviceResolver.deleteDevice
};

// Résolveur de champ User.devices :
// buildSchema + rootValue ne supporte pas nativement les résolveurs de champ,
// on enveloppe les résolveurs qui retournent un User pour y injecter `devices`.
function withDevices(userObj) {
  if (!userObj) return null;
  return {
    ...userObj,
    devices: () => getUserDevices(userObj.id)
  };
}

function withDevicesArray(usersArray) {
  return usersArray.map(withDevices);
}

// Surcharge des résolveurs qui retournent un ou plusieurs User
rootValue.user = async (args) => withDevices(await userResolver.user(args));
rootValue.users = async () => withDevicesArray(await userResolver.users());
rootValue.addUser = async (args) => withDevices(await userResolver.addUser(args));
rootValue.updateUser = async (args) => withDevices(await userResolver.updateUser(args));

// ─────────────────────────────────────────────
//  Middlewares Express
// ─────────────────────────────────────────────

app.use(express.json());

// ─────────────────────────────────────────────
//  Route d'accueil
// ─────────────────────────────────────────────

app.get('/', (req, res) => {
  res.json({
    message: 'API REST/GraphQL avec RxDB',
    rest: {
      users: {
        list: 'GET /users',
        one: 'GET /users/:id',
        devices: 'GET /users/:id/devices',
        create: 'POST /users',
        update: 'PUT /users/:id',
        delete: 'DELETE /users/:id'
      },
      devices: {
        list: 'GET /devices',
        one: 'GET /devices/:id',
        create: 'POST /devices',
        update: 'PUT /devices/:id',
        delete: 'DELETE /devices/:id'
      }
    },
    graphql: 'POST /graphql'
  });
});

// ─────────────────────────────────────────────
//  Endpoint GraphQL
// ─────────────────────────────────────────────

app.all('/graphql', createHandler({ schema, rootValue }));

// ─────────────────────────────────────────────
//  Routes REST
// ─────────────────────────────────────────────

app.use('/users', userRoutes);
app.use('/devices', deviceRoutes);

// ─────────────────────────────────────────────
//  Démarrage du serveur
// ─────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n🚀 Serveur démarré sur http://localhost:${PORT}`);
  console.log(`📡 GraphQL disponible sur http://localhost:${PORT}/graphql`);
  console.log(`📋 REST Users    : http://localhost:${PORT}/users`);
  console.log(`📋 REST Devices  : http://localhost:${PORT}/devices\n`);
});
