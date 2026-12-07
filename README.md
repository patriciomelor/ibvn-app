<div align="center">
  <img src="public/favicon.png" alt="IBVN Logo" width="120" style="border-radius: 20px; box-shadow: 0 4px 14px 0 rgba(0,0,0,0.1);" />
  
  <br />
  <br />
  
  # 📱 IBVN App 
  
  **Aplicación Oficial de la Iglesia Bautista Vida Nueva**
  
  [![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
  [![Vite](https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E)](https://vitejs.dev/)
  [![Supabase](https://img.shields.io/badge/Supabase-181818?style=for-the-badge&logo=supabase&logoColor=3ECF8E)](https://supabase.io/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
  [![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](#)
</div>

---

<br />

## 📖 Descripción del Proyecto

**IBVN App** es una plataforma integral (Progressive Web App) diseñada para la comunidad de la Iglesia Bautista Vida Nueva. Proporciona herramientas tanto para los miembros (devocionales, recursos, calendario) como para la administración pastoral (gestión de miembros, CRM espiritual, ministerios).

---

## ✨ Funcionalidades Principales

<div style="background-color: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 20px;">

### 👤 Para la Congregación (Usuarios)
- **Devocionales Semanales**: Reflexiones diarias con modo de lectura inmersiva.
- **Registro y Perfil Personal**: Gestión de datos de contacto, foto de perfil (avatar) y estado espiritual.
- **Preferencias Inteligentes**: Modo claro/oscuro y Opt-in de notificaciones por WhatsApp.
- **Instalable (PWA)**: Se puede instalar en iOS y Android como una app nativa, directamente desde el navegador.

### 🛡️ Para Administración Pastoral (Admin)
- **CRM Pastoral Avanzado**: Seguimiento detallado del estado espiritual de cada miembro.
- **Dashboard de Alertas**: Identificación de miembros inactivos o que requieren seguimiento.
- **Generador IA (Opcional)**: Transcripción de audios de sermones.
- **Gestión de Visibilidad**: Control para activar/ocultar módulos (Misiones, Escuela, Actividades) sin afectar el backend.
- **Gestión de Ministerios y Células**: Asignación de roles y responsabilidades.

</div>

---

## 🚀 Tecnologías

Este proyecto está construido con un stack moderno y escalable:

- **Frontend**: [React 18](https://react.dev/) + [Vite](https://vitejs.dev/)
- **Estilos**: [Tailwind CSS](https://tailwindcss.com/) (Glassmorphism & diseño responsivo)
- **Iconografía**: [Lucide React](https://lucide.dev/)
- **Backend as a Service**: [Supabase](https://supabase.com/) (PostgreSQL, Auth, Storage)
- **PWA**: `vite-plugin-pwa` para Service Workers y manifiesto dinámico.
- **Hosting**: [Vercel](https://vercel.com/) (Recomendado)

---

## 🛠️ Instalación y Desarrollo Local

### 1. Clonar el repositorio
```bash
git clone https://github.com/tu-usuario/ibvn-app.git
cd ibvn-app
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar variables de entorno
Crea un archivo `.env` en la raíz del proyecto basándote en el ejemplo:
```env
VITE_SUPABASE_URL=tu_supabase_url
VITE_SUPABASE_ANON_KEY=tu_supabase_anon_key
```

### 4. Ejecutar entorno de desarrollo
```bash
npm run dev
```
La aplicación estará disponible en `http://localhost:5173`.

### Enlaces de autenticación

En Supabase, configura **Authentication → URL Configuration** con el dominio publicado de la app como `Site URL` y agrega como `Redirect URLs`:

- `https://<dominio-de-la-app>/login`
- `https://<dominio-de-la-app>/reset-password`
- `http://localhost:5173/login`
- `http://localhost:5173/reset-password`

Los enlaces mágicos y de registro vuelven a `/login`; la recuperación de contraseña vuelve a `/reset-password`.
Las contraseñas deben tener entre 8 y 12 caracteres, al menos una mayúscula y un carácter especial. Configura la política de contraseña de Supabase con estos mismos requisitos.

### Envío de correos de autenticación con SendGrid

Para aumentar la capacidad de envío de los correos de autenticación, configura SendGrid como SMTP personalizado en **Supabase → Authentication → SMTP Settings**:

- Host: `smtp.sendgrid.net`
- Puerto: `587` (TLS/STARTTLS)
- Usuario: `apikey`
- Contraseña: una API key de SendGrid con permiso de envío de correo
- Remitente: una dirección verificada en SendGrid

Verifica primero el remitente o dominio en SendGrid. Guarda la API key únicamente en la configuración SMTP de Supabase; no la incluyas en el frontend, en variables `VITE_*` ni en el repositorio. La aplicación seguirá solicitando los enlaces de recuperación y de inicio de sesión a Supabase, que los entregará mediante el SMTP configurado.

### Registro de cuentas sin límite SMTP y gestión de usuarios

- El registro de cuentas usa el endpoint serverless `/api/register` con `SUPABASE_SERVICE_ROLE_KEY` para confirmar cuentas automáticamente sin consumir el límite de 2 correos/hora del SMTP por defecto de Supabase, e inicia sesión de inmediato.
- Ejecuta `database/supabase_migration_mvp14_racha_y_eliminacion_usuarios.sql` en Supabase para habilitar el ajuste de visualización de la racha.
- Configura `SUPABASE_SERVICE_ROLE_KEY` en las variables de entorno del servidor de Vercel (requerida para `/api/register`, `/api/delete-user`, `/api/my-data` y `/api/delete-my-account`); nunca la expongas como una variable `VITE_`.
- Ejecuta `database/supabase_migration_mvp16_ley_21719_privacidad.sql` en Supabase para habilitar el registro trazable de consentimientos, la bitácora de privacidad y el refuerzo de políticas RLS (protección de teléfonos y datos personales conforme a la Ley N° 21.719 de Chile).
- Ejecuta `database/supabase_migration_mvp17_actividades_mapa_notificaciones.sql` en Supabase para habilitar categorías de actividades, localidad/dirección/comuna, coordenadas en mapa, líder responsable y notificaciones PWA en vivo (`app_notifications`).
- Ejecuta `database/supabase_migration_mvp18_fix_devocional_journal.sql` en Supabase para limpiar sobrecargas antiguas de `completar_devocional` (`PGRST203`) y garantizar el guardado completo de gratitud, oración y acción diaria.
- Opcional: si muchos usuarios utilizan **enlace mágico** o **recuperación de contraseña**, configura un servidor **SMTP personalizado** (por ejemplo, Resend o Brevo) en Supabase (`Authentication → SMTP Settings`) para evitar el límite de 2 correos/hora en esos correos.

---

## 🗄️ Base de Datos (Supabase)

Para desplegar la base de datos, ejecuta las migraciones SQL en el editor de tu proyecto Supabase:

1. Ejecuta `supabase_schema.sql` (Crea la estructura base).
2. Ejecuta `supabase_migration_mvpX.sql` de forma secuencial (para actualizaciones posteriores).
3. Asegúrate de ejecutar el último script para storage de avatares: `supabase_migration_mvp5_whatsapp.sql`.

---

<div align="center">
  <p>Desarrollado con ❤️ para IBVN.</p>
</div>
