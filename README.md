# Gestor de Sorteos Firebase

Este es un proyecto de inicio de NextJS con Firebase para gestionar sorteos.

## Configuración del Proyecto

Para que la aplicación funcione correctamente, necesitas configurar Firebase. Sigue estos pasos:

### 1. Crear un Proyecto en Firebase

Si aún no tienes un proyecto de Firebase:

1.  Ve a la [Consola de Firebase](https://console.firebase.google.com/).
2.  Haz clic en "Agregar proyecto" y sigue las instrucciones.

### 2. Configurar tu Aplicación Web en Firebase

Dentro de tu proyecto de Firebase:

1.  En el panel izquierdo, haz clic en el ícono de engranaje junto a "Descripción general del proyecto" y selecciona "Configuración del proyecto".
2.  En la pestaña "General", desplázate hacia abajo hasta la sección "Tus apps".
3.  Haz clic en el ícono **</>** (Web) para agregar una nueva aplicación web.
4.  Registra tu aplicación. Dale un apodo (ej. "Gestor de Sorteos Web"). **No** necesitas configurar Firebase Hosting en este paso si solo vas a desarrollar localmente o desplegar en otra plataforma.
5.  Después de registrar la aplicación, Firebase te proporcionará un objeto de configuración (`firebaseConfig`) con tus credenciales. Necesitarás estos valores.

    ```javascript
    const firebaseConfig = {
      apiKey: "TU_API_KEY",
      authDomain: "TU_AUTH_DOMAIN.firebaseapp.com",
      projectId: "TU_PROJECT_ID",
      storageBucket: "TU_PROJECT_ID.appspot.com", // Importante: el formato es <project-id>.appspot.com
      messagingSenderId: "TU_MESSAGING_SENDER_ID",
      appId: "TU_APP_ID",
      measurementId: "TU_MEASUREMENT_ID" // Opcional, pero presente en la config generada
    };
    ```

### 3. Configurar Variables de Entorno (Recomendado para producción)

Crea un archivo llamado `.env.local` en la raíz de tu proyecto (al mismo nivel que `package.json`). **Este archivo no debe ser subido a tu repositorio de Git.**

Copia y pega las siguientes variables en tu archivo `.env.local`, reemplazando los valores de ejemplo con tus propias credenciales de Firebase obtenidas en el paso anterior:

```env
# Firebase
NEXT_PUBLIC_FIREBASE_API_KEY="TU_API_KEY"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="TU_AUTH_DOMAIN.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="TU_PROJECT_ID"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="TU_PROJECT_ID.appspot.com" # EJEMPLO: mi-proyecto-123.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="TU_MESSAGING_SENDER_ID"
NEXT_PUBLIC_FIREBASE_APP_ID="TU_APP_ID"
# NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID="TU_MEASUREMENT_ID" # Opcional

# Google AI (Genkit) - Opcional si no usas GenAI o usas otro proveedor
# Si utilizas Genkit con Google AI, necesitarás una API Key de Google AI Studio (MakerSuite)
# https://makersuite.google.com/app/apikey
# GOOGLE_API_KEY="TU_GOOGLE_AI_API_KEY"
```

**Importante:**
*   Asegúrate de que las claves en el archivo `.env.local` comiencen con `NEXT_PUBLIC_` para que sean accesibles en el lado del cliente en Next.js.
*   Verifica que el valor de `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` siga el formato `TU_PROJECT_ID.appspot.com`. Un error común es usar `TU_PROJECT_ID.firebasestorage.app` que es incorrecto para la configuración del SDK.
*   Si estás usando Genkit con Google AI, también necesitarás configurar `GOOGLE_API_KEY` (sin `NEXT_PUBLIC_` ya que se usa en el lado del servidor).
*   **Reinicia tu servidor de desarrollo** (`npm run dev` o similar) después de crear o modificar el archivo `.env.local` para que los cambios surtan efecto.
*   Actualmente, para facilitar la depuración, la configuración de Firebase está incrustada en `src/lib/firebase.ts`. **Recuerda volver a usar las variables de entorno para producción.**

### 4. Configurar Autenticación en Firebase

Para que el inicio de sesión y otras funciones de autenticación funcionen correctamente:

1.  **Habilitar Proveedores de Inicio de Sesión**:
    *   En la Consola de Firebase, ve a "Authentication" (Autenticación) en el panel izquierdo.
    *   Ve a la pestaña "Sign-in method" (Método de inicio de sesión).
    *   Haz clic en el proveedor que deseas habilitar (ej. "Google") y habilítalo. Asegúrate de seleccionar una dirección de correo electrónico de soporte del proyecto si se te solicita.

2.  **Verificar Dominios Autorizados**:
    *   En la misma sección de "Authentication", ve a la pestaña "Settings" (Configuración).
    *   En la sección "Dominios autorizados", asegúrate de que los dominios desde los cuales tu aplicación se ejecutará estén en la lista.
    *   Para desarrollo local, `localhost` generalmente se agrega por defecto al crear una app web. Si no está, añádelo.
    *   Si estás usando Firebase Studio o un entorno de desarrollo en la nube similar, añade el dominio específico que te proporciona (ej. `[ID-UNICO].firebasestudio.com` o `[CLUSTER-ID].cloudworkstations.dev`).
    *   Si despliegas tu aplicación en un dominio público (ej. `tusorteo.com` o una URL de Vercel/Netlify), ese dominio también debe estar en esta lista.
    *   Errores comunes como `auth/configuration-not-found` o `auth/unauthorized-domain` ocurren si el dominio no está autorizado.

### 5. Configurar Reglas de Firestore y Storage (e Índices)

**Reglas de Seguridad:**
Si vas a utilizar Firestore (base de datos) o Storage (almacenamiento de archivos), asegúrate de configurar las reglas de seguridad adecuadas en la Consola de Firebase para permitir el acceso. Para desarrollo inicial, puedes usar reglas permisivas, pero **asegúrate de proteger tus datos con reglas más específicas antes de pasar a producción.**

**Ejemplo de reglas de Firestore (para desarrollo, permite leer/escribir a usuarios autenticados):**
Ve a tu Consola de Firebase -> Firestore Database -> Pestaña "Reglas". Reemplaza el contenido con:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Permite leer y escribir en cualquier documento si el usuario está autenticado
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```
Haz clic en "Publicar".

**Ejemplo de reglas de Storage (para desarrollo, permite leer/escribir a usuarios autenticados):**
Ve a tu Consola de Firebase -> Storage -> Pestaña "Reglas". Reemplaza el contenido con:
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Permite leer y escribir cualquier archivo si el usuario está autenticado
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```
Haz clic en "Publicar".

**Importante: Índices de Firestore**
Ciertas consultas en la aplicación requieren índices compuestos en Firestore para funcionar eficientemente y evitar errores como `failed-precondition`. Si ves errores de este tipo en la consola del servidor o del navegador, Firebase usualmente proveerá un enlace directo para crear el índice necesario.

Un índice crucial para esta aplicación es en la colección `lotteryNumbers`:
*   **Colección**: `lotteryNumbers`
*   **Campos**:
    1.  `lotteryId` (Ascendente)
    2.  `numberValue` (Ascendente)
*   **Propósito de la consulta**: Principalmente para buscar un número específico dentro de un sorteo (`where("lotteryId", "==", id).where("numberValue", "==", num)`) y para listar los números de un sorteo ordenados (`where("lotteryId", "==", id).orderBy("numberValue", "asc")`).

Puedes crear este índice yendo a tu Consola de Firebase -> Firestore Database -> Pestaña "Índices" -> Crear índice (o Índice compuesto). Sigue las instrucciones y asegúrate de que el índice esté completamente "Habilitado" (Enabled) antes de reintentar las operaciones que causaban el error (puede tardar unos minutos).

## Ejecutar la Aplicación

Una vez que hayas configurado tus variables de entorno (si aplica) y los ajustes en la consola de Firebase (autenticación, dominios, reglas, índices):

1.  **Instala las dependencias:**
    ```bash
    npm install
    # o
    yarn install
    # o
    pnpm install
    ```

2.  **Ejecuta el servidor de desarrollo:**
    ```bash
    npm run dev
    # o
    yarn dev
    # o
    pnpm dev
    ```
    La aplicación debería estar disponible en `http://localhost:9002` (o el puerto que hayas configurado).

3.  **(Opcional) Ejecutar Genkit (si usas GenAI):**
    Si estás utilizando funcionalidades de GenAI a través de Genkit, necesitarás ejecutar el servidor de Genkit en un terminal separado:
    ```bash
    npm run genkit:dev
    # o si quieres que se reinicie automáticamente con los cambios:
    npm run genkit:watch
    ```

Ahora deberías poder acceder a la aplicación y la autenticación con Firebase debería funcionar correctamente. Si encuentras errores, verifica:
*   Que las variables de entorno en `.env.local` (si las usas) sean correctas y coincidan con las de tu proyecto de Firebase. Si usas la configuración incrustada en `src/lib/firebase.ts`, verifica esos valores.
*   Que hayas reiniciado el servidor de desarrollo después de crear o modificar el archivo `.env.local` (si aplica).
*   Que los dominios relevantes estén en la lista de "Dominios autorizados" en la configuración de autenticación de Firebase.
*   Que los proveedores de inicio de sesión (ej. Google) estén habilitados en Firebase.
*   **Que las reglas de Firestore y Storage estén configuradas para permitir las operaciones necesarias (ver sección "Reglas de Firestore y Storage").**
*   Que los índices necesarios de Firestore estén creados y habilitados (ver sección "Índices de Firestore").
*   Revisa la consola del navegador y del servidor para mensajes de error específicos.
```