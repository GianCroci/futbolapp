# Mi perfil

La pestaña **Mi perfil** muestra los datos de inicio de sesión, el proveedor de identidad y el plan actual. Los datos de identidad se consultan en modo lectura.

Para cuentas con correo y contraseña, el botón **Solicitar enlace de cambio** pide a Auth0 el correo de recuperación. FutbolApp no recibe contraseñas ni enlaces de recuperación. El servidor obtiene el destinatario de `/userinfo` y verifica que el identificador coincide con el token validado; el navegador no puede indicar un destinatario. Se admite una solicitud por cuenta y por minuto por instancia, además del límite de Auth0.

Sin sesión, usá **Olvidé mi contraseña** en el ingreso de Auth0. Con Google u otro proveedor externo, la contraseña se administra en ese proveedor.

El servidor usa `AUTH0_CLIENT_ID` de la SPA y `AUTH0_DATABASE_CONNECTION` (por defecto, `Username-Password-Authentication`). El envío requiere que esa conexión permita el restablecimiento y que el correo de Auth0 esté configurado. Si Auth0 pide verificación visual, usá el flujo de ingreso alojado. No hace falta un token de la API de administración ni una migración de la base de FutbolApp.
