import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { makeServer } from '../server.js';

test('flujo de acceso, panel protegido y cierre de sesión', async t => {
  const server = makeServer().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const get = (path, cookie) => fetch(base + path, {headers: cookie ? {cookie} : {}});
  const cookieFrom = response => response.headers.get('set-cookie').split(';')[0];
  const post = async (path, data, session = '') => {
    const csrf = await get('/api/acceso/token');
    const {token} = await csrf.json();
    return fetch(base + path, {method:'POST',headers:{
      'Content-Type':'application/json','X-CSRF-TOKEN':token,cookie:[cookieFrom(csrf),session].filter(Boolean).join('; ')
    }, body:JSON.stringify(data)});
  };
  assert.equal((await get('/')).status, 200);
  assert.equal((await get('/api/panel')).status, 401);
  assert.equal((await fetch(base + '/api/acceso',{method:'POST'})).status, 403);
  assert.equal((await post('/api/acceso',{email:'demo@finerp.example',password:'incorrecta'})).status, 401);
  const login = await post('/api/acceso',{email:'demo@finerp.example',password:'FinERP-Demo24'});
  assert.equal(login.status, 204);
  assert.match(login.headers.get('set-cookie'), /HttpOnly/);
  const session = cookieFrom(login);
  const panel = await get('/api/panel',session);
  assert.equal(panel.status, 200);
  assert.deepEqual(Object.keys(await panel.json()), ['movimientos','presupuestos','reportes']);
  assert.equal((await post('/api/salir',{},session)).status, 204);
  assert.equal((await get('/api/panel',session)).status, 401);
  for (let i=0;i<5;i++) assert.equal((await post('/api/acceso',{email:'demo@finerp.example',password:'incorrecta'})).status,401);
  assert.equal((await post('/api/acceso',{email:'demo@finerp.example',password:'FinERP-Demo24'})).status,401);
});
