import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type IngresoDocument = HydratedDocument<Ingreso>;

@Schema({
  timestamps: { createdAt: 'fechaCreacion', updatedAt: 'fechaActualizacion' },
})
export class Ingreso {
  @Prop({ type: Types.ObjectId, ref: 'Usuario', required: true, index: true })
  usuario: Types.ObjectId;

  @Prop({ type: Date, required: true, default: Date.now, index: true })
  fechaIngreso: Date;
}

export const IngresoSchema = SchemaFactory.createForClass(Ingreso);
