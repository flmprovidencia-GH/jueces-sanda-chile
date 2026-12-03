import test from 'node:test';
import assert from 'node:assert/strict';
import { parseProgram, parseTable } from '../js/program.js';

const TSV = [
  'Orden\tPlataforma\tCategoría\tDivisión\tFase\tSistema\tJueces\tPanel\tKO\tRojo\tClub rojo\tPeso rojo\tAzul\tClub azul\tPeso azul',
  '1\t1\tInfantil\t-40 kg\tFinal\tEliminación\t3\tPanel A\t\tTomás Díaz\tClub Dragón\t39,5\tLuis Pérez\tClub Tigre\t38.9',
  '2\t2\tSuper Lucha\t-70 kg\tSemifinal\tTodos contra todos\t5\tPanel B\tsí\tAna "La Roca" Soto\tClub Grulla\t69\tMaría Ruiz\t\t70',
  '\t\t\t\t\t\t\t\t\t\t\t\t\t\t',
].join('\n');

test('lee una tabla copiada desde Google Sheets', () => {
  const { bouts, errors } = parseProgram(TSV);
  assert.deepEqual(errors, []);
  assert.equal(bouts.length, 2);
  assert.equal(bouts[0].catKey, 'infantil');
  assert.equal(bouts[0].koAllowed, false);
  assert.equal(bouts[0].rojo.weight, 39.5);
  assert.equal(bouts[1].catKey, 'superlucha');
  assert.equal(bouts[1].system, 'todos');
  assert.equal(bouts[1].judges, 5);
  assert.equal(bouts[1].rojo.name, 'Ana "La Roca" Soto');
});

test('CSV con comillas y punto y coma', () => {
  const rows = parseTable('a;b\n"x;y";"z ""q"""\n');
  assert.deepEqual(rows, [['a', 'b'], ['x;y', 'z "q"']]);
});

test('informa errores por fila', () => {
  const { errors } = parseProgram('Plataforma,Categoría,Jueces,Rojo,Azul\n4,Kickboxing,4,A,\n', { plataformas: 3 });
  assert.equal(errors.length, 4);
  assert.match(errors[0], /Fila 2/);
});

test('tolera "P1", fila de título, encabezados con acentos dañados y Excel en español', () => {
  let r = parseProgram('Programa Copa 2026,,\nPlataforma,Rojo,Azul\nP1,Ana,Bea\nPlataforma 2,Carla,Dora\n');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.bouts.map((b) => b.plataforma), [1, 2]);
  r = parseProgram('Orden,Plataforma,Categor�a,Rojo,Azul\n1,1,Infantil,Jose,Bea\n');
  assert.equal(r.bouts[0].catKey, 'infantil');
  r = parseProgram('Orden;Plataforma;Categoría;Jueces;Rojo;Peso rojo;Azul\n1;3;Super lucha;5;Ana;64,2;Bea\n');
  assert.equal(r.bouts[0].rojo.weight, 64.2);
  assert.equal(r.bouts[0].judges, 5);
  r = parseProgram('Rojo,Azul\nAna,Bea\n');
  assert.equal(r.warnings.length, 3);
});

test('duración del round y descanso por combate', async () => {
  const { toSeconds } = await import('../js/program.js');
  assert.deepEqual(['1:00', '1:30', '2', '60', '90 s', '1 min', "1'30", ''].map(toSeconds), [60, 90, 120, 60, 90, 60, 90, null]);
  const r = parseProgram('Plataforma,Categoría,Duración round,Descanso,Rojo,Azul\n1,Infantil,1:00,1:00,A,B\n1,Adulto oficial,,,C,D\n1,Infantil,abc,,E,F\n');
  assert.equal(r.bouts[0].roundSec, 60); assert.equal(r.bouts[0].restSec, 60);
  assert.equal(r.bouts[1].roundSec, 120); assert.equal(r.bouts[1].restSec, 60);
  assert.match(r.errors[0], /Fila 4: duración/);
});
