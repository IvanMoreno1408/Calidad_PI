const express = require('express');
const router = express.Router();
const Solicitud = require('../models/Solicitud');
const Pais = require('../models/Pais');
const { verificarToken } = require('../middleware/auth');

// POST /solicitudes — PÚBLICO (sin JWT), para visitantes
router.post('/', async (req, res) => {
  try {
    const { nombre, correo, telefono, finalidad, pais } = req.body;
    if (!nombre || !correo || !telefono || !finalidad || !pais) {
      return res.status(400).json({ mensaje: 'Todos los campos son obligatorios' });
    }

    // pais puede venir como código (CO, CL, EC) o como ObjectId
    let paisDoc;
    if (pais.length <= 3) {
      paisDoc = await Pais.findOne({ codigo: pais.toUpperCase() });
    } else {
      paisDoc = await Pais.findById(pais);
    }

    if (!paisDoc) return res.status(400).json({ mensaje: 'País no válido' });

    const solicitud = new Solicitud({ nombre, correo, telefono, finalidad, pais: paisDoc._id });
    await solicitud.save();
    await solicitud.populate('pais', 'nombre codigo');

    res.status(201).json({ mensaje: 'Solicitud enviada correctamente', solicitud });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error enviando solicitud', error: error.message });
  }
});

// GET /solicitudes — protegido
router.get('/', verificarToken, async (req, res) => {
  try {
    const filtro = {};
    if (req.usuario.rol !== 'superadmin') filtro.pais = req.usuario.pais_id;
    if (req.query.pais)   filtro.pais   = req.query.pais;
    if (req.query.estado) filtro.estado = req.query.estado;

    const solicitudes = await Solicitud.find(filtro)
      .populate('pais', 'nombre codigo')
      .sort({ fecha_creacion: -1 });

    res.json(solicitudes);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error obteniendo solicitudes', error: error.message });
  }
});

// PATCH /solicitudes/:id/estado
router.patch('/:id/estado', verificarToken, async (req, res) => {
  try {
    const { estado } = req.body;
    const solicitud = await Solicitud.findByIdAndUpdate(
      req.params.id, { estado }, { new: true }
    ).populate('pais', 'nombre codigo');

    if (!solicitud) return res.status(404).json({ mensaje: 'Solicitud no encontrada' });
    res.json(solicitud);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error cambiando estado', error: error.message });
  }
});

// DELETE /solicitudes/:id
router.delete('/:id', verificarToken, async (req, res) => {
  try {
    const eliminada = await Solicitud.findByIdAndDelete(req.params.id);
    if (!eliminada) return res.status(404).json({ mensaje: 'Solicitud no encontrada' });
    res.json({ mensaje: 'Solicitud eliminada correctamente' });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error eliminando solicitud', error: error.message });
  }
});

module.exports = router;