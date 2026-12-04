import { Injectable, NotFoundException } from '@nestjs/common';

export type Service = {
    id: number;
    name: string;
    capacity: number;
    price: number;
};

@Injectable()
export class ServicesService {
    private readonly services: Service[] = [
        {
            id: 1,
            name: 'Spa 60 phút',
            capacity: 4,
            price: 350000,
        },
        {
            id: 2,
            name: 'Gym theo buổi',
            capacity: 20,
            price: 80000,
        },
    ];

    findAll(): Service[] {
        return this.services;
    }

    findOne(id: number): Service {
        const service = this.services.find((service) => service.id === id);
        if (!service) {
            throw new NotFoundException(`Service with ID ${id} not found`);
        }
        return service;
    }

    exists(id: number): boolean {
        return this.services.some((service) => service.id === id);
    }
}
