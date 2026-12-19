from rest_framework import permissions


class SomenteAdminEscreve(permissions.BasePermission):
    """Leitura pública; escrita restrita a administradores (is_staff)."""

    message = 'Apenas administradores podem realizar esta ação.'

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_staff)


class SomenteAdmin(permissions.BasePermission):
    """Acesso restrito a administradores (is_staff)."""

    message = 'Apenas administradores podem realizar esta ação.'

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_staff)


class SomenteAdotante(permissions.BasePermission):
    """Acesso restrito a adotantes (usuário autenticado comum, não administrador)."""

    message = 'Apenas adotantes podem realizar esta ação.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and not request.user.is_staff
        )


class DonoOuAdminPedido(permissions.BasePermission):
    """Exige login; o adotante acessa apenas os próprios pedidos e o admin acessa todos."""

    message = 'Você não tem permissão para acessar este pedido.'

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if request.user.is_staff:
            return True
        return obj.adotante_id == request.user.id


class SomenteDonoPedido(permissions.BasePermission):
    """Permite a ação apenas para o adotante dono do pedido."""

    message = 'Apenas o adotante dono do pedido pode realizar esta ação.'

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        return obj.adotante_id == request.user.id


class PermissaoHistoria(permissions.BasePermission):
    """
    Regras de permissão para histórias de adoção:
    - Leitura (GET): pública;
    - Criação (POST): apenas adotante;
    - Remoção (DELETE): apenas administrador.
    """

    message = 'Você não tem permissão para realizar esta ação.'

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        if request.method == 'POST':
            self.message = 'Apenas adotantes podem publicar histórias de adoção.'
            return bool(
                request.user
                and request.user.is_authenticated
                and not request.user.is_staff
            )
        if request.method == 'DELETE':
            self.message = 'Apenas administradores podem remover histórias de adoção.'
            return bool(request.user and request.user.is_staff)
        return False
