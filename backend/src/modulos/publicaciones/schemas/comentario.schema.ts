import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ComentarioDocument = HydratedDocument<Comentario>;

@Schema({
  timestamps: { createdAt: 'fechaCreacion', updatedAt: 'fechaActualizacion' },
})
export class Comentario {
  @Prop({ required: true, trim: true, maxlength: 2000 })
  mensaje: string;

  @Prop({ type: Types.ObjectId, ref: 'Usuario', required: true })
  autor: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Publicacion', required: true })
  publicacion: Types.ObjectId;

  @Prop({ type: Boolean, default: false })
  modificado: boolean;

  @Prop({ type: Boolean, default: true })
  estaActivo: boolean;
}

export const ComentarioSchema = SchemaFactory.createForClass(Comentario);
