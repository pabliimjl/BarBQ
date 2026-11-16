import { createClient } from '@supabase/supabase-js';
import mongoose from 'mongoose';
import { readFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';

const configuracion = {
  urlProyecto: process.env['SUPABASE_URL'],
  clave: process.env['SUPABASE_SERVICE_ROLE_KEY'],
  uriMongo: process.env['MONGODB_URI'],
  bucket: process.env['SUPABASE_BUCKET_IMAGENES'] ?? 'imagenes',
};

const tiposPorExtension = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function validarConfiguracion() {
  const faltantes = [
    ['SUPABASE_URL', configuracion.urlProyecto],
    ['SUPABASE_SERVICE_ROLE_KEY', configuracion.clave],
    ['MONGODB_URI', configuracion.uriMongo],
  ]
    .filter(([, valor]) => !valor)
    .map(([nombre]) => nombre);

  if (faltantes.length > 0) {
    throw new Error(`Faltan variables de entorno: ${faltantes.join(', ')}`);
  }
}

function obtenerNombreArchivo(urlLocal) {
  const ruta = new URL(urlLocal, 'http://localhost').pathname;
  const prefijo = '/uploads/';
  if (!ruta.startsWith(prefijo)) {
    throw new Error('Se encontró una URL local que no pertenece a /uploads/.');
  }
  const nombre = decodeURIComponent(ruta.slice(prefijo.length));
  if (!nombre || basename(nombre) !== nombre) {
    throw new Error('La ruta local de una imagen no es válida.');
  }
  return nombre;
}

async function migrarColeccion(
  baseDatos,
  clienteSupabase,
  pluralizar,
  nombreModelo,
  campoImagen,
  carpeta,
) {
  const coleccion = baseDatos.collection(pluralizar(nombreModelo));
  const documentos = await coleccion
    .find({ [campoImagen]: { $regex: '^/uploads/' } })
    .toArray();
  let migradas = 0;

  for (const documento of documentos) {
    const urlLocal = documento[campoImagen];
    const nombreArchivo = obtenerNombreArchivo(urlLocal);
    const extension = extname(nombreArchivo).toLowerCase();
    const tipo = tiposPorExtension[extension];
    if (!tipo) {
      throw new Error(`Formato no permitido en una imagen local: ${extension}`);
    }

    const archivo = await readFile(
      join(process.cwd(), 'uploads', nombreArchivo),
    );
    const rutaBucket = `${carpeta}/${nombreArchivo}`;
    const { error } = await clienteSupabase.storage
      .from(configuracion.bucket)
      .upload(rutaBucket, archivo, { contentType: tipo, upsert: true });
    if (error) {
      throw new Error(
        `Supabase rechazó una imagen durante la migración: ${error.message}`,
      );
    }

    const urlPublica = clienteSupabase.storage
      .from(configuracion.bucket)
      .getPublicUrl(rutaBucket).data.publicUrl;
    const resultado = await coleccion.updateOne(
      { _id: documento['_id'], [campoImagen]: urlLocal },
      { $set: { [campoImagen]: urlPublica } },
    );
    if (resultado.modifiedCount === 1) {
      migradas += 1;
    }
  }

  console.log(`${nombreModelo}: ${migradas} imagen(es) migrada(s).`);
  return migradas;
}

async function migrarImagenes() {
  validarConfiguracion();
  const clienteSupabase = createClient(
    configuracion.urlProyecto,
    configuracion.clave,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  await mongoose.connect(configuracion.uriMongo);

  const baseDatos = mongoose.connection.db;
  if (!baseDatos) {
    throw new Error('No se pudo acceder a la base de datos configurada.');
  }
  const pluralizar = mongoose.pluralize();
  if (!pluralizar) {
    throw new Error(
      'No está disponible la pluralización de colecciones Mongoose.',
    );
  }

  const usuarios = await migrarColeccion(
    baseDatos,
    clienteSupabase,
    pluralizar,
    'Usuario',
    'urlImagenPerfil',
    'perfiles',
  );
  const publicaciones = await migrarColeccion(
    baseDatos,
    clienteSupabase,
    pluralizar,
    'Publicacion',
    'urlImagen',
    'publicaciones',
  );
  console.log(`Migración completada: ${usuarios + publicaciones} imagen(es).`);
}

try {
  await migrarImagenes();
} catch (error) {
  console.error(
    'La migración de imágenes falló:',
    error instanceof Error ? error.message : 'Error desconocido.',
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
