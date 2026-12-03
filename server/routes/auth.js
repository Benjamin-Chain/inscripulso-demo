const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');

// Duración del token; se renueva con /refresh mientras el usuario esté activo
const TOKEN_EXPIRES_IN = '8h';

const generarToken = (user) => jwt.sign(
  { userId: user._id, username: user.username, role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: TOKEN_EXPIRES_IN }
);

const router = express.Router();

// RUTA DE LOGIN
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username y password son requeridos' 
      });
    }

    // Buscar usuario por username
    const user = await User.findOne({ username, activo: true });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    // Verificar contraseña
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    // Generar JWT
    const token = generarToken(user);

    res.json({
      success: true,
      token,
      user: user.toSafeObject(),
      message: 'Login exitoso'
    });

  } catch (error) {
    console.error('Error in login:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
});

// RUTA DE RENOVACIÓN: emite un token nuevo si el actual sigue siendo válido
router.post('/refresh', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || !user.activo) {
      return res.status(401).json({ success: false, message: 'Usuario no encontrado o inactivo' });
    }

    res.json({ success: true, token: generarToken(user) });
  } catch (error) {
    console.error('Error in refresh:', error);
    res.status(500).json({ success: false, message: 'Error interno del servidor' });
  }
});

module.exports = router;
