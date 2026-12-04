import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ServicesService } from './services.service.js';
import { Public } from '@nestjs/authentication';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ServiceResponseDto } from './dto/service-response.dto.js';

@ApiTags('Services')
@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'List generic services' })
  @ApiOkResponse({
    type: ServiceResponseDto,
    isArray: true,
    example: [{ id: 1, name: 'Meeting room', capacity: 8, price: 45 }],
  })
  findAll() {
    return this.servicesService.findAll();
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get a generic service' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({
    type: ServiceResponseDto,
    example: { id: 1, name: 'Meeting room', capacity: 8, price: 45 },
  })
  findOne(@Param('id', new ParseIntPipe()) id: number) {
    return this.servicesService.findOne(id);
  }
}
