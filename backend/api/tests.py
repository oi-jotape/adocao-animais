from datetime import date, timedelta
from io import BytesIO
import shutil
import tempfile

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import override_settings
from django.utils import timezone
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Animal, Historia, PedidoAdocao, calcular_idade_texto


def criar_imagem_teste(nome: str = 'foto.jpg', cor=(210, 140, 70)) -> SimpleUploadedFile:
    buffer = BytesIO()
    img = Image.new('RGB', (200, 150), color=cor)
    img.save(buffer, format='JPEG')
    buffer.seek(0)
    return SimpleUploadedFile(nome, buffer.read(), content_type='image/jpeg')


MOTIVACAO_VALIDA = (
    'Tenho tempo disponível, quintal totalmente cercado e muita vontade de oferecer '
    'um lar cheio de carinho e cuidado veterinário para este animal.'
)


class BaseAdocaoTestCase(APITestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls._media_temp_dir = tempfile.mkdtemp(prefix='adocao_test_media_')
        cls._media_override = override_settings(MEDIA_ROOT=cls._media_temp_dir)
        cls._media_override.enable()

    @classmethod
    def tearDownClass(cls):
        cls._media_override.disable()
        shutil.rmtree(cls._media_temp_dir, ignore_errors=True)
        super().tearDownClass()

    def setUp(self):
        self.admin = User.objects.create_user(
            username='admin@abrigo.com',
            email='admin@abrigo.com',
            password='AdminPassword!2026',
            first_name='Admin Abrigo',
            is_staff=True,
            is_superuser=True,
        )
        self.adotante1 = User.objects.create_user(
            username='maria@teste.com',
            email='maria@teste.com',
            password='UserPassword!2026',
            first_name='Maria Oliveira',
        )
        self.adotante2 = User.objects.create_user(
            username='joao@teste.com',
            email='joao@teste.com',
            password='UserPassword!2026',
            first_name='João Santos',
        )
        self.adotante3 = User.objects.create_user(
            username='ana@teste.com',
            email='ana@teste.com',
            password='UserPassword!2026',
            first_name='Ana Costa',
        )

    def autenticar(self, user: User | None):
        self.client.force_authenticate(user=user)

    def criar_animal(self, **kwargs) -> Animal:
        hoje = timezone.localdate()
        defaults = {
            'nome': 'Rex',
            'especie': Animal.Especie.CACHORRO,
            'sexo': Animal.Sexo.MACHO,
            'porte': Animal.Porte.MEDIO,
            'nascimento_aproximado': hoje - timedelta(days=400),
            'castrado': True,
            'vacinado': True,
            'temperamento': 'brincalhão e dócil',
            'historia': 'Resgatado com muito carinho pela equipe do abrigo.',
            'foto': criar_imagem_teste(),
            'status': Animal.Status.DISPONIVEL,
            'chegada': hoje - timedelta(days=60),
        }
        defaults.update(kwargs)
        return Animal.objects.create(**defaults)

    def criar_pedido(self, adotante: User, animal: Animal, **kwargs) -> PedidoAdocao:
        defaults = {
            'telefone': '(84) 99999-0000',
            'tipo_moradia': PedidoAdocao.TipoMoradia.CASA_COM_QUINTAL,
            'outros_animais': False,
            'todos_concordam': True,
            'motivacao': MOTIVACAO_VALIDA,
            'status': PedidoAdocao.Status.ENVIADO,
        }
        defaults.update(kwargs)
        return PedidoAdocao.objects.create(adotante=adotante, animal=animal, **defaults)


class AutenticacaoTests(BaseAdocaoTestCase):
    def test_cadastro_login_renovar_perfil_e_alterar_senha(self):
        # Cadastro
        resp = self.client.post(
            '/api/auth/cadastro/',
            {
                'nome': 'Pedro Lima',
                'email': 'Pedro@Teste.com',
                'senha': 'SenhaForte!2026',
            },
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp.data['email'], 'pedro@teste.com')
        self.assertEqual(resp.data['nome'], 'Pedro Lima')
        self.assertFalse(resp.data['is_staff'])

        # E-mail repetido (case-insensitive)
        dup = self.client.post(
            '/api/auth/cadastro/',
            {
                'nome': 'Outro Pedro',
                'email': 'PEDRO@TESTE.COM',
                'senha': 'SenhaForte!2026',
            },
            format='json',
        )
        self.assertEqual(dup.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', dup.data)

        # Senha fraca
        fraca = self.client.post(
            '/api/auth/cadastro/',
            {
                'nome': 'Novo User',
                'email': 'novo@teste.com',
                'senha': '123',
            },
            format='json',
        )
        self.assertEqual(fraca.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('senha', fraca.data)

        # Login (case-insensitive no username)
        login = self.client.post(
            '/api/auth/login/',
            {'username': 'PEDRO@teste.com', 'password': 'SenhaForte!2026'},
            format='json',
        )
        self.assertEqual(login.status_code, status.HTTP_200_OK)
        self.assertIn('access', login.data)
        self.assertIn('refresh', login.data)

        # Renovar token
        renovar = self.client.post(
            '/api/auth/renovar/',
            {'refresh': login.data['refresh']},
            format='json',
        )
        self.assertEqual(renovar.status_code, status.HTTP_200_OK)
        self.assertIn('access', renovar.data)

        # GET e PATCH /auth/eu/
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {renovar.data['access']}")
        eu = self.client.get('/api/auth/eu/')
        self.assertEqual(eu.status_code, status.HTTP_200_OK)
        self.assertEqual(eu.data['nome'], 'Pedro Lima')

        patch_eu = self.client.patch(
            '/api/auth/eu/',
            {'nome': 'Pedro H. Lima', 'is_staff': True, 'email': 'hack@teste.com'},
            format='json',
        )
        self.assertEqual(patch_eu.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_eu.data['nome'], 'Pedro H. Lima')
        self.assertFalse(patch_eu.data['is_staff'])
        self.assertEqual(patch_eu.data['email'], 'pedro@teste.com')

        # Alterar senha: erro de senha atual
        erro_senha = self.client.post(
            '/api/auth/alterar-senha/',
            {'senha_atual': 'Errada!2026', 'nova_senha': 'NovaSenhaForte!2026'},
            format='json',
        )
        self.assertEqual(erro_senha.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('senha_atual', erro_senha.data)

        # Alterar senha com sucesso
        ok_senha = self.client.post(
            '/api/auth/alterar-senha/',
            {'senha_atual': 'SenhaForte!2026', 'nova_senha': 'NovaSenhaForte!2026'},
            format='json',
        )
        self.assertEqual(ok_senha.status_code, status.HTTP_204_NO_CONTENT)

        # Login com a nova senha
        self.client.credentials()
        novo_login = self.client.post(
            '/api/auth/login/',
            {'username': 'pedro@teste.com', 'password': 'NovaSenhaForte!2026'},
            format='json',
        )
        self.assertEqual(novo_login.status_code, status.HTTP_200_OK)

    def test_healthcheck_publico(self):
        resp = self.client.get('/api/health/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data, {'status': 'ok'})


class AnimalTests(BaseAdocaoTestCase):
    def test_calculo_idade_legivel(self):
        ref = date(2026, 12, 18)
        self.assertEqual(calcular_idade_texto(date(2026, 12, 5), ref), 'Menos de 1 mês')
        self.assertEqual(calcular_idade_texto(date(2026, 11, 10), ref), '1 mês')
        self.assertEqual(calcular_idade_texto(date(2026, 7, 1), ref), '5 meses')
        self.assertEqual(calcular_idade_texto(date(2025, 10, 1), ref), '1 ano')
        self.assertEqual(calcular_idade_texto(date(2024, 5, 1), ref), '2 anos')

    def test_listagem_padrao_exclui_adotados_mas_permite_filtro_e_detalhe(self):
        a1 = self.criar_animal(nome='Bob', status=Animal.Status.DISPONIVEL)
        a2 = self.criar_animal(nome='Mia', especie=Animal.Especie.GATO, status=Animal.Status.EM_PROCESSO)
        a3 = self.criar_animal(nome='Lola', status=Animal.Status.ADOTADO)

        # Padrão: apenas disponivel e em_processo
        resp = self.client.get('/api/animais/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        ids = {item['id'] for item in resp.data['results']}
        self.assertEqual(ids, {a1.id, a2.id})

        # ?status=adotado
        resp_adot = self.client.get('/api/animais/?status=adotado')
        self.assertEqual([item['id'] for item in resp_adot.data['results']], [a3.id])

        # ?status=todos
        resp_todos = self.client.get('/api/animais/?status=todos')
        self.assertEqual(resp_todos.data['count'], 3)

        # ?status=invalido
        resp_inv = self.client.get('/api/animais/?status=inexistente')
        self.assertEqual(resp_inv.status_code, status.HTTP_400_BAD_REQUEST)

        # Detalhe de animal adotado continua acessível publicamente (tela V3)
        det = self.client.get(f'/api/animais/{a3.id}/')
        self.assertEqual(det.status_code, status.HTTP_200_OK)
        self.assertEqual(det.data['status'], Animal.Status.ADOTADO)

    def test_filtros_busca_ordenacao_e_paginacao_animais(self):
        hoje = timezone.localdate()
        for i in range(12):
            self.criar_animal(
                nome=f'Animal {i:02d}',
                especie=Animal.Especie.GATO if i % 2 == 0 else Animal.Especie.CACHORRO,
                sexo=Animal.Sexo.FEMEA if i % 3 == 0 else Animal.Sexo.MACHO,
                porte=Animal.Porte.PEQUENO if i < 6 else Animal.Porte.GRANDE,
                castrado=(i % 2 == 0),
                temperamento='carinhoso com crianças' if i == 0 else 'calmo',
                chegada=hoje - timedelta(days=i * 10),
                nascimento_aproximado=hoje - timedelta(days=100 + i * 30),
            )

        # Paginação padrão PAGE_SIZE = 10
        pag1 = self.client.get('/api/animais/')
        self.assertEqual(pag1.data['count'], 12)
        self.assertEqual(len(pag1.data['results']), 10)
        self.assertIsNotNone(pag1.data['next'])

        # Filtros combinados + busca
        filtrado = self.client.get('/api/animais/?especie=gato&sexo=femea&porte=pequeno&castrado=true&search=crianças')
        self.assertEqual(filtrado.status_code, status.HTTP_200_OK)
        self.assertEqual(filtrado.data['count'], 1)
        self.assertEqual(filtrado.data['results'][0]['nome'], 'Animal 00')

        # Ordenação por chegada ascendente (mais antigo no abrigo primeiro)
        ord_chegada = self.client.get('/api/animais/?ordering=chegada')
        self.assertEqual(ord_chegada.data['results'][0]['nome'], 'Animal 11')

        # Ordenação por nascimento_aproximado descendente (mais novo primeiro)
        ord_nasc = self.client.get('/api/animais/?ordering=-nascimento_aproximado')
        self.assertEqual(ord_nasc.data['results'][0]['nome'], 'Animal 00')

    def test_crud_animal_permissoes_e_exclusao_com_pedidos(self):
        hoje = timezone.localdate()
        payload = {
            'nome': 'Bidu',
            'especie': Animal.Especie.CACHORRO,
            'sexo': Animal.Sexo.MACHO,
            'porte': Animal.Porte.PEQUENO,
            'nascimento_aproximado': str(hoje - timedelta(days=200)),
            'castrado': True,
            'vacinado': True,
            'temperamento': 'alegre',
            'historia': 'Encontrado no parque e tratado com amor.',
            'foto': criar_imagem_teste('bidu.jpg'),
            'chegada': str(hoje - timedelta(days=10)),
            'status': Animal.Status.ADOTADO,  # deve ser ignorado (somente leitura)
        }

        # Visitante -> 401
        self.assertEqual(
            self.client.post('/api/animais/', payload, format='multipart').status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        # Adotante -> 403
        self.autenticar(self.adotante1)
        payload['foto'] = criar_imagem_teste('bidu2.jpg')
        self.assertEqual(
            self.client.post('/api/animais/', payload, format='multipart').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin -> 201 e status sempre disponivel
        self.autenticar(self.admin)
        payload['foto'] = criar_imagem_teste('bidu3.jpg')
        criado = self.client.post('/api/animais/', payload, format='multipart')
        self.assertEqual(criado.status_code, status.HTTP_201_CREATED)
        self.assertEqual(criado.data['status'], Animal.Status.DISPONIVEL)
        self.assertTrue(criado.data['foto'].startswith('http://'))
        animal_id = criado.data['id']

        # PATCH admin não altera status
        editado = self.client.patch(
            f'/api/animais/{animal_id}/',
            {'nome': 'Bidu Silva', 'status': Animal.Status.ADOTADO},
            format='multipart',
        )
        self.assertEqual(editado.status_code, status.HTTP_200_OK)
        self.assertEqual(editado.data['nome'], 'Bidu Silva')
        self.assertEqual(editado.data['status'], Animal.Status.DISPONIVEL)

        # Criar pedido para impedir exclusão
        animal = Animal.objects.get(pk=animal_id)
        self.criar_pedido(self.adotante1, animal)

        # DELETE com pedido -> 400
        del_bloqueado = self.client.delete(f'/api/animais/{animal_id}/')
        self.assertEqual(del_bloqueado.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('detail', del_bloqueado.data)

        # DELETE sem pedidos -> 204
        animal_livre = self.criar_animal(nome='Sem Pedidos')
        del_ok = self.client.delete(f'/api/animais/{animal_livre.id}/')
        self.assertEqual(del_ok.status_code, status.HTTP_204_NO_CONTENT)

    def test_estatisticas_agregadas_ultimos_6_meses(self):
        agora = timezone.now()
        self.criar_animal(nome='Disp 1', status=Animal.Status.DISPONIVEL)
        self.criar_animal(nome='Disp 2', status=Animal.Status.DISPONIVEL)
        self.criar_animal(nome='Proc 1', status=Animal.Status.EM_PROCESSO)

        # 2 adotados neste mês, 1 adotado há ~60 dias, 1 adotado há ~250 dias (fora da janela de 6 meses)
        self.criar_animal(nome='Adot 1', status=Animal.Status.ADOTADO, adotado_em=agora - timedelta(days=1))
        self.criar_animal(nome='Adot 2', status=Animal.Status.ADOTADO, adotado_em=agora - timedelta(days=2))
        self.criar_animal(nome='Adot 3', status=Animal.Status.ADOTADO, adotado_em=agora - timedelta(days=62))
        self.criar_animal(nome='Adot Antigo', status=Animal.Status.ADOTADO, adotado_em=agora - timedelta(days=250))

        resp = self.client.get('/api/animais/estatisticas/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['disponiveis'], 2)
        self.assertEqual(resp.data['em_processo'], 1)
        self.assertEqual(resp.data['adotados'], 4)
        self.assertEqual(len(resp.data['adotados_por_mes']), 6)
        self.assertEqual(sum(m['total'] for m in resp.data['adotados_por_mes']), 3)
        self.assertEqual(resp.data['adotados_por_mes'][-1]['total'], 2)


class PedidoAdocaoTests(BaseAdocaoTestCase):
    def test_validacoes_formulario_e_regras_de_criacao(self):
        animal_disp = self.criar_animal(nome='Toby', status=Animal.Status.DISPONIVEL)
        animal_proc = self.criar_animal(nome='Kika', status=Animal.Status.EM_PROCESSO)
        animal_adot = self.criar_animal(nome='Max', status=Animal.Status.ADOTADO)
        animal_3 = self.criar_animal(nome='Pingo')
        animal_4 = self.criar_animal(nome='Belinha')

        # Admin não pode criar pedido (somente adotante)
        self.autenticar(self.admin)
        resp_admin = self.client.post(
            '/api/pedidos/',
            {
                'animal': animal_disp.id,
                'telefone': '84999990000',
                'tipo_moradia': PedidoAdocao.TipoMoradia.APARTAMENTO,
                'outros_animais': False,
                'todos_concordam': True,
                'motivacao': MOTIVACAO_VALIDA,
            },
            format='json',
        )
        self.assertEqual(resp_admin.status_code, status.HTTP_403_FORBIDDEN)

        self.autenticar(self.adotante1)

        # Erros de campo (todos_concordam=False, motivacao curta, outros_animais ausente)
        invalido = self.client.post(
            '/api/pedidos/',
            {
                'animal': animal_disp.id,
                'telefone': '84999990000',
                'tipo_moradia': PedidoAdocao.TipoMoradia.APARTAMENTO,
                'todos_concordam': False,
                'motivacao': 'Curta demais',
            },
            format='json',
        )
        self.assertEqual(invalido.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('outros_animais', invalido.data)
        self.assertIn('todos_concordam', invalido.data)
        self.assertIn('motivacao', invalido.data)

        # Animal adotado -> 400 geral
        resp_adot = self.client.post(
            '/api/pedidos/',
            {
                'animal': animal_adot.id,
                'telefone': '84999990000',
                'tipo_moradia': PedidoAdocao.TipoMoradia.APARTAMENTO,
                'outros_animais': False,
                'todos_concordam': True,
                'motivacao': MOTIVACAO_VALIDA,
            },
            format='json',
        )
        self.assertEqual(resp_adot.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('non_field_errors', resp_adot.data)

        # Criação válida 1 (animal disponivel)
        p1 = self.client.post(
            '/api/pedidos/',
            {
                'animal': animal_disp.id,
                'telefone': '84999990000',
                'tipo_moradia': PedidoAdocao.TipoMoradia.CASA_COM_QUINTAL,
                'outros_animais': False,
                'todos_concordam': True,
                'motivacao': MOTIVACAO_VALIDA,
            },
            format='json',
        )
        self.assertEqual(p1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(p1.data['status'], PedidoAdocao.Status.ENVIADO)
        self.assertEqual(p1.data['animal']['id'], animal_disp.id)

        # Pedido duplicado para o mesmo animal -> 400 geral
        dup = self.client.post(
            '/api/pedidos/',
            {
                'animal': animal_disp.id,
                'telefone': '84999990000',
                'tipo_moradia': PedidoAdocao.TipoMoradia.CASA_COM_QUINTAL,
                'outros_animais': False,
                'todos_concordam': True,
                'motivacao': MOTIVACAO_VALIDA,
            },
            format='json',
        )
        self.assertEqual(dup.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('non_field_errors', dup.data)

        # Criação válida 2 (animal em_processo também aceita pedidos!) e 3
        for animal in (animal_proc, animal_3):
            ok = self.client.post(
                '/api/pedidos/',
                {
                    'animal': animal.id,
                    'telefone': '84999990000',
                    'tipo_moradia': PedidoAdocao.TipoMoradia.APARTAMENTO,
                    'outros_animais': True,
                    'todos_concordam': True,
                    'motivacao': MOTIVACAO_VALIDA,
                },
                format='json',
            )
            self.assertEqual(ok.status_code, status.HTTP_201_CREATED)

        # 4º pedido ativo -> bloqueado pelo limite de 3
        quarto = self.client.post(
            '/api/pedidos/',
            {
                'animal': animal_4.id,
                'telefone': '84999990000',
                'tipo_moradia': PedidoAdocao.TipoMoradia.APARTAMENTO,
                'outros_animais': False,
                'todos_concordam': True,
                'motivacao': MOTIVACAO_VALIDA,
            },
            format='json',
        )
        self.assertEqual(quarto.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('non_field_errors', quarto.data)

        # Cancelar p1 libera vaga para criar o 4º pedido
        cancel = self.client.post(f"/api/pedidos/{p1.data['id']}/cancelar/")
        self.assertEqual(cancel.status_code, status.HTTP_200_OK)
        self.assertEqual(cancel.data['status'], PedidoAdocao.Status.CANCELADO)

        quarto_ok = self.client.post(
            '/api/pedidos/',
            {
                'animal': animal_4.id,
                'telefone': '84999990000',
                'tipo_moradia': PedidoAdocao.TipoMoradia.APARTAMENTO,
                'outros_animais': False,
                'todos_concordam': True,
                'motivacao': MOTIVACAO_VALIDA,
            },
            format='json',
        )
        self.assertEqual(quarto_ok.status_code, status.HTTP_201_CREATED)

    def test_fluxo_analisar_aprovar_e_recusa_automatica_outros_pedidos(self):
        animal = self.criar_animal(nome='Bolinha', status=Animal.Status.DISPONIVEL)
        outro_animal = self.criar_animal(nome='Pipoca', status=Animal.Status.DISPONIVEL)

        p1 = self.criar_pedido(self.adotante1, animal)
        p2 = self.criar_pedido(self.adotante2, animal)
        p3 = self.criar_pedido(self.adotante3, animal)
        p_outro_animal = self.criar_pedido(self.adotante2, outro_animal)

        # Adotante não pode analisar
        self.autenticar(self.adotante1)
        self.assertEqual(
            self.client.post(f'/api/pedidos/{p1.id}/analisar/').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin tenta aprovar diretamente sem analisar -> 400
        self.autenticar(self.admin)
        aprovar_cedo = self.client.post(
            f'/api/pedidos/{p1.id}/aprovar/',
            {'resposta': 'Parabéns!'},
            format='json',
        )
        self.assertEqual(aprovar_cedo.status_code, status.HTTP_400_BAD_REQUEST)

        # Admin coloca p1 e p2 em análise -> animal passa para em_processo
        r_analise1 = self.client.post(f'/api/pedidos/{p1.id}/analisar/')
        self.assertEqual(r_analise1.status_code, status.HTTP_200_OK)
        self.assertEqual(r_analise1.data['status'], PedidoAdocao.Status.EM_ANALISE)
        self.assertEqual(r_analise1.data['outros_pedidos_ativos'], 2)
        animal.refresh_from_db()
        self.assertEqual(animal.status, Animal.Status.EM_PROCESSO)

        self.assertEqual(
            self.client.post(f'/api/pedidos/{p2.id}/analisar/').status_code,
            status.HTTP_200_OK,
        )

        # Admin aprova p1 -> animal vira adotado; p2 (em_analise) e p3 (enviado) são recusados automaticamente
        r_aprov = self.client.post(
            f'/api/pedidos/{p1.id}/aprovar/',
            {'resposta': 'Seja muito feliz com o Bolinha!'},
            format='json',
        )
        self.assertEqual(r_aprov.status_code, status.HTTP_200_OK)
        self.assertEqual(r_aprov.data['status'], PedidoAdocao.Status.APROVADO)
        self.assertEqual(r_aprov.data['resposta'], 'Seja muito feliz com o Bolinha!')

        animal.refresh_from_db()
        self.assertEqual(animal.status, Animal.Status.ADOTADO)
        self.assertIsNotNone(animal.adotado_em)

        for outro in (p2, p3):
            outro.refresh_from_db()
            self.assertEqual(outro.status, PedidoAdocao.Status.RECUSADO)
            self.assertEqual(outro.resposta, 'O animal foi adotado por outra família')

        # Pedido de outro animal não foi afetado
        p_outro_animal.refresh_from_db()
        self.assertEqual(p_outro_animal.status, PedidoAdocao.Status.ENVIADO)

    def test_volta_para_disponivel_ao_recusar_e_cancelar(self):
        animal = self.criar_animal(nome='Thor', status=Animal.Status.DISPONIVEL)
        p1 = self.criar_pedido(self.adotante1, animal)
        p2 = self.criar_pedido(self.adotante2, animal)
        p3 = self.criar_pedido(self.adotante3, animal)

        self.autenticar(self.admin)
        # Coloca p1 e p2 em análise (p3 continua enviado)
        self.client.post(f'/api/pedidos/{p1.id}/analisar/')
        self.client.post(f'/api/pedidos/{p2.id}/analisar/')
        animal.refresh_from_db()
        self.assertEqual(animal.status, Animal.Status.EM_PROCESSO)

        # Recusa sem resposta -> 400
        rec_vazia = self.client.post(f'/api/pedidos/{p1.id}/recusar/', {'resposta': '   '}, format='json')
        self.assertEqual(rec_vazia.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('resposta', rec_vazia.data)

        # Recusa p1 -> ainda existe p2 em análise, então animal permanece em_processo
        rec1 = self.client.post(
            f'/api/pedidos/{p1.id}/recusar/',
            {'resposta': 'No momento optamos por outro perfil.'},
            format='json',
        )
        self.assertEqual(rec1.status_code, status.HTTP_200_OK)
        animal.refresh_from_db()
        self.assertEqual(animal.status, Animal.Status.EM_PROCESSO)

        # Admin não pode cancelar pedido de adotante -> 403
        self.assertEqual(
            self.client.post(f'/api/pedidos/{p2.id}/cancelar/').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Dono cancela p2 -> não há mais nenhum pedido em_analise (apenas p3 enviado) -> animal volta para disponivel!
        self.autenticar(self.adotante2)
        canc2 = self.client.post(f'/api/pedidos/{p2.id}/cancelar/')
        self.assertEqual(canc2.status_code, status.HTTP_200_OK)
        animal.refresh_from_db()
        self.assertEqual(animal.status, Animal.Status.DISPONIVEL)

        # Cancelar pedido já cancelado -> 400
        self.assertEqual(
            self.client.post(f'/api/pedidos/{p2.id}/cancelar/').status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_visibilidade_filtros_e_busca_pedidos(self):
        a1 = self.criar_animal(nome='Luna')
        a2 = self.criar_animal(nome='Salem')
        p1 = self.criar_pedido(self.adotante1, a1, status=PedidoAdocao.Status.ENVIADO)
        p2 = self.criar_pedido(self.adotante2, a2, status=PedidoAdocao.Status.APROVADO)

        # Adotante1 só vê o próprio pedido e não acessa p2
        self.autenticar(self.adotante1)
        lista_u1 = self.client.get('/api/pedidos/')
        self.assertEqual(lista_u1.data['count'], 1)
        self.assertEqual(lista_u1.data['results'][0]['id'], p1.id)
        self.assertEqual(
            self.client.get(f'/api/pedidos/{p2.id}/').status_code,
            status.HTTP_404_NOT_FOUND,
        )

        # Admin vê todos, filtra por animal, status e busca por nome do adotante
        self.autenticar(self.admin)
        self.assertEqual(self.client.get('/api/pedidos/').data['count'], 2)
        self.assertEqual(self.client.get(f'/api/pedidos/?animal={a2.id}').data['count'], 1)
        self.assertEqual(self.client.get('/api/pedidos/?status=finalizados').data['count'], 1)
        busca = self.client.get('/api/pedidos/?search=Maria')
        self.assertEqual(busca.data['count'], 1)
        self.assertEqual(busca.data['results'][0]['id'], p1.id)

        # PUT/PATCH/DELETE não são permitidos em /pedidos/
        self.assertEqual(
            self.client.patch(f'/api/pedidos/{p1.id}/', {'status': 'aprovado'}, format='json').status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )


class HistoriaTests(BaseAdocaoTestCase):
    def test_publicacao_listagem_regras_e_remocao_historias(self):
        animal = self.criar_animal(nome='Amora', status=Animal.Status.ADOTADO)
        pedido_aprovado = self.criar_pedido(
            self.adotante1,
            animal,
            status=PedidoAdocao.Status.APROVADO,
        )
        pedido_enviado = self.criar_pedido(
            self.adotante1,
            self.criar_animal(nome='Mingau'),
            status=PedidoAdocao.Status.ENVIADO,
        )

        # Outro adotante não pode publicar história no pedido da Maria -> 403
        self.autenticar(self.adotante2)
        resp_outro = self.client.post(
            '/api/historias/',
            {
                'pedido': pedido_aprovado.id,
                'texto': 'Tentando publicar no pedido de outra pessoa.',
                'foto': criar_imagem_teste('h1.jpg'),
            },
            format='multipart',
        )
        self.assertEqual(resp_outro.status_code, status.HTTP_403_FORBIDDEN)

        # Admin não pode publicar história -> 403
        self.autenticar(self.admin)
        resp_admin = self.client.post(
            '/api/historias/',
            {
                'pedido': pedido_aprovado.id,
                'texto': 'Admin tentando criar história.',
                'foto': criar_imagem_teste('h2.jpg'),
            },
            format='multipart',
        )
        self.assertEqual(resp_admin.status_code, status.HTTP_403_FORBIDDEN)

        # Adotante1 tentando publicar para pedido enviado -> 400
        self.autenticar(self.adotante1)
        resp_nao_aprov = self.client.post(
            '/api/historias/',
            {
                'pedido': pedido_enviado.id,
                'texto': 'Pedido ainda não foi aprovado.',
                'foto': criar_imagem_teste('h3.jpg'),
            },
            format='multipart',
        )
        self.assertEqual(resp_nao_aprov.status_code, status.HTTP_400_BAD_REQUEST)

        # Adotante1 publica história para seu pedido aprovado -> 201
        resp_ok = self.client.post(
            '/api/historias/',
            {
                'pedido': pedido_aprovado.id,
                'texto': 'Amora já domina o sofá da sala e nos faz muito felizes!',
                'foto': criar_imagem_teste('h4.jpg'),
            },
            format='multipart',
        )
        self.assertEqual(resp_ok.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp_ok.data['adotante_primeiro_nome'], 'Maria')
        self.assertEqual(resp_ok.data['animal']['nome'], 'Amora')
        historia_id = resp_ok.data['id']

        # Segunda história para o mesmo pedido -> 400
        resp_dup = self.client.post(
            '/api/historias/',
            {
                'pedido': pedido_aprovado.id,
                'texto': 'Tentando duplicar história.',
                'foto': criar_imagem_teste('h5.jpg'),
            },
            format='multipart',
        )
        self.assertEqual(resp_dup.status_code, status.HTTP_400_BAD_REQUEST)

        # Detalhe do pedido agora indica tem_historia=True
        det_pedido = self.client.get(f'/api/pedidos/{pedido_aprovado.id}/')
        self.assertTrue(det_pedido.data['tem_historia'])
        self.assertEqual(det_pedido.data['historia_id'], historia_id)

        # Listagem pública de histórias
        self.autenticar(None)
        lista = self.client.get('/api/historias/')
        self.assertEqual(lista.status_code, status.HTTP_200_OK)
        self.assertEqual(lista.data['count'], 1)
        self.assertEqual(lista.data['results'][0]['adotante_primeiro_nome'], 'Maria')

        # Adotante não pode remover história -> 403
        self.autenticar(self.adotante1)
        self.assertEqual(
            self.client.delete(f'/api/historias/{historia_id}/').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin remove história -> 204
        self.autenticar(self.admin)
        self.assertEqual(
            self.client.delete(f'/api/historias/{historia_id}/').status_code,
            status.HTTP_204_NO_CONTENT,
        )


class PopularDadosCommandTests(BaseAdocaoTestCase):
    def test_comando_popular_dados_cria_estrutura_completa(self):
        call_command('popular_dados', '--limpar', verbosity=0)

        self.assertEqual(Animal.objects.count(), 15)
        self.assertTrue(Animal.objects.filter(especie=Animal.Especie.CACHORRO).exists())
        self.assertTrue(Animal.objects.filter(especie=Animal.Especie.GATO).exists())
        self.assertTrue(Animal.objects.filter(especie=Animal.Especie.OUTRO).exists())

        for st in Animal.Status.values:
            self.assertTrue(Animal.objects.filter(status=st).exists(), f'Falta animal com status {st}')

        for st in PedidoAdocao.Status.values:
            self.assertTrue(PedidoAdocao.objects.filter(status=st).exists(), f'Falta pedido com status {st}')

        bolinha = Animal.objects.get(nome='Bolinha')
        self.assertGreaterEqual(
            bolinha.pedidos.filter(status__in=PedidoAdocao.STATUS_ATIVOS).count(),
            3,
        )
        self.assertEqual(Historia.objects.count(), 3)
