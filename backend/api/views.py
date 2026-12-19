from datetime import datetime

from django.db import connection, transaction
from django.db.models import Count, IntegerField, OuterRef, ProtectedError, Q, Subquery, Value
from django.db.models.functions import Coalesce, TruncMonth
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .filters import AnimalFilter, PedidoAdocaoFilter
from .models import Animal, Historia, PedidoAdocao
from .permissions import (
    DonoOuAdminPedido,
    PermissaoHistoria,
    SomenteAdmin,
    SomenteAdminEscreve,
    SomenteAdotante,
    SomenteDonoPedido,
)
from .serializers import (
    AlterarSenhaSerializer,
    AnimalSerializer,
    AprovarPedidoSerializer,
    CadastroSerializer,
    EstatisticasAnimaisSerializer,
    HistoriaSerializer,
    LoginSerializer,
    PedidoAdocaoCriacaoSerializer,
    PedidoAdocaoLeituraSerializer,
    RecusarPedidoSerializer,
    UsuarioSerializer,
)

MESES_PT_BR = {
    1: 'Jan',
    2: 'Fev',
    3: 'Mar',
    4: 'Abr',
    5: 'Mai',
    6: 'Jun',
    7: 'Jul',
    8: 'Ago',
    9: 'Set',
    10: 'Out',
    11: 'Nov',
    12: 'Dez',
}


def ultimos_meses(quantidade: int = 6) -> list[tuple[int, int]]:
    hoje = timezone.localdate()
    ano = hoje.year
    mes = hoje.month
    lista = []
    for _ in range(quantidade):
        lista.append((ano, mes))
        mes -= 1
        if mes == 0:
            mes = 12
            ano -= 1
    lista.reverse()
    return lista


def _reverter_animal_se_sem_em_analise(animal: Animal) -> None:
    if animal.status != Animal.Status.EM_PROCESSO:
        return
    existe_em_analise = PedidoAdocao.objects.filter(
        animal=animal,
        status=PedidoAdocao.Status.EM_ANALISE,
    ).exists()
    if not existe_em_analise:
        animal.status = Animal.Status.DISPONIVEL
        animal.save(update_fields=['status', 'adotado_em'])


@extend_schema(tags=['Sistema'])
class HealthCheckView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    @extend_schema(summary='Verificação de saúde do serviço', responses={200: dict})
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1')
        return Response({'status': 'ok'})


@extend_schema(tags=['Autenticação'])
class CadastroView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(
        summary='Cadastrar novo adotante',
        request=CadastroSerializer,
        responses={201: UsuarioSerializer},
    )
    def post(self, request):
        serializer = CadastroSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UsuarioSerializer(user).data, status=status.HTTP_201_CREATED)


@extend_schema(tags=['Autenticação'])
class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer


@extend_schema(tags=['Autenticação'])
class RenovarTokenView(TokenRefreshView):
    pass


@extend_schema(tags=['Autenticação'])
class EuView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary='Dados do usuário logado',
        responses={200: UsuarioSerializer},
    )
    def get(self, request):
        return Response(UsuarioSerializer(request.user).data)

    @extend_schema(
        summary='Atualizar nome do usuário logado',
        request=UsuarioSerializer,
        responses={200: UsuarioSerializer},
    )
    def patch(self, request):
        serializer = UsuarioSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


