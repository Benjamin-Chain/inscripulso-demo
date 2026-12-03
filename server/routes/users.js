const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { authorize } = require('../middleware/auth');

const router = express.Router();

// Obtener todos los usuarios
router.get('/', authorize(['administrador']), async (req, res) => {
  try {
    const users = await User.find({}).select('-password');
    const normalized = users.map(u => {
      const obj = u.toObject();
      obj.id = u._id.toString();
      delete obj.password;
      return obj;
    });
    res.json(normalized);
  } catch (error) {
    console.error('Error getting users:', error);
    res.status(500).json({ success: false, message: 'Error obteniendo usuarios' });
  }
});

// Crear un nuevo usuario
router.post('/', authorize(['administrador']), async (req, res) => {
  try {
    const { username, password, role, nombre, email } = req.body;

    // Validar datos requeridos
    if (!username || !password || !role || !nombre || !email) {
      return res.status(400).json({ 
        success: false, 
        message: 'Todos los campos son requeridos' 
      });
    }

    // Verificar que no exista el username
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'El nombre de usuario ya existe' 
      });
    }

    // Crear nuevo usuario
    const newUser = new User({
      username,
      password, // El modelo se encarga del hash
      role,
      nombre,
      email,
      activo: true
    });

    await newUser.save();
    res.status(201).json(newUser.toSafeObject());

  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ success: false, message: 'Error creando usuario' });
  }
});

// Actualizar un usuario
router.put('/:id', authorize(['administrador']), async (req, res) => {
  try {
    const { id } = req.params;
    const mongooseLib = require('mongoose');
    if (!mongooseLib.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID de usuario inválido' });
    }
    // Allow-list fields and avoid overwriting with undefined/empty unintentionally
    const allowedFields = ['username', 'password', 'role', 'nombre', 'email', 'activo'];
    const updateData = {};
    for (const key of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        updateData[key] = req.body[key];
      }
    }
    // Ignore empty password updates
    if (Object.prototype.hasOwnProperty.call(updateData, 'password')) {
      if (!updateData.password) {
        delete updateData.password;
      } else {
        // Hash password because pre-save doesn't run on findByIdAndUpdate
        updateData.password = await bcrypt.hash(updateData.password, 12);
      }
    }

    const user = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true, omitUndefined: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    const safe = user.toSafeObject();
    safe.id = user._id.toString();
    res.json(safe);

  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ success: false, message: 'Error actualizando usuario' });
  }
});

// Eliminar un usuario
router.delete('/:id', authorize(['administrador']), async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    res.json(user.toSafeObject());

  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ success: false, message: 'Error eliminando usuario' });
  }
});

module.exports = router;
