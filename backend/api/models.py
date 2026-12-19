from datetime import date

from django.contrib.auth.models import User
from django.db import models
from django.utils import timezone


def calcular_idade_texto(data_nascimento: date, referencia: date | None = None) -> str:
    hoje = referencia or timezone.localdate()
    if data_nascimento > hoje:
        return 'Menos de 1 mês'

    meses_totais = (hoje.year - data_nascimento.year) * 12 + (hoje.month - data_nascimento.month)
    if hoje.day < data_nascimento.day:
        meses_totais -= 1

    if meses_totais < 1:
        return 'Menos de 1 mês'
    if meses_totais < 12:
        return '1 mês' if meses_totais == 1 else f'{meses_totais} meses'

    anos = meses_totais // 12
    return '1 ano' if anos == 1 else f'{anos} anos'


def calcular_tempo_abrigo_texto(data_chegada: date, referencia: date | None = None) -> str:
    hoje = referencia or timezone.localdate()
    dias = (hoje - data_chegada).days
    if dias <= 0:
        return 'Chegou hoje'
    if dias == 1:
        return '1 dia'
    if dias < 30:
        return f'{dias} dias'
    return calcular_idade_texto(data_chegada, referencia=hoje)


class Animal(models.Model):
    class Especie(models.TextChoices):
        CACHORRO = 'cachorro', 'Cachorro'
        GATO = 'gato', 'Gato'
        OUTRO = 'outro', 'Outro'

    class Sexo(models.TextChoices):
        MACHO = 'macho', 'Macho'
        FEMEA = 'femea', 'Fêmea'

    class Porte(models.TextChoices):
        PEQUENO = 'pequeno', 'Pequeno'
        MEDIO = 'medio', 'Médio'
        GRANDE = 'grande', 'Grande'

    class Status(models.TextChoices):
        DISPONIVEL = 'disponivel', 'Disponível'
        EM_PROCESSO = 'em_processo', 'Em processo'
        ADOTADO = 'adotado', 'Adotado'

    STATUS_PUBLICOS_PADRAO = (Status.DISPONIVEL, Status.EM_PROCESSO)

    nome = models.CharField(max_length=50)
    especie = models.CharField(max_length=20, choices=Especie.choices)
    sexo = models.CharField(max_length=10, choices=Sexo.choices)
    porte = models.CharField(max_length=10, choices=Porte.choices)
    nascimento_aproximado = models.DateField()
    castrado = models.BooleanField(default=False)
    vacinado = models.BooleanField(default=False)
    temperamento = models.CharField(max_length=200, blank=True, default='')
    historia = models.TextField()
    foto = models.ImageField(upload_to='animais/')
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DISPONIVEL,
    )
    chegada = models.DateField(default=timezone.localdate)
    adotado_em = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-chegada', 'id']
        verbose_name = 'Animal'
        verbose_name_plural = 'Animais'
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['especie']),
            models.Index(fields=['chegada']),
            models.Index(fields=['adotado_em']),
        ]

    @property
    def idade(self) -> str:
        return calcular_idade_texto(self.nascimento_aproximado)

    @property
    def tempo_no_abrigo(self) -> str:
        return calcular_tempo_abrigo_texto(self.chegada)

    def save(self, *args, **kwargs):
        if self.status == self.Status.ADOTADO and self.adotado_em is None:
            self.adotado_em = timezone.now()
        elif self.status != self.Status.ADOTADO and self.adotado_em is not None:
            self.adotado_em = None
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f'{self.nome} ({self.get_especie_display()})'


class PedidoAdocao(models.Model):
    class TipoMoradia(models.TextChoices):
        CASA_COM_QUINTAL = 'casa_com_quintal', 'Casa com quintal'
        CASA_SEM_QUINTAL = 'casa_sem_quintal', 'Casa sem quintal'
        APARTAMENTO = 'apartamento', 'Apartamento'

    class Status(models.TextChoices):
        ENVIADO = 'enviado', 'Enviado'
        EM_ANALISE = 'em_analise', 'Em análise'
        APROVADO = 'aprovado', 'Aprovado'
        RECUSADO = 'recusado', 'Recusado'
        CANCELADO = 'cancelado', 'Cancelado'

    STATUS_ATIVOS = (Status.ENVIADO, Status.EM_ANALISE)
    STATUS_FINALIZADOS = (Status.APROVADO, Status.RECUSADO, Status.CANCELADO)
    LIMITE_ATIVOS_POR_ADOTANTE = 3
    MENSAGEM_RECUSA_AUTOMATICA = 'O animal foi adotado por outra família'

    adotante = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='pedidos_adocao',
    )
    animal = models.ForeignKey(
        Animal,
        on_delete=models.PROTECT,
        related_name='pedidos',
    )
    telefone = models.CharField(max_length=20)
    tipo_moradia = models.CharField(max_length=25, choices=TipoMoradia.choices)
    outros_animais = models.BooleanField()
    todos_concordam = models.BooleanField()
    motivacao = models.TextField()
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ENVIADO,
    )
    resposta = models.TextField(blank=True, default='')
    criado_em = models.DateTimeField(auto_now_add=True)
    analisado_em = models.DateTimeField(null=True, blank=True)
    finalizado_em = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-criado_em', '-id']
        verbose_name = 'Pedido de adoção'
        verbose_name_plural = 'Pedidos de adoção'
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['criado_em']),
            models.Index(fields=['animal', 'status']),
            models.Index(fields=['adotante', 'status']),
        ]

    def __str__(self) -> str:
        return f'Pedido #{self.pk} - {self.animal.nome} ({self.get_status_display()})'


class Historia(models.Model):
    pedido = models.OneToOneField(
        PedidoAdocao,
        on_delete=models.CASCADE,
        related_name='historia',
    )
    texto = models.TextField()
    foto = models.ImageField(upload_to='historias/')
    criada_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-criada_em', '-id']
        verbose_name = 'História de adoção'
        verbose_name_plural = 'Histórias de adoção'
        indexes = [
            models.Index(fields=['criada_em']),
        ]

    def __str__(self) -> str:
        return f'História de {self.pedido.animal.nome} (Pedido #{self.pedido_id})'
