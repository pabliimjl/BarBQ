import { Routes } from '@angular/router';
import { guardiaAutenticacion } from './nucleo/guardias/autenticacion.guard';
import { guardiaAdministrador } from './nucleo/guardias/administrador.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'cargando' },
  {
    path: 'cargando',
    loadComponent: () =>
      import('./caracteristicas/autenticacion/paginas/cargando/cargando.pagina').then(
        (modulo) => modulo.CargandoPagina,
      ),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./caracteristicas/autenticacion/paginas/login/login.pagina').then(
        (modulo) => modulo.LoginPagina,
      ),
  },
  {
    path: 'registro',
    loadComponent: () =>
      import('./caracteristicas/autenticacion/paginas/registro/registro.pagina').then(
        (modulo) => modulo.RegistroPagina,
      ),
  },
  {
    path: 'publicaciones',
    loadComponent: () =>
      import(
        './caracteristicas/publicaciones/paginas/publicaciones/publicaciones.pagina'
      ).then((modulo) => modulo.PublicacionesPagina),
    canActivate: [guardiaAutenticacion],
  },
  {
    path: 'mi-perfil',
    loadComponent: () =>
      import('./caracteristicas/perfil/paginas/mi-perfil/mi-perfil.pagina').then(
        (modulo) => modulo.MiPerfilPagina,
      ),
    canActivate: [guardiaAutenticacion],
  },
  {
    path: 'perfil/:id',
    loadComponent: () =>
      import('./caracteristicas/perfil/paginas/perfil-publico/perfil-publico.pagina').then(
        (modulo) => modulo.PerfilPublicoPagina,
      ),
    canActivate: [guardiaAutenticacion],
  },
  {
    path: 'publicacion/:id',
    loadComponent: () =>
      import(
        './caracteristicas/publicaciones/paginas/detalle-publicacion/detalle-publicacion.pagina'
      ).then((modulo) => modulo.DetallePublicacionPagina),
    canActivate: [guardiaAutenticacion],
  },
  {
    path: 'dashboard',
    canActivate: [guardiaAutenticacion, guardiaAdministrador],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'usuarios' },
      {
        path: 'usuarios',
        loadComponent: () =>
          import(
            './caracteristicas/administracion/paginas/dashboard-usuarios/dashboard-usuarios.pagina'
          ).then((modulo) => modulo.DashboardUsuariosPagina),
      },
      {
        path: 'estadisticas',
        loadComponent: () =>
          import(
            './caracteristicas/administracion/paginas/dashboard-estadisticas/dashboard-estadisticas.pagina'
          ).then((modulo) => modulo.DashboardEstadisticasPagina),
      },
    ],
  },
  { path: '**', redirectTo: 'publicaciones' },
];
