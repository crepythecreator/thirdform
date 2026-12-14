import 'reflect-metadata'
import { All, Controller, Inject, Module, NotFoundException, Req, Res } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { createLearningHandler } from './learning.mjs'
import { createOwnerHandler } from './owner.mjs'
import { createOperationsHandler } from './operations.mjs'
import { serveSite } from './site.mjs'

function apiFeature(prefix, createHandler) {
  const service = Symbol(prefix)
  class ApiController {
    constructor(api) { this.api = api }

    dispatch(request, response) {
      return this.api.handle(request, response, () => { throw new NotFoundException() })
    }
  }

  Controller(prefix)(ApiController)
  Inject(service)(ApiController, undefined, 0)
  Req()(ApiController.prototype, 'dispatch', 0)
  Res()(ApiController.prototype, 'dispatch', 1)
  All(':endpoint')(ApiController.prototype, 'dispatch', Object.getOwnPropertyDescriptor(ApiController.prototype, 'dispatch'))

  class FeatureModule {}
  Module({
    controllers: [ApiController],
    providers: [{
      provide: service,
      useFactory() {
        const handle = createHandler()
        return { handle, onModuleDestroy: handle.close }
      },
    }],
  })(FeatureModule)
  return FeatureModule
}

const LearningModule = apiFeature('api/learning', createLearningHandler)
const OwnerModule = apiFeature('api/owner', createOwnerHandler)
const OperationsModule = apiFeature('api/owner/operations', createOperationsHandler)

class WebsiteController {
  async dispatch(request, response) {
    try {
      await serveSite(request, response)
    } catch (error) {
      if (!(error instanceof URIError)) throw error
      response.writeHead(400).end()
    }
  }
}

Controller()(WebsiteController)
Req()(WebsiteController.prototype, 'dispatch', 0)
Res()(WebsiteController.prototype, 'dispatch', 1)
All('{*path}')(WebsiteController.prototype, 'dispatch', Object.getOwnPropertyDescriptor(WebsiteController.prototype, 'dispatch'))

export async function createNestApp({ site = false } = {}) {
  class AppModule {}
  // Imported Nest modules register after root controllers, so keep the SPA fallback last.
  class WebsiteModule {}
  Module({ controllers: [WebsiteController] })(WebsiteModule)
  Module({ imports: [LearningModule, OwnerModule, OperationsModule, ...(site ? [WebsiteModule] : [])] })(AppModule)
  // API services enforce their own request-size limits against the original body stream.
  const app = await NestFactory.create(AppModule, { bodyParser: false, logger: ['error', 'warn'], abortOnError: false })
  app.getHttpAdapter().getInstance().disable('x-powered-by')
  await app.init()
  return app
}

export async function mountNestApi(server) {
  const app = await createNestApp()
  const express = app.getHttpAdapter().getInstance()
  server.middlewares.use((request, response, next) => {
    if (!request.url?.startsWith('/api/')) return next()
    express(request, response, next)
  })
  server.httpServer?.once('close', () => { void app.close() })
}
