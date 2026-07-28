"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServicesController = void 0;
const application_errors_1 = require("../../domain/applicationErrors");
const request_schemas_1 = require("../schemas/requestSchemas");
class ServicesController {
    constructor(services) {
        this.services = services;
    }
    root = (_req, res) => {
        res.json({
            service: this.services.config.serviceName,
            health: '/health',
            ready: '/ready',
            services: '/api/v1/services',
        });
    };
    health = (_req, res) => {
        res.json({
            status: 'up',
            service: this.services.config.serviceName,
            timestamp: new Date().toISOString(),
        });
    };
    catalog = (_req, res) => {
        res.json(this.services.listServices());
    };
    version = (_req, res) => {
        res.json(this.services.getVersion());
    };
    config = (_req, res) => {
        res.json(this.services.getConfig());
    };
    status = (_req, res) => {
        res.json(this.services.getStatus());
    };
    fetchMovements = async (req, res) => {
        const parsed = request_schemas_1.fetchMovementsServiceSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            throw new application_errors_1.ValidationError('Invalid fetch-movements request', [
                { message: parsed.error.message },
            ], req.correlationId);
        }
        const startDateTime = parsed.data.startDateTime
            ? new Date(parsed.data.startDateTime)
            : undefined;
        const endDateTime = parsed.data.endDateTime ? new Date(parsed.data.endDateTime) : undefined;
        try {
            const summary = await this.services.fetchMovements({
                bank: parsed.data.bank,
                networkId: parsed.data.networkId,
                startDateTime,
                endDateTime,
                persistToDatabase: parsed.data.persistToDatabase,
                creditFilterOnly: parsed.data.creditFilterOnly,
                includeMovementPreview: parsed.data.includeMovementPreview,
                previewLimit: parsed.data.previewLimit,
            }, req.correlationId);
            res.status(summary.status === 'partial' ? 207 : 200).json(summary);
        }
        catch (error) {
            if (error instanceof application_errors_1.ConcurrentExecutionError) {
                res.status(409).json({
                    error: {
                        code: error.code,
                        message: error.message,
                        details: [],
                        correlationId: req.correlationId,
                    },
                });
                return;
            }
            throw error;
        }
    };
}
exports.ServicesController = ServicesController;
