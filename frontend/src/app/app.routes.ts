import { Routes } from '@angular/router';
import { guardiaAutenticacion } from './nucleo/guardias/autenticacion.guard';
import { LoginPagina } from './caracteristicas/autenticacion/paginas/login/login.pagina';
import { RegistroPagina } from './caracteristicas/autenticacion/paginas/registro/registro.pagina';
import { PublicacionesPagina } from './caracteristicas/publicaciones/paginas/publicaciones/publicaciones.pagina';
import { MiPerfilPagina } from './caracteristicas/perfil/paginas/mi-perfil/mi-perfil.pagina';
import { CargandoPagina } from './caracteristicas/autenticacion/paginas/cargando/cargando.pagina';
import { DetallePublicacionPagina } from './caracteristicas/publicaciones/paginas/detalle-publicacion/detalle-publicacion.pagina';
import { guardiaAdministrador } from './nucleo/guardias/administrador.guard';
import { DashboardUsuariosPagina } from './caracteristicas/administracion/paginas/dashboard-usuarios/dashboard-usuarios.pagina';
import { DashboardEstadisticasPagina } from './caracteristicas/administracion/paginas/dashboard-estadisticas/dashboard-estadisticas.pagina';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'cargando' },
  { path: 'cargando', component: CargandoPagina },
  { path: 'login', component: LoginPagina },
  { path: 'registro', component: RegistroPagina },
  {
    path: 'publicaciones',
    component: PublicacionesPagina,
    canActivate: [guardiaAutenticacion],
  },
  {
    path: 'mi-perfil',
    component: MiPerfilPagina,
    canActivate: [guardiaAutenticacion],
  },
  {
    path: 'publicacion/:id',
    component: DetallePublicacionPagina,
    canActivate: [guardiaAutenticacion],
  },
  {
    path: 'dashboard',
    canActivate: [guardiaAutenticacion, guardiaAdministrador],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'usuarios' },
      { path: 'usuarios', component: DashboardUsuariosPagina },
      { path: 'estadisticas', component: DashboardEstadisticasPagina },
    ],
  },
  { path: '**', redirectTo: 'publicaciones' },
];
