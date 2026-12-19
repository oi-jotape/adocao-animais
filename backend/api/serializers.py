from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Q
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema_field
from PIL import Image, UnidentifiedImageError
from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import Animal, Historia, PedidoAdocao

FORMATOS_IMAGEM_PERMITIDOS = {'JPEG', 'PNG', 'WEBP', 'GIF'}


def nome_usuario(user: User) -> str:
    return user.get_full_name().strip() or user.username


def primeiro_nome_usuario(user: User) -> str:
    nome = nome_usuario(user)
    return nome.split()[0] if nome else user.username


def validar_imagem_upload(arquivo):
    max_mb = getattr(settings, 'MAX_IMAGE_UPLOAD_MB', 5)
    max_bytes = max_mb * 1024 * 1024
    if arquivo.size > max_bytes:
        raise serializers.ValidationError(
            f'A imagem não pode ultrapassar {max_mb} MB.'
        )

    pos = arquivo.tell() if hasattr(arquivo, 'tell') else 0
    try:
        img = Image.open(arquivo)
        formato = (img.format or '').upper()
        img.verify()
    except (UnidentifiedImageError, OSError):
        raise serializers.ValidationError('Envie um arquivo de imagem válido.')
    finally:
        if hasattr(arquivo, 'seek'):
            arquivo.seek(pos)

    if formato not in FORMATOS_IMAGEM_PERMITIDOS:
        raise serializers.ValidationError(
            'Formato de imagem não suportado. Use JPG, PNG, WEBP ou GIF.'
        )
    return arquivo


class LoginSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        username = attrs.get(self.username_field, '')
        if username and not User.objects.filter(username=username).exists():
            match = User.objects.filter(username__iexact=username.strip()).first()
            if match:
                attrs[self.username_field] = match.username
        return super().validate(attrs)


class CadastroSerializer(serializers.Serializer):
    nome = serializers.CharField(
        max_length=150,
        allow_blank=False,
        trim_whitespace=True,
    )
    email = serializers.EmailField()
    senha = serializers.CharField(
        write_only=True,
        style={'input_type': 'password'},
    )

    def validate_email(self, value: str) -> str:
        email = value.strip().lower()
        if User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).exists():
            raise serializers.ValidationError(
                'Já existe um usuário cadastrado com este e-mail.'
            )
        return email

    def validate(self, attrs):
        temp_user = User(
            username=attrs['email'],
            email=attrs['email'],
            first_name=attrs['nome'],
        )
        try:
            validate_password(attrs['senha'], user=temp_user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'senha': list(exc.messages)})
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(
            username=validated_data['email'],
            email=validated_data['email'],
            password=validated_data['senha'],
            first_name=validated_data['nome'],
            is_staff=False,
            is_superuser=False,
        )


class UsuarioSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(
        source='first_name',
        max_length=150,
        allow_blank=False,
        trim_whitespace=True,
    )

    class Meta:
        model = User
        fields = ['id', 'nome', 'email', 'is_staff']
        read_only_fields = ['id', 'email', 'is_staff']

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['nome'] = nome_usuario(instance)
        return data

    def update(self, instance, validated_data):
        if 'first_name' in validated_data:
            instance.first_name = validated_data['first_name']
            instance.last_name = ''
            instance.save(update_fields=['first_name', 'last_name'])
        return instance


class AlterarSenhaSerializer(serializers.Serializer):
    senha_atual = serializers.CharField(
        write_only=True,
        style={'input_type': 'password'},
    )
    nova_senha = serializers.CharField(
        write_only=True,
        style={'input_type': 'password'},
    )

    def validate_senha_atual(self, value: str) -> str:
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('Senha atual incorreta.')
        return value

    def validate_nova_senha(self, value: str) -> str:
        user = self.context['request'].user
        try:
            validate_password(value, user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value


class AdotanteResumoSerializer(serializers.ModelSerializer):
    nome = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'nome', 'email']
        read_only_fields = fields

    @extend_schema_field(OpenApiTypes.STR)
    def get_nome(self, obj: User) -> str:
        return nome_usuario(obj)


class AnimalResumoSerializer(serializers.ModelSerializer):
    idade = serializers.CharField(read_only=True)
    tempo_no_abrigo = serializers.CharField(read_only=True)

    class Meta:
        model = Animal
        fields = [
            'id',
            'nome',
            'especie',
            'sexo',
            'porte',
            'idade',
            'foto',
            'status',
            'chegada',
            'tempo_no_abrigo',
        ]
        read_only_fields = fields


