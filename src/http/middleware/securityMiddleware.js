"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.apiKeyMiddleware = apiKeyMiddleware;
function apiKeyMiddleware(config) {
    return (req, res, next) => {
        if (!config.apiKeyEnabled) {
            next();
            return;
        }
        const key = req.header('X-API-Key');
        if (!key || key !== config.apiKey) {
            res.status(401).json({
                error: {
                    code: 'UNAUTHORIZED',
                    message: 'Invalid or missing API key',
                    details: [],
                    correlationId: req.correlationId,
                },
            });
            return;
        }
        next();
    };
}
