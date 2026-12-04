import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { UpdateReviewDto } from './dto/update-review.dto.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
export declare class ReviewsController {
    private readonly reviewsService;
    constructor(reviewsService: ReviewsService);
    findByService(serviceId: number): import("./reviews.service.js").Review[];
    create(serviceId: number, body: CreateReviewDto, user: AuthenticatedUser): import("./reviews.service.js").Review;
    findOne(id: number): import("./reviews.service.js").Review;
    replace(id: number, body: CreateReviewDto, user: AuthenticatedUser): Promise<import("./reviews.service.js").Review>;
    update(id: number, body: UpdateReviewDto, user: AuthenticatedUser): Promise<import("./reviews.service.js").Review>;
    remove(id: number, user: AuthenticatedUser): Promise<void>;
}
