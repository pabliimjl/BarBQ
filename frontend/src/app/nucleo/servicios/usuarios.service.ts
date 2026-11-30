import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { URL_API } from '../configuracion/api.config';
import { PerfilPublico } from '../modelos/usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);

  obtenerPerfilPublico(id: string): Observable<PerfilPublico> {
    return this.http.get<PerfilPublico>(`${URL_API}/usuarios/${id}`);
  }
}
