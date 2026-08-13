# Fichaje Equipo

App de control horario (entrada/salida) para equipos distribuidos.

- Next.js 14 (App Router)
- Almacenamiento en Vercel Blob (público) — ver `lib/blobStore.js`
- Desplegado en Vercel: https://fichaje-equipo.vercel.app

## Variables de entorno necesarias

El proyecto usa un Blob store de Vercel conectado con prefijo `BLOB_PUBLIC`,
por lo que el token de lectura/escritura se llama `BLOB_PUBLIC_READ_WRITE_TOKEN`
(se inyecta automáticamente al conectar el store en el dashboard de Vercel).

## Desarrollo local

```bash
npm install
npm run dev
```
