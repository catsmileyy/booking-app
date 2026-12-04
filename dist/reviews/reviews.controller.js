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
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Put, } from '@nestjs/common';
import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { UpdateReviewDto } from './dto/update-review.dto.js';
import { CurrentUser, Public } from '@nestjs/authentication';
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags, } from '@nestjs/swagger';
import { ReviewResponseDto } from './dto/review-response.dto.js';
let ReviewsController = class ReviewsController {
    reviewsService;
    constructor(reviewsService) {
        this.reviewsService = reviewsService;
    }
    findByService(serviceId) {
        return this.reviewsService.findByServiceId(serviceId);
    }
    create(serviceId, body, user) {
        return this.reviewsService.create(serviceId, body, user.id);
    }
    findOne(id) {
        return this.reviewsService.findOne(id);
    }
    replace(id, body, user) {
        return this.reviewsService.replace(id, body, user);
    }
    update(id, body, user) {
        return this.reviewsService.update(id, body, user);
    }
    async remove(id, user) {
        await this.reviewsService.remove(id, user);
    }
};
__decorate([
    Get('services/:serviceId/reviews'),
    Public(),
    ApiOperation({ summary: 'List reviews for a service' }),
    ApiParam({ name: 'serviceId', type: Number, example: 1 }),
    ApiOkResponse({
        type: ReviewResponseDto,
        isArray: true,
        example: [
            {
                id: 1,
                serviceId: 1,
                authorId: 7,
                authorName: 'Jordan Customer',
                rating: 5,
                comment: 'The room was clean and comfortable.',
            },
        ],
    }),
    __param(0, Param('serviceId', new ParseIntPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], ReviewsController.prototype, "findByService", null);
__decorate([
    Post('services/:serviceId/reviews'),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Create a review',
        description: 'The authenticated user becomes the review author.',
    }),
    ApiParam({ name: 'serviceId', type: Number, example: 1 }),
    ApiCreatedResponse({
        type: ReviewResponseDto,
        example: {
            id: 1,
            serviceId: 1,
            authorId: 7,
            authorName: 'Jordan Customer',
            rating: 5,
            comment: 'The room was clean and comfortable.',
        },
    }),
    __param(0, Param('serviceId', new ParseIntPipe())),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, CreateReviewDto, Object]),
    __metadata("design:returntype", void 0)
], ReviewsController.prototype, "create", null);
__decorate([
    Get('reviews/:id'),
    Public(),
    ApiOperation({ summary: 'Get a review' }),
    ApiParam({ name: 'id', type: Number, example: 1 }),
    ApiOkResponse({
        type: ReviewResponseDto,
        example: {
            id: 1,
            serviceId: 1,
            authorId: 7,
            authorName: 'Jordan Customer',
            rating: 5,
            comment: 'The room was clean and comfortable.',
        },
    }),
    __param(0, Param('id', new ParseIntPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], ReviewsController.prototype, "findOne", null);
__decorate([
    Put('reviews/:id'),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Replace a review',
        description: 'Only the review author may update it.',
    }),
    ApiParam({ name: 'id', type: Number, example: 1 }),
    ApiOkResponse({
        type: ReviewResponseDto,
        example: {
            id: 1,
            serviceId: 1,
            authorId: 7,
            authorName: 'Jordan Customer',
            rating: 5,
            comment: 'The room was clean and comfortable.',
        },
    }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, CreateReviewDto, Object]),
    __metadata("design:returntype", void 0)
], ReviewsController.prototype, "replace", null);
__decorate([
    Patch('reviews/:id'),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Update review fields',
        description: 'Only the review author may update it.',
    }),
    ApiParam({ name: 'id', type: Number, example: 1 }),
    ApiOkResponse({
        type: ReviewResponseDto,
        example: {
            id: 1,
            serviceId: 1,
            authorId: 7,
            authorName: 'Jordan Customer',
            rating: 5,
            comment: 'The room was clean and comfortable.',
        },
    }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdateReviewDto, Object]),
    __metadata("design:returntype", void 0)
], ReviewsController.prototype, "update", null);
__decorate([
    Delete('reviews/:id'),
    HttpCode(HttpStatus.NO_CONTENT),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Delete a review',
        description: 'Only the review author may delete it.',
    }),
    ApiParam({ name: 'id', type: Number, example: 1 }),
    ApiNoContentResponse({ description: 'Review deleted.' }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], ReviewsController.prototype, "remove", null);
ReviewsController = __decorate([
    ApiTags('Reviews'),
    Controller(),
    __metadata("design:paramtypes", [ReviewsService])
], ReviewsController);
export { ReviewsController };
//# sourceMappingURL=reviews.controller.js.map