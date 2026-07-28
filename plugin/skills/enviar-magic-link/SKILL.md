---
name: enviar-magic-link
description: Envía un link de acceso al portal de un propietario. Usalo cuando la usuaria diga "mandale el link a Juan", "acceso al portal para X", "invitar a propietario", "que fulano vea su cartola".
---

1. Si no tenés el email del propietario, primero listalos con `listar_propietarios`.
2. Confirmá con la usuaria a cuál mandar el link.
3. Llamá `enviar_magic_link_propietario` con el email.

El propietario recibirá un email de `hola@viacalopropiedades.cl` con un link válido por 30 minutos. Al hacer clic entra a `/portal-propietario/dashboard` sin contraseña.

Si el envío falla porque el dominio no está verificado en Resend, avisá a la usuaria que necesita completar la verificación del dominio primero (settings de Resend).
