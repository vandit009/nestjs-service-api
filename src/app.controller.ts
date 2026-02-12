import { Body, Controller, Delete, Get, Param, Patch, Post, Query, ParseIntPipe } from '@nestjs/common';
import { AppService } from './app.service';
import type { ServiceQueryParams } from './types/types';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { Permissions } from './auth/decorators/permissions.decorator';
import { Roles } from './auth/decorators/roles.decorator';



@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Post('services')
  @Roles('admin')
  @Permissions('services:write')
  createService(@Body() postBody: CreateServiceDto) {
    return this.appService.create(postBody.name, postBody.description, postBody.version);
  }

  @Get('services')
  @Roles('admin')
  @Permissions('services:read')
  listServices(@Query() query: ServiceQueryParams) {
    return this.appService.findAll(query);
  }

  @Get('services/:id')
  @Roles('admin')
  @Permissions('services:read')
  getService(@Param('id', ParseIntPipe) id: number) {
    return this.appService.findOne(id);
  }

  @Delete('services/:id')
  @Roles('admin')
  @Permissions('services:write')
  deleteService(@Param('id', ParseIntPipe) id: number) {
    return this.appService.delete(id);
  }

  @Patch('services/:id')
  @Roles('admin')
  @Permissions('services:write')
  updateService(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateServiceDto) {
    return this.appService.update(id, body);
  }

}
