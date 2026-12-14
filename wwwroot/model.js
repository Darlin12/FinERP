export function validateFields(email,password) {
  if(!email.trim() || !password) return 'Completa el correo y la contraseña.';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Escribe un correo válido.';
  return null;
}
export function makeModules(data) {
  return {
    Movimientos: {summary:'Entradas y salidas registradas para esta demostración.',head:['Fecha','Concepto','Cuenta','Importe'],rows:data.movimientos},
    Presupuestos: {summary:'Consulta el monto previsto y lo utilizado por área.',head:['Área','Presupuesto','Utilizado','Disponible'],rows:data.presupuestos},
    Reportes: {summary:'Vista preliminar de los reportes que usaría el equipo financiero.',head:['Reporte','Período','Estado'],rows:data.reportes}
  };
}
