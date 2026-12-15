// §78 — avisos LGPD de exportação: guarda segura, nunca AI Studio/LLM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AVISO_LGPD_BACKUP, AVISO_LGPD_TREINAMENTO } from './avisosLgpd';

test('§78: aviso de backup manda guardar seguro e nunca subir a AI Studio/LLM', () => {
  assert.match(AVISO_LGPD_BACKUP, /dados pessoais/);
  assert.match(AVISO_LGPD_BACKUP, /local seguro/);
  assert.match(AVISO_LGPD_BACKUP, /nunca suba.*AI Studio, LLM/);
  assert.match(AVISO_LGPD_BACKUP, /só recebem dados demo, nunca a base real/);
});

test('§78: aviso de treinamento ministrado idem', () => {
  assert.match(AVISO_LGPD_TREINAMENTO, /nomes de pessoas reais/);
  assert.match(AVISO_LGPD_TREINAMENTO, /nunca suba para AI Studio, LLM/);
});
