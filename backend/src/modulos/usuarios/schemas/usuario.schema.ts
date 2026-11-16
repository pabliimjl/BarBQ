import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type UsuarioDocument = HydratedDocument<Usuario>;

@Schema({
  timestamps: { createdAt: 'fechaCreacion', updatedAt: 'fechaActualizacion' },
})
export class Usuario {
  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ required: true, trim: true })
  apellido: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  correo: string;

  @Prop({ required: true, unique: true, trim: true })
  nombreUsuario: string;

  @Prop({ required: true, select: false })
  contrasena: string;

  @Prop({ required: true, type: Date })
  fechaNacimiento: Date;

  @Prop({ required: true, trim: true })
  descripcionBreve: string;

  @Prop({ required: true })
  urlImagenPerfil: string;

  @Prop({
    required: true,
    enum: ['usuario', 'administrador'],
    default: 'usuario',
  })
  perfil: 'usuario' | 'administrador';

  @Prop({ type: Boolean, default: true })
  estaActivo: boolean;

  @Prop({ type: [Types.ObjectId], ref: 'Publicacion', default: [] })
  publicacionesGuardadas: Types.ObjectId[];
}

export const UsuarioSchema = SchemaFactory.createForClass(Usuario);
