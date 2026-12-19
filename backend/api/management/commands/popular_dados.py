from datetime import date, timedelta
from io import BytesIO
from pathlib import Path

from django.contrib.auth.models import User
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify
from PIL import Image, ImageDraw

from api.models import Animal, Historia, PedidoAdocao

SEED_IMAGES_DIR = Path(__file__).resolve().parent / 'seed_images'

CORES_ESPECIE = {
    Animal.Especie.CACHORRO: ((217, 119, 6), (254, 243, 199)),
    Animal.Especie.GATO: ((124, 58, 237), (237, 233, 254)),
    Animal.Especie.OUTRO: ((13, 148, 136), (204, 251, 241)),
}


def _meses_atras(hoje: date, meses: int) -> date:
    ano = hoje.year
    mes = hoje.month - meses
    while mes <= 0:
        mes += 12
        ano -= 1
    dia = min(hoje.day, 28)
    return date(ano, mes, dia)


def _gerar_imagem_fallback(chave: str, especie: str = Animal.Especie.CACHORRO) -> ContentFile:
    primaria, secundaria = CORES_ESPECIE.get(especie, ((71, 85, 105), (241, 245, 249)))
    img = Image.new('RGB', (800, 600), color=secundaria)
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, 0, 800, 120], fill=primaria)
    draw.ellipse([280, 180, 520, 420], fill=primaria, outline=(255, 255, 255), width=8)
    draw.ellipse([330, 230, 470, 370], fill=secundaria)
    draw.rectangle([0, 500, 800, 600], fill=primaria)

    buffer = BytesIO()
    img.save(buffer, format='JPEG', quality=88)
    return ContentFile(buffer.getvalue(), name=f'{slugify(chave)}.jpg')


def obter_imagem_seed(nome_arquivo_base: str, especie: str = Animal.Especie.CACHORRO) -> ContentFile:
    nome_jpg = f'{slugify(nome_arquivo_base)}.jpg'
    caminho_jpg = SEED_IMAGES_DIR / nome_jpg
    if caminho_jpg.is_file():
        return ContentFile(caminho_jpg.read_bytes(), name=nome_jpg)

    nome_png = f'{slugify(nome_arquivo_base)}.png'
    caminho_png = SEED_IMAGES_DIR / nome_png
    if caminho_png.is_file():
        return ContentFile(caminho_png.read_bytes(), name=nome_png)

    return _gerar_imagem_fallback(nome_arquivo_base, especie=especie)


