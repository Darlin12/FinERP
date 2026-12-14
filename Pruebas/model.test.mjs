import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateFields,makeModules} from '../wwwroot/model.js';
test('rechaza campos vacíos',()=>assert.match(validateFields('',''),/Completa/));
test('valida el formato',()=>assert.match(validateFields('demo','p'),/válido/));
test('acepta un formulario con los campos completos',()=>assert.equal(validateFields(' DEMO@FINERP.EXAMPLE ','demo'),null));
test('cada módulo usa las filas correspondientes',()=>{const data={movimientos:[['a']],presupuestos:[['b']],reportes:[['c']]};const all=makeModules(data);assert.equal(all.Movimientos.rows,data.movimientos);assert.equal(all.Presupuestos.rows,data.presupuestos);assert.equal(all.Reportes.rows,data.reportes);});
