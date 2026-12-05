import { Endpoint } from 'shared/http/domain/Endpoint'
import { TransaccionSimpleController } from 'shared/contenedor/modules/simple/infraestructure/TransacccionSimpleController'
import { endpoints } from 'config/api'
import { Configuracion } from '../domain/Configuracion'

/**
 * Por defecto usa el endpoint protegido (pantalla de Configuración: leer y
 * guardar). El store global solo lee, con el endpoint público.
 */
export class ConfiguracionController extends TransaccionSimpleController<Configuracion> {
  constructor(endpoint: Endpoint = endpoints.configuraciones_generales_admin) {
    super(endpoint)
  }
}
