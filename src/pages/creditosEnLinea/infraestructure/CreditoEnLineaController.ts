import { TransaccionSimpleController } from 'shared/contenedor/modules/simple/infraestructure/TransacccionSimpleController'
import { CreditoEnLinea } from '../domain/CreditoEnLinea'
import { endpoints } from 'config/api'

export class CreditoEnLineaController extends TransaccionSimpleController<CreditoEnLinea> {
  constructor() {
    super(endpoints.creditos_en_linea)
  }
}
