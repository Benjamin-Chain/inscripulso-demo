const express = require('express');
const router = express.Router();
const { migrateToMySQL } = require('../migrations/migrate-to-mysql-no-mysql');
const { authenticateToken } = require('../middleware/auth');

// Endpoint para migrar datos de MongoDB a MySQL
router.post('/migrate-to-mysql', authenticateToken, async (req, res) => {
    try {
        // Verificar que el usuario sea administrador
        if (req.user.role !== 'administrador') {
            return res.status(403).json({ 
                success: false, 
                message: 'Acceso denegado. Solo administradores pueden ejecutar migraciones.' 
            });
        }

        console.log('Iniciando migración de MongoDB a MySQL...');
        
        // Ejecutar la migración
        const result = await migrateToMySQL();
        
        // Set headers for file download
        res.setHeader('Content-Type', 'application/sql');
        res.setHeader('Content-Disposition', `attachment; filename="${result.fileName}"`);
        res.setHeader('Content-Length', Buffer.byteLength(result.sqlContent, 'utf8'));
        
        // Send SQL content directly
        res.send(result.sqlContent);
        
    } catch (error) {
        console.error('Error en migración:', error);
        res.status(500).json({
            success: false,
            message: 'Error durante la migración',
            error: error.message
        });
    }
});

// Endpoint para verificar el estado de la migración
router.get('/migration-status', authenticateToken, async (req, res) => {
    try {
        // Verificar que el usuario sea administrador
        if (req.user.role !== 'administrador') {
            return res.status(403).json({ 
                success: false, 
                message: 'Acceso denegado. Solo administradores pueden ver el estado de migración.' 
            });
        }

        const mysql = require('mysql2/promise');
        const Inscripto = require('../models/Inscripto');
        
        // Configuración de MySQL
        const mysqlConfig = {
            host: process.env.MYSQL_HOST || 'localhost',
            user: process.env.MYSQL_USER || 'root',
            password: process.env.MYSQL_PASSWORD || '',
            database: process.env.MYSQL_DATABASE || 'u718463927_inscri2026',
            port: process.env.MYSQL_PORT || 3306
        };

        let connection;
        try {
            // Conectar a MySQL
            connection = await mysql.createConnection(mysqlConfig);
            
            // Contar registros en MySQL
            const [mysqlRows] = await connection.execute('SELECT COUNT(*) as count FROM inscriptosc');
            const mysqlCount = mysqlRows[0].count;
            
            // Contar registros en MongoDB
            const mongoCount = await Inscripto.countDocuments();
            
            res.json({
                success: true,
                data: {
                    mongoCount,
                    mysqlCount,
                    pendingMigration: mongoCount - mysqlCount
                }
            });
            
        } catch (mysqlError) {
            res.json({
                success: true,
                data: {
                    mongoCount: await Inscripto.countDocuments(),
                    mysqlCount: 0,
                    pendingMigration: await Inscripto.countDocuments(),
                    mysqlError: 'No se pudo conectar a MySQL'
                }
            });
        } finally {
            if (connection) {
                await connection.end();
            }
        }
        
    } catch (error) {
        console.error('Error verificando estado de migración:', error);
        res.status(500).json({
            success: false,
            message: 'Error verificando estado de migración',
            error: error.message
        });
    }
});

// Endpoint para probar la conexión a MySQL
router.get('/test-mysql-connection', authenticateToken, async (req, res) => {
    try {
        // Verificar que el usuario sea administrador
        if (req.user.role !== 'administrador') {
            return res.status(403).json({ 
                success: false, 
                message: 'Acceso denegado. Solo administradores pueden probar la conexión.' 
            });
        }

        const mysql = require('mysql2/promise');
        
        // Configuración de MySQL
        const mysqlConfig = {
            host: process.env.MYSQL_HOST || 'localhost',
            user: process.env.MYSQL_USER || 'root',
            password: process.env.MYSQL_PASSWORD || '',
            database: process.env.MYSQL_DATABASE || 'u718463927_inscri2026',
            port: process.env.MYSQL_PORT || 3306
        };

        let connection;
        try {
            // Intentar conectar a MySQL
            connection = await mysql.createConnection(mysqlConfig);
            
            // Probar la conexión con una consulta simple
            const [rows] = await connection.execute('SELECT 1 as test');
            
            res.json({
                success: true,
                message: 'Conexión a MySQL exitosa',
                data: {
                    test: rows[0].test
                }
            });
            
        } catch (mysqlError) {
            res.status(500).json({
                success: false,
                message: 'Error conectando a MySQL',
                error: mysqlError.message
            });
        } finally {
            if (connection) {
                await connection.end();
            }
        }
        
    } catch (error) {
        console.error('Error probando conexión MySQL:', error);
        res.status(500).json({
            success: false,
            message: 'Error probando conexión MySQL',
            error: error.message
        });
    }
});

module.exports = router;
