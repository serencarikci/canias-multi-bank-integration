"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const services_controller_1 = require("../src/http/controllers/servicesController");
const services_1 = require("../src/services");
const security_middleware_1 = require("../src/http/middleware/securityMiddleware");
const error_middleware_1 = require("../src/http/middleware/errorMiddleware");
const express_1 = __importDefault(require("express"));
const supertest_1 = __importDefault(require("supertest"));
const load_config_1 = require("../config/loadConfig");
const node_path_1 = __importDefault(require("node:path"));
const processing_run_service_1 = require("../src/application/processingRunService");
const application_errors_1 = require("../src/domain/applicationErrors");
describe('controllers and security middleware', () => {
    const config = (0, load_config_1.loadAppConfig)({
        ...process.env,
        BANK_CONFIG_PATH: node_path_1.default.resolve(__dirname, 'testFixtures/banks.json'),
    });
    it('fetch controller returns 409 when running', async () => {
        const runService = new processing_run_service_1.ProcessingRunService();
        runService.tryAcquire();
        const services = new services_1.IntegrationServices({
            config,
            useCase: { execute: jest.fn() },
            runService,
        });
        const controller = new services_controller_1.ServicesController(services);
        const status = jest.fn().mockReturnValue({ json: jest.fn() });
        const req = { body: {}, correlationId: 'x' };
        const res = { status, json: jest.fn() };
        await controller.fetchMovements(req, res);
        expect(status).toHaveBeenCalledWith(409);
        runService.release('x', false);
    });
    it('fetch controller rejects unknown bank network', async () => {
        const services = new services_1.IntegrationServices({
            config,
            useCase: { execute: jest.fn() },
            runService: new processing_run_service_1.ProcessingRunService(),
        });
        const controller = new services_controller_1.ServicesController(services);
        const req = { body: { bank: 'ZIRAAT', networkId: '999' }, correlationId: 'x' };
        await expect(controller.fetchMovements(req, { status: jest.fn(), json: jest.fn() })).rejects.toBeInstanceOf(application_errors_1.ValidationError);
    });
    it('api key middleware accepts valid key', () => {
        const cfg = { ...config, apiKeyEnabled: true, apiKey: 'secret' };
        const mw = (0, security_middleware_1.apiKeyMiddleware)(cfg);
        const next = jest.fn();
        mw({ header: () => 'secret' }, {}, next);
        expect(next).toHaveBeenCalled();
    });
    it('error handler returns 500 for unknown errors', async () => {
        const app = (0, express_1.default)();
        app.get('/err', () => {
            throw new Error('boom');
        });
        app.use((0, error_middleware_1.errorHandler)({ ...config, nodeEnv: 'production' }));
        const res = await (0, supertest_1.default)(app).get('/err');
        expect(res.status).toBe(500);
    });
});
