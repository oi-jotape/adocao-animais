#!/usr/bin/env python3
"""
Smoke test ponta a ponta contra uma instância rodando da API Adoção de Animais
(local ou em produção).

Uso:
    python testar_api.py
    python testar_api.py https://seu-dominio.brazilsouth.cloudapp.azure.com
"""

import json
import sys
import urllib.error
import urllib.request


BASE_URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000').rstrip('/')
API_URL = f'{BASE_URL}/api'


def request_json(method: str, path: str, payload=None, token: str | None = None):
    url = f'{API_URL}{path}'
    headers = {'Accept': 'application/json'}
    data = None
    if payload is not None:
        data = json.dumps(payload).encode('utf-8')
        headers['Content-Type'] = 'application/json'
    if token:
        headers['Authorization'] = f'Bearer {token}'
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            raw = resp.read().decode('utf-8')
            return resp.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode('utf-8')
        try:
            body = json.loads(raw) if raw else None
        except json.JSONDecodeError:
            body = raw
        return exc.code, body


def assert_eq(actual, expected, label: str):
    if actual != expected:
        raise AssertionError(f'[FALHA] {label}: esperado {expected!r}, obtido {actual!r}')
    print(f'[OK] {label}')


def main():
    print(f'Testando API em {API_URL} ...')

    code, health = request_json('GET', '/health/')
    assert_eq(code, 200, 'GET /health/ retorna 200')
    assert_eq(health.get('status'), 'ok', 'Healthcheck status=ok')

    code, stats = request_json('GET', '/animais/estatisticas/')
    assert_eq(code, 200, 'GET /animais/estatisticas/ retorna 200')
    assert_eq(len(stats.get('adotados_por_mes', [])), 6, 'Estatísticas têm 6 meses')

    code, animais = request_json('GET', '/animais/')
    assert_eq(code, 200, 'GET /animais/ retorna 200')
    statuses = {a['status'] for a in animais.get('results', [])}
    if 'adotado' in statuses:
        raise AssertionError('[FALHA] GET /animais/ padrão não deve incluir adotados')
    print('[OK] GET /animais/ padrão exclui adotados')

    code, historias = request_json('GET', '/historias/')
    assert_eq(code, 200, 'GET /historias/ retorna 200')
    assert_eq(historias.get('count', 0) >= 3, True, 'Pelo menos 3 histórias cadastradas')

    code, login_admin = request_json(
        'POST',
        '/auth/login/',
        {'username': 'admin@abrigopatas.com', 'password': 'Admin@2026'},
    )
    assert_eq(code, 200, 'Login do administrador')
    token_admin = login_admin['access']

    code, eu_admin = request_json('GET', '/auth/eu/', token=token_admin)
    assert_eq(code, 200, 'GET /auth/eu/ do administrador')
    assert_eq(eu_admin['is_staff'], True, 'Administrador tem is_staff=True')

    code, pedidos_admin = request_json('GET', '/pedidos/', token=token_admin)
    assert_eq(code, 200, 'GET /pedidos/ (admin)')
    assert_eq(pedidos_admin['count'] > 0, True, 'Admin visualiza pedidos cadastrados')

    code, login_maria = request_json(
        'POST',
        '/auth/login/',
        {'username': 'maria@email.com', 'password': 'Adotante@2026'},
    )
    assert_eq(code, 200, 'Login da adotante Maria')
    token_maria = login_maria['access']

    code, pedidos_maria = request_json('GET', '/pedidos/', token=token_maria)
    assert_eq(code, 200, 'GET /pedidos/ (adotante)')
    for p in pedidos_maria.get('results', []):
        assert_eq(p['adotante']['email'], 'maria@email.com', f"Pedido #{p['id']} pertence à Maria")

    # Documentação Swagger acessível
    with urllib.request.urlopen(f'{API_URL}/docs/', timeout=15) as docs_resp:
        assert_eq(docs_resp.status, 200, 'GET /api/docs/ (Swagger UI) acessível')

    print('\nTodos os testes de smoke passaram com sucesso!')


if __name__ == '__main__':
    main()