class AnimalSerializer(serializers.ModelSerializer):
    idade = serializers.CharField(read_only=True)
    tempo_no_abrigo = serializers.CharField(read_only=True)
    pedidos_ativos = serializers.SerializerMethodField()
    total_pedidos = serializers.SerializerMethodField()

    class Meta:
        model = Animal
        fields = [
            'id',
            'nome',
            'especie',
            'sexo',
            'porte',
            'nascimento_aproximado',
            'idade',
            'castrado',
            'vacinado',
            'temperamento',
            'historia',
            'foto',
            'status',
            'chegada',
            'tempo_no_abrigo',
            'pedidos_ativos',
            'total_pedidos',
        ]
        read_only_fields = [
            'id',
            'idade',
            'status',
            'tempo_no_abrigo',
            'pedidos_ativos',
            'total_pedidos',
        ]

    @extend_schema_field(OpenApiTypes.INT)
    def get_pedidos_ativos(self, obj: Animal) -> int:
        if hasattr(obj, 'pedidos_ativos_count'):
            return obj.pedidos_ativos_count
        return obj.pedidos.filter(status__in=PedidoAdocao.STATUS_ATIVOS).count()

    @extend_schema_field(OpenApiTypes.INT)
    def get_total_pedidos(self, obj: Animal) -> int:
        if hasattr(obj, 'total_pedidos_count'):
            return obj.total_pedidos_count
        return obj.pedidos.count()

    def validate_nome(self, value: str) -> str:
        nome = value.strip()
        if not nome:
            raise serializers.ValidationError('Informe o nome do animal.')
        return nome

    def validate_historia(self, value: str) -> str:
        historia = value.strip()
        if not historia:
            raise serializers.ValidationError('Informe a história do animal.')
        return historia

    def validate_temperamento(self, value: str) -> str:
        return value.strip()

    def validate_nascimento_aproximado(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError(
                'A data de nascimento aproximado não pode estar no futuro.'
            )
        return value

    def validate_chegada(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError(
                'A data de chegada ao abrigo não pode estar no futuro.'
            )
        return value

    def validate_foto(self, value):
        if value is not None:
            return validar_imagem_upload(value)
        return value


class PedidoAdocaoLeituraSerializer(serializers.ModelSerializer):
    adotante = AdotanteResumoSerializer(read_only=True)
    animal = AnimalResumoSerializer(read_only=True)
    animal_id = serializers.IntegerField(read_only=True)
    outros_pedidos_ativos = serializers.SerializerMethodField()
    tem_historia = serializers.SerializerMethodField()
    historia_id = serializers.SerializerMethodField()

    class Meta:
        model = PedidoAdocao
        fields = [
            'id',
            'adotante',
            'animal',
            'animal_id',
            'telefone',
            'tipo_moradia',
            'outros_animais',
            'todos_concordam',
            'motivacao',
            'status',
            'resposta',
            'criado_em',
            'analisado_em',
            'finalizado_em',
            'outros_pedidos_ativos',
            'tem_historia',
            'historia_id',
        ]
        read_only_fields = fields

    @extend_schema_field(OpenApiTypes.INT)
    def get_outros_pedidos_ativos(self, obj: PedidoAdocao) -> int:
        if hasattr(obj, 'animal_pedidos_ativos_count'):
            total = obj.animal_pedidos_ativos_count
            if obj.status in PedidoAdocao.STATUS_ATIVOS:
                return max(total - 1, 0)
            return total
        return (
            PedidoAdocao.objects.filter(
                animal_id=obj.animal_id,
                status__in=PedidoAdocao.STATUS_ATIVOS,
            )
            .exclude(pk=obj.pk)
            .count()
        )

    @extend_schema_field(OpenApiTypes.BOOL)
    def get_tem_historia(self, obj: PedidoAdocao) -> bool:
        try:
            return obj.historia is not None
        except Historia.DoesNotExist:
            return False

    @extend_schema_field(OpenApiTypes.INT)
    def get_historia_id(self, obj: PedidoAdocao) -> int | None:
        try:
            return obj.historia.pk
        except Historia.DoesNotExist:
            return None


class PedidoAdocaoCriacaoSerializer(serializers.ModelSerializer):
    outros_animais = serializers.BooleanField(required=True)
    todos_concordam = serializers.BooleanField(required=True)

    class Meta:
        model = PedidoAdocao
        fields = [
            'animal',
            'telefone',
            'tipo_moradia',
            'outros_animais',
            'todos_concordam',
            'motivacao',
        ]

    def validate_telefone(self, value: str) -> str:
        telefone = value.strip()
        if not telefone:
            raise serializers.ValidationError('Informe um telefone para contato.')
        return telefone

    def validate_todos_concordam(self, value: bool) -> bool:
        if value is not True:
            raise serializers.ValidationError(
                'Todos na residência precisam concordar com a adoção.'
            )
        return value

    def validate_motivacao(self, value: str) -> str:
        texto = value.strip()
        if len(texto) < 50:
            raise serializers.ValidationError(
                'A motivação deve ter no mínimo 50 caracteres.'
            )
        return texto

    def validate(self, attrs):
        animal: Animal = attrs['animal']
        user = self.context['request'].user

        if animal.status not in Animal.STATUS_PUBLICOS_PADRAO:
            raise serializers.ValidationError(
                'Este animal já foi adotado e não aceita novos pedidos.'
            )

        if PedidoAdocao.objects.filter(
            adotante=user,
            animal=animal,
            status__in=PedidoAdocao.STATUS_ATIVOS,
        ).exists():
            raise serializers.ValidationError(
                'Você já possui um pedido ativo para este animal.'
            )

        ativos_usuario = PedidoAdocao.objects.filter(
            adotante=user,
            status__in=PedidoAdocao.STATUS_ATIVOS,
        ).count()
        if ativos_usuario >= PedidoAdocao.LIMITE_ATIVOS_POR_ADOTANTE:
            raise serializers.ValidationError(
                'Você atingiu o limite máximo de 3 pedidos de adoção ativos.'
            )

        return attrs


class AprovarPedidoSerializer(serializers.Serializer):
    resposta = serializers.CharField(
        required=False,
        allow_blank=True,
        default='',
        trim_whitespace=True,
    )


class RecusarPedidoSerializer(serializers.Serializer):
    resposta = serializers.CharField(
        required=True,
        allow_blank=False,
        trim_whitespace=True,
        error_messages={
            'required': 'Informe a resposta ao recusar o pedido.',
            'blank': 'Informe a resposta ao recusar o pedido.',
        },
    )


class HistoriaSerializer(serializers.ModelSerializer):
    animal = serializers.SerializerMethodField()
    animal_nome = serializers.CharField(source='pedido.animal.nome', read_only=True)
    adotante_primeiro_nome = serializers.SerializerMethodField()

    class Meta:
        model = Historia
        fields = [
            'id',
            'pedido',
            'texto',
            'foto',
            'criada_em',
            'animal',
            'animal_nome',
            'adotante_primeiro_nome',
        ]
        read_only_fields = [
            'id',
            'criada_em',
            'animal',
            'animal_nome',
            'adotante_primeiro_nome',
        ]

    @extend_schema_field(AnimalResumoSerializer)
    def get_animal(self, obj: Historia):
        return AnimalResumoSerializer(
            obj.pedido.animal,
            context=self.context,
        ).data

    @extend_schema_field(OpenApiTypes.STR)
    def get_adotante_primeiro_nome(self, obj: Historia) -> str:
        return primeiro_nome_usuario(obj.pedido.adotante)

    def validate_texto(self, value: str) -> str:
        texto = value.strip()
        if not texto:
            raise serializers.ValidationError('Conte como está sendo a história de adoção.')
        return texto

    def validate_foto(self, value):
        return validar_imagem_upload(value)

    def validate_pedido(self, pedido: PedidoAdocao) -> PedidoAdocao:
        user = self.context['request'].user
        if pedido.adotante_id != user.id:
            raise PermissionDenied(
                'Você só pode publicar uma história para um pedido seu.'
            )
        if pedido.status != PedidoAdocao.Status.APROVADO:
            raise serializers.ValidationError(
                'Só é possível publicar uma história para pedidos aprovados.'
            )
        if Historia.objects.filter(pedido=pedido).exists():
            raise serializers.ValidationError(
                'Já existe uma história publicada para este pedido.'
            )
        return pedido


class AdocoesPorMesSerializer(serializers.Serializer):
    mes = serializers.CharField()
    label = serializers.CharField()
    total = serializers.IntegerField()


class EstatisticasAnimaisSerializer(serializers.Serializer):
    disponiveis = serializers.IntegerField()
    em_processo = serializers.IntegerField()
    adotados = serializers.IntegerField()
    adotados_por_mes = AdocoesPorMesSerializer(many=True)
