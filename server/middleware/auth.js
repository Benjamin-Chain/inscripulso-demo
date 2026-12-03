const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware de autorización con JWT
const authorize = (roles = []) => {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ success: false, message: 'Token requerido' });
      }

      const token = authHeader.replace('Bearer ', '');
      
      // Verificar JWT
      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (jwtError) {
        return res.status(401).json({ success: false, message: 'Token inválido' });
      }

      // Buscar usuario en la base de datos
      const user = await User.findById(decoded.userId);
      if (!user || !user.activo) {
        return res.status(401).json({ success: false, message: 'Usuario no encontrado o inactivo' });
      }

      // Verificar roles si se especificaron
      if (roles.length > 0 && !roles.includes(user.role)) {
        return res.status(403).json({ success: false, message: 'Permisos insuficientes' });
      }

      // Agregar usuario a la request
      req.user = {
        id: user._id.toString(),
        username: user.username,
        role: user.role,
        nombre: user.nombre,
        email: user.email
      };

      next();
    } catch (error) {
      console.error('Error in authorization middleware:', error);
      return res.status(500).json({ success: false, message: 'Error interno del servidor' });
    }
  };
};

// Alias para authenticateToken (sin restricciones de rol)
const authenticateToken = authorize();

module.exports = {
  authorize,
  authenticateToken
};
