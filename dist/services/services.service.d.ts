export type Service = {
    id: number;
    name: string;
    capacity: number;
    price: number;
};
export declare class ServicesService {
    private readonly services;
    findAll(): Service[];
    findOne(id: number): Service;
    exists(id: number): boolean;
}
