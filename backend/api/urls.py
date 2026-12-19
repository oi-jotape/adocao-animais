from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AlterarSenhaView,
    AnimalViewSet,
    CadastroView,
    EuView,
    HealthCheckView,
    HistoriaViewSet,
    LoginView,
    PedidoAdocaoViewSet,
    RenovarTokenView,
)

router = DefaultRouter()
router.register('animais', AnimalViewSet, basename='animal')
router.register('pedidos', PedidoAdocaoViewSet, basename='pedido')
router.register('historias', HistoriaViewSet, basename='historia')

urlpatterns = [
    path('health/', HealthCheckView.as_view(), name='health-check'),
    path('auth/cadastro/', CadastroView.as_view(), name='auth-cadastro'),
    path('auth/login/', LoginView.as_view(), name='auth-login'),
    path('auth/renovar/', RenovarTokenView.as_view(), name='auth-renovar'),
    path('auth/eu/', EuView.as_view(), name='auth-eu'),
    path('auth/alterar-senha/', AlterarSenhaView.as_view(), name='auth-alterar-senha'),
    path('', include(router.urls)),
]
