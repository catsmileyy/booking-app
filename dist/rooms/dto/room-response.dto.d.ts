export declare class RoomResponseDto {
    id: number;
    name: string;
    description: string;
    capacity: number;
    amenities: string[];
    hourlyRate: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare class RoomListResponseDto {
    data: RoomResponseDto[];
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
}
export declare class RoomAvailabilityIntervalDto {
    startAt: string;
    endAt: string;
}
