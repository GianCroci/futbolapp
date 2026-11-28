# Propuesta freemium de FutbolApp

## Primera etapa: cupos sin cobro

Cada cuenta empieza en Gratis. La mesa de trabajo muestra el plan y cuántos planteles propios usa. El servidor aplica el límite al crear, incluso si llegan dos solicitudes a la vez. Las cuentas que ya superan el cupo conservan sus planteles y pueden seguir editándolos; crear otro requiere cupo disponible. Esta política también aplica a las bajas manuales de plan.

Tras aplicar `npm run db:migrate -w packages/server` y regenerar Prisma, quien administra la base puede asignar planes por correo exacto. Ejemplo: `npm run plan:set -w packages/server -- usuario@example.com SILVER`. Los valores admitidos son `FREE`, `SILVER` y `GOLD`. No hay cambio de plan por parte del usuario ni integración de pagos en esta etapa.

## Etapa futura: suscripciones

Para un lanzamiento en Argentina: suscripciones mensuales en ARS, con Mercado Pago como primer proveedor. El plan pertenece a la cuenta que administra y paga los planteles. Entrenamientos, fixture, formaciones y colaboración mantienen las mismas funciones en los tres planes para esta primera versión.

| Plan | Cantidad de planteles propios | Cupo total |
| --- | ---: | ---: |
| Gratis | 0 a 1 | 1 |
| Silver | 2 a 3 | 3 |
| Gold | 4 a 5 | 5 |

Los cupos son totales y no se acumulan. El segundo plantel requiere como mínimo Silver; el cuarto, Gold. Gold no permite crear un sexto. Una cuenta puede contratar un plan superior antes de usar todos sus cupos. Cada `Team` existente cuenta como un plantel propio. Los equipos donde el usuario participa por invitación no consumen cupo: cuentan para el propietario. Si un club necesita una sede con varios planteles, se puede modelar la agrupación más adelante sin cambiar qué se cuenta.

## Cobro y ciclo de vida

- Mostrar plan, planteles usados, precio mensual y próxima renovación en «Plan y facturación». Al intentar crear un plantel adicional, ofrecer el plan correspondiente. Gratis no requiere medio de pago.
- Usar el checkout alojado de [Suscripciones de Mercado Pago](https://www.mercadopago.com.ar/developers/es/docs/subscriptions/integration-configuration/subscription-no-associated-plan/pending-payments). El servidor crea la suscripción con una referencia interna, precio y moneda definidos por FutbolApp. El usuario completa la autorización en Mercado Pago. FutbolApp no recibe ni almacena datos de tarjeta.
- El regreso del checkout muestra «Estamos verificando tu pago». Para habilitar un plan pago, validar la notificación y consultar el pago real en Mercado Pago. Verificar referencia, cuenta receptora, importe, moneda y estado aprobado; la autorización de la suscripción por sí sola no equivale a una cuota pagada. Procesar eventos repetidos o fuera de orden sin extender dos veces el acceso y reconciliar los eventos que no lleguen. Referencia: [notificaciones de suscripciones](https://www.mercadopago.com.ar/developers/en/docs/zero-dollar-auth/additional-content/your-integrations/notifications/additional-info).
- Cancelar detiene la renovación y conserva el plan hasta el fin del período pagado. Si vence o baja el plan, conservar todos los datos, permitir al propietario elegir qué planteles quedan editables y dejar el excedente en modo lectura también para colaboradores. Evitar quitar acceso a cuentas existentes en el lanzamiento: dar un período de transición antes de exigir cupos. La política para reembolsos, rechazos y contracargos se valida antes de producción.
- Confirmar en la cuenta comercial las [comisiones y plazos de acreditación](https://www.mercadopago.com.ar/herramientas-para-vender/suscripciones?code=KMJXX) antes de fijar precios. Una transferencia con verificación manual puede servir para un piloto con pocos clubes; no automatiza renovaciones ni conciliación.

## Implementación propuesta

1. Separar permisos de uso de la suscripción externa: catálogo de planes, historial de suscripción/pagos y derecho de acceso con vigencia. Usar el identificador interno del usuario como titular y no su correo de Auth0.
2. Contar `Team.userId` y aplicar el límite al crear un plantel en el servidor, con una operación atómica que impida superar el cupo con solicitudes simultáneas. Para degradaciones, aplicar modo lectura en todas las rutas que escriban datos de los planteles excedentes, incluidas las de entrenamientos compartidos.
3. Agregar pantalla de planes, checkout en modo prueba y receptor público HTTPS de notificaciones. Probar alta, primer cobro, renovación, rechazo, cancelación, cambios de plan y notificaciones duplicadas. Los cambios entre planes no deben dejar dos suscripciones cobrando en paralelo.
4. Antes de habilitar cobros reales, definir el precio Silver y Gold en ARS, la cuenta comercial receptora y el tratamiento de cuentas existentes. Primero probar el ciclo completo sin dinero real.
