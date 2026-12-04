var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ServicesService } from './services.service.js';
import { Public } from '@nestjs/authentication';
import { ApiOkResponse, ApiOperation, ApiParam, ApiTags, } from '@nestjs/swagger';
import { ServiceResponseDto } from './dto/service-response.dto.js';
let ServicesController = class ServicesController {
    servicesService;
    constructor(servicesService) {
        this.servicesService = servicesService;
    }
    findAll() {
        return this.servicesService.findAll();
    }
    findOne(id) {
        return this.servicesService.findOne(id);
    }
};
__decorate([
    Get(),
    Public(),
    ApiOperation({ summary: 'List generic services' }),
    ApiOkResponse({
        type: ServiceResponseDto,
        isArray: true,
        example: [{ id: 1, name: 'Meeting room', capacity: 8, price: 45 }],
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ServicesController.prototype, "findAll", null);
__decorate([
    Get(':id'),
    Public(),
    ApiOperation({ summary: 'Get a generic service' }),
    ApiParam({ name: 'id', type: Number, example: 1 }),
    ApiOkResponse({
        type: ServiceResponseDto,
        example: { id: 1, name: 'Meeting room', capacity: 8, price: 45 },
    }),
    __param(0, Param('id', new ParseIntPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], ServicesController.prototype, "findOne", null);
ServicesController = __decorate([
    ApiTags('Services'),
    Controller('services'),
    __metadata("design:paramtypes", [ServicesService])
], ServicesController);
export { ServicesController };
//# sourceMappingURL=services.controller.js.map