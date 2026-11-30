import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type VisitaPerfilDocument = HydratedDocument<VisitaPerfil>;

@Schema({
  timestamps: { createdAt: 'fechaCreacion', updatedAt: 'fechaActualizacion' },
})
export class VisitaPerfil {
  @Prop({ type: Types.ObjectId, ref: 'Usuario', required: true, index: true })
  perfilVisitado: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Usuario', required: true, index: true })
  visitante: Types.ObjectId;

  @Prop({ type: Date, required: true, default: Date.now, index: true })
  fechaVisita: Date;
}

export const VisitaPerfilSchema = SchemaFactory.createForClass(VisitaPerfil);
