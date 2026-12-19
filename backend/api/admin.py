from django.contrib import admin

from .models import Animal, Historia, PedidoAdocao


@admin.register(Animal)
class AnimalAdmin(admin.ModelAdmin):
    list_display = (
        'nome',
        'especie',
        'sexo',
        'porte',
        'idade',
        'status',
        'castrado',
        'vacinado',
        'chegada',
    )
    list_filter = ('status', 'especie', 'sexo', 'porte', 'castrado', 'vacinado')
    search_fields = ('nome', 'temperamento', 'historia')
    ordering = ('-chegada', 'id')
    readonly_fields = ('idade', 'tempo_no_abrigo', 'adotado_em')


@admin.register(PedidoAdocao)
class PedidoAdocaoAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'animal',
        'adotante',
        'status',
        'tipo_moradia',
        'criado_em',
    )
    list_filter = ('status', 'tipo_moradia', 'outros_animais', 'todos_concordam')
    search_fields = (
        'animal__nome',
        'adotante__first_name',
        'adotante__last_name',
        'adotante__email',
        'adotante__username',
        'telefone',
    )
    readonly_fields = ('criado_em', 'analisado_em', 'finalizado_em')
    autocomplete_fields = ('animal', 'adotante')


@admin.register(Historia)
class HistoriaAdmin(admin.ModelAdmin):
    list_display = ('id', 'pedido', 'criada_em')
    search_fields = (
        'pedido__animal__nome',
        'pedido__adotante__first_name',
        'pedido__adotante__email',
        'texto',
    )
    readonly_fields = ('criada_em',)
