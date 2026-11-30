import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PublicacionDocument = HydratedDocument<Publicacion>;

@Schema({ _id: false })
export class MeGustaConFecha {
  @Prop({ type: Types.ObjectId, ref: 'Usuario', required: true })
  usuario: Types.ObjectId;

  @Prop({ type: Date, required: true, default: Date.now })
  fecha: Date;
}

const MeGustaConFechaSchema = SchemaFactory.createForClass(MeGustaConFecha);

@Schema({
  timestamps: { createdAt: 'fechaCreacion', updatedAt: 'fechaActualizacion' },
})
export class Publicacion {
  @Prop({ required: true, trim: true, maxlength: 120 })
  titulo: string;

  @Prop({ required: true, trim: true, maxlength: 5000 })
  descripcion: string;

  @Prop({ required: false })
  urlImagen?: string;

  @Prop({ type: Types.ObjectId, ref: 'Usuario', required: true })
  autor: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Usuario' }], default: [] })
  meGusta: Types.ObjectId[];

  @Prop({ type: [MeGustaConFechaSchema], default: [] })
  meGustaConFecha: MeGustaConFecha[];

  @Prop({ type: Number, default: 0, min: 0 })
  cantidadMeGusta: number;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Comentario' }], default: [] })
  comentarios: Types.ObjectId[];

  @Prop({ type: Number, default: 0, min: 0 })
  cantidadGuardados: number;

  @Prop({ type: Number, default: 0, min: 0 })
  cantidadCompartidos: number;

  @Prop({ type: Boolean, default: true })
  estaActivo: boolean;
}

export const PublicacionSchema = SchemaFactory.createForClass(Publicacion);