class Command(BaseCommand):
    help = (
        'Popula o banco com administrador, adotantes, 15 animais com fotos, '
        'pedidos em todos os status e 3 histórias de adoção.'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--limpar',
            action='store_true',
            help='Remove histórias, pedidos e animais existentes antes de popular.',
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if options['limpar']:
            Historia.objects.all().delete()
            PedidoAdocao.objects.all().delete()
            Animal.objects.all().delete()
            self.stdout.write(self.style.WARNING('Dados anteriores de adoção removidos.'))

        usuarios = self._criar_usuarios()
        animais = self._criar_animais()
        pedidos = self._criar_pedidos(usuarios, animais)
        historias = self._criar_historias(pedidos)

        self.stdout.write(
            self.style.SUCCESS(
                f'Banco populado com sucesso: {len(usuarios)} usuários, '
                f'{len(animais)} animais, {len(pedidos)} pedidos e {len(historias)} histórias.'
            )
        )

    def _criar_usuarios(self) -> dict[str, User]:
        definicoes = [
            ('admin', 'Administrador do Abrigo', 'admin@abrigopatas.com', 'Admin@2026', True, True),
            ('maria', 'Maria Oliveira', 'maria@email.com', 'Adotante@2026', False, False),
            ('joao', 'João Santos', 'joao@email.com', 'Adotante@2026', False, False),
            ('ana', 'Ana Costa', 'ana@email.com', 'Adotante@2026', False, False),
            ('carlos', 'Carlos Pereira', 'carlos@email.com', 'Adotante@2026', False, False),
        ]
        resultado: dict[str, User] = {}
        for chave, nome, email, senha, is_staff, is_superuser in definicoes:
            user, criado = User.objects.get_or_create(
                username=email,
                defaults={
                    'email': email,
                    'first_name': nome,
                    'is_staff': is_staff,
                    'is_superuser': is_superuser,
                },
            )
            if criado:
                user.set_password(senha)
                user.save()
            else:
                alterado = False
                if user.email != email:
                    user.email = email
                    alterado = True
                if user.first_name != nome:
                    user.first_name = nome
                    alterado = True
                if user.is_staff != is_staff:
                    user.is_staff = is_staff
                    alterado = True
                if user.is_superuser != is_superuser:
                    user.is_superuser = is_superuser
                    alterado = True
                if alterado:
                    user.save()
            resultado[chave] = user
        return resultado

    def _criar_animais(self) -> dict[str, Animal]:
        hoje = timezone.localdate()
        agora = timezone.now()

        definicoes = [
            {
                'slug': 'pacoca',
                'nome': 'Paçoca',
                'especie': Animal.Especie.CACHORRO,
                'sexo': Animal.Sexo.MACHO,
                'porte': Animal.Porte.MEDIO,
                'nascimento_aproximado': _meses_atras(hoje, 34),
                'castrado': True,
                'vacinado': True,
                'temperamento': 'brincalhão, carinhoso e se dá bem com crianças',
                'historia': (
                    'Paçoca foi resgatado próximo a uma praça movimentada quando ainda era jovem. '
                    'Adora passear na guia, aprender truques em troca de petiscos e receber cafuné '
                    'na barriga depois do almoço.'
                ),
                'status': Animal.Status.DISPONIVEL,
                'chegada': _meses_atras(hoje, 14),
            },
            {
                'slug': 'luna',
                'nome': 'Luna',
                'especie': Animal.Especie.CACHORRO,
                'sexo': Animal.Sexo.FEMEA,
                'porte': Animal.Porte.GRANDE,
                'nascimento_aproximado': _meses_atras(hoje, 26),
                'castrado': True,
                'vacinado': True,
                'temperamento': 'inteligente, protetora, ativa e muito leal',
                'historia': (
                    'Luna chegou ao abrigo após ser encontrada vagando em uma estrada rural. '
                    'É super atenta, gosta de correr em espaços abertos e cria laços profundos '
                    'com quem demonstra carinho e paciência.'
                ),
                'status': Animal.Status.DISPONIVEL,
                'chegada': _meses_atras(hoje, 5),
            },
            {
                'slug': 'bolinha',
                'nome': 'Bolinha',
                'especie': Animal.Especie.CACHORRO,
                'sexo': Animal.Sexo.MACHO,
                'porte': Animal.Porte.PEQUENO,
                'nascimento_aproximado': _meses_atras(hoje, 5),
                'castrado': False,
                'vacinado': True,
                'temperamento': 'curioso, alegre, cheio de energia e sociável',
                'historia': (
                    'Bolinha foi deixado em uma caixa na porta do abrigo junto com os irmãos. '
                    'Já está vermifugado e com as primeiras doses de vacina em dia, pronto para '
                    'encher uma casa de alegria.'
                ),
                'status': Animal.Status.EM_PROCESSO,
                'chegada': _meses_atras(hoje, 2),
            },
            {
                'slug': 'thor',
                'nome': 'Thor',
                'especie': Animal.Especie.CACHORRO,
                'sexo': Animal.Sexo.MACHO,
                'porte': Animal.Porte.GRANDE,
                'nascimento_aproximado': _meses_atras(hoje, 40),
                'castrado': True,
                'vacinado': True,
                'temperamento': 'dócil, companheiro, adora brincar de buscar bolinha',
                'historia': (
                    'Thor veio de uma família que se mudou para fora do país e não pôde levá-lo. '
                    'É extremamente educado dentro de casa e se adapta rápido a rotinas de caminhada.'
                ),
                'status': Animal.Status.EM_PROCESSO,
                'chegada': _meses_atras(hoje, 4),
            },
            {
                'slug': 'amora',
                'nome': 'Amora',
                'especie': Animal.Especie.CACHORRO,
                'sexo': Animal.Sexo.FEMEA,
                'porte': Animal.Porte.PEQUENO,
                'nascimento_aproximado': _meses_atras(hoje, 20),
                'castrado': True,
                'vacinado': True,
                'temperamento': 'grudentinha, silenciosa e ótima para apartamento',
                'historia': (
                    'Amora chegou tímida ao abrigo, mas logo revelou um coração gigante. '
                    'Ama dormir enrolada em mantinhas e acompanhar os humanos pela casa.'
                ),
                'status': Animal.Status.ADOTADO,
                'chegada': _meses_atras(hoje, 7),
                'adotado_em': agora - timedelta(days=35),
            },
            {
                'slug': 'pipoca',
                'nome': 'Pipoca',
                'especie': Animal.Especie.CACHORRO,
                'sexo': Animal.Sexo.FEMEA,
                'porte': Animal.Porte.MEDIO,
                'nascimento_aproximado': _meses_atras(hoje, 30),
                'castrado': True,
                'vacinado': True,
                'temperamento': 'espirituosa, amigável com outros cães e brincalhona',
                'historia': (
                    'Pipoca foi resgatada com uma patinha machucada e recebeu todo o tratamento '
                    'veterinário no abrigo. Recuperou-se completamente e conquistou uma família amorosa.'
                ),
                'status': Animal.Status.ADOTADO,
                'chegada': _meses_atras(hoje, 10),
                'adotado_em': agora - timedelta(days=95),
            },
            {
                'slug': 'zeca',
                'nome': 'Zeca',
                'especie': Animal.Especie.CACHORRO,
                'sexo': Animal.Sexo.MACHO,
                'porte': Animal.Porte.MEDIO,
                'nascimento_aproximado': _meses_atras(hoje, 74),
                'castrado': True,
                'vacinado': True,
                'temperamento': 'calmo, sereno, perfeito para companhia tranquila',
                'historia': (
                    'Zeca é um senhorzinho gentil que passou boa parte da vida nas ruas até ser '
                    'acolhido pela nossa equipe. Ele só pede uma caminha macia, sol da manhã e '
                    'carinho constante.'
                ),
                'status': Animal.Status.DISPONIVEL,
                'chegada': _meses_atras(hoje, 11),
            },
            {
                'slug': 'mingau',
                'nome': 'Mingau',
                'especie': Animal.Especie.GATO,
                'sexo': Animal.Sexo.MACHO,
                'porte': Animal.Porte.PEQUENO,
                'nascimento_aproximado': _meses_atras(hoje, 9),
                'castrado': True,
                'vacinado': True,
                'temperamento': 'curioso, ronronento e adora observar a janela',
                'historia': (
                    'Mingau foi resgatado de um telhado durante uma chuva forte quando tinha '
                    'apenas dois meses. Hoje é um gatinho saudável, limpinho e apaixonado por '
                    'brinquedos de penas.'
                ),
                'status': Animal.Status.DISPONIVEL,
                'chegada': _meses_atras(hoje, 6),
            },
            {
                'slug': 'mel',
                'nome': 'Mel',
                'especie': Animal.Especie.GATO,
                'sexo': Animal.Sexo.FEMEA,
                'porte': Animal.Porte.PEQUENO,
                'nascimento_aproximado': _meses_atras(hoje, 28),
                'castrado': True,
                'vacinado': True,
                'temperamento': 'carinhosa, delicada e adora colo',
                'historia': (
                    'Mel chegou ao abrigo após ser resgatada de um terreno abandonado junto com '
                    'seus filhotes, que já foram todos adotados. Agora chegou a vez dela ganhar '
                    'um lar seguro e telado.'
                ),
                'status': Animal.Status.DISPONIVEL,
                'chegada': _meses_atras(hoje, 9),
            },
            {
                'slug': 'salem',
                'nome': 'Salem',
                'especie': Animal.Especie.GATO,
                'sexo': Animal.Sexo.MACHO,
                'porte': Animal.Porte.MEDIO,
                'nascimento_aproximado': _meses_atras(hoje, 22),
                'castrado': True,
                'vacinado': True,
                'temperamento': 'observador, elegante, independente mas muito afetuoso',
                'historia': (
                    'Salem tem uma pelagem preta brilhante e olhos dourados hipnotizantes. '
                    'No início analisa o ambiente, mas em poucos minutos já pede carinho no queixo.'
                ),
                'status': Animal.Status.EM_PROCESSO,
                'chegada': _meses_atras(hoje, 3),
            },
            {
                'slug': 'nina',
                'nome': 'Nina',
                'especie': Animal.Especie.GATO,
                'sexo': Animal.Sexo.FEMEA,
                'porte': Animal.Porte.PEQUENO,
                'nascimento_aproximado': _meses_atras(hoje, 16),
                'castrado': True,
                'vacinado': True,
                'temperamento': 'meiga, dorminhoca e companheira de home office',
                'historia': (
                    'Nina foi resgatada ainda filhote e cresceu recebendo muito amor dos '
                    'voluntários. Encontrou um novo lar cheio de sol na janela e sachês.'
                ),
                'status': Animal.Status.ADOTADO,
                'chegada': _meses_atras(hoje, 8),
                'adotado_em': agora - timedelta(days=65),
            },
            {
                'slug': 'fred',
                'nome': 'Fred',
                'especie': Animal.Especie.GATO,
                'sexo': Animal.Sexo.MACHO,
                'porte': Animal.Porte.MEDIO,
                'nascimento_aproximado': _meses_atras(hoje, 38),
                'castrado': True,
                'vacinado': True,
                'temperamento': 'tranquilo, guloso e amigo de outros gatos',
                'historia': (
                    'Fred é um frajola muito gentil que passou pelo abrigo depois de ser resgatado '
                    'em um condomínio. Acabou de ser adotado e está se adaptando ao novo lar.'
                ),
                'status': Animal.Status.ADOTADO,
                'chegada': _meses_atras(hoje, 6),
                'adotado_em': agora - timedelta(days=5),
            },
            {
                'slug': 'floquinho',
                'nome': 'Floquinho',
                'especie': Animal.Especie.OUTRO,
                'sexo': Animal.Sexo.MACHO,
                'porte': Animal.Porte.PEQUENO,
                'nascimento_aproximado': _meses_atras(hoje, 14),
                'castrado': True,
                'vacinado': False,
                'temperamento': 'manso, curioso e adora folhas verdes frescas',
                'historia': (
                    'Floquinho é um coelho anão entregue ao abrigo por uma família que não '
                    'conseguia mais oferecer o espaço adequado. Está acostumado a interagir com '
                    'pessoas e adora explorar tapetes seguros.'
                ),
                'status': Animal.Status.DISPONIVEL,
                'chegada': _meses_atras(hoje, 8),
            },
            {
                'slug': 'canela',
                'nome': 'Canela',
                'especie': Animal.Especie.OUTRO,
                'sexo': Animal.Sexo.FEMEA,
                'porte': Animal.Porte.PEQUENO,
                'nascimento_aproximado': _meses_atras(hoje, 10),
                'castrado': False,
                'vacinado': False,
                'temperamento': 'dócil, comunicativa e apaixonada por cenoura e pepino',
                'historia': (
                    'Canela é uma porquinha-da-índia muito simpática que faz barulhinhos alegres '
                    'sempre que escuta o saco de feno abrir. Precisa de um cercado amplo e rotina '
                    'com vegetais ricos em vitamina C.'
                ),
                'status': Animal.Status.DISPONIVEL,
                'chegada': _meses_atras(hoje, 3),
            },
            {
                'slug': 'kiko',
                'nome': 'Kiko',
                'especie': Animal.Especie.OUTRO,
                'sexo': Animal.Sexo.MACHO,
                'porte': Animal.Porte.PEQUENO,
                'nascimento_aproximado': _meses_atras(hoje, 18),
                'castrado': False,
                'vacinado': False,
                'temperamento': 'assobiador, sociável e gosta de subir no ombro',
                'historia': (
                    'Kiko é uma calopsita mansa resgatada após se perder em um bairro residencial '
                    'sem que o antigo tutor fosse encontrado. Adora música, carinho na nuca e '
                    'sementes selecionadas.'
                ),
                'status': Animal.Status.DISPONIVEL,
                'chegada': _meses_atras(hoje, 1),
            },
        ]

        resultado: dict[str, Animal] = {}
        for item in definicoes:
            slug = item['slug']
            adotado_em = item.get('adotado_em')
            animal = Animal.objects.filter(nome=item['nome']).first()
            if animal is None:
                animal = Animal(
                    nome=item['nome'],
                    especie=item['especie'],
                    sexo=item['sexo'],
                    porte=item['porte'],
                    nascimento_aproximado=item['nascimento_aproximado'],
                    castrado=item['castrado'],
                    vacinado=item['vacinado'],
                    temperamento=item['temperamento'],
                    historia=item['historia'],
                    status=item['status'],
                    chegada=item['chegada'],
                    adotado_em=adotado_em,
                )
                animal.foto.save(
                    f'{slug}.jpg',
                    obter_imagem_seed(slug, especie=item['especie']),
                    save=False,
                )
                animal.save()
            elif not animal.foto:
                animal.foto.save(
                    f'{slug}.jpg',
                    obter_imagem_seed(slug, especie=item['especie']),
                    save=True,
                )
            resultado[slug] = animal
        return resultado

    def _criar_pedidos(
        self,
        usuarios: dict[str, User],
        animais: dict[str, Animal],
    ) -> dict[str, PedidoAdocao]:
        agora = timezone.now()
        definicoes = [
            # Bolinha (em_processo): 3 pedidos ativos ao mesmo tempo!
            {
                'chave': 'bolinha_maria',
                'adotante': usuarios['maria'],
                'animal': animais['bolinha'],
                'telefone': '(84) 99911-2233',
                'tipo_moradia': PedidoAdocao.TipoMoradia.APARTAMENTO,
                'outros_animais': False,
                'todos_concordam': True,
                'motivacao': (
                    'Sempre sonhei em adotar um filhotinho de porte pequeno para fazer parte da '
                    'minha família. Trabalho em home office e tenho disponibilidade para cuidar, '
                    'passear todos os dias e acompanhar todas as vacinas dele.'
                ),
                'status': PedidoAdocao.Status.EM_ANALISE,
                'resposta': '',
                'criado_em': agora - timedelta(days=4),
                'analisado_em': agora - timedelta(days=2),
            },
            {
                'chave': 'bolinha_joao',
                'adotante': usuarios['joao'],
                'animal': animais['bolinha'],
                'telefone': '(84) 99822-3344',
                'tipo_moradia': PedidoAdocao.TipoMoradia.CASA_COM_QUINTAL,
                'outros_animais': True,
                'todos_concordam': True,
                'motivacao': (
                    'Já adotei a Amora aqui no abrigo e ela está super feliz. Queremos dar um '
                    'irmãozinho brincalhão para ela em nossa casa com quintal totalmente murado '
                    'e seguro para filhotes.'
                ),
                'status': PedidoAdocao.Status.ENVIADO,
                'resposta': '',
                'criado_em': agora - timedelta(days=2),
            },
            {
                'chave': 'bolinha_ana',
                'adotante': usuarios['ana'],
                'animal': animais['bolinha'],
                'telefone': '(84) 99733-4455',
                'tipo_moradia': PedidoAdocao.TipoMoradia.CASA_COM_QUINTAL,
                'outros_animais': True,
                'todos_concordam': True,
                'motivacao': (
                    'Acompanho o trabalho do abrigo há meses e me encantei pelo Bolinha. Temos '
                    'espaço, reserva financeira para veterinário e toda a família está animada '
                    'para recebê-lo com muito carinho.'
                ),
                'status': PedidoAdocao.Status.ENVIADO,
                'resposta': '',
                'criado_em': agora - timedelta(days=1),
            },
            # Thor (em_processo): 1 em_analise + 1 cancelado
            {
                'chave': 'thor_carlos',
                'adotante': usuarios['carlos'],
                'animal': animais['thor'],
                'telefone': '(84) 99644-5566',
                'tipo_moradia': PedidoAdocao.TipoMoradia.CASA_COM_QUINTAL,
                'outros_animais': True,
                'todos_concordam': True,
                'motivacao': (
                    'Moro em uma casa ampla com quintal gramado e faço caminhadas todas as manhãs. '
                    'O Thor terá muito espaço, atenção veterinária e uma rotina ativa e saudável '
                    'comigo e com a minha família.'
                ),
                'status': PedidoAdocao.Status.EM_ANALISE,
                'resposta': '',
                'criado_em': agora - timedelta(days=5),
                'analisado_em': agora - timedelta(days=3),
            },
            {
                'chave': 'thor_joao_cancelado',
                'adotante': usuarios['joao'],
                'animal': animais['thor'],
                'telefone': '(84) 99822-3344',
                'tipo_moradia': PedidoAdocao.TipoMoradia.CASA_SEM_QUINTAL,
                'outros_animais': True,
                'todos_concordam': True,
                'motivacao': (
                    'Achei o Thor lindo e muito simpático nas fotos do abrigo. Gostaria de dar um '
                    'lar acolhedor para ele e passear bastante no parque perto da minha casa.'
                ),
                'status': PedidoAdocao.Status.CANCELADO,
                'resposta': '',
                'criado_em': agora - timedelta(days=10),
                'finalizado_em': agora - timedelta(days=9),
            },
            # Salem (em_processo): 1 em_analise
            {
                'chave': 'salem_ana',
                'adotante': usuarios['ana'],
                'animal': animais['salem'],
                'telefone': '(84) 99733-4455',
                'tipo_moradia': PedidoAdocao.TipoMoradia.APARTAMENTO,
                'outros_animais': True,
                'todos_concordam': True,
                'motivacao': (
                    'Meu apartamento já tem telas de proteção em todas as janelas e sacada. '
                    'Adoro gatos pretos e quero oferecer um ambiente calmo, enriquecido com '
                    'arranhadores e muito afeto para o Salem.'
                ),
                'status': PedidoAdocao.Status.EM_ANALISE,
                'resposta': '',
                'criado_em': agora - timedelta(days=6),
                'analisado_em': agora - timedelta(days=4),
            },
            # Paçoca (disponivel): 1 enviado + 1 recusado
            {
                'chave': 'pacoca_carlos',
                'adotante': usuarios['carlos'],
                'animal': animais['pacoca'],
                'telefone': '(84) 99644-5566',
                'tipo_moradia': PedidoAdocao.TipoMoradia.CASA_COM_QUINTAL,
                'outros_animais': True,
                'todos_concordam': True,
                'motivacao': (
                    'Vi que o Paçoca está há bastante tempo no abrigo esperando uma chance. '
                    'Nossa casa tem quintal cercado e adoraríamos dar a ele o lar definitivo '
                    'cheio de passeios e carinho que ele merece.'
                ),
                'status': PedidoAdocao.Status.ENVIADO,
                'resposta': '',
                'criado_em': agora - timedelta(days=1),
            },
            {
                'chave': 'pacoca_joao_recusado',
                'adotante': usuarios['joao'],
                'animal': animais['pacoca'],
                'telefone': '(84) 99822-3344',
                'tipo_moradia': PedidoAdocao.TipoMoradia.CASA_SEM_QUINTAL,
                'outros_animais': False,
                'todos_concordam': True,
                'motivacao': (
                    'Quero adotar o Paçoca para ser meu companheiro de casa. Sempre tive vontade '
                    'de ter um vira-lata caramelo e vou cuidar bem da alimentação e dos passeios.'
                ),
                'status': PedidoAdocao.Status.RECUSADO,
                'resposta': (
                    'No momento buscamos um ambiente com muro/portão totalmente fechado para o '
                    'Paçoca, pois ele ainda tenta sair correndo quando a porta da rua abre.'
                ),
                'criado_em': agora - timedelta(days=18),
                'analisado_em': agora - timedelta(days=16),
                'finalizado_em': agora - timedelta(days=15),
            },
            # Mingau (disponivel): 1 enviado
            {
                'chave': 'mingau_maria',
                'adotante': usuarios['maria'],
                'animal': animais['mingau'],
                'telefone': '(84) 99911-2233',
                'tipo_moradia': PedidoAdocao.TipoMoradia.APARTAMENTO,
                'outros_animais': True,
                'todos_concordam': True,
                'motivacao': (
                    'Nosso apartamento é 100% telado e o Fred se adaptou super bem aqui. '
                    'Queremos adotar o Mingau para que eles façam companhia um ao outro durante '
                    'o dia com muitos brinquedos e carinho.'
                ),
                'status': PedidoAdocao.Status.ENVIADO,
                'resposta': '',
                'criado_em': agora - timedelta(hours=12),
            },
            # Amora (adotado): 1 aprovado (João) + 1 recusado automaticamente (Carlos)
            {
                'chave': 'amora_joao_aprovado',
                'adotante': usuarios['joao'],
                'animal': animais['amora'],
                'telefone': '(84) 99822-3344',
                'tipo_moradia': PedidoAdocao.TipoMoradia.APARTAMENTO,
                'outros_animais': False,
                'todos_concordam': True,
                'motivacao': (
                    'Moro em apartamento tranquilo e passo grande parte do dia em casa. Procuro '
                    'uma cachorrinha de porte pequeno e calma como a Amora para cuidar com muita '
                    'dedicação, amor e responsabilidade.'
                ),
                'status': PedidoAdocao.Status.APROVADO,
                'resposta': (
                    'Parabéns, João! Seu perfil combinou perfeitamente com a Amora. '
                    'Aguardamos você no abrigo para assinar o termo e buscá-la!'
                ),
                'criado_em': agora - timedelta(days=40),
                'analisado_em': agora - timedelta(days=37),
                'finalizado_em': agora - timedelta(days=35),
            },
            {
                'chave': 'amora_carlos_recusado_auto',
                'adotante': usuarios['carlos'],
                'animal': animais['amora'],
                'telefone': '(84) 99644-5566',
                'tipo_moradia': PedidoAdocao.TipoMoradia.CASA_COM_QUINTAL,
                'outros_animais': True,
                'todos_concordam': True,
                'motivacao': (
                    'Achamos a Amora uma fofura e gostaríamos muito de trazê-la para morar '
                    'conosco. Temos experiência com cães de porte pequeno e cuidados veterinários '
                    'regulares em casa.'
                ),
                'status': PedidoAdocao.Status.RECUSADO,
                'resposta': PedidoAdocao.MENSAGEM_RECUSA_AUTOMATICA,
                'criado_em': agora - timedelta(days=38),
                'finalizado_em': agora - timedelta(days=35),
            },
            # Pipoca (adotado): 1 aprovado (Ana)
            {
                'chave': 'pipoca_ana_aprovado',
                'adotante': usuarios['ana'],
                'animal': animais['pipoca'],
                'telefone': '(84) 99733-4455',
                'tipo_moradia': PedidoAdocao.TipoMoradia.CASA_COM_QUINTAL,
                'outros_animais': False,
                'todos_concordam': True,
                'motivacao': (
                    'Temos uma casa com quintal grande e adoramos atividades ao ar livre. '
                    'Quando conhecemos a história de superação da Pipoca, toda a família '
                    'decidiu que queria fazer parte do recomeço dela.'
                ),
                'status': PedidoAdocao.Status.APROVADO,
                'resposta': 'Adoção aprovada com muito carinho! A Pipoca vai amar o quintal de vocês.',
                'criado_em': agora - timedelta(days=102),
                'analisado_em': agora - timedelta(days=98),
                'finalizado_em': agora - timedelta(days=95),
            },
            # Nina (adotado): 1 aprovado (Carlos)
            {
                'chave': 'nina_carlos_aprovado',
                'adotante': usuarios['carlos'],
                'animal': animais['nina'],
                'telefone': '(84) 99644-5566',
                'tipo_moradia': PedidoAdocao.TipoMoradia.APARTAMENTO,
                'outros_animais': False,
                'todos_concordam': True,
                'motivacao': (
                    'Instalamos telas novas em todas as janelas e preparamos caminha, fonte de '
                    'água e arranhador para receber a Nina. Trabalho de casa e vou acompanhar '
                    'toda a adaptação dela com calma.'
                ),
                'status': PedidoAdocao.Status.APROVADO,
                'resposta': 'Adoção aprovada! Obrigado por preparar tudo com tanto cuidado para a Nina.',
                'criado_em': agora - timedelta(days=72),
                'analisado_em': agora - timedelta(days=68),
                'finalizado_em': agora - timedelta(days=65),
            },
            # Fred (adotado): 1 aprovado (Maria) SEM história (pronto para testar D4!)
            {
                'chave': 'fred_maria_aprovado',
                'adotante': usuarios['maria'],
                'animal': animais['fred'],
                'telefone': '(84) 99911-2233',
                'tipo_moradia': PedidoAdocao.TipoMoradia.APARTAMENTO,
                'outros_animais': False,
                'todos_concordam': True,
                'motivacao': (
                    'Sempre quis adotar um gato adulto e calmo. Meu apartamento é todo telado e '
                    'tranquilo, ideal para o Fred descansar ao sol e receber muito amor todos os '
                    'dias.'
                ),
                'status': PedidoAdocao.Status.APROVADO,
                'resposta': 'Parabéns, Maria! O Fred já pode ir para o novo lar com você.',
                'criado_em': agora - timedelta(days=11),
                'analisado_em': agora - timedelta(days=8),
                'finalizado_em': agora - timedelta(days=5),
            },
        ]

        resultado: dict[str, PedidoAdocao] = {}
        for item in definicoes:
            pedido = PedidoAdocao.objects.filter(
                adotante=item['adotante'],
                animal=item['animal'],
                status=item['status'],
            ).first()
            if pedido is None:
                pedido = PedidoAdocao.objects.create(
                    adotante=item['adotante'],
                    animal=item['animal'],
                    telefone=item['telefone'],
                    tipo_moradia=item['tipo_moradia'],
                    outros_animais=item['outros_animais'],
                    todos_concordam=item['todos_concordam'],
                    motivacao=item['motivacao'],
                    status=item['status'],
                    resposta=item['resposta'],
                    analisado_em=item.get('analisado_em'),
                    finalizado_em=item.get('finalizado_em'),
                )
                PedidoAdocao.objects.filter(pk=pedido.pk).update(
                    criado_em=item['criado_em'],
                )
                pedido.refresh_from_db()
            resultado[item['chave']] = pedido
        return resultado

    def _criar_historias(self, pedidos: dict[str, PedidoAdocao]) -> list[Historia]:
        agora = timezone.now()
        definicoes = [
            {
                'pedido': pedidos['pipoca_ana_aprovado'],
                'slug_foto': 'historia-pipoca',
                'especie': Animal.Especie.CACHORRO,
                'texto': (
                    'A Pipoca transformou a nossa casa desde o primeiro dia! Ela corre pelo '
                    'quintal atrás da bolinha amarela, espera a gente na porta toda tarde e '
                    'enche os nossos finais de semana de alegria. Adotar foi a melhor decisão '
                    'que já tomamos.'
                ),
                'criada_em': agora - timedelta(days=60),
            },
            {
                'pedido': pedidos['nina_carlos_aprovado'],
                'slug_foto': 'historia-nina',
                'especie': Animal.Especie.GATO,
                'texto': (
                    'Nos primeiros dois dias a Nina ficou explorando cada cantinho com cautela, '
                    'mas hoje é a dona oficial da cama e do sol da tarde! Ela acompanha minhas '
                    'reuniões de trabalho cochilando ao lado do notebook e ronrona alto só de '
                    'ouvir o nome dela.'
                ),
                'criada_em': agora - timedelta(days=35),
            },
            {
                'pedido': pedidos['amora_joao_aprovado'],
                'slug_foto': 'historia-amora',
                'especie': Animal.Especie.CACHORRO,
                'texto': (
                    'A Amora conquistou todo o prédio! Ela ama se enrolar na manta colorida do '
                    'sofá depois dos passeios no fim de tarde e não desgruda de mim na hora de '
                    'assistir filme. Obrigado ao abrigo por cuidar tão bem dela até nos '
                    'encontrarmos!'
                ),
                'criada_em': agora - timedelta(days=10),
            },
        ]

        criadas: list[Historia] = []
        for item in definicoes:
            historia = Historia.objects.filter(pedido=item['pedido']).first()
            if historia is None:
                historia = Historia(
                    pedido=item['pedido'],
                    texto=item['texto'],
                )
                historia.foto.save(
                    f"{item['slug_foto']}.jpg",
                    obter_imagem_seed(item['slug_foto'], especie=item['especie']),
                    save=False,
                )
                historia.save()
                Historia.objects.filter(pk=historia.pk).update(
                    criada_em=item['criada_em'],
                )
                historia.refresh_from_db()
            criadas.append(historia)
        return criadas
