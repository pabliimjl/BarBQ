import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

type CarpetaImagen = 'perfiles' | 'publicaciones';

const NOMBRE_BUCKET = 'imagenes';
const TIPOS_IMAGEN: Record<string, { extension: string; contenido: string }> = {
  'image/jpeg': { extension: '.jpg', contenido: 'image/jpeg' },
  'image/png': { extension: '.png', contenido: 'image/png' },
  'image/webp': { extension: '.webp', contenido: 'image/webp' },
};

@Injectable()
export class AlmacenamientoImagenesService {
  private readonly logger = new Logger(AlmacenamientoImagenesService.name);
  private readonly urlProyecto: string | undefined;
  private readonly bucket: string;
  private cliente: SupabaseClient | null = null;

  constructor(private readonly configuracion: ConfigService) {
    this.urlProyecto = this.configuracion.get<string>('SUPABASE_URL');
    this.bucket =
      this.configuracion.get<string>('SUPABASE_BUCKET_IMAGENES') ??
      NOMBRE_BUCKET;
  }

  async guardarImagen(
    archivo: Express.Multer.File,
    carpeta: CarpetaImagen,
  ): Promise<string> {
    const tipo = TIPOS_IMAGEN[archivo.mimetype];
    if (!tipo) {
      throw new BadRequestException('La imagen debe ser JPEG, PNG o WebP.');
    }

    const ruta = `${carpeta}/${randomUUID()}${tipo.extension}`;
    const { error } = await this.obtenerCliente()
      .storage.from(this.bucket)
      .upload(ruta, archivo.buffer, {
        contentType: tipo.contenido,
        upsert: false,
      });

    if (error) {
      this.logger.error(
        `No se pudo subir la imagen a Supabase: ${error.message}`,
      );
      throw new ServiceUnavailableException(
        'No pudimos guardar la imagen en el almacenamiento.',
      );
    }

    return this.obtenerCliente().storage.from(this.bucket).getPublicUrl(ruta)
      .data.publicUrl;
  }

  async eliminarImagen(urlPublica: string): Promise<void> {
    const ruta = this.obtenerRutaPropia(urlPublica);
    if (!ruta) {
      return;
    }

    const { error } = await this.obtenerCliente()
      .storage.from(this.bucket)
      .remove([ruta]);
    if (error) {
      this.logger.error(
        `No se pudo limpiar una imagen en Supabase: ${error.message}`,
      );
      throw new ServiceUnavailableException(
        'No pudimos limpiar la imagen del almacenamiento.',
      );
    }
  }

  private obtenerCliente(): SupabaseClient {
    if (this.cliente) {
      return this.cliente;
    }
    const clave = this.configuracion.get<string>('SUPABASE_SERVICE_ROLE_KEY');
    if (!this.urlProyecto || !clave) {
      throw new ServiceUnavailableException(
        'Configura SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el entorno del backend.',
      );
    }
    this.cliente = createClient(this.urlProyecto, clave, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    return this.cliente;
  }

  private obtenerRutaPropia(urlPublica: string): string | null {
    if (!this.urlProyecto) {
      return null;
    }
    let urlProyecto: URL;
    let urlImagen: URL;
    try {
      urlProyecto = new URL(this.urlProyecto);
      urlImagen = new URL(urlPublica);
    } catch (error: unknown) {
      if (error instanceof TypeError) {
        return null;
      }
      throw error;
    }

    const prefijo = `/storage/v1/object/public/${this.bucket}/`;
    if (
      urlImagen.origin !== urlProyecto.origin ||
      !urlImagen.pathname.startsWith(prefijo)
    ) {
      return null;
    }

    const ruta = decodeURIComponent(urlImagen.pathname.slice(prefijo.length));
    if (
      !ruta ||
      ruta.split('/').some((parte) => parte === '.' || parte === '..')
    ) {
      return null;
    }
    return ruta;
  }
}
