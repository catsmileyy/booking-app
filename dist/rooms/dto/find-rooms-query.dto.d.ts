export declare enum RoomSortField {
    NAME = "name",
    CAPACITY = "capacity",
    HOURLY_RATE = "hourlyRate",
    CREATED_AT = "createdAt"
}
export declare enum SortDirection {
    ASC = "ASC",
    DESC = "DESC"
}
export declare class FindRoomsQueryDto {
    search?: string;
    minCapacity?: number;
    maxCapacity?: number;
    minHourlyRate?: number;
    maxHourlyRate?: number;
    amenity?: string;
    page: number;
    pageSize: number;
    sortBy: RoomSortField;
    sortOrder: SortDirection;
}