@extend_schema(tags=['Autenticação'])
class AlterarSenhaView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary='Alterar senha do usuário logado',
        request=AlterarSenhaSerializer,
        responses={204: None},
    )
    def post(self, request):
        serializer = AlterarSenhaSerializer(
            data=request.data,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['nova_senha'])
        request.user.save(update_fields=['password'])
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema_view(
    list=extend_schema(
        tags=['Animais'],
        summary='Listar animais',
        description=(
            'Por padrão lista apenas animais com status "disponivel" e "em_processo". '
            'Passe ?status=adotado para ver adotados ou ?status=todos para incluir todos.'
        ),
        parameters=[
            OpenApiParameter(
                name='status',
                description='Filtra por status (disponivel, em_processo, adotado, lista separada por vírgula ou "todos").',
                required=False,
                type=str,
            ),
        ],
    ),
    retrieve=extend_schema(tags=['Animais'], summary='Detalhar animal'),
    create=extend_schema(tags=['Animais'], summary='Cadastrar animal (admin)'),
    update=extend_schema(tags=['Animais'], summary='Atualizar animal (admin)'),
    partial_update=extend_schema(tags=['Animais'], summary='Atualizar parcialmente animal (admin)'),
    destroy=extend_schema(tags=['Animais'], summary='Excluir animal sem pedidos (admin)'),
)
class AnimalViewSet(viewsets.ModelViewSet):
    serializer_class = AnimalSerializer
    permission_classes = [SomenteAdminEscreve]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_class = AnimalFilter
    search_fields = ['nome', 'temperamento']
    ordering_fields = ['chegada', 'nascimento_aproximado']
    ordering = ['-chegada', 'id']

    def get_queryset(self):
        qs = Animal.objects.annotate(
            pedidos_ativos_count=Count(
                'pedidos',
                filter=Q(pedidos__status__in=PedidoAdocao.STATUS_ATIVOS),
                distinct=True,
            ),
            total_pedidos_count=Count('pedidos', distinct=True),
        )

        if self.action == 'list' and not self.request.query_params.get('status'):
            qs = qs.filter(status__in=Animal.STATUS_PUBLICOS_PADRAO)

        return qs

    def destroy(self, request, *args, **kwargs):
        animal = self.get_object()
        if animal.pedidos.exists():
            return Response(
                {'detail': 'Não é possível excluir um animal que possui pedidos de adoção.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            self.perform_destroy(animal)
        except ProtectedError:
            return Response(
                {'detail': 'Não é possível excluir um animal que possui pedidos de adoção.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(
        tags=['Animais'],
        summary='Estatísticas do abrigo e adoções por mês (últimos 6 meses)',
        responses={200: EstatisticasAnimaisSerializer},
    )
    @action(
        detail=False,
        methods=['get'],
        url_path='estatisticas',
        permission_classes=[permissions.AllowAny],
    )
    def estatisticas(self, request):
        totais = Animal.objects.aggregate(
            disponiveis=Count('id', filter=Q(status=Animal.Status.DISPONIVEL)),
            em_processo=Count('id', filter=Q(status=Animal.Status.EM_PROCESSO)),
            adotados=Count('id', filter=Q(status=Animal.Status.ADOTADO)),
        )

        meses_janela = ultimos_meses(6)
        primeiro_ano, primeiro_mes = meses_janela[0]
        inicio_periodo = timezone.make_aware(
            datetime(primeiro_ano, primeiro_mes, 1, 0, 0, 0),
            timezone.get_current_timezone(),
        )

        agregado = (
            Animal.objects.filter(
                status=Animal.Status.ADOTADO,
                adotado_em__gte=inicio_periodo,
            )
            .annotate(mes_ref=TruncMonth('adotado_em'))
            .values('mes_ref')
            .annotate(total=Count('id'))
        )

        mapa_meses: dict[tuple[int, int], int] = {}
        for item in agregado:
            mes_ref = item['mes_ref']
            if mes_ref is not None:
                mapa_meses[(mes_ref.year, mes_ref.month)] = item['total']

        adotados_por_mes = [
            {
                'mes': f'{ano:04d}-{mes:02d}',
                'label': f'{MESES_PT_BR[mes]}/{ano}',
                'total': mapa_meses.get((ano, mes), 0),
            }
            for ano, mes in meses_janela
        ]

        dados = {
            'disponiveis': totais['disponiveis'],
            'em_processo': totais['em_processo'],
            'adotados': totais['adotados'],
            'adotados_por_mes': adotados_por_mes,
        }
        return Response(dados)


@extend_schema_view(
    list=extend_schema(
        tags=['Pedidos de adoção'],
        summary='Listar pedidos de adoção',
        description='Adotante vê apenas os próprios pedidos; administrador vê todos.',
    ),
    retrieve=extend_schema(
        tags=['Pedidos de adoção'],
        summary='Detalhar pedido de adoção com o animal aninhado',
    ),
    create=extend_schema(
        tags=['Pedidos de adoção'],
        summary='Enviar pedido de adoção (adotante)',
        request=PedidoAdocaoCriacaoSerializer,
        responses={201: PedidoAdocaoLeituraSerializer},
    ),
)
class PedidoAdocaoViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet,
):
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_class = PedidoAdocaoFilter
    search_fields = [
        'adotante__first_name',
        'adotante__last_name',
        'adotante__username',
        'adotante__email',
    ]
    ordering_fields = ['criado_em']
    ordering = ['-criado_em', '-id']

    def get_permissions(self):
        if self.action == 'create':
            return [SomenteAdotante()]
        if self.action in ('analisar', 'aprovar', 'recusar'):
            return [SomenteAdmin()]
        if self.action == 'cancelar':
            return [SomenteDonoPedido()]
        return [DonoOuAdminPedido()]

    def get_serializer_class(self):
        if self.action == 'create':
            return PedidoAdocaoCriacaoSerializer
        if self.action == 'aprovar':
            return AprovarPedidoSerializer
        if self.action == 'recusar':
            return RecusarPedidoSerializer
        return PedidoAdocaoLeituraSerializer

    def _base_queryset(self):
        ativos_subquery = (
            PedidoAdocao.objects.filter(
                animal_id=OuterRef('animal_id'),
                status__in=PedidoAdocao.STATUS_ATIVOS,
            )
            .values('animal_id')
            .annotate(total=Count('id'))
            .values('total')[:1]
        )
        return PedidoAdocao.objects.select_related(
            'adotante',
            'animal',
            'historia',
        ).annotate(
            animal_pedidos_ativos_count=Coalesce(
                Subquery(ativos_subquery, output_field=IntegerField()),
                Value(0),
            )
        )

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return PedidoAdocao.objects.none()

        qs = self._base_queryset()
        user = self.request.user
        if not user.is_authenticated:
            return qs.none()
        if user.is_staff:
            return qs
        return qs.filter(adotante=user)

    def _serializar_pedido(self, pedido_id: int) -> dict:
        pedido = self._base_queryset().get(pk=pedido_id)
        return PedidoAdocaoLeituraSerializer(
            pedido,
            context=self.get_serializer_context(),
        ).data

    def create(self, request, *args, **kwargs):
        with transaction.atomic():
            serializer = PedidoAdocaoCriacaoSerializer(
                data=request.data,
                context=self.get_serializer_context(),
            )
            serializer.is_valid(raise_exception=True)

            animal = Animal.objects.select_for_update().get(
                pk=serializer.validated_data['animal'].pk
            )
            if animal.status not in Animal.STATUS_PUBLICOS_PADRAO:
                return Response(
                    {'non_field_errors': ['Este animal já foi adotado e não aceita novos pedidos.']},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if PedidoAdocao.objects.filter(
                adotante=request.user,
                animal=animal,
                status__in=PedidoAdocao.STATUS_ATIVOS,
            ).exists():
                return Response(
                    {'non_field_errors': ['Você já possui um pedido ativo para este animal.']},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            ativos_usuario = PedidoAdocao.objects.filter(
                adotante=request.user,
                status__in=PedidoAdocao.STATUS_ATIVOS,
            ).count()
            if ativos_usuario >= PedidoAdocao.LIMITE_ATIVOS_POR_ADOTANTE:
                return Response(
                    {'non_field_errors': ['Você atingiu o limite máximo de 3 pedidos de adoção ativos.']},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            pedido = serializer.save(
                adotante=request.user,
                status=PedidoAdocao.Status.ENVIADO,
            )

        return Response(
            self._serializar_pedido(pedido.pk),
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(
        tags=['Pedidos de adoção'],
        summary='Iniciar análise do pedido (admin)',
        request=None,
        responses={200: PedidoAdocaoLeituraSerializer},
    )
    @action(detail=True, methods=['post'], url_path='analisar')
    def analisar(self, request, pk=None):
        pedido_ref = self.get_object()
        with transaction.atomic():
            pedido = PedidoAdocao.objects.select_for_update().get(pk=pedido_ref.pk)
            animal = Animal.objects.select_for_update().get(pk=pedido.animal_id)

            if pedido.status != PedidoAdocao.Status.ENVIADO:
                return Response(
                    {'detail': 'Apenas pedidos enviados podem entrar em análise.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if animal.status == Animal.Status.ADOTADO:
                return Response(
                    {'detail': 'Este animal já foi adotado.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            pedido.status = PedidoAdocao.Status.EM_ANALISE
            pedido.analisado_em = timezone.now()
            pedido.save(update_fields=['status', 'analisado_em'])

            if animal.status != Animal.Status.EM_PROCESSO:
                animal.status = Animal.Status.EM_PROCESSO
                animal.save(update_fields=['status', 'adotado_em'])

        return Response(self._serializar_pedido(pedido.pk))

    @extend_schema(
        tags=['Pedidos de adoção'],
        summary='Aprovar pedido em análise (admin)',
        request=AprovarPedidoSerializer,
        responses={200: PedidoAdocaoLeituraSerializer},
    )
    @action(detail=True, methods=['post'], url_path='aprovar')
    def aprovar(self, request, pk=None):
        pedido_ref = self.get_object()
        serializer = AprovarPedidoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        resposta = serializer.validated_data.get('resposta', '')

        with transaction.atomic():
            pedido = PedidoAdocao.objects.select_for_update().get(pk=pedido_ref.pk)
            animal = Animal.objects.select_for_update().get(pk=pedido.animal_id)

            if pedido.status != PedidoAdocao.Status.EM_ANALISE:
                return Response(
                    {'detail': 'Apenas pedidos em análise podem ser aprovados.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if animal.status == Animal.Status.ADOTADO:
                return Response(
                    {'detail': 'Este animal já foi adotado.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            agora = timezone.now()
            pedido.status = PedidoAdocao.Status.APROVADO
            pedido.resposta = resposta
            pedido.finalizado_em = agora
            pedido.save(update_fields=['status', 'resposta', 'finalizado_em'])

            animal.status = Animal.Status.ADOTADO
            animal.adotado_em = agora
            animal.save(update_fields=['status', 'adotado_em'])

            PedidoAdocao.objects.select_for_update().filter(
                animal=animal,
                status__in=PedidoAdocao.STATUS_ATIVOS,
            ).exclude(pk=pedido.pk).update(
                status=PedidoAdocao.Status.RECUSADO,
                resposta=PedidoAdocao.MENSAGEM_RECUSA_AUTOMATICA,
                finalizado_em=agora,
            )

        return Response(self._serializar_pedido(pedido.pk))

    @extend_schema(
        tags=['Pedidos de adoção'],
        summary='Recusar pedido enviado ou em análise (admin)',
        request=RecusarPedidoSerializer,
        responses={200: PedidoAdocaoLeituraSerializer},
    )
    @action(detail=True, methods=['post'], url_path='recusar')
    def recusar(self, request, pk=None):
        pedido_ref = self.get_object()
        with transaction.atomic():
            pedido = PedidoAdocao.objects.select_for_update().get(pk=pedido_ref.pk)
            animal = Animal.objects.select_for_update().get(pk=pedido.animal_id)

            if pedido.status not in PedidoAdocao.STATUS_ATIVOS:
                return Response(
                    {'detail': 'Apenas pedidos enviados ou em análise podem ser recusados.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            serializer = RecusarPedidoSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)

            pedido.status = PedidoAdocao.Status.RECUSADO
            pedido.resposta = serializer.validated_data['resposta']
            pedido.finalizado_em = timezone.now()
            pedido.save(update_fields=['status', 'resposta', 'finalizado_em'])

            _reverter_animal_se_sem_em_analise(animal)

        return Response(self._serializar_pedido(pedido.pk))

    @extend_schema(
        tags=['Pedidos de adoção'],
        summary='Cancelar pedido enviado ou em análise (dono)',
        request=None,
        responses={200: PedidoAdocaoLeituraSerializer},
    )
    @action(detail=True, methods=['post'], url_path='cancelar')
    def cancelar(self, request, pk=None):
        pedido_ref = self.get_object()
        with transaction.atomic():
            pedido = PedidoAdocao.objects.select_for_update().get(pk=pedido_ref.pk)
            animal = Animal.objects.select_for_update().get(pk=pedido.animal_id)

            if pedido.status not in PedidoAdocao.STATUS_ATIVOS:
                return Response(
                    {'detail': 'Apenas pedidos enviados ou em análise podem ser cancelados.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            pedido.status = PedidoAdocao.Status.CANCELADO
            pedido.finalizado_em = timezone.now()
            pedido.save(update_fields=['status', 'finalizado_em'])

            _reverter_animal_se_sem_em_analise(animal)

        return Response(self._serializar_pedido(pedido.pk))


@extend_schema_view(
    list=extend_schema(
        tags=['Histórias de adoção'],
        summary='Listar histórias de adoção (mais recentes primeiro)',
    ),
    retrieve=extend_schema(
        tags=['Histórias de adoção'],
        summary='Detalhar história de adoção',
    ),
    create=extend_schema(
        tags=['Histórias de adoção'],
        summary='Publicar história de adoção (adotante)',
    ),
    destroy=extend_schema(
        tags=['Histórias de adoção'],
        summary='Remover história de adoção (admin)',
    ),
)
class HistoriaViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    queryset = Historia.objects.select_related(
        'pedido',
        'pedido__animal',
        'pedido__adotante',
    ).order_by('-criada_em', '-id')
    serializer_class = HistoriaSerializer
    permission_classes = [PermissaoHistoria]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filter_backends = []
