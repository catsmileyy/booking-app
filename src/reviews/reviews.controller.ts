import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { UpdateReviewDto } from './dto/update-review.dto.js';
import { CurrentUser, Public } from '@nestjs/authentication';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { ReviewResponseDto } from './dto/review-response.dto.js';

@ApiTags('Reviews')
@Controller()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('services/:serviceId/reviews')
  @Public()
  @ApiOperation({ summary: 'List reviews for a service' })
  @ApiParam({ name: 'serviceId', type: Number, example: 1 })
  @ApiOkResponse({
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
  })
  findByService(@Param('serviceId', new ParseIntPipe()) serviceId: number) {
    return this.reviewsService.findByServiceId(serviceId);
  }

  @Post('services/:serviceId/reviews')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Create a review',
    description: 'The authenticated user becomes the review author.',
  })
  @ApiParam({ name: 'serviceId', type: Number, example: 1 })
  @ApiCreatedResponse({
    type: ReviewResponseDto,
    example: {
      id: 1,
      serviceId: 1,
      authorId: 7,
      authorName: 'Jordan Customer',
      rating: 5,
      comment: 'The room was clean and comfortable.',
    },
  })
  create(
    @Param('serviceId', new ParseIntPipe()) serviceId: number,
    @Body() body: CreateReviewDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviewsService.create(serviceId, body, user.id);
  }

  @Get('reviews/:id')
  @Public()
  @ApiOperation({ summary: 'Get a review' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({
    type: ReviewResponseDto,
    example: {
      id: 1,
      serviceId: 1,
      authorId: 7,
      authorName: 'Jordan Customer',
      rating: 5,
      comment: 'The room was clean and comfortable.',
    },
  })
  findOne(@Param('id', new ParseIntPipe()) id: number) {
    return this.reviewsService.findOne(id);
  }

  @Put('reviews/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Replace a review',
    description: 'Only the review author may update it.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({
    type: ReviewResponseDto,
    example: {
      id: 1,
      serviceId: 1,
      authorId: 7,
      authorName: 'Jordan Customer',
      rating: 5,
      comment: 'The room was clean and comfortable.',
    },
  })
  replace(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() body: CreateReviewDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviewsService.replace(id, body, user);
  }

  @Patch('reviews/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Update review fields',
    description: 'Only the review author may update it.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({
    type: ReviewResponseDto,
    example: {
      id: 1,
      serviceId: 1,
      authorId: 7,
      authorName: 'Jordan Customer',
      rating: 5,
      comment: 'The room was clean and comfortable.',
    },
  })
  update(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() body: UpdateReviewDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviewsService.update(id, body, user);
  }

  @Delete('reviews/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Delete a review',
    description: 'Only the review author may delete it.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiNoContentResponse({ description: 'Review deleted.' })
  async remove(
    @Param('id', new ParseIntPipe()) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    await this.reviewsService.remove(id, user);
  }
}
