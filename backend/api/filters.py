import django_filters
from rest_framework.exceptions import ValidationError

from .models import Animal, PedidoAdocao


class AnimalFilter(django_filters.FilterSet):
    especie = django_filters.ChoiceFilter(choices=Animal.Especie.choices)
    sexo = django_filters.ChoiceFilter(choices=Animal.Sexo.choices)
    porte = django_filters.ChoiceFilter(choices=Animal.Porte.choices)
    castrado = django_filters.BooleanFilter()
    status = django_filters.CharFilter(method='filtrar_status')

    class Meta:
        model = Animal
        fields = ['especie', 'sexo', 'porte', 'castrado', 'status']

    def filtrar_status(self, queryset, name, value):
        if not value:
            return queryset

        raw = value.strip().lower()
        if raw == 'todos':
            return queryset

        valores = [item.strip() for item in raw.split(',') if item.strip()]
        validos = set(Animal.Status.values)
        invalidos = [item for item in valores if item not in validos]
        if invalidos:
            opcoes = ', '.join(sorted(validos | {'todos'}))
            raise ValidationError(
                {'status': [f'Status inválido: {", ".join(invalidos)}. Opções válidas: {opcoes}.']}
            )
        return queryset.filter(status__in=valores)


class PedidoAdocaoFilter(django_filters.FilterSet):
    status = django_filters.CharFilter(method='filtrar_status')
    animal = django_filters.NumberFilter(field_name='animal_id')

    class Meta:
        model = PedidoAdocao
        fields = ['status', 'animal']

    def filtrar_status(self, queryset, name, value):
        if not value:
            return queryset

        raw = value.strip().lower()
        if raw == 'finalizados':
            return queryset.filter(status__in=PedidoAdocao.STATUS_FINALIZADOS)
        if raw == 'ativos':
            return queryset.filter(status__in=PedidoAdocao.STATUS_ATIVOS)

        valores = [item.strip() for item in raw.split(',') if item.strip()]
        validos = set(PedidoAdocao.Status.values)
        invalidos = [item for item in valores if item not in validos]
        if invalidos:
            opcoes = ', '.join(sorted(validos | {'ativos', 'finalizados'}))
            raise ValidationError(
                {'status': [f'Status inválido: {", ".join(invalidos)}. Opções válidas: {opcoes}.']}
            )
        return queryset.filter(status__in=valores)
